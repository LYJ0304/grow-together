import assert from 'node:assert/strict';

// Run against an exported web build and Chrome with remote debugging enabled.
const [siteUrl = 'http://localhost:8093', chromeUrl = 'http://localhost:9223'] =
  process.argv.slice(2);
const pages = await (await fetch(`${chromeUrl}/json/list`)).json();
const socket = new WebSocket(
  pages.find((page) => page.type === 'page').webSocketDebuggerUrl,
);
await new Promise((resolve) =>
  socket.addEventListener('open', resolve, { once: true }),
);
let nextId = 0;
const pending = new Map();
socket.addEventListener('message', ({ data }) => {
  const message = JSON.parse(data);
  const request = pending.get(message.id);
  if (!request) return;
  pending.delete(message.id);
  if (message.error) request.reject(new Error(JSON.stringify(message.error)));
  else request.resolve(message.result);
});

function call(method, params = {}) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const result = await call('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  assert(!result.exceptionDetails, JSON.stringify(result.exceptionDetails));
  return result.result.value;
}

async function waitFor(expression) {
  await evaluate(`new Promise((resolve, reject) => {
    const deadline = Date.now() + 10000;
    const timer = setInterval(() => {
      if (${expression}) { clearInterval(timer); resolve(true); }
      else if (Date.now() > deadline) { clearInterval(timer); reject(new Error('Screen did not settle')); }
    }, 25);
  })`);
}

async function testTransition(label, destination) {
  const { trace, pushes } = await evaluate(`new Promise(resolve => {
    const trace = [];
    let pushes = 0;
    const originalPush = history.pushState;
    history.pushState = function(...args) {
      pushes++;
      return originalPush.apply(this, args);
    };
    const start = performance.now();
    const button = document.querySelector(${JSON.stringify(`[aria-label="${label}"]`)});
    function sample() {
      const overlay = document.querySelector('[data-testid="launch-transition-title"]');
      const heading = document.querySelector('[data-testid="welcome-wordmark"]') ?? [...document.querySelectorAll('[role="heading"]')].find(node => node.getBoundingClientRect().width > 0);
      trace.push({
        time: performance.now() - start,
        route: location.pathname,
        y: overlay ? overlay.getBoundingClientRect().top : null,
        titleY: heading?.getBoundingClientRect().top,
        opacity: heading ? Number(getComputedStyle(heading.closest('[data-testid="welcome-frame"]') ?? heading.parentElement.parentElement).opacity) : 1,
      });
      // Keep observing until completion when a busy browser delays React's cleanup.
      const elapsed = performance.now() - start;
      const settled = location.pathname === ${JSON.stringify(destination)} && !overlay;
      if (elapsed < 850 || (!settled && elapsed < 10000)) requestAnimationFrame(sample);
      else { history.pushState = originalPush; resolve({trace, pushes}); }
    }
    button.click();
    button.click();
    requestAnimationFrame(sample);
  })`);
  assert.equal(await evaluate('location.pathname'), destination);
  assert.equal(pushes, 1, 'Rapid taps must navigate only once');
  const moving = trace.filter((frame) => frame.y !== null);
  assert(moving.length >= 5, 'Title must animate across multiple frames');
  const from = moving[0].y;
  const to = trace.at(-1).titleY;
  assert(
    Math.abs(to - from) > 10,
    'Title must travel between screen positions',
  );
  assert(
    moving.some(
      (frame) =>
        frame.y > Math.min(from, to) + 2 && frame.y < Math.max(from, to) - 2,
    ),
    'Title must pass through intermediate positions',
  );
  const direction = Math.sign(to - from);
  for (let index = 1; index < moving.length; index++) {
    assert(
      (moving[index].y - moving[index - 1].y) * direction >= -1,
      'Motion must not jump backwards',
    );
  }
  assert(
    Math.abs(moving.at(-1).y - to) < 4,
    'Title must hand off without a position jump',
  );
  assert(
    trace.some(
      (frame) =>
        frame.route === destination && frame.opacity > 0 && frame.opacity < 1,
    ),
    'Destination must fade in',
  );
  assert.equal(
    trace.at(-1).y,
    null,
    'Overlay must be removed after completion',
  );
  console.log(
    `PASS ${destination}: continuous title motion, fade, handoff, rapid taps`,
  );
}

try {
  await call('Page.enable');
  await call('Emulation.setDeviceMetricsOverride', {
    width: 393,
    height: 852,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await call('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }],
  });
  for (const reduced of [false, true]) {
    await call('Emulation.setEmulatedMedia', {
      features: [
        {
          name: 'prefers-reduced-motion',
          value: reduced ? 'reduce' : 'no-preference',
        },
      ],
    });
    await call('Page.navigate', { url: siteUrl });
    await waitFor('location.pathname === "/welcome"');
    assert.equal(
      await evaluate(
        '!!document.querySelector("[data-testid=launch-transition]")',
      ),
      false,
    );
    console.log(
      `PASS launch reaches the welcome automatically, reduced motion=${reduced}`,
    );
  }
  await call('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }],
  });
  await call('Page.navigate', { url: `${siteUrl}/app-name` });
  await waitFor(
    `document.querySelector('[aria-label="로그인 및 가입 선택 화면으로 이동"]') && document.fonts.check("35px Jua")`,
  );
  await testTransition('로그인 및 가입 선택 화면으로 이동', '/welcome');

  for (const label of ['로그인', '회원가입']) {
    await waitFor(`
      [...document.querySelectorAll('[role="link"]')]
        .some(node => node.getBoundingClientRect().width > 0 && node.textContent.trim() === ${JSON.stringify(label)})
    `);
    await evaluate(`
      [...document.querySelectorAll('[role="link"]')]
        .find(node => node.getBoundingClientRect().width > 0 && node.textContent.trim() === ${JSON.stringify(label)}).click();
    `);
    await waitFor(
      `location.pathname === ${JSON.stringify(label === '로그인' ? '/login' : '/signup')}`,
    );
    if (label === '회원가입') {
      await evaluate(`
        [...document.querySelectorAll('[role="link"]')]
          .find(node => node.textContent.trim() === '로그인').click();
      `);
      await waitFor('location.pathname === "/login"');
    }
    await call('Page.navigate', { url: `${siteUrl}/welcome` });
    await waitFor('location.pathname === "/welcome"');
  }
} finally {
  socket.close();
}

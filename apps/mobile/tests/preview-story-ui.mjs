import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, webkit } from 'playwright-core';

const engine = process.env.PREVIEW_BROWSER === 'webkit' ? 'webkit' : 'chromium';
const browser =
  engine === 'webkit'
    ? await webkit.launch()
    : await chromium.launch({
        executablePath: '/usr/bin/chromium',
        args: ['--no-sandbox'],
      });
const site = process.env.MOBILE_URL ?? 'http://localhost:8296';
const artifacts = '/tmp/gt-preview-story';
await mkdir(artifacts, { recursive: true });
const page = await browser.newPage({
  viewport: { width: 390, height: 420 },
  reducedMotion: 'no-preference',
});
page.setDefaultTimeout(10000);
const scroll = page.getByTestId('preview-scroll');
const opening = page.getByTestId('preview-opening');
const schedule = page.getByTestId('preview-scene-schedule');
const part = (name) => page.getByTestId(`preview-part-${name}`);
const signup = page.getByRole('button', { name: '같이 키우기 시작하기' });
const opacity = (element) =>
  element.evaluate((node) => Number(getComputedStyle(node).opacity));
const toDepth = (element, depth) =>
  element.evaluate((node, depth) => {
    const viewport = document.querySelector('[data-testid="preview-scroll"]');
    viewport.scrollTop +=
      node.parentElement.getBoundingClientRect().top -
      viewport.getBoundingClientRect().bottom +
      depth;
  }, depth);
const waitForOpacity = (key, min, max) =>
  page.waitForFunction(
    ([key, min, max]) => {
      const node = document.querySelector(
        `[data-testid="preview-part-${key}"]`,
      );
      const value = Number(getComputedStyle(node).opacity);
      return value >= min && value <= max;
    },
    [key, min, max],
  );
const capture = (name) =>
  page.screenshot({ path: `${artifacts}/${engine}-continuous-${name}.png` });

try {
  await page.goto(site + '/preview');
  await opening.waitFor();
  const openingBox = await opening.boundingBox();
  const viewport = await scroll.boundingBox();
  const firstScene = await schedule.boundingBox();
  assert(
    openingBox.height < viewport.height / 2,
    'the opening uses content height',
  );
  assert(
    firstScene.y < viewport.y + viewport.height,
    'the schedule begins in the opening viewport',
  );
  assert(firstScene.y - (openingBox.y + openingBox.height) < 4);
  await waitForOpacity('chat-title', 0, 0);
  await capture('opening');

  const title = part('chat-title');
  const description = part('chat-description');
  const question = part('chat-question');
  const answer = part('chat-answer');
  await toDepth(title, 18);
  await waitForOpacity('chat-title', 0.1, 0.25);
  assert.equal(await opacity(description), 0);
  assert.equal(await opacity(question), 0);
  const partial = await opacity(title);
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        const start = performance.now();
        const sample = (time) => {
          if (time - start >= 100) resolve();
          else requestAnimationFrame(sample);
        };
        requestAnimationFrame(sample);
      }),
  );
  assert.equal(
    await opacity(title),
    partial,
    'the reveal pauses with the scroll position',
  );
  await capture('title');

  await toDepth(description, 40);
  await waitForOpacity('chat-description', 0.25, 0.5);
  assert((await opacity(title)) > (await opacity(description)));
  assert.equal(await opacity(question), 0);

  await toDepth(question, 36);
  await waitForOpacity('chat-question', 0.2, 0.45);
  assert.equal(await opacity(answer), 0);
  await capture('question');

  await scroll.evaluate((node) => {
    node.scrollTop = node.scrollHeight;
  });
  await waitForOpacity('chat-answer', 1, 1);
  await capture('complete');
  await scroll.evaluate((node) => {
    node.scrollTop = 0;
  });
  assert.equal(
    await opacity(title),
    1,
    'fully revealed elements stay readable on reverse scroll',
  );
  await signup.focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/signup');

  await page.goto(site + '/preview');
  await opening.waitFor();
  await scroll.evaluate((node) => {
    node.scrollTop = node.scrollHeight;
  });
  await waitForOpacity('chat-answer', 1, 1);
  await signup.click();
  await page.waitForURL('**/signup');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(site + '/preview');
  await opening.waitFor();
  assert.equal(
    await opacity(answer),
    1,
    'reduced motion keeps even below-fold content static',
  );
  const desktopOpening = await opening.boundingBox();
  assert(desktopOpening.height < 220);
  await signup.click();
  await page.waitForURL('**/signup');
  console.log(
    `PASS ${engine}: continuous layout, staged reveal, scroll pause, reverse scroll, reduced motion and signup`,
  );
} finally {
  await browser.close();
}

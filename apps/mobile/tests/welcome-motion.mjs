import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
const base = process.env.MOBILE_URL ?? 'http://localhost:8291';
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_EXECUTABLE_PATH ?? '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
try {
  for (const reduced of [false, true]) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: reduced ? 'reduce' : 'no-preference',
    });
    const page = await context.newPage();
    page.setDefaultNavigationTimeout(120000);
    await page.addInitScript(() => {
      window.welcomeFrames = [];
      const sample = () => {
        const overlay = document.querySelector(
          '[data-testid="launch-transition-title"]',
        );
        const heading = document.querySelector(
          '[data-testid="welcome-wordmark"]',
        );
        const emblem = document.querySelector(
          '[data-testid="launch-transition-emblem"]',
        );
        const emblemBox = emblem?.getBoundingClientRect();
        const buttons = [
          ...document.querySelectorAll('[role="button"], [role="link"]'),
        ].filter((n) =>
          ['로그인', '오늘 둘러보기', '회원가입'].includes(
            n.textContent.trim(),
          ),
        );
        window.welcomeFrames.push({
          route: location.pathname,
          emblem: emblemBox
            ? { x: emblemBox.x, y: emblemBox.y, width: emblemBox.width }
            : null,
          overlayY: overlay?.getBoundingClientRect().y ?? null,
          overlayWidth: overlay?.getBoundingClientRect().width ?? null,
          titleY: heading?.getBoundingClientRect().y ?? null,
          visible: heading
            ? Number(getComputedStyle(heading).opacity) > 0
            : false,
          disabled:
            buttons.length > 0 &&
            buttons.every((n) => n.getAttribute('aria-disabled') === 'true'),
        });
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
    await page.goto(base + '/app-name');
    await page.waitForURL('**/welcome', { timeout: 30000 });
    await page.getByRole('link', { name: '로그인', exact: true }).waitFor();
    await page.waitForFunction(
      () => !document.querySelector('[data-testid="launch-transition"]'),
    );
    const frames = await page.evaluate(() => window.welcomeFrames);
    const routes = frames
      .map((f) => f.route)
      .filter((r, i, a) => i === 0 || r !== a[i - 1]);
    assert.deepEqual(routes, ['/app-name', '/welcome']);
    const motion = frames.filter(
      (f) => f.route === '/welcome' && f.overlayY !== null,
    );
    if (reduced)
      assert.equal(motion.length, 0, 'reduced motion has no traveling title');
    else {
      assert(
        motion.length >= 2,
        'welcome retains visible intermediate title frames',
      );
      assert(
        motion.some((f) => f.disabled),
        'welcome actions remain blocked during the transition',
      );
      assert(
        motion.some(
          (frame, index) =>
            index > 0 && frame.overlayWidth < motion[0].overlayWidth,
        ),
        'the wordmark scales to fit the header',
      );
      const target = await page.getByTestId('welcome-wordmark').boundingBox();
      assert(
        Math.abs(motion.at(-1).overlayY - target.y) < 4,
        'traveling title lands without a position jump',
      );
    }
    assert.equal(
      await page
        .getByRole('link', { name: '로그인', exact: true })
        .isDisabled(),
      false,
    );
    await page.goBack();
    await page.waitForURL('**/app-name');
    await page.waitForTimeout(1100);
    assert.equal(
      new URL(page.url()).pathname,
      '/app-name',
      'back does not restart automatic progression',
    );
    await page.goForward();
    await page.waitForURL('**/welcome');
    assert.equal(
      await page.getByTestId('launch-transition').count(),
      0,
      'forward restores the settled welcome',
    );
    console.log(
      `PASS optional app-name/welcome, title landing, transition blocking, back/forward and reducedMotion=${reduced}`,
    );
    await page.goto(base + '/');
    await page.waitForURL('**/welcome');
    await page.getByRole('button', { name: '오늘 둘러보기' }).waitFor();
    await page
      .getByTestId('launch-transition-emblem')
      .waitFor({ state: 'detached' });
    const target = page.getByTestId('welcome-emblem');
    await target.waitFor();
    const box = await target.boundingBox();
    const entrance = await page.evaluate(() =>
      window.welcomeFrames.filter(
        (frame) => frame.route === '/welcome' && frame.emblem,
      ),
    );
    if (reduced) {
      assert.equal(entrance.length, 0);
    } else {
      assert(entrance.length >= 2, 'the emblem has intermediate frames');
      assert(entrance.some((frame) => frame.emblem.width > box.width + 4));
      assert(
        entrance.every((frame) => !frame.disabled),
        'actions remain available during travel',
      );
      const final = entrance.at(-1).emblem;
      const targetY = box.y + (box.height - (box.width * 416) / 560) / 2;
      assert(Math.abs(final.x - box.x) < 5, 'emblem lands at header x');
      assert(Math.abs(final.y - targetY) < 5, 'emblem lands at header y');
    }
    await context.close();
  }
} finally {
  await browser.close();
}

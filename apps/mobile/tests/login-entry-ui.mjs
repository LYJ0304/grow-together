import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { authenticatedSessionFixture } from './auth-fixture.mjs';
const base = process.env.MOBILE_URL ?? 'http://localhost:8100';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
try {
  for (const [width, reduced] of [
    [320, false],
    [390, false],
    [430, false],
    [1024, false],
    [390, true],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height: width === 320 ? 568 : 844 },
      reducedMotion: reduced ? 'reduce' : 'no-preference',
    });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      window.entryFrames = [];
      const sample = () => {
        const flying = document.querySelector(
          '[data-testid="launch-transition-emblem"]',
        );
        const emblem = document.querySelector('[data-testid="auth-emblem"]');
        const b = flying?.getBoundingClientRect();
        window.entryFrames.push({
          path: location.pathname,
          flying: b
            ? { x: b.x, y: b.y, width: b.width, height: b.height }
            : null,
          targetOpacity: emblem
            ? Number(getComputedStyle(emblem).opacity)
            : null,
        });
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
    await page.goto(base + '/');
    await page.waitForURL('**/login');
    await page
      .getByRole('heading', { name: '아이와 함께한 하루를 계획하고 기록해요.' })
      .waitFor();
    await page.getByTestId('launch-transition').waitFor({ state: 'detached' });
    const target = await page.getByTestId('auth-emblem').boundingBox();
    const frames = await page.evaluate(() => window.entryFrames);
    assert(
      !frames.some((f) => f.path === '/welcome'),
      'no intermediate welcome page',
    );
    const flight = frames.filter((f) => f.flying);
    if (reduced) assert.equal(flight.length, 0);
    else {
      assert(
        flight.length > 3,
        'logo flight has observable intermediate frames',
      );
      assert(flight.some((f) => f.flying.width > target.width + 10));
      const end = flight.at(-1).flying;
      assert(
        Math.abs(end.x - target.x) < 6 && Math.abs(end.y - target.y) < 6,
        'logo lands at the actual login anchor',
      );
      assert(
        Math.abs(end.width - target.width) < 6,
        'same logo scale at handoff',
      );
      assert(
        flight
          .filter((f) => f.targetOpacity !== null)
          .every((f) => f.targetOpacity === 0),
        'no duplicate destination logo during flight',
      );
    }
    assert.equal(
      await page
        .getByRole('button', { name: '이전 화면으로 돌아가기' })
        .count(),
      0,
    );
    assert.equal(
      await page
        .getByTestId('auth-form')
        .evaluate((e) => getComputedStyle(e).opacity),
      '1',
    );
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.getByRole('link', { name: '회원가입', exact: true }).click();
    await page.waitForURL('**/signup');
    await page.getByRole('textbox', { name: '이름', exact: true }).waitFor();
    await page
      .getByRole('checkbox', { name: '[필수] 이용약관에 동의합니다' })
      .waitFor();
    await page
      .getByRole('button', { name: '이전 화면으로 돌아가기', exact: true })
      .click();
    await page.waitForURL('**/login');
    assert.equal(await page.getByTestId('launch-transition').count(), 0);
    assert.deepEqual(errors, []);
    await context.close();
    console.log(
      `PASS drawing -> login logo continuity, form, signup/back, ${width}px reduced=${reduced}`,
    );
  }
  const page = await browser.newPage();
  for (const path of [
    '/welcome',
    '/app-name',
    '/guest-guide',
    '/preview',
    '/main',
  ]) {
    await page.goto(base + path);
    await page.waitForURL('**/login');
    await page.getByRole('textbox', { name: '이메일', exact: true }).waitFor();
  }
  await page.getByRole('link', { name: '이용약관 초안', exact: true }).click();
  await page.waitForURL(/\/legal/);
  await page
    .getByRole('button', { name: '이전 화면으로 돌아가기', exact: true })
    .click();
  await page.waitForURL('**/login');
  await page.close();
  const signedIn = await browser.newPage();
  await signedIn.addInitScript(authenticatedSessionFixture);
  await signedIn.route('**/api/v1/children/me', (r) =>
    r.fulfill({ json: { name: '하늘', birthday: '2025-01-01' } }),
  );
  await signedIn.route('**/api/v1/schedules**', (r) => r.fulfill({ json: [] }));
  await signedIn.route('**/api/v1/diar**', (r) =>
    r.fulfill({ status: 404, json: {} }),
  );
  await signedIn.goto(base + '/');
  await signedIn.waitForURL('**/main');
  assert.equal(await signedIn.getByTestId('launch-transition').count(), 0);
  await signedIn.close();
  console.log(
    'PASS legacy/deep links, legal return and restored session bypass',
  );
} finally {
  await browser.close();
}

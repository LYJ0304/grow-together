import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { authenticatedSessionFixture } from './auth-fixture.mjs';
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_EXECUTABLE_PATH ?? '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
try {
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion,
    });
    await page.addInitScript(authenticatedSessionFixture);
    await page.addInitScript(() => {
      window.rowFrames = [];
      const sample = () => {
        const row = document.querySelector('[data-testid="home-schedule-row"]');
        if (row && Number(getComputedStyle(row).opacity) > 0.02)
          window.rowFrames.push(
            new DOMMatrix(getComputedStyle(row).transform).m42,
          );
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
    await page.route('**/api/v1/children/me', (r) =>
      r.fulfill({ json: { name: '하늘', birthday: '2025-01-01' } }),
    );
    await page.route('**/api/v1/diar**', (r) =>
      r.fulfill({ status: 404, json: {} }),
    );
    await page.route('**/api/v1/schedules**', (r) =>
      r.fulfill({
        json: [
          {
            id: 1,
            planName: '그림책 읽기',
            scheduledDate: new Date().toLocaleDateString('en-CA'),
            scheduledTime: '09:00:00',
            completed: false,
          },
        ],
      }),
    );
    await page.goto(
      (process.env.MOBILE_URL ?? 'http://localhost:8098') + '/main',
    );
    await page.getByTestId('home-schedule-row').waitFor();
    await page.waitForTimeout(700);
    const frames = await page.evaluate(() => window.rowFrames);
    assert(frames.length > 0);
    assert.equal(frames.at(-1), 0);
    if (reducedMotion === 'no-preference')
      assert(
        frames.some((y) => y > 0),
        'initial entrance must be visible',
      );
    else
      assert(
        frames.every((y) => y === 0),
        'reduce motion must suppress entrance',
      );
    await page.evaluate(() => {
      window.rowFrames = [];
      window.dispatchEvent(new Event('focus'));
    });
    await page.getByRole('tab', { name: '상담', exact: true }).click();
    await page.getByRole('tab', { name: '홈', exact: true }).click();
    await page.waitForTimeout(500);
    assert(
      (await page.evaluate(() => window.rowFrames)).every((y) => y === 0),
      'tab return/refetch must not replay entrance',
    );
    await page.close();
    console.log(
      'PASS schedule entrance, settled layout, refetch/tab return, reducedMotion=' +
        reducedMotion,
    );
  }
} finally {
  await browser.close();
}

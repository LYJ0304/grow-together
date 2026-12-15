import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
try {
  for (const width of [320, 390, 430]) {
    const page = await browser.newPage({
      viewport: { width, height: 844 },
      reducedMotion: 'reduce',
    });
    await page.goto(
      (process.env.MOBILE_URL ?? 'http://localhost:8102') + '/signup',
    );
    const field = (name) => page.getByLabel(name, { exact: true });
    const email = field('이메일');
    const password = field('비밀번호');
    const submit = page.getByRole('button', { name: '가입하기', exact: true });
    const positions = () =>
      submit.evaluate((button) => {
        const inputs = [...document.querySelectorAll('input')];
        const top = inputs[0].getBoundingClientRect().top;
        return [...inputs, button].map((el) =>
          Math.round(el.getBoundingClientRect().top - top),
        );
      });
    await field('이름').fill('보호자');
    await page.waitForTimeout(250);
    const before = await positions();
    const error = page.locator('#email-error');
    await email.focus();
    await password.focus();
    assert.equal(await error.count(), 0);
    await email.fill('bad');
    assert.equal(await error.count(), 0);
    await password.click();
    await error.waitFor();
    assert.deepEqual(await positions(), before);
    await password.fill('abc');
    await page.locator('#password-error').waitFor();
    assert.equal(await error.count(), 1);
    await email.focus();
    await email.fill('bad@');
    assert.equal(await error.count(), 1);
    await submit.click();
    await page.locator('#email-error').waitFor();
    await page.waitForFunction(
      () => document.activeElement?.getAttribute('aria-label') === '이메일',
    );
    assert.deepEqual(await positions(), before);
    await page.getByRole('heading').click();
    assert.equal(await error.count(), 1);
    await email.fill('parent@example.com');
    assert.equal(await error.count(), 0);
    await email.fill('bad-again');
    assert.equal(await error.count(), 0);
    await email.press('Tab');
    await error.waitFor();
    await email.fill('parent@example.com');
    assert.equal(await error.count(), 0);
    assert.deepEqual(await positions(), before);
    await password.fill('short');
    await page.locator('#password-error').waitFor();
    assert.deepEqual(await positions(), before);
    await field('비밀번호 확인').fill('different');
    await page.locator('#passwordConfirmation-error').waitFor();
    assert.equal(await page.locator('#password-error').count(), 0);
    assert.deepEqual(await positions(), before);
    await page.close();
  }
} finally {
  await browser.close();
}

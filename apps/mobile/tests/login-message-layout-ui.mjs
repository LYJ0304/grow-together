import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
const base = process.env.MOBILE_URL ?? 'http://localhost:8102';
try {
  for (const [width, large] of [
    [320, false],
    [390, false],
    [430, false],
    [320, true],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height: 844 },
      reducedMotion: 'reduce',
    });
    let failure = 'INVALID_CREDENTIALS',
      calls = 0;
    await page.route('**/api/v1/auth/login', (r) => {
      calls++;
      return failure === 'network'
        ? r.abort('connectionfailed')
        : r.fulfill({ status: 401, json: { code: failure } });
    });
    await page.goto(base + '/login');
    const email = page.getByLabel('이메일', { exact: true }),
      password = page.getByLabel('비밀번호', { exact: true });
    await email.waitFor();
    if (large)
      await page.addStyleTag({
        content:
          '[dir="auto"] { font-size:24px !important; line-height:36px !important; }',
      });
    // Native/web onLayout measurements settle before interaction; error state
    // changes must never change the form's internal coordinates afterwards.
    await page.waitForTimeout(200);
    const y = async (locator) =>
      locator.evaluate(
        (e) =>
          e.getBoundingClientRect().y -
          document
            .querySelector('[data-testid="auth-form"]')
            .getBoundingClientRect().y,
      );
    const submit = page.getByRole('button', { name: '로그인', exact: true });
    const signup = page.getByRole('link', { name: '회원가입', exact: true });
    assert(!(await page.locator('body').ariaSnapshot()).includes('서버에 연결하지 못했어요'), 'measurement copies must not be announced');
    const original = {
      password: await y(password),
      submit: await y(submit),
      signup: await y(signup),
    };
    const unchanged = async () => {
      for (const [key, loc] of [
        ['password', password],
        ['submit', submit],
        ['signup', signup],
      ])
        assert(
          Math.abs((await y(loc)) - original[key]) < 1,
          key + ' must not move',
        );
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    };
    await email.fill('wrong-email');
    const error = page.locator('#email-error');
    assert.equal(await error.count(), 0);
    await unchanged();
    await password.focus();
    await error.waitFor({ timeout: 3000 });
    await password.fill('abc');
    assert.equal(await error.count(), 1);
    await unchanged();
    assert.equal(calls, 0);
    await email.fill('a'.repeat(245) + '@example.com');
    assert.match(await error.innerText(), /254/);
    await password.focus();
    await unchanged();
    await email.fill('parent@example.com');
    assert.equal(await error.count(), 0);
    await password.fill('short');
    await page.locator('#password-error').waitFor({ timeout: 3000 });
    await unchanged();
    await email.focus();
    await page.locator('#password-error').waitFor({ state: 'detached' });
    await unchanged();
    await password.fill('x'.repeat(73));
    await unchanged();
    await password.fill('password123');
    await unchanged();
    assert.equal(await page.locator('#email-error').count(), 0);
    for (const code of [
      'INVALID_CREDENTIALS',
      'network',
      'CONSENT_VERSION_MISMATCH',
    ]) {
      failure = code;
      await submit.click();
      const alert = page.getByTestId('login-status-space').getByRole('alert');
      await alert.waitFor();
      await unchanged();
      const message = await alert.boundingBox(),
        space = await page.getByTestId('login-status-space').boundingBox();
      assert(
        message.height <= space.height + 1,
        'long messages must fit their reserved space',
      );
      await email.fill(`other-${code}@example.com`);
      await unchanged();
    }
    assert.equal(calls, 3, 'validation behavior is unchanged');
    assert.equal(
      await page.getByTestId('login-status-space').getByRole('alert').count(),
      0,
    );
    await page.close();
    console.log(
      `PASS stable login field/server/cleared messages ${width}px large=${large}`,
    );
  }
  const page = await browser.newPage();
  await page.route('**/api/v1/auth/login', r => r.fulfill({status:401,json:{code:'INVALID_CREDENTIALS'}}));
  await page.goto(base + '/login?registered=true');
  await page
    .getByTestId('login-status-space')
    .locator('[aria-live="polite"]')
    .waitFor();
  assert.equal(
    await page.getByTestId('login-status-space').getByRole('alert').count(),
    0,
  );
  await page.waitForTimeout(100);
  const button = page.getByRole('button',{name:'로그인',exact:true});
  const offset = () => button.evaluate(e => e.getBoundingClientRect().y-document.querySelector('[data-testid="auth-form"]').getBoundingClientRect().y);
  const before = await offset();
  await page.getByLabel('이메일',{exact:true}).fill('parent@example.com');
  await page.getByLabel('비밀번호',{exact:true}).fill('password123');
  await button.click();
  await page.getByTestId('login-status-space').getByRole('alert').waitFor();
  assert(Math.abs(await offset()-before)<1,'information-to-error must not move submit');
  await page.close();
} finally {
  await browser.close();
}

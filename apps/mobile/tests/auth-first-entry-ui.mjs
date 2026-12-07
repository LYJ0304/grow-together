import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = process.env.MOBILE_URL ?? 'http://localhost:8096';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
try {
  for (const width of [320, 390, 430, 1024]) {
    const context = await browser.newContext({
      viewport: { width, height: width === 320 ? 568 : 844 },
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    page.setDefaultNavigationTimeout(120000);
    page.setDefaultTimeout(60000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(base + '/welcome');
    await page
      .getByRole('heading', { name: '아이와 함께한 하루를 계획하고 기록해요.' })
      .waitFor();
    const start = page.getByRole('button', { name: '시작하기', exact: true });
    const login = page.getByRole('link', {
      name: '기존 회원 로그인',
      exact: true,
    });
    await start.waitFor({ state: 'visible' });
    for (const action of [start, login]) {
      const box = await action.boundingBox();
      assert(box.height >= 44 && box.width >= 44);
    }
    assert.equal(
      await page.getByText('오늘 둘러보기', { exact: true }).count(),
      0,
    );
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await start.click();
    await page.waitForURL('**/signup');
    await page.getByRole('textbox', { name: '이름', exact: true }).waitFor();
    await page
      .getByRole('checkbox', { name: '[필수] 이용약관에 동의합니다' })
      .waitFor();
    await page
      .getByRole('button', { name: '이전 화면으로 돌아가기', exact: true })
      .click();
    await page.waitForURL('**/welcome');
    await login.click();
    await page.waitForURL('**/login');
    await page.getByRole('textbox', { name: '이메일', exact: true }).waitFor();
    assert.deepEqual(errors, []);
    await context.close();
  }
  const page = await browser.newPage();
  page.setDefaultNavigationTimeout(120000);
  page.setDefaultTimeout(60000);
  for (const path of [
    '/guest-guide',
    '/explore',
    '/activities',
    '/schedule-trial',
    '/preview',
    '/main',
    '/guest-save',
  ]) {
    await page.goto(base + path);
    await page.waitForURL('**/welcome');
    await page.getByRole('button', { name: '시작하기', exact: true }).waitFor();
  }
  await page.close();
  console.log(
    'PASS auth-first actions, consent form, route guards, retired links and 320/390/430/1024 layouts',
  );
} finally {
  await browser.close();
}

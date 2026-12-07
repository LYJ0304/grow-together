import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { chromium } from 'playwright-core';

const base = process.env.MOBILE_URL ?? 'http://127.0.0.1:8335';
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_EXECUTABLE_PATH ?? '/usr/bin/chromium',
  args: ['--no-sandbox'],
});

try {
  for (const scenario of [
    'skip',
    'escape',
    'register',
    'different',
    'existing',
    'error',
    'direct',
  ]) {
    const page = await browser.newPage({
      viewport: { width: 320, height: 700 },
      reducedMotion: 'reduce',
    });
    page.setDefaultTimeout(8000);
    const tokens = {
      accessToken: `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ iss: 'growtogether-api', sub: scenario === 'different' ? '2' : '1' })).toString('base64url')}.test`,
      refreshToken: 'test-refresh',
      tokenType: 'Bearer',
      expiresIn: 900,
    };
    let profileReads = 0;
    let writes = 0;
    let failLogin = scenario === 'skip';
    await page.route('**/api/**', (route) => {
      const request = route.request();
      const path = new URL(request.url()).pathname;
      if (path.endsWith('/auth/signup'))
        return route.fulfill({ status: 201, json: { message: 'created' } });
      if (path.endsWith('/auth/login')) {
        if (failLogin) {
          failLogin = false;
          return route.fulfill({
            status: 401,
            json: { code: 'INVALID_CREDENTIALS' },
          });
        }
        return route.fulfill({ json: tokens });
      }
      if (path.endsWith('/auth/refresh'))
        return route.fulfill({ json: tokens });
      if (path.endsWith('/children/me')) {
        if (request.method() !== 'GET') writes++;
        profileReads++;
        if (scenario === 'existing')
          return route.fulfill({
            json: { name: '하늘', birthday: '2024-08-01' },
          });
        return route.fulfill({
          status: scenario === 'error' ? 500 : 404,
          json: {},
        });
      }
      return route.fulfill({ json: [] });
    });
    const dialog = page.getByRole('dialog', {
      name: '아이와 함께할 하루를 준비해요',
    });
    const field = (name) => page.getByLabel(name, { exact: true });
    const click = (name) =>
      page.getByRole('button', { name, exact: true }).click();
    const password = 'examplePassword123!';
    if (scenario === 'direct') {
      await page.goto(base + '/login?registered=true');
    } else {
      await page.goto(base + '/signup');
      await field('이름').fill('보호자');
      await field('이메일').fill('parent@example.com');
      await field('비밀번호').fill(password);
      await field('비밀번호 확인').fill(password);
      await page
        .getByRole('checkbox', { name: /이용약관에 동의합니다/ })
        .check();
      await page
        .getByRole('checkbox', { name: /개인정보 수집·이용에 동의합니다/ })
        .check();
      await click('가입하기');
      await page.waitForURL('**/login?registered=true');
    }
    const login = async () => {
      await field('이메일').fill(
        scenario === 'different' ? 'other@example.com' : 'PARENT@example.com',
      );
      await field('비밀번호').fill(password);
      await click('로그인');
    };
    await login();
    if (scenario === 'skip') {
      await page.getByText('이메일 또는 비밀번호를 확인해 주세요.').waitFor();
      assert.equal(await dialog.count(), 0);
      await login();
    }
    await page.waitForURL('**/main');
    if (['skip', 'escape', 'register'].includes(scenario)) {
      await dialog.waitFor();
      if (scenario !== 'register') {
        if (scenario === 'escape') await page.keyboard.press('Escape');
        else
          await dialog.getByRole('button', { name: '나중에 할게요' }).click();
        await dialog.waitFor({ state: 'hidden' });
        await page.reload();
        await page.waitForURL('**/main');
        await page.getByTestId('home-day-heading').waitFor();
        assert.equal(await dialog.count(), 0);
      } else {
        await dialog
          .getByRole('button', { name: '아이 정보 입력하기' })
          .click();
        await page.waitForURL('**/onboarding');
        await page
          .getByRole('textbox', { name: '아이 이름 또는 애칭', exact: true })
          .waitFor();
      }
    } else {
      await page.getByTestId('home-day-heading').waitFor();
      assert(profileReads > 0);
      assert.equal(await dialog.count(), 0);
    }
    if (scenario === 'direct') {
      await page.goto(base + '/calendar');
      await click('일정 추가');
      await click('AI 활동 추천');
      await page
        .getByRole('dialog', { name: '우리 아이를 등록해주세요' })
        .waitFor();
      await click('나중에 등록하기');
    }
    assert.equal(writes, 0);
    await page.close();
  }
  console.log(
    'PASS signup prompt, matching account, login retry, skip, restore and profile outcomes',
  );
} finally {
  await browser.close();
}

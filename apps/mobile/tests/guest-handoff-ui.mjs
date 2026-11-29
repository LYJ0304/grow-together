import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { chromium } from 'playwright-core';

const base = process.env.MOBILE_URL ?? 'http://localhost:8251';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_EXECUTABLE ?? '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
const date = '2026-11-29';
const draft = '그림책을 읽고 함께 웃었어요.';
const tokens = {
  accessToken: `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ iss: 'growtogether-api', sub: '1' })).toString('base64url')}.test`,
  refreshToken: 'guest-test-refresh',
  tokenType: 'Bearer',
  expiresIn: 900,
};

try {
  for (const existing of [false, true]) {
    const page = await browser.newPage({
      viewport: { width: existing ? 430 : 390, height: 844 },
    });
    page.setDefaultTimeout(12000);
    page.on('pageerror', (error) => console.error(error.message));
    let attempts = 0;
    const mutations = [];
    await page.route('**/api/**', (route) => {
      const req = route.request();
      const path = new URL(req.url()).pathname;
      if (path.endsWith('/auth/login')) {
        attempts++;
        return attempts === 1
          ? route.fulfill({
              status: 401,
              json: {
                code: 'INVALID_CREDENTIALS',
                message: '로그인 실패 테스트',
              },
            })
          : route.fulfill({ json: tokens });
      }
      if (req.method() !== 'GET') mutations.push(path);
      if (path.endsWith('/children/me'))
        return route.fulfill({
          json: { name: '테스트 아이', birthday: '2024-01-01' },
        });
      if (path.startsWith('/api/v1/diary/') && !existing)
        return route.fulfill({
          status: 404,
          json: { code: 'DIARY_NOT_FOUND', message: '없음' },
        });
      if (path.startsWith('/api/v1/diary/'))
        return route.fulfill({
          json: {
            id: 5,
            date,
            content: '이미 있는 일기',
            diaryFiles: [],
            todos: [],
          },
        });
      return route.fulfill({ json: [] });
    });
    await page.goto(`${base}/diary?date=${date}&mode=create`);
    const body = page.getByRole('textbox', { name: '본문', exact: true });
    await body.fill(draft);
    await page
      .getByRole('textbox', { name: '메모', exact: true })
      .fill('체험 중 남긴 메모');
    const prepare = () =>
      page.getByRole('button', { name: '로그인하고 저장 준비' }).click();
    await prepare();
    await page.getByRole('button', { name: '계속 둘러보기' }).click();
    assert.equal(await body.inputValue(), draft);
    const startLogin = async () => {
      await prepare();
      await page
        .getByTestId('guest-login-prompt')
        .getByRole('button', { name: '로그인', exact: true })
        .click();
      await page.waitForURL('**/login');
    };
    await startLogin();
    await page.goBack();
    await page.waitForURL('**/diary?*');
    assert.equal(await body.inputValue(), draft);
    await startLogin();
    await page
      .getByRole('textbox', { name: '이메일', exact: true })
      .fill('guest@example.test');
    await page.locator('input[type=password]').fill('testPassword123!');
    const submit = page.getByRole('button', { name: '로그인', exact: true });
    await submit.click();
    await page.getByText('이메일 또는 비밀번호를 확인해 주세요.').waitFor();
    await page.locator('input[type=password]').fill('testPassword123!');
    await submit.click();
    await page.waitForURL('**/diary?*');
    try {
      if (existing) {
        await page
          .getByTestId('guest-draft-conflict')
          .getByText(draft)
          .filter({ visible: true })
          .first()
          .waitFor();
        await page
          .getByText('이미 있는 일기')
          .filter({ visible: true })
          .first()
          .waitFor();
      } else {
        await page.waitForFunction(
          (value) =>
            [...document.querySelectorAll('textarea')].some(
              (field) => field.value === value,
            ),
          draft,
        );
        await page
          .getByRole('button', { name: '일기 저장하기' })
          .first()
          .waitFor();
        await page
          .getByText('체험 중 남긴 메모')
          .filter({ visible: true })
          .first()
          .waitFor();
      }
    } catch (error) {
      console.error(page.url(), await page.locator('body').innerText());
      throw error;
    }
    assert.deepEqual(mutations, []);
    await page.close();
  }
  console.log(
    'PASS guest draft cancellation, login failure, explicit handoff, existing diary preservation and no automatic write',
  );
} finally {
  await browser.close();
}

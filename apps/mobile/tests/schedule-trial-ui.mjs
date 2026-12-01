import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { Buffer } from 'node:buffer';
import { chromium } from 'playwright-core';

const site = process.env.MOBILE_URL ?? 'http://localhost:8298';
const artifacts = process.env.SAVE_GATE_SCREENSHOTS;
if (artifacts) await mkdir(artifacts, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
try {
  for (const width of [320, 1024]) {
    const page = await browser.newPage({ viewport: { width, height: 760 } });
    page.setDefaultTimeout(10000);
    const writes = [];
    const protectedBeforeAuth = [];
    let attempts = 0;
    let rejectedSaves = 0;
    let signedIn = false;
    const tokens = {
      accessToken: `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ iss: 'growtogether-api', sub: '1' })).toString('base64url')}.test`,
      refreshToken: 'trial-test-refresh',
      tokenType: 'Bearer',
      expiresIn: 900,
    };
    await page.route('**/api/**', (route) => {
      const req = route.request();
      const path = new URL(req.url()).pathname;
      if (path.endsWith('/auth/login')) {
        attempts++;
        if (attempts === 1)
          return route.fulfill({
            status: 401,
            json: { code: 'INVALID_CREDENTIALS' },
          });
        signedIn = true;
        return route.fulfill({ json: tokens });
      }
      if (path.endsWith('/auth/signup'))
        return route.fulfill({
          status: 201,
          json: { message: 'Signup Successful' },
        });
      if (!signedIn) protectedBeforeAuth.push(path);
      if (path.endsWith('/todos') && req.method() === 'POST') {
        if (width === 1024 && rejectedSaves === 0) {
          rejectedSaves++;
          return route.fulfill({
            status: 400,
            json: { code: 'INVALID_REQUEST' },
          });
        }
        writes.push(req.postDataJSON());
        return route.fulfill({ status: 201, json: { id: 1 } });
      }
      if (path.endsWith('/children/me') || path.endsWith('/diary/by-date'))
        return route.fulfill({ status: 404, json: {} });
      return route.fulfill({ json: [] });
    });
    const button = (name) => page.getByRole('button', { name, exact: true });
    await page.goto(site + '/welcome');
    await button('놀이 둘러보기').click();
    await page.waitForURL('**/activities');
    await page.getByRole('link', { name: '오늘', exact: true }).click();
    await page.waitForURL('**/explore');
    await button('일정 체험하기').click();
    await page.waitForURL('**/schedule-trial');
    await page.getByRole('radio', { name: /블록 쌓기/ }).click();
    await page.getByRole('radio', { name: '16:00', exact: true }).click();
    await page.getByText('16:00–16:15', { exact: true }).waitFor();
    assert.deepEqual(protectedBeforeAuth, []);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await button('내 일정에 저장').click();
    const gate = page.getByRole('dialog', {
      name: '이 일정을 내 캘린더에 저장할까요?',
    });
    await gate.getByText('16:00–16:15', { exact: true }).waitFor();
    if (artifacts)
      await page.screenshot({ path: `${artifacts}/save-gate-${width}.png` });
    await gate.getByRole('button', { name: '계속 체험하기' }).click();
    await gate.waitFor({ state: 'hidden' });
    await page.getByText('16:00–16:15', { exact: true }).waitFor();

    await button('내 일정에 저장').click();
    await button('로그인하고 이어서').click();
    await page.waitForURL(/\/login\?trial=true/);
    await button('이전 화면으로 돌아가기').click();
    await page.waitForURL('**/schedule-trial');
    await page.getByText('16:00–16:15', { exact: true }).waitFor();
    await button('내 일정에 저장').click();

    if (width === 1024) {
      await button('로그인하고 이어서').click();
      await page.waitForURL(/\/login\?trial=true/);
      await page.getByRole('link', { name: '회원가입', exact: true }).click();
      await page.waitForURL(/\/signup\?trial=true/);
      await page
        .getByRole('textbox', { name: '이름', exact: true })
        .fill('체험 보호자');
      await page
        .getByRole('textbox', { name: '이메일', exact: true })
        .fill('trial@example.test');
      await page
        .getByLabel('비밀번호', { exact: true })
        .fill('testPassword123!');
      await page
        .getByLabel('비밀번호 확인', { exact: true })
        .fill('testPassword123!');
      await page
        .getByRole('checkbox', { name: '[필수] 이용약관에 동의합니다' })
        .check();
      await page
        .getByRole('checkbox', {
          name: '[필수] 개인정보 수집·이용에 동의합니다',
        })
        .check();
      await button('가입하기').click();
      await page.waitForURL(
        (url) =>
          url.pathname === '/login' && url.searchParams.get('trial') === 'true',
      );
    } else {
      await button('로그인하고 이어서').click();
      await page.waitForURL(/\/login\?trial=true/);
    }

    await page
      .getByRole('textbox', { name: '이메일', exact: true })
      .fill('trial@example.test');
    await page.getByLabel('비밀번호', { exact: true }).fill('testPassword123!');
    await button('로그인').click();
    await page.getByText('이메일 또는 비밀번호를 확인해 주세요.').waitFor();
    assert.deepEqual(writes, []);
    await page.getByLabel('비밀번호', { exact: true }).fill('testPassword123!');
    await button('로그인').click();
    await page.waitForURL((url) => url.pathname === '/calendar');
    assert.equal(
      await page.getByLabel('계획명', { exact: true }).inputValue(),
      '블록 쌓기',
    );
    assert.equal(
      await page.getByLabel('계획 시간', { exact: true }).inputValue(),
      '16:00',
    );
    assert.equal(
      await page.getByLabel('계획 소요 시간', { exact: true }).inputValue(),
      '15',
    );
    assert.deepEqual(writes, []);
    if (width === 1024) {
      await button('추가하기').click();
      await page
        .getByText('입력 내용을 확인해 주세요.', { exact: true })
        .waitFor();
      assert.equal(
        await page.getByLabel('계획명', { exact: true }).inputValue(),
        '블록 쌓기',
      );
      assert.equal(rejectedSaves, 1);
    }
    await button('추가하기').click({ clickCount: 2 });
    await page
      .getByLabel('계획명', { exact: true })
      .waitFor({ state: 'hidden' });
    assert.equal(writes.length, 1);
    assert.equal(writes[0].planName, '블록 쌓기');
    assert.equal(writes[0].scheduledTime, '16:00:00');
    assert.equal(writes[0].durationMinutes, 15);
    const localDate = await page.evaluate(() => {
      const date = new Date();
      return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
        .map((part) => String(part).padStart(2, '0'))
        .join('-');
    });
    assert.equal(writes[0].scheduledDate, localDate);
    assert.deepEqual(protectedBeforeAuth, []);
    await page.close();
  }
  console.log(
    'PASS schedule trial, cancel, failed login, signup, explicit authenticated save, rejected save and duplicate prevention',
  );
} finally {
  await browser.close();
}

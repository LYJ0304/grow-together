import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { chromium } from 'playwright-core';

const site = process.env.MOBILE_URL ?? 'http://127.0.0.1:8296';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
const note = '함께 책을 읽었다.';

try {
  for (const scenario of ['retry', 'existing', 'unknown', 'conflict']) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    page.setDefaultTimeout(8000);
    let signedIn = false;
    let loginAttempts = 0;
    let diaryAttempts = 0;
    const todos = [];
    const diaryWrites = [];
    const unauthenticatedCalls = [];
    const tokens = {
      accessToken: `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ iss: 'growtogether-api', sub: '1' })).toString('base64url')}.test`,
      refreshToken: 'guest-save-refresh',
      tokenType: 'Bearer',
      expiresIn: 900,
    };
    await page.route('**/api/**', (route) => {
      const request = route.request();
      const path = new URL(request.url()).pathname;
      if (path.endsWith('/auth/login')) {
        if (++loginAttempts === 1)
          return route.fulfill({
            status: 401,
            json: { code: 'INVALID_CREDENTIALS' },
          });
        signedIn = true;
        return route.fulfill({ json: tokens });
      }
      if (path.endsWith('/todos/guest-preview')) {
        assert.equal(signedIn, false);
        assert.equal(request.headers().authorization, undefined);
        return route.fulfill({
          json: {
            date: request.postDataJSON().date,
            candidates: [
              {
                planName: '함께 그림책 보기',
                content: '그림을 가리켜요.',
                scheduledTime: '16:00:00',
                durationMinutes: 5,
              },
            ],
            unscheduled: [],
          },
        });
      }
      if (!signedIn) unauthenticatedCalls.push(path);
      if (path.endsWith('/todos/batch')) {
        assert.equal(signedIn, true);
        const { date, candidates } = request.postDataJSON();
        if (scenario === 'conflict')
          return route.fulfill({ status: 409, json: { code: 'CONFLICT' } });
        todos.push({
          ...candidates[0],
          scheduledDate: date,
          id: 1,
          completed: false,
        });
        if (scenario === 'unknown') return route.abort();
        return route.fulfill({ status: 201, json: todos });
      }
      if (path.endsWith('/todos')) {
        assert.equal(request.method(), 'GET');
        return route.fulfill({ json: todos });
      }
      if (path.endsWith('/diary') && request.method() === 'POST') {
        diaryAttempts += 1;
        if (scenario === 'existing')
          return route.fulfill({ status: 409, json: {} });
        if (scenario === 'retry' && diaryAttempts === 1)
          return route.fulfill({ status: 400, json: {} });
        diaryWrites.push(request.postDataJSON());
        return route.fulfill({ status: 201, json: { id: 1 } });
      }
      if (path.endsWith('/diary/by-date') && scenario === 'existing') {
        return route.fulfill({
          json: { id: 2, content: '기존 일기', todos: [], diaryFiles: [] },
        });
      }
      if (path.endsWith('/diary/by-date') || path.endsWith('/children/me')) {
        return route.fulfill({ status: 404, json: {} });
      }
      return route.fulfill({ json: [] });
    });
    const button = (name) => page.getByRole('button', { name, exact: true });
    await page.goto(site + '/guest-guide');
    await button('건너뛰기').click();
    await button('추천 보기').click();
    await page.getByRole('radio', { name: '16:00', exact: true }).click();
    await button('일정 추천 받기').click();
    await button('오늘 일정에 담기').click();
    await page.getByRole('textbox', { name: '한 줄 일기' }).fill(note);
    await button('작성 마치기').click();
    await page
      .getByRole('heading', { name: '오늘 만든 기록을 저장해요' })
      .waitFor();
    assert.equal(
      await page.getByText('저장할 기록', { exact: true }).count(),
      0,
    );
    assert.equal(await page.getByText('16:00 · 함께 그림책 보기').count(), 0);
    if (scenario === 'existing') {
      await page
        .getByRole('link', { name: '가입하고 저장하기', exact: true })
        .click();
      await page.waitForURL(/\/signup\?guestSave=true/);
      await page
        .getByRole('heading', { name: '가입하고 기록을 저장해요' })
        .waitFor();
      assert.equal(
        await page.getByText('저장할 기록', { exact: true }).count(),
        0,
      );
      assert.equal(
        await page
          .getByText(note, { exact: true })
          .filter({ visible: true })
          .count(),
        0,
      );
      await page.getByRole('link', { name: '로그인', exact: true }).click();
      await page.waitForURL(/\/login\?guestSave=true/);
    }

    const login = async () => {
      await page
        .getByLabel('이메일', { exact: true })
        .fill('guest@example.com');
      await page
        .getByLabel('비밀번호', { exact: true })
        .fill('testPassword123!');
      await button('로그인하고 저장하기').click();
    };
    await login();
    await page.getByText('이메일 또는 비밀번호를 확인해 주세요.').waitFor();
    assert.equal(todos.length, 0);
    assert.equal(diaryAttempts, 0);
    await login();

    if (scenario === 'conflict') {
      await page
        .getByText('일정 · 기존 일정이나 활동 시간 설정과 맞지 않아요')
        .waitFor();
      await page.getByText('일기 · 저장 완료').waitFor();
      assert.equal(todos.length, 0);
      assert.equal(diaryWrites[0].content, note);
      assert.deepEqual(unauthenticatedCalls, []);
      await page.close();
      continue;
    }
    if (scenario === 'existing') {
      await page.getByText('일정 · 저장 완료').waitFor();
      await page.getByText(/이 날짜에 이미 작성한 일기가 있어요/).waitFor();
      await page.getByText(note, { exact: true }).waitFor();
      assert.equal(diaryWrites.length, 0);
      assert.equal(diaryAttempts, 1);
    } else {
      await page
        .getByText(
          scenario === 'retry'
            ? '일정 · 저장 완료'
            : '일정 · 저장 여부 확인 필요',
        )
        .waitFor();
      await button('저장 다시 확인하기').click();
      await page.waitForURL('**/main');
      assert.equal(diaryWrites.length, 1);
      assert.equal(diaryWrites[0].content, note);
      assert.equal(diaryWrites[0].diaryDate, todos[0].scheduledDate);
    }
    assert.equal(todos.length, 1);
    assert.equal(todos[0].scheduledTime, '16:00:00');
    assert.deepEqual(unauthenticatedCalls, []);
    await page.close();
  }
  console.log(
    'PASS authenticated save, no guest writes, partial retry, existing diary and unknown todo deduplication',
  );
} finally {
  await browser.close();
}

import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const site = process.env.MOBILE_URL ?? 'http://127.0.0.1:8291';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/chromium',
  args: ['--no-sandbox'],
});

try {
  const page = await browser.newPage({
    viewport: { width: 320, height: 568 },
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(6000);
  const previews = [];
  const otherCalls = [];
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    if (new URL(request.url()).pathname !== '/api/v1/todos/guest-preview') {
      otherCalls.push(request.url());
      return route.abort();
    }
    assert.equal(request.method(), 'POST');
    assert.equal(request.headers().authorization, undefined);
    const body = request.postDataJSON();
    previews.push(body);
    if (previews.length === 1)
      return route.fulfill({
        status: 429,
        json: { code: 'TOO_MANY_REQUESTS' },
      });
    if (previews.length === 2)
      return route.fulfill({
        json: { date: body.date, candidates: [], unscheduled: [] },
      });
    return route.fulfill({
      json: {
        date: body.date,
        candidates: [
          {
            planName: '동물 소리 그림책',
            content: '함께 그림을 보며 부드럽게 동물 소리를 따라 해요.',
            scheduledTime: '16:05:00',
            durationMinutes: 5,
          },
        ],
        unscheduled: [],
      },
    });
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const heading = (name) => page.getByRole('heading', { name, exact: true });
  const radio = (name) => page.getByRole('radio', { name, exact: true });
  const skip = () => button('건너뛰기').click();

  await page.goto(site + '/welcome');
  await button('오늘 둘러보기').click();
  await heading('아이의 연령을 알려주세요').waitFor();
  await radio('24~35개월').click();
  await button('다음').click();
  await radio('집에서 할 놀이').click();
  await radio('5분').click();
  await button('추천 보기').click();
  await radio('16:00').click();
  assert.equal(previews.length, 0);

  await button('일정 추천 받기').click();
  await page
    .getByRole('alert')
    .getByText(/추천 요청이 많아요/)
    .waitFor();
  assert.equal(await radio('16:00').getAttribute('aria-checked'), 'true');
  await button('일정 추천 받기').click();
  await page.getByText(/이 시간에 배치할 활동을 찾지 못했어요/).waitFor();
  assert.equal(await button('오늘 일정에 담기').count(), 0);
  assert.deepEqual(previews[0], previews[1]);
  const { date, ...first } = previews[0];
  assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(first, {
    ageBand: 'MONTHS_24_35',
    situation: 'PLAY',
    window: { start: '16:00', end: '16:05' },
  });

  await button('이전 단계').click();
  assert.equal(await radio('5분').getAttribute('aria-checked'), 'true');
  await radio('10분').click();
  await radio('잠들기 전 차분한 시간').click();
  await button('추천 보기').click();
  const start = page.getByRole('textbox', { name: '시작 시간 직접 입력' });
  await start.fill('23:59');
  await button('일정 추천 받기').click();
  await page.getByText(/오늘 안에 끝나는 시작 시간/).waitFor();
  assert.equal(previews.length, 2);
  await start.fill('16:05');
  await button('일정 추천 받기').click();
  await heading('동물 소리 그림책').waitFor();
  await page.getByText('16:05 · 5분', { exact: true }).waitFor();
  assert.deepEqual(previews[2], {
    date,
    ageBand: 'MONTHS_24_35',
    situation: 'QUIET',
    window: { start: '16:05', end: '16:15' },
  });
  for (const width of [320, 390, 430, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    assert(await button('오늘 일정에 담기').isVisible());
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await page.setViewportSize({ width: 320, height: 568 });
  await page.getByRole('link', { name: '로그인', exact: true }).click();
  await page.waitForURL('**/login');
  await page.goBack();
  await heading('동물 소리 그림책').waitFor();

  await button('오늘 일정에 담기').click();
  const diary = page.getByRole('textbox', { name: '한 줄 일기' });
  await diary.fill('아이가 동물 소리를 따라 했다.');
  await button('이전 단계').click();
  await heading('동물 소리 그림책').waitFor();
  await button('오늘 일정에 담기').click();
  assert.equal(await diary.inputValue(), '아이가 동물 소리를 따라 했다.');
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await button('작성 마치기').click();
  await page.waitForURL(/\/login\?guestSave=true/);
  await heading('오늘 만든 기록을 저장해요').waitFor();
  assert.equal(await page.getByText('저장할 기록', { exact: true }).count(), 0);
  assert.equal(
    await page
      .getByText('아이가 동물 소리를 따라 했다.', { exact: true })
      .filter({ visible: true })
      .count(),
    0,
  );
  assert.equal(await button('저장하지 않고 둘러보기').count(), 0);
  await button('이전 화면으로 돌아가기').click();
  await heading('오늘을 한 줄로 남겨볼까요?').waitFor();
  assert.equal(await diary.inputValue(), '아이가 동물 소리를 따라 했다.');

  await page.goto(site + '/guest-guide');
  for (let i = 0; i < 4; i++) await skip();
  await page.waitForURL('**/explore');
  await heading('하루 예시').waitFor();
  await page.goto(site + '/guest-guide');
  await button('바로 오늘 보기').click();
  await page.waitForURL('**/explore');
  await page.goto(site + '/guest-guide');
  for (let i = 0; i < 3; i++) await skip();
  await diary.fill('일기만 적었어요.');
  await button('작성 마치기').click();
  await heading('오늘 만든 기록을 저장해요').waitFor();
  assert.equal(
    await page
      .getByText('일기만 적었어요.', { exact: true })
      .filter({ visible: true })
      .count(),
    0,
  );
  await page.reload();
  await heading('다시 만나 반가워요').waitFor();
  assert.equal(previews.length, 3);
  assert.deepEqual(otherCalls, []);
  console.log(
    'PASS guest preview inputs, retry, empty results, draft, skip and API isolation',
  );
} finally {
  await browser.close();
}

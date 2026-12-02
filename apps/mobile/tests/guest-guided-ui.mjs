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
  const calls = [];
  await page.route('**/api/**', (route) => {
    calls.push(route.request().url());
    return route.abort();
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const heading = (name) => page.getByRole('heading', { name, exact: true });
  const skip = () => button('건너뛰기').click();

  await page.goto(site + '/welcome');
  await button('오늘 둘러보기').click();
  await heading('아이의 연령을 알려주세요').waitFor();
  await page.getByRole('radio', { name: '24~35개월' }).click();
  await button('놀이 추천 보기').click();
  await heading('블록으로 작은 집 만들기').waitFor();
  await page.getByRole('link', { name: '로그인', exact: true }).click();
  await page.waitForURL('**/login');
  await page.goBack();
  await heading('블록으로 작은 집 만들기').waitFor();
  await button('오늘 일정에 담기').click();
  const diary = page.getByRole('textbox', { name: '한 줄 일기' });
  await diary.fill('아이가 지붕을 직접 만들었다.');
  await button('이전 단계').click();
  await heading('블록으로 작은 집 만들기').waitFor();
  await button('오늘 일정에 담기').click();
  assert.equal(await diary.inputValue(), '아이가 지붕을 직접 만들었다.');
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await button('오늘 화면 보기').click();
  await page.waitForURL('**/explore');
  await page.getByText('아이가 지붕을 직접 만들었다.').waitFor();
  await page.getByText('체험 일정', { exact: true }).waitFor();

  await page.goto(site + '/guest-guide');
  await skip();
  await heading('함께 그림책 보기').waitFor();
  await skip();
  await heading('오늘을 한 줄로 남겨볼까요?').waitFor();
  await skip();
  await page.waitForURL('**/explore');
  await heading('하루 예시').waitFor();
  assert.equal(await page.getByText('아이가 지붕을 직접 만들었다.').count(), 0);
  await page.goto(site + '/guest-guide');
  await button('바로 오늘 보기').click();
  await page.waitForURL('**/explore');
  assert.deepEqual(calls, []);
  console.log(
    'PASS guided entry, back, login return, drafts, skip and API isolation',
  );
} finally {
  await browser.close();
}

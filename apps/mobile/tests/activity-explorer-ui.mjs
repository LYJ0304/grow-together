import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const base = process.env.MOBILE_URL ?? 'http://localhost:8285';
const artifacts =
  process.env.ACTIVITY_SCREENSHOTS ?? '/tmp/gt-activity-screens';
await mkdir(artifacts, { recursive: true });
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox'],
});

try {
  for (const width of [320, 390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(9000);
    const calls = [];
    await page.route('**/api/**', (route) => {
      calls.push(route.request().url());
      return route.abort();
    });
    const button = (name) => page.getByRole('button', { name, exact: true });
    const detail = (name) => page.getByRole('heading', { name, exact: true });
    const cards = page.getByTestId('activity-card');
    const filter = page.getByRole('dialog', { name: '아이 연령 선택' });
    await page.goto(base + '/explore');
    assert.equal(
      await page.getByRole('link', { name: '오늘', exact: true }).count(),
      0,
    );
    await page
      .getByTestId('guest-activity-header')
      .getByRole('link', { name: '놀이 찾아보기', exact: true })
      .click();
    await page.waitForURL('**/activities');
    await detail('놀이 탐색').waitFor();
    assert.equal(await cards.count(), 13);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.screenshot({ path: `${artifacts}/explorer-${width}.png` });
    await button('아이 연령 선택').click();
    await filter.getByRole('radio', { name: '24~35개월' }).click();
    assert.equal(await cards.count(), 3);
    await button('생활 습관').click();
    await detail('조건에 맞는 놀이가 없어요').waitFor();
    await button('필터 초기화').click();
    assert.equal(await cards.count(), 3);
    assert.equal(await button('6분 이상').count(), 0);
    await button('소요 시간').click();
    await button('6분 이상').click();
    assert.equal(await button('소요 시간 · 6분 이상').count(), 1);
    assert.equal(await cards.count(), 1);
    await page.getByRole('link', { name: '로그인', exact: true }).click();
    await page.waitForURL('**/login');
    await button('이전 화면으로 돌아가기').click();
    await page.waitForURL('**/activities');
    await page
      .getByText('선택한 연령 · 24~35개월')
      .filter({ visible: true })
      .waitFor();
    assert.equal(await cards.count(), 1);
    await cards.first().click();
    await page.waitForURL('**/activities/block-house');
    await detail('블록으로 작은 집 만들기').waitFor();
    await detail('이렇게 놀아보세요').waitFor();
    assert((await page.getByTestId('activity-step').count()) >= 2);
    await detail('주의사항').waitFor();
    assert.equal(await button('오늘의 일정에 담기').count(), 0);
    await page.screenshot({
      path: `${artifacts}/detail-${width}.png`,
      fullPage: true,
    });
    await button('이전 화면으로 돌아가기').click();
    await page.waitForURL('**/activities');
    assert.equal(await cards.count(), 1);
    await page
      .getByRole('button', { name: '오늘로 돌아가기', exact: true })
      .click();
    await page.waitForURL('**/explore');
    await page
      .getByText('선택한 연령 · 24~35개월')
      .filter({ visible: true })
      .waitFor();
    await page.screenshot({ path: `${artifacts}/home-${width}.png` });
    await page.goto(base + '/activities/block-house');
    await detail('블록으로 작은 집 만들기').waitFor();
    await page.reload();
    await detail('블록으로 작은 집 만들기').waitFor();
    await page.goto(base + '/activities/does-not-exist');
    await detail('놀이를 찾을 수 없어요').waitFor();
    await page.getByRole('link', { name: '놀이 탐색으로 돌아가기' }).click();
    await page.waitForURL('**/activities');
    await page.goto(base + '/activities');
    await button('오늘로 돌아가기').click();
    await page.waitForURL('**/explore');
    assert.deepEqual(calls, []);
    await page.close();
  }
  console.log(
    'PASS age, category, duration, empty state, detail history, direct URLs and guest API isolation',
  );
} finally {
  await browser.close();
}

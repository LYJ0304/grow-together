import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const site = process.env.MOBILE_URL ?? 'http://localhost:8282';
const screenshots = process.env.GUEST_SCREENSHOTS ?? '/tmp/gt-guest-screens';
await mkdir(screenshots, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/chromium',
  args: ['--no-sandbox'],
});

try {
  for (const width of [320, 390, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: width < 400 ? 844 : 900 },
    });
    page.setDefaultTimeout(7000);
    const calls = [];
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('**/api/**', (route) => {
      calls.push(route.request().url());
      return route.abort();
    });

    await page.goto(site + '/welcome');
    await page.getByRole('button', { name: '놀이 둘러보기' }).click();
    await page.waitForURL('**/activities');
    await page.getByRole('link', { name: '오늘', exact: true }).click();
    await page.waitForURL('**/explore');
    await page.getByRole('heading', { name: /작은 놀이로 채우는/ }).waitFor();
    await page.getByRole('heading', { name: '함께 그림책 보기' }).waitFor();
    await page.getByText('연령을 아직 선택하지 않았어요.').waitFor();
    assert.equal(await page.getByRole('tablist').count(), 0);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.screenshot({ path: `${screenshots}/guest-${width}.png` });

    const change = page.getByRole('button', { name: '아이 연령 선택' });
    await change.click();
    const dialog = page.getByRole('dialog', { name: '아이 연령 선택' });
    await dialog.waitFor();
    assert.equal(await dialog.getByRole('radio').count(), 7);
    await dialog.getByRole('radio', { name: '24~35개월' }).click();
    await page
      .getByRole('heading', { name: '블록으로 작은 집 만들기' })
      .waitFor();
    await change.click();
    await dialog.getByRole('radio', { name: '0~5개월' }).click();
    await page.getByRole('heading', { name: '얼굴을 보며 인사하기' }).waitFor();
    await page.reload();
    await page.getByText('연령을 아직 선택하지 않았어요.').waitFor();

    await page.getByRole('link', { name: '로그인', exact: true }).click();
    await page.waitForURL('**/login');
    await page.goBack();
    await page.waitForURL('**/explore');
    assert.equal(
      await page.getByRole('link', { name: '회원가입', exact: true }).count(),
      0,
    );
    await page.getByRole('button', { name: '일정 체험하기' }).click();
    await page.waitForURL('**/schedule-trial');
    await page.getByRole('button', { name: '이전 화면으로 돌아가기' }).click();
    await page.waitForURL('**/explore');
    await page.getByRole('link', { name: '서비스 미리보기' }).click();
    await page.waitForURL('**/preview');
    await page.getByRole('button', { name: '이전 화면으로 돌아가기' }).click();
    await page.waitForURL('**/explore');

    await page.goto(site + '/main');
    await page.waitForURL('**/welcome');
    assert.deepEqual(calls, []);
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log(
    'PASS guest entry, age-specific examples, reload, auth links, trial and guest API isolation',
  );
} finally {
  await browser.close();
}

import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const base = process.env.MOBILE_URL ?? 'http://localhost:8291';
const artifacts = '/tmp/gt-welcome-type-screens';
await mkdir(artifacts, { recursive: true });
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
const page = await browser.newPage({ reducedMotion: 'reduce' });
page.setDefaultTimeout(12000);
const errors = [];
let apiCalls = 0;
page.on('pageerror', (error) => errors.push(error.message));
await page.route('**/api/**', (route) => {
  apiCalls++;
  return route.abort();
});
const button = (name) => page.getByRole('button', { name, exact: true });
const link = (name) => page.getByRole('link', { name, exact: true });
const heading = (name) => page.getByRole('heading', { name });
const back = () => button('이전 화면으로 돌아가기').click();

try {
  await page.setViewportSize({ width: 320, height: 520 });
  await page.goto(base + '/preview');
  await heading(/매일의 육아를/).waitFor();
  const reducedChapters = page.getByTestId(/^preview-scene-/);
  assert.equal(await reducedChapters.count(), 3);
  for (const [scene, title, example] of [
    ['schedule', '하루를 계획해요', '아침 그림책 읽기'],
    ['diary', '함께한 순간을 남겨요', '오늘의 일기'],
    ['chat', '궁금한 점을 물어봐요', /동물 소리를 따라 했어요/],
  ]) {
    const chapter = page.getByTestId(`preview-scene-${scene}`);
    assert.equal(
      await chapter.getByRole('heading', { name: title }).count(),
      1,
    );
    assert.equal(await chapter.getByText(example).count(), 1);
  }

  assert.deepEqual(
    await reducedChapters.evaluateAll((nodes) =>
      nodes.map((node) => getComputedStyle(node).opacity),
    ),
    ['1', '1', '1'],
  );

  await page.goto(base);
  await page.waitForURL('**/welcome');
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [430, 932],
    [768, 1024],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto(base + '/welcome');
    const headline = heading(/오늘은 아이와/);
    await headline.waitFor();
    const trial = button('놀이 둘러보기');
    const primary = await trial.boundingBox();
    assert.equal(
      await page.getByTestId('welcome-frame').locator('img').count(),
      1,
      'only the brand emblem is used',
    );
    const title = await headline.boundingBox();
    const brand = await page.getByTestId('welcome-wordmark').boundingBox();
    const login = await link('로그인').boundingBox();
    assert(primary.width >= 44 && primary.width <= 440 && primary.height >= 52);
    assert(
      primary.y + primary.height <= height,
      'primary CTA is visible without scrolling',
    );
    assert(brand.x < login.x && brand.y + brand.height < title.y);
    assert(
      Math.abs(primary.x - title.x) < 1 && primary.y > title.y + title.height,
    );
    assert(title.width <= 440, 'the copy stays in one narrow column');
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.equal(await page.getByRole('tablist').count(), 0);
    assert.equal(await button('서비스 미리보기 →').count(), 0);
    assert.equal(await page.getByText('오늘의 추천 활동').count(), 0);
    await page.screenshot({ path: `${artifacts}/welcome-${width}.png` });
    if (width === 390) {
      await link('로그인').focus();
      await page.keyboard.press('Tab');
      assert.equal(
        await trial.evaluate((el) => el === document.activeElement),
        true,
      );
      await page.keyboard.press('Tab');
      assert.equal(
        await link('이용약관 초안').evaluate(
          (el) => el === document.activeElement,
        ),
        true,
      );
    }
    await trial.click();
    await page.waitForURL('**/activities');
    await heading('놀이 탐색').waitFor();
    await page.getByTestId('activity-card').first().waitFor();
    assert.equal(await page.getByRole('tablist').count(), 0);
    await page.goBack();
    await page.waitForURL('**/welcome');
  }

  await page.goto(base + '/preview');
  await page.reload();
  await heading(/매일의 육아를/).waitFor();
  await back();
  await page.waitForURL('**/welcome');
  await link('이용약관 초안').click();
  await heading('이용약관').waitFor();
  await page.getByText(/검토용 초안 · review-1/).waitFor();
  await back();
  await page.waitForURL('**/welcome');
  await link('개인정보 처리방침 초안').click();
  await heading('개인정보 처리방침').waitFor();
  await back();
  assert.equal(await link('회원가입').count(), 0);
  await link('로그인').click();
  await page.waitForURL('**/login');
  await link('회원가입').focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/signup');
  await page.reload();
  await heading('함께 시작해요').waitFor();
  await back();
  await page.waitForURL('**/welcome');
  await link('로그인').focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/login');
  await page.reload();
  await heading('다시 만나 반가워요').waitFor();
  await back();
  await page.waitForURL('**/welcome');
  await page.goto(base + '/preview');
  await button('같이 키우기 시작하기').click();
  await page.waitForURL('**/signup');
  await page.goBack();
  await page.waitForURL('**/preview');
  await page.goForward();
  await page.waitForURL('**/signup');
  assert.equal(apiCalls, 0);
  assert.deepEqual(errors, []);
  console.log(
    'PASS 5 requested viewports, public reloads/history, CTAs, legal drafts and no protected API calls',
  );
} finally {
  await browser.close();
}

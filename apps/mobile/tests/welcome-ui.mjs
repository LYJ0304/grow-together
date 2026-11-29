import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const base = process.env.MOBILE_URL ?? 'http://localhost:8291';
const artifacts = '/tmp/gt-welcome-screens';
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

  const scrolling = await browser.newPage({
    viewport: { width: 320, height: 360 },
    reducedMotion: 'no-preference',
  });
  try {
    await scrolling.goto(base + '/preview');
    await scrolling.getByRole('heading', { name: /매일의 육아를/ }).waitFor();
    const chapters = scrolling.getByTestId(/^preview-scene-/);
    const startedInView = await chapters.evaluateAll((nodes) => {
      const viewport = document.querySelector('[data-testid="preview-scroll"]');
      const bounds = viewport.getBoundingClientRect();
      window.previewAnimated = new Set();
      for (const node of nodes) {
        new MutationObserver(() => {
          if (Number(getComputedStyle(node).opacity) < 0.99)
            window.previewAnimated.add(node.dataset.testid);
        }).observe(node, { attributes: true, attributeFilter: ['style'] });
      }
      return nodes
        .filter((node) => node.getBoundingClientRect().top < bounds.bottom)
        .map((node) => node.dataset.testid);
    });
    assert(startedInView.includes('preview-scene-schedule'));
    assert(!startedInView.includes('preview-scene-diary'));
    assert(!startedInView.includes('preview-scene-chat'));

    for (const id of ['preview-scene-diary', 'preview-scene-chat']) {
      const chapter = scrolling.getByTestId(id);
      await chapter.scrollIntoViewIfNeeded();
      await scrolling.waitForFunction(
        (key) => window.previewAnimated.has(key),
        id,
      );
      await scrolling.waitForFunction(
        (key) =>
          getComputedStyle(document.querySelector(`[data-testid="${key}"]`))
            .opacity === '1',
        id,
      );
    }
    assert(
      !(await scrolling.evaluate(() =>
        window.previewAnimated.has('preview-scene-schedule'),
      )),
    );
    await scrolling.evaluate(() => {
      window.previewAnimated.clear();
      document.querySelector('[data-testid="preview-scroll"]').scrollTop = 0;
    });
    await scrolling.getByTestId('preview-scene-chat').scrollIntoViewIfNeeded();
    await scrolling.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    assert.equal(
      await scrolling.evaluate(() => window.previewAnimated.size),
      0,
    );
    await scrolling
      .getByRole('button', { name: '같이 키우기 시작하기' })
      .click();
    await scrolling.waitForURL('**/signup');
  } finally {
    await scrolling.close();
  }

  await page.goto(base);
  await page.waitForURL('**/welcome');
  for (const width of [320, 375, 390, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: width <= 430 ? 680 : 900 });
    await page.goto(base + '/welcome');
    await heading(/아이와 함께 자라는/).waitFor();
    const primary = await button('시작하기').boundingBox();
    assert(primary.width >= 44 && primary.width <= 460 && primary.height >= 52);
    const brand = await page.getByTestId('welcome-wordmark').boundingBox();
    if (width >= 1024) assert(brand.x < primary.x);
    else assert(brand.y < primary.y);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.equal(await page.getByRole('tablist').count(), 0);
    if ([320, 390, 1440].includes(width))
      await page.screenshot({
        path: `${artifacts}/welcome-${width}.png`,
        fullPage: true,
      });
    await button('서비스 미리보기 →').click();
    await page.waitForURL('**/preview');
    await heading(/매일의 육아를/).waitFor();
    assert.equal(await page.getByRole('textbox').count(), 0);
    assert.equal(await page.getByRole('tablist').count(), 0);
    await button('같이 키우기 시작하기').scrollIntoViewIfNeeded();
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (width === 390)
      await page.screenshot({ path: `${artifacts}/preview-390.png` });
    await back();
    await page.waitForURL('**/welcome');
  }

  await page.goto(base + '/preview');
  await page.reload();
  await heading(/매일의 육아를/).waitFor();
  await back();
  await page.waitForURL('**/welcome');
  await button('이용약관 초안').click();
  await heading('이용약관').waitFor();
  await page.getByText(/검토용 초안 · review-1/).waitFor();
  await back();
  await page.waitForURL('**/welcome');
  await button('개인정보 처리방침 초안').click();
  await heading('개인정보 처리방침').waitFor();
  await back();
  await button('시작하기').click();
  await page.waitForURL('**/signup');
  await page.reload();
  await heading('함께 시작해요').waitFor();
  await back();
  await page.waitForURL('**/welcome');
  await button('로그인').focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/login');
  await page.reload();
  await heading('다시 만나 반가워요').waitFor();
  await back();
  await page.waitForURL('**/welcome');
  await button('서비스 미리보기 →').click();
  await button('같이 키우기 시작하기').click();
  await page.waitForURL('**/signup');
  await page.goBack();
  await page.waitForURL('**/preview');
  await page.goForward();
  await page.waitForURL('**/signup');
  assert.equal(apiCalls, 0);
  assert.deepEqual(errors, []);
  console.log(
    'PASS 7 responsive widths, public reloads/history, CTAs, legal drafts and no protected API calls',
  );
} finally {
  await browser.close();
}

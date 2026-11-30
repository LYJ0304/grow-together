import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, webkit } from 'playwright-core';

const engine = process.env.PREVIEW_BROWSER === 'webkit' ? 'webkit' : 'chromium';
const browser =
  engine === 'webkit'
    ? await webkit.launch()
    : await chromium.launch({
        executablePath: '/usr/bin/chromium',
        args: ['--no-sandbox'],
      });
const site = process.env.MOBILE_URL ?? 'http://localhost:8296';
const artifacts = '/tmp/gt-preview-story';
await mkdir(artifacts, { recursive: true });
const page = await browser.newPage({
  viewport: { width: 390, height: 700 },
  reducedMotion: 'no-preference',
});
const cases = [
  ['schedule', '하루를 계획해요', '아침 그림책 읽기'],
  ['diary', '함께한 순간을 남겨요', '오늘의 일기'],
  ['chat', '궁금한 점을 물어봐요', '다음에는 어떤 놀이를'],
];
const scroll = page.getByTestId('preview-scroll');
const schedule = page.getByTestId('preview-scene-schedule');
const opacity = (scene) =>
  scene.evaluate((node) => Number(getComputedStyle(node).opacity));
const expectInitial = async () => {
  await page.getByRole('heading', { name: /매일의 육아를/ }).waitFor();
  await page.waitForFunction(
    () => {
      const viewport = document.querySelector('[data-testid="preview-scroll"]');
      const firstScene = document.querySelector(
        '[data-testid="preview-scene-schedule"]',
      );
      return (
        firstScene.parentElement.getBoundingClientRect().top >=
        viewport.getBoundingClientRect().bottom - 1
      );
    },
    { timeout: 5000 },
  );
  assert.equal(
    await page.getByRole('heading', { name: '하루를 계획해요' }).count(),
    1,
  );
};
try {
  await page.goto(site + '/preview');
  await expectInitial();
  await page.waitForFunction(() => {
    const node = document.querySelector(
      '[data-testid="preview-scene-schedule"]',
    );
    return getComputedStyle(node).opacity === '0';
  });
  await page.screenshot({ path: `${artifacts}/${engine}-opening.png` });

  for (const [key, title, example] of cases) {
    const scene = page.getByTestId(`preview-scene-${key}`);
    assert.equal(await scene.getByRole('heading', { name: title }).count(), 1);
    assert.equal(await scene.getByText(example).count(), 1);
    const move = async (depth) =>
      scene.evaluate((node, depth) => {
        const viewport = document.querySelector(
          '[data-testid="preview-scroll"]',
        );
        const bounds = viewport.getBoundingClientRect();
        viewport.scrollTop +=
          node.parentElement.getBoundingClientRect().top -
          bounds.bottom +
          depth;
      }, depth);
    await move(32);
    await page.waitForFunction((key) => {
      const value = Number(
        getComputedStyle(
          document.querySelector(`[data-testid="preview-scene-${key}"]`),
        ).opacity,
      );
      return value > 0 && value < 0.5;
    }, key);
    const partial = await opacity(scene);
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    assert.equal(
      await opacity(scene),
      partial,
      'the motion stays at the current scroll position',
    );
    if (key === 'schedule')
      await page.screenshot({ path: `${artifacts}/${engine}-entering.png` });
    await move(96);
    await page.waitForFunction(
      ([key, partial]) => {
        const value = Number(
          getComputedStyle(
            document.querySelector(`[data-testid="preview-scene-${key}"]`),
          ).opacity,
        );
        return value > partial && value < 1;
      },
      [key, partial],
    );
    await move(156);
    await page.waitForFunction(
      (key) =>
        getComputedStyle(
          document.querySelector(`[data-testid="preview-scene-${key}"]`),
        ).opacity === '1',
      key,
    );
    if (key === 'schedule') {
      await move(300);
      await page.screenshot({ path: `${artifacts}/${engine}-complete.png` });
    }
  }
  await scroll.evaluate((node) => {
    node.scrollTop = 0;
  });
  assert.equal(
    await opacity(schedule),
    1,
    'completed scenes stay readable when scrolling back',
  );
  await page.getByRole('button', { name: '같이 키우기 시작하기' }).focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/signup');

  await page.goto(site + '/preview');
  await expectInitial();
  await scroll.evaluate((node) => {
    node.scrollTop = node.scrollHeight;
  });
  await page.waitForFunction(() =>
    [...document.querySelectorAll('[data-testid^="preview-scene-"]')].every(
      (node) => getComputedStyle(node).opacity === '1',
    ),
  );
  await page.getByRole('button', { name: '같이 키우기 시작하기' }).click();
  await page.waitForURL('**/signup');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(site + '/preview');
  await expectInitial();
  assert.equal(
    await opacity(schedule),
    1,
    'reduced motion displays all scenes statically',
  );
  await scroll.evaluate((node) => {
    node.scrollTop = node.scrollHeight;
  });
  await page.getByRole('button', { name: '같이 키우기 시작하기' }).click();
  await page.waitForURL('**/signup');
  console.log(
    `PASS ${engine}: title-only opening, scroll-linked scenes, settled content, reduced motion and signup`,
  );
} finally {
  await browser.close();
}

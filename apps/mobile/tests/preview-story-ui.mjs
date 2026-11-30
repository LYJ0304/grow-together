import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, webkit } from 'playwright-core';

const engine = process.env.PREVIEW_BROWSER === 'webkit' ? 'webkit' : 'chromium';
const browser =
  engine === 'webkit'
    ? await webkit.launch()
    : await chromium.launch({
        executablePath: process.env.CHROME_PATH ?? '/usr/bin/chromium',
        args: ['--no-sandbox'],
      });
const site = process.env.MOBILE_URL ?? 'http://localhost:8296';
const artifacts = '/tmp/gt-preview-finale';
await mkdir(artifacts, { recursive: true });

try {
  for (const width of [320, 390, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 568 : 780 },
    });
    page.setDefaultTimeout(8000);
    await page.addInitScript(() => {
      const samples = [];
      const capture = () => {
        const opening = document.querySelector(
          '[data-testid="preview-opening"]',
        );
        const heading = opening?.firstElementChild;
        if (!heading) return;
        samples.push({
          y: heading.getBoundingClientRect().top,
          opacity: Number(getComputedStyle(opening).opacity),
          offset: document.querySelector('[data-testid="preview-scroll"]')
            .scrollTop,
        });
      };
      const observer = new MutationObserver(capture);
      observer.observe(document, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'style'],
      });
      window.finishOpeningAudit = () => {
        capture();
        observer.disconnect();
        return samples;
      };
    });
    const scroll = page.getByTestId('preview-scroll');
    const signup = page.getByRole('button', { name: '같이 키우기 시작하기' });
    const snapshot = () =>
      page.evaluate(() => {
        const read = (testId) => {
          const node = document.querySelector(`[data-testid="${testId}"]`);
          if (!node) return [0, 'none'];
          const { opacity, transform } = getComputedStyle(node);
          return [Number(opacity), transform];
        };
        return Object.fromEntries(
          [
            ['opening', 'preview-opening'],
            ['signup', 'preview-signup'],
            ...['schedule', 'diary', 'chat'].map((scene) => [
              scene,
              `preview-scene-${scene}`,
            ]),
            ...[
              'schedule-title',
              'schedule-description',
              'schedule-morning',
              'schedule-afternoon',
              'diary-body',
              'chat-question',
              'chat-answer',
              'finale-title',
              'finale-description',
              'finale-action',
            ].map((part) => [part, `preview-part-${part}`]),
          ].map(([key, id]) => [key, read(id)]),
        );
      });
    const move = async (progress, visible, min, max = min) => {
      await page.waitForFunction(() => {
        const viewport = document.querySelector(
          '[data-testid="preview-scroll"]',
        );
        const stage = document.querySelector(
          '[data-testid="preview-opening"]',
        )?.parentElement;
        return (
          viewport &&
          stage &&
          viewport.scrollHeight > viewport.clientHeight &&
          Math.abs(
            stage.getBoundingClientRect().height - viewport.clientHeight,
          ) <= 1
        );
      });
      await scroll.evaluate((node, fraction) => {
        node.scrollTop = (node.scrollHeight - node.clientHeight) * fraction;
      }, progress);
      await page.waitForFunction(
        ([key, min, max]) => {
          const node = document.querySelector(`[data-testid="${key}"]`);
          const opacity = node ? Number(getComputedStyle(node).opacity) : 0;
          return opacity >= min && opacity <= max;
        },
        [visible, min, max],
      );
    };
    const capture = (name) =>
      page.screenshot({ path: `${artifacts}/${engine}-${width}-${name}.png` });

    await page.goto(site + '/preview');
    await page.getByTestId('preview-opening').waitFor();
    await page
      .getByTestId('preview-scene-schedule')
      .waitFor({ state: 'attached' });
    await page.waitForFunction(
      () =>
        document.querySelector('[data-testid="preview-scroll"]').scrollHeight >
        100,
    );
    const openingFrames = await page.evaluate(() =>
      window.finishOpeningAudit(),
    );
    assert(
      openingFrames.length >= 2,
      'sample the opening before and after layout',
    );
    assert(
      openingFrames.every(
        ({ y, opacity, offset }) =>
          Math.abs(y - openingFrames[0].y) <= 1 &&
          opacity === 1 &&
          offset === 0,
      ),
      `the opening stays in place before any scroll: ${JSON.stringify(openingFrames)}`,
    );
    const first = await snapshot();
    assert.equal(first.opening[0], 1);
    for (const scene of ['schedule', 'diary', 'chat', 'signup'])
      assert.equal(
        first[scene][0],
        0,
        `only the opening headline appears on entry (${scene})`,
      );
    assert.equal(
      await signup.count(),
      0,
      'the hidden CTA is outside the keyboard tab order',
    );
    await capture('opening');

    await page.mouse.move(width / 2, 250);
    await page.mouse.wheel(0, 140);
    await page.waitForFunction(
      () =>
        document.querySelector('[data-testid="preview-scroll"]').scrollTop > 0,
    );
    await page.mouse.wheel(0, -240);
    await page.waitForFunction(
      () =>
        document.querySelector('[data-testid="preview-scroll"]').scrollTop ===
        0,
    );

    await move(0.16, 'preview-part-schedule-title', 1);
    let current = await snapshot();
    assert.equal(current.opening[0], 0);
    assert.equal(current['schedule-morning'][0], 0);
    await move(0.237, 'preview-part-schedule-morning', 1);
    assert.equal((await snapshot())['schedule-afternoon'][0], 0);
    await move(0.29, 'preview-part-schedule-afternoon', 1);
    assert.equal((await snapshot()).diary[0], 0);
    await capture('schedule');

    await move(0.34, 'preview-scene-schedule', 0.2, 0.8);
    assert.equal((await snapshot()).diary[0], 0);
    await move(0.44, 'preview-scene-diary', 1);
    current = await snapshot();
    assert.equal(current.schedule[0], 0);
    assert.equal(current.chat[0], 0);
    await move(0.55, 'preview-part-diary-body', 1);
    await move(0.729, 'preview-part-chat-question', 1);
    assert.equal((await snapshot())['chat-answer'][0], 0);
    await move(0.76, 'preview-part-chat-answer', 0.1, 0.9);
    const partial = await snapshot();
    const pausedOffset = await scroll.evaluate((node) => node.scrollTop);
    await capture('chat-mid');
    await page.waitForTimeout(250);
    assert.equal(await scroll.evaluate((node) => node.scrollTop), pausedOffset);
    assert.deepEqual(
      await snapshot(),
      partial,
      'scroll pause holds the visual state',
    );
    await move(0.8, 'preview-part-chat-answer', 1);
    await capture('chat');
    const finaleHeading = page.getByRole('heading', {
      name: '오늘의 놀이가 내일의 추억이 돼요.',
    });
    await move(0.902, 'preview-part-finale-title', 1);
    current = await snapshot();
    assert.equal(current.chat[0], 0);
    assert.equal(current['finale-description'][0], 0);
    assert.equal(current['finale-action'][0], 0);
    await move(0.937, 'preview-part-finale-description', 1);
    assert.equal((await snapshot())['finale-action'][0], 0);
    await move(1, 'preview-part-finale-action', 1);
    await finaleHeading.waitFor();
    await signup.waitFor();
    await capture('finale');
    await move(0.937, 'preview-part-finale-action', 0);
    assert.equal((await snapshot())['finale-title'][0], 1);
    await move(0.76, 'preview-part-chat-answer', 0.1, 0.9);
    assert.deepEqual(
      await snapshot(),
      partial,
      'reverse reaches the same opacity and translation',
    );
    await move(0.55, 'preview-scene-diary', 1);
    assert.equal((await snapshot()).chat[0], 0);
    await move(0, 'preview-opening', 1);
    assert.deepEqual(
      await snapshot(),
      first,
      'the opening is restored after a fast reverse',
    );
    await move(0.76, 'preview-part-chat-answer', 0.1, 0.9);
    assert.deepEqual(
      await snapshot(),
      partial,
      'replaying a position is deterministic',
    );
    await scroll.focus();
    await page.keyboard.press('End');
    await signup.waitFor();
    await signup.focus();
    await page.keyboard.press('Enter');
    await page.waitForURL('**/signup');

    if (width === 390) {
      await page.goto(site + '/preview');
      await move(0.29, 'preview-part-schedule-afternoon', 1);
      await page.setViewportSize({ width: 430, height: 700 });
      await move(0.76, 'preview-part-chat-answer', 0.1, 0.9);
      await page.setViewportSize({ width: 430, height: 390 });
      await page.waitForFunction(() => {
        const chapter = document.querySelector(
          '[data-testid="preview-scene-chat"]',
        );
        return getComputedStyle(chapter).position !== 'absolute';
      });
      assert.equal(
        (await snapshot())['chat-answer'][0],
        1,
        'short viewports keep all text readable',
      );
      await page.setViewportSize({ width: 430, height: 700 });
      await move(0, 'preview-opening', 1);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.waitForFunction(() => {
        const answer = document.querySelector(
          '[data-testid="preview-part-chat-answer"]',
        );
        return Number(getComputedStyle(answer).opacity) === 1;
      });
      assert.equal((await snapshot()).schedule[0], 1);
      assert.equal((await snapshot()).chat[0], 1);
      await finaleHeading.waitFor();
      assert.equal((await snapshot())['finale-description'][0], 1);
      await signup.click();
      await page.waitForURL('**/signup');
    }
    await page.close();
  }
  console.log(
    `PASS ${engine}: still title-only entry, ordered reveal and closing scene, reversible scroll, resize, signup and reduced motion (320/390/1440px)`,
  );
} finally {
  await browser.close();
}

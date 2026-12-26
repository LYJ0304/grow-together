import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { authenticatedSessionFixture } from './auth-fixture.mjs';
const base = process.env.MOBILE_URL ?? 'http://localhost:8098';
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_EXECUTABLE_PATH ?? '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
try {
  for (const width of [320, 390, 430]) {
    const page = await browser.newPage({
      viewport: { width, height: 844 },
      reducedMotion: 'reduce',
      timezoneId: 'Asia/Seoul',
    });
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-11-23T12:00:00+09:00'));
    await page.addInitScript(authenticatedSessionFixture);
    let fail = false,
      populated = false,
      completed = false;
    let release, notifyWrite;
    let writeReady;
    const prepareWrite = () => {
      writeReady = new Promise((resolve) => {
        notifyWrite = resolve;
      });
    };
    let writes = 0;
    const schedule = () => ({
      id: 1,
      planName: '함께 그림책 읽기',
      content: '',
      scheduledDate: '2026-11-23',
      scheduledTime: '09:00:00',
      completed,
    });
    await page.route('**/api/v1/children/me', (r) =>
      r.fulfill({ json: { name: '하늘', birthday: '2025-01-01' } }),
    );
    await page.route('**/api/v1/schedules**', async (r) => {
      const path = new URL(r.request().url()).pathname;
      if (r.request().method() !== 'GET') {
        writes++;
        await new Promise((resolve) => {
          release = resolve;
          notifyWrite();
        });
        if (fail) return r.fulfill({ status: 500, json: {} });
        completed = !completed;
        return r.fulfill({ json: schedule() });
      }
      if (fail) return r.fulfill({ status: 500, json: {} });
      return r.fulfill({
        json: path.endsWith('/month') ? [] : populated ? [schedule()] : [],
      });
    });
    await page.route('**/api/v1/diar**', (r) => {
      if (fail) return r.fulfill({ status: 500, json: {} });
      return r.fulfill(
        new URL(r.request().url()).searchParams.has('month')
          ? { json: [] }
          : { status: 404, json: { code: 'NOT_FOUND' } },
      );
    });
    await page.goto(base + '/main');
    await page
      .getByText('아직 계획된 활동이 없어요', { exact: true })
      .waitFor();
    const summary = page.getByTestId('home-summary');
    assert.equal(await summary.getByRole('button').count(), 0);
    for (const name of [
      '전체 보기',
      '+ 활동 추가하기',
      '오늘의 순간 기록하기',
      '오늘의 기록 보기',
      '오늘 이야기 나누기',
      '오늘 활동 빠른 추가',
      '아이 정보 등록하기',
    ])
      assert.equal(
        await page.getByRole('button', { name, exact: true }).count(),
        0,
        name,
      );
    assert.equal(await page.getByText('하루 대화', { exact: true }).count(), 0);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    populated = true;
    await page.reload();
    const check = page.getByRole('checkbox', {
      name: '함께 그림책 읽기 완료',
      exact: true,
    });
    await check.waitFor();
    prepareWrite();
    await check.click();
    await writeReady;
    await page.waitForFunction(() =>
      document.querySelector('[role="checkbox"][aria-busy="true"]'),
    );
    assert.equal(writes, 1);
    assert.equal(
      await page.getByRole('progressbar').getAttribute('aria-valuenow'),
      '0',
    );
    release();
    await page.getByRole('button', { name: '나중에', exact: true }).click();
    assert.equal(
      await page.getByRole('progressbar').getAttribute('aria-valuenow'),
      '100',
    );
    fail = true;
    prepareWrite();
    await page
      .getByRole('checkbox', {
        name: '함께 그림책 읽기 완료 취소',
        exact: true,
      })
      .click();
    await writeReady;
    await page.waitForFunction(() =>
      document.querySelector('[role="checkbox"][aria-busy="true"]'),
    );
    release();
    await page
      .getByRole('alert')
      .filter({ hasText: '완료 상태를 저장하지 못했어요' })
      .waitFor();
    assert.equal(
      await page.getByRole('progressbar').getAttribute('aria-valuenow'),
      '100',
    );
    fail = false;
    populated = false;
    await page.getByRole('tab', { name: '캘린더', exact: true }).click();
    await page
      .getByText('이날의 일정이 아직 없어요', { exact: true })
      .waitFor();
    await page
      .getByText('이날의 기록이 아직 없어요', { exact: true })
      .waitFor();
    const empty = page.getByTestId('calendar-empty-state');
    assert.equal(await empty.count(), 2);
    const styles = await empty.evaluateAll((nodes) =>
      nodes.map((n) => {
        const s = getComputedStyle(n);
        return [s.padding, s.gap, s.backgroundColor, s.borderWidth];
      }),
    );
    assert.deepEqual(styles[0], styles[1]);
    const boxes = await empty.evaluateAll((nodes) =>
      nodes.map((n) => {
        const b = n.getBoundingClientRect();
        return { x: b.x, width: b.width };
      }),
    );
    assert.deepEqual(
      boxes[0],
      boxes[1],
      'empty sections share the same horizontal alignment',
    );
    await page.getByRole('button', { name: '일정', exact: true }).click();
    assert.equal(await empty.count(), 1);
    await page.getByRole('button', { name: '기록', exact: true }).click();
    assert.equal(await empty.count(), 1);
    await page.getByRole('button', { name: '전체', exact: true }).click();
    await page.getByRole('button', { name: '일정 추가', exact: true }).click();
    await page.getByRole('button', { name: '직접 추가', exact: true }).click();
    await page.getByText('계획 추가', { exact: true }).waitFor();
    await page.getByRole('button', { name: '취소', exact: true }).click();
    fail = true;
    await page.reload();
    await page.getByTestId('records-list')
      .getByRole('alert')
      .filter({ hasText: '일정을 불러오지 못했어요.' })
      .waitFor();
    assert.equal(
      await empty.count(),
      0,
      'failed reads must not render successful empty states',
    );
    fail = false;
    await page.getByRole('button', { name: '다시 시도', exact: true }).click();
    await page
      .getByText('이날의 일정이 아직 없어요', { exact: true })
      .waitFor();
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(errors, []);
    await page.close();
    console.log(
      `PASS ${width}px main read-only summary, completion pending/success/failure, calendar shared empties/filters/create/error/retry`,
    );
  }
} finally {
  await browser.close();
}

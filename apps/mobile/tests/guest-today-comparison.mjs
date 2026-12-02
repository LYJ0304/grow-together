import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { authenticatedSessionFixture } from './auth-fixture.mjs';

const base = process.env.MOBILE_URL ?? 'http://localhost:8289';
const output = process.env.HOME_COMPARISON ?? '/tmp/gt-today-comparison';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
const options = {
  viewport: { width: 390, height: 844 },
  timezoneId: 'Asia/Seoul',
  reducedMotion: 'reduce',
};
const date = '2026-12-02';
const time = new Date('2026-12-02T12:00:00+09:00');
try {
  const guest = await browser.newPage(options);
  const calls = [];
  await guest.clock.setFixedTime(time);
  await guest.route('**/api/**', (route) => {
    calls.push(route.request().url());
    return route.abort();
  });
  await guest.goto(base + '/welcome');
  await guest.getByRole('button', { name: '오늘 둘러보기' }).click();
  await guest.waitForURL('**/explore');
  const heading = (name) => guest.getByRole('heading', { name, exact: true });
  await heading('하루 예시').waitFor();
  const order = await guest.getByRole('heading').allTextContents();
  const sections = ['오늘의 활동', '오늘의 순간', '하루 대화'];
  assert.deepEqual(
    order.filter((item) => sections.includes(item)),
    sections,
  );
  assert.equal(await guest.getByRole('checkbox').count(), 0);
  const plan = guest.getByRole('button', { name: '일정 만들어보기' });
  assert((await plan.boundingBox()).y < 844);
  await guest.screenshot({ path: `${output}/guest-390.png` });
  await guest.getByRole('link', { name: '로그인하고 질문하기' }).click();
  await guest.waitForURL('**/login');
  await guest.getByRole('button', { name: '이전 화면으로 돌아가기' }).click();
  await guest.waitForURL('**/explore');
  assert.deepEqual(calls, []);

  const member = await browser.newPage(options);
  await member.clock.setFixedTime(time);
  await member.addInitScript(authenticatedSessionFixture);
  await member.route('**/api/**', (route) => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname.endsWith('/children/me'))
      return route.fulfill({ json: { name: '하늘', birthday: '2024-01-01' } });
    if (pathname.endsWith('/todos'))
      return route.fulfill({
        json: [
          {
            id: 1,
            planName: '함께 그림책 읽기',
            scheduledTime: '09:00:00',
            scheduledDate: date,
            completed: true,
          },
          {
            id: 2,
            planName: '동물 소리 따라 하기',
            scheduledTime: '14:00:00',
            scheduledDate: date,
            completed: false,
          },
        ],
      });
    if (pathname.endsWith('/diary/by-date'))
      return route.fulfill({
        json: {
          id: 1,
          diaryDate: date,
          content: '그림책을 읽다가 고양이 소리를 따라 했다.',
          todos: [],
          diaryFiles: [],
        },
      });
    return route.fulfill({ json: [] });
  });
  await member.goto(base + '/main');
  await member.getByText('하늘의 하루', { exact: false }).first().waitFor();
  await member.getByTestId('home-schedule-row').first().waitFor();
  await member.getByRole('button', { name: '오늘의 기록 보기' }).waitFor();
  await member.getByRole('heading', { name: '하루 대화' }).waitFor();
  assert.equal(
    await member.getByTestId('home-day-heading').textContent(),
    await guest.getByTestId('home-day-heading').textContent(),
  );
  await member.screenshot({ path: `${output}/member-390.png` });
  console.log(
    'PASS same dated home, guest section order, read-only samples and login return',
  );
} finally {
  await browser.close();
}

import { authenticatedSessionFixture } from './auth-fixture.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { test } from 'node:test';

for (const path of ['children', 'onboarding', 'calendar']) {
  test(
    path + ' validation keeps controls in place and dismisses on focus change',
    async () => {
      const browser = await chromium.launch({
        executablePath: process.env.CHROME_PATH ?? '/usr/bin/chromium',
        args: ['--no-sandbox'],
      });
      try {
        const page = await browser.newPage({
          viewport: { width: 390, height: 844 },
          reducedMotion: 'reduce',
        });
        await page.addInitScript(authenticatedSessionFixture);
        await page.route('**/api/v1/**', (r) => r.fulfill({ json: [] }));
        await page.route('**/api/v1/children/me', (r) =>
          r.fulfill(
            path === 'onboarding'
              ? { status: 404, json: { code: 'NOT_FOUND' } }
              : { json: { name: '하늘', birthday: '2024-02-29' } },
          ),
        );
        await page.goto(
          (process.env.MOBILE_URL ?? 'http://localhost:8102') + '/' + path,
        );
        const button = (name) =>
          page.getByRole('button', { name, exact: true });
        if (path === 'children') await button('수정').click();
        const plan = path === 'calendar';
        if (plan) {
          await button('일정 추가').click();
          await button('직접 추가').click();
        }
        const first = page.getByLabel(
          plan
            ? '계획명'
            : path === 'children'
              ? '아이 이름'
              : '아이 이름 또는 애칭',
          { exact: true },
        );
        const next = page.getByLabel(plan ? '계획 시간' : '생년월일', {
          exact: true,
        });
        await first.fill('');
        const warning = page
          .getByRole('alert')
          .filter({ hasText: plan ? '계획명을 입력' : '아이 이름을 입력' });
        const offset = async () =>
          (await (plan ? first : next).boundingBox()).y -
          (await (plan ? button('추가하기') : first).boundingBox()).y;
        const before = await offset();
        if (!plan) {
          const label = await page
            .getByText('생년월일 (필수)', { exact: true })
            .boundingBox();
          const input = await first.boundingBox();
          assert.equal(label.y - input.y - input.height, 28);
        }
        await button(
          plan ? '추가하기' : path === 'children' ? '저장' : '다음',
        ).click();
        await warning.waitFor();
        assert.equal(await offset(), before);
        assert(await first.evaluate((el) => el === document.activeElement));
        await next.focus();
        assert.equal(await warning.count(), 0);
        if (plan) {
          await first.fill('산책');
          await next.fill('24:60');
          await button('추가하기').click();
          await page
            .getByRole('alert')
            .filter({ hasText: '시간을 09:30처럼' })
            .waitFor();
          assert.equal(await offset(), before);
          await next.fill('23:59');
          const duration = page.getByLabel('계획 소요 시간', { exact: true });
          await duration.fill('30');
          await button('추가하기').click();
          await page
            .getByRole('alert')
            .filter({ hasText: '소요 시간은' })
            .waitFor();
          assert.equal(await offset(), before);
          await first.focus();
          assert.equal(
            await page
              .getByRole('alert')
              .filter({ hasText: '소요 시간은' })
              .count(),
            0,
          );
        }
      } finally {
        await browser.close();
      }
    },
  );
}

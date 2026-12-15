import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
const base = process.env.MOBILE_URL ?? 'http://localhost:8293';
await mkdir('/tmp/auth-form-polish', { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.setDefaultNavigationTimeout(120000);
try {
  // Both routes share the same compact, visually aligned back navigation.
  for (const path of ['/login', '/signup']) {
    for (const width of [320, 390, 430, 1024]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(base + path);
      const heading = page.getByRole('heading', {
        name:
          path === '/login'
            ? '아이와 함께한 하루를 계획하고 기록해요.'
            : '함께 시작해요',
        exact: true,
      });
      await heading.waitFor();
      const back = page.getByRole('button', { name: '이전 화면으로 돌아가기' });
      if (path === '/signup') {
        const target = await back.boundingBox();
        const title = await heading.boundingBox();
        const emblem = await page.getByTestId('auth-emblem').boundingBox();
        assert(target.width >= 44 && target.height >= 44);
        assert(emblem.y - (target.y + target.height) >= 12);
        assert(
          emblem.y - (target.y + target.height) <= 16,
          'back navigation should sit close to the page title',
        );
        // The 24px SVG chevron starts at x=8 inside its centered image.
        const visibleLeft = target.x + (target.width - 24) / 2 + 8;
        assert(
          Math.abs(visibleLeft - title.x) <= 2,
          'visible chevron should align with the form content',
        );
      } else {
        assert.equal(await back.count(), 0);
      }
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (width === 390) {
        const labels =
          path === '/signup'
            ? ['이름', '이메일', '비밀번호', '비밀번호 확인']
            : ['이메일', '비밀번호'];
        for (const [index, label] of labels.slice(1).entries()) {
          const row = await page
            .getByLabel(labels[index], { exact: true })
            .locator('..')
            .boundingBox();
          const next = await page
            .getByText(label, { exact: true })
            .boundingBox();
          assert.equal(next.y - row.y - row.height, 28);
          assert.equal(row.height, 54);
        }
      }
      if (path === '/signup') {
        const terms = page.getByRole('checkbox', {
          name: '[필수] 이용약관에 동의합니다',
        });
        const privacy = page.getByRole('checkbox', {
          name: '[필수] 개인정보 수집·이용에 동의합니다',
        });
        await terms.waitFor();
        const firstRow = await terms.locator('..').boundingBox();
        const secondRow = await privacy.locator('..').boundingBox();
        assert(
          Math.abs(secondRow.y - firstRow.y - firstRow.height) < 1,
          `consent rows should have no extra gap at ${width}px`,
        );
        for (const control of [
          terms,
          privacy,
          page.getByRole('button', { name: '이용약관 보기', exact: true }),
          page.getByRole('button', {
            name: '개인정보 수집·이용 동의 보기',
            exact: true,
          }),
          page.getByRole('button', {
            name: '개인정보 처리방침 보기',
            exact: true,
          }),
        ]) {
          const box = await control.boundingBox();
          assert(box.width >= 44 && box.height >= 44);
        }
      }
      await page.screenshot({
        path: `/tmp/auth-form-polish/back-${path.slice(1)}-${width}.png`,
      });
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + '/signup');
  await page.getByRole('button', { name: '가입하기', exact: true }).waitFor();
  const terms = page.getByRole('checkbox', {
    name: '[필수] 이용약관에 동의합니다',
  });
  const privacy = page.getByRole('checkbox', {
    name: '[필수] 개인정보 수집·이용에 동의합니다',
  });
  assert.equal(await terms.getAttribute('aria-checked'), 'false');
  assert.equal(await privacy.getAttribute('aria-checked'), 'false');
  await terms.focus();
  await terms.press('Space');
  await page.waitForFunction(
    () =>
      document
        .querySelector('[role=checkbox]')
        ?.getAttribute('aria-checked') === 'true',
  );
  await terms.uncheck();
  await page.getByLabel('이름', { exact: true }).fill('문서 열람 테스트');
  await page
    .getByRole('button', { name: '이용약관 보기', exact: true })
    .click();
  await page.getByRole('dialog', { name: '이용약관', exact: true }).waitFor();
  await page.getByRole('button', { name: '닫기', exact: true }).click();
  await page
    .getByRole('dialog', { name: '이용약관', exact: true })
    .waitFor({ state: 'hidden' });
  assert.equal(
    await page.getByLabel('이름', { exact: true }).inputValue(),
    '문서 열람 테스트',
  );
  assert.equal(await terms.getAttribute('aria-checked'), 'false');
  await page.getByLabel('이름', { exact: true }).fill('');

  if (process.env.AUTH_FORM_BASELINE)
    await page.screenshot({ path: '/tmp/auth-form-polish/before.png' });
  assert.equal(
    await page
      .locator('#name-error')
      .filter({ hasText: '이름을 입력해 주세요.' })
      .count(),
    0,
  );
  await page.getByRole('button', { name: '가입하기', exact: true }).click();
  await page
    .locator('#name-error')
    .filter({ hasText: '이름을 입력해 주세요.' })
    .waitFor();
  await page.waitForFunction(
    () => document.activeElement?.getAttribute('aria-label') === '이름',
  );
  await page
    .getByRole('heading', { name: '함께 시작해요', exact: true })
    .waitFor();
  await page.getByLabel('이름', { exact: true }).fill('보호자');
  await page.getByLabel('이름', { exact: true }).press('Enter');
  assert(
    await page
      .getByLabel('이메일', { exact: true })
      .evaluate((n) => document.activeElement === n),
  );
  await page.getByLabel('이메일', { exact: true }).fill('parent@example.com');
  await page.getByLabel('이메일', { exact: true }).press('Enter');
  await page.getByLabel('비밀번호', { exact: true }).fill('12345678');
  await page.getByLabel('비밀번호', { exact: true }).press('Enter');
  assert(
    await page
      .getByLabel('비밀번호 확인', { exact: true })
      .evaluate((n) => document.activeElement === n),
  );
  await page.getByLabel('비밀번호 확인', { exact: true }).fill('12345678');
  await page
    .getByRole('button', { name: '비밀번호 보기', exact: true })
    .click();
  assert.equal(
    await page.getByLabel('비밀번호', { exact: true }).evaluate((n) => n.type),
    'text',
  );
  assert.equal(
    await page
      .getByLabel('비밀번호 확인', { exact: true })
      .evaluate((n) => n.type),
    'password',
  );
  await page
    .getByRole('button', { name: '비밀번호 확인 보기', exact: true })
    .click();
  assert.equal(
    await page.getByLabel('비밀번호 확인', { exact: true }).inputValue(),
    '12345678',
  );
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [430, 932],
    [1024, 768],
    [390, 400],
  ]) {
    await page.setViewportSize({ width, height });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    for (const label of ['이름', '이메일', '비밀번호', '비밀번호 확인']) {
      const box = await page.getByLabel(label, { exact: true }).boundingBox();
      assert(box.width > 100);
    }
    const button = page.getByRole('button', { name: '가입하기', exact: true });
    await button.scrollIntoViewIfNeeded();
    const box = await button.boundingBox();
    assert(box.height >= 44 && box.x >= 0 && box.x + box.width <= width);
    await page.screenshot({
      path: `/tmp/auth-form-polish/after-${width}-${height}.png`,
    });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + '/signup');
  for (const [label, value] of [
    ['이름', '보호자'],
    ['이메일', 'parent@example.com'],
    ['비밀번호', '12345678'],
    ['비밀번호 확인', '12345678'],
  ])
    await page.getByLabel(label, { exact: true }).fill(value);
  await page.getByRole('button', { name: '가입하기', exact: true }).click();
  await page
    .locator('#signup-status')
    .filter({ hasText: '이용약관에 동의해 주세요.' })
    .waitFor();
  await page
    .locator('#signup-status')
    .filter({ hasText: '개인정보 수집·이용에 동의해 주세요.' })
    .waitFor();
  await terms.check();
  await privacy.check();
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  let requests = 0;
  await page.route('**/api/v1/auth/signup', async (route) => {
    requests++;
    const body = route.request().postDataJSON();
    assert.equal(body.password, '12345678');
    assert.equal(body.termsAccepted, true);
    assert.equal(body.privacyAccepted, true);
    assert.equal(body.termsVersion, 'review-1');
    assert.equal(body.privacyVersion, 'review-1');
    await gate;
    await route.fulfill({
      status: 409,
      json: { code: 'EMAIL_ALREADY_EXISTS' },
    });
  });
  await page.getByRole('button', { name: '가입하기', exact: true }).click();
  const pending = page.getByRole('button', { name: '처리 중…', exact: true });
  await pending.waitFor();
  assert(await pending.isDisabled());
  assert(!(await page.getByLabel('이름', { exact: true }).isEditable()));
  await page.getByLabel('비밀번호 확인', { exact: true }).press('Enter');
  release();
  await page
    .locator('#email-error')
    .filter({ hasText: '이미 가입된 이메일이에요.' })
    .and(page.locator('[aria-live="polite"]'))
    .waitFor();
  await page.waitForFunction(
    () => document.activeElement?.getAttribute('aria-label') === '이메일',
  );
  assert.equal(requests, 1);
  assert.equal(
    await page
      .getByLabel('이메일', { exact: true })
      .getAttribute('aria-invalid'),
    'true',
  );
  assert.equal(
    await page.getByLabel('비밀번호', { exact: true }).inputValue(),
    '12345678',
  );
  await page.getByLabel('비밀번호', { exact: true }).focus();
  assert.equal(await page.locator('#email-error').count(), 0);
  await page.getByRole('link', { name: '로그인', exact: true }).click();
  await page
    .getByRole('heading', {
      name: '아이와 함께한 하루를 계획하고 기록해요.',
      exact: true,
    })
    .waitFor();
  await page.goto(base + '/login?registered=true');
  const success = page
    .getByTestId('login-status-space')
    .locator('[aria-live="polite"]');
  await success.waitFor();
  assert.notEqual(await success.getAttribute('role'), 'alert');
  await page.screenshot({ path: '/tmp/auth-form-polish/login.png' });
  await page.goto(base + '/signup');
  await page
    .getByRole('heading', { name: '함께 시작해요', exact: true })
    .waitFor();
  await page.addStyleTag({
    content:
      'input, [dir="auto"] { font-size: 22px !important; line-height: 1.5 !important; }',
  });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page
    .getByRole('button', { name: '가입하기', exact: true })
    .scrollIntoViewIfNeeded();
  await page.screenshot({ path: '/tmp/auth-form-polish/large-text.png' });
  console.log('auth form UI passed');
} finally {
  await browser.close();
}

import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 360 },
    reducedMotion: 'reduce',
  });
  await page.goto(
    (process.env.MOBILE_URL ?? 'http://localhost:8100') + '/signup',
  );
  await page.getByLabel('이름', { exact: true }).fill('보호자');
  await page.getByLabel('이메일', { exact: true }).fill('parent@example.com');
  await page.getByLabel('비밀번호', { exact: true }).fill('password123');
  await page.getByLabel('비밀번호 확인', { exact: true }).fill('password123');
  await page.getByRole('button', { name: '가입하기', exact: true }).click();
  await page
    .locator('#signup-status')
    .filter({ hasText: '이용약관에 동의해 주세요.' })
    .waitFor();
  await page.waitForTimeout(100);
  const terms = await page
    .getByRole('checkbox', { name: '[필수] 이용약관에 동의합니다' })
    .boundingBox();
  const header = await page.getByTestId('app-header').boundingBox();
  assert(
    terms.y >= header.y + header.height &&
      terms.y < header.y + header.height + 80,
    'missing consent should scroll to the top of the usable viewport, including form offset',
  );
  await page.close();
  console.log(
    'PASS missing consent scroll target on a reduced-height viewport',
  );
} finally {
  await browser.close();
}

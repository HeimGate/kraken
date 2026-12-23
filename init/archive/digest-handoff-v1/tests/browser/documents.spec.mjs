import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('W-05/17/20: old Markdown URL opens readable UTF-8 Korean documentation and downloads original bytes', async ({ page }) => {
  await page.goto('/docs/PRODUCT_SPEC.md');
  await expect(page).toHaveURL(/\/docs\/PRODUCT_SPEC\.html$/);
  expect(await page.evaluate(() => document.characterSet)).toBe('UTF-8');
  await expect(page.getByRole('heading', { name: '제품 요구사항', exact: true })).toBeVisible();
  await expect(page.locator('.document-prose')).toContainText('개인 홈 인프라의 설치·설정·운영');
  await expect(page.locator('.document-table').first()).toContainText('구성 요소');
  expect(await page.locator('body').innerText()).not.toContain('\ufffd');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const waiting = page.waitForEvent('download');
  await page.getByRole('link', { name: '원문 내려받기', exact: true }).click();
  const stream = await (await waiting).createReadStream(); const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  expect(Buffer.concat(chunks)).toEqual(await readFile(new URL('../../public/docs/PRODUCT_SPEC.md', import.meta.url)));
});

test('W-05/17: requirement links open the Korean section without losing explorer selection or step', async ({ page, context }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '다음 단계', exact: true }).click();
  const waiting = context.waitForEvent('page');
  await page.getByRole('link', { name: 'R-41', exact: true }).click();
  const document = await waiting; await document.waitForLoadState();
  await expect(document).toHaveURL(/PRODUCT_SPEC\.html#R-41$/);
  await expect(document.locator('#R-41')).toContainText('영역별 공유 kuma-dp/Envoy');
  expect(await document.evaluate(() => document.characterSet)).toBe('UTF-8');
  const anchor = await document.locator('#R-41').boundingBox();
  const header = await document.locator('.document-header').boundingBox();
  expect(anchor.y).toBeGreaterThanOrEqual(header.height);
  await expect(page.getByTestId('current-step')).toHaveText('01 / 18');
  await expect(page.locator('.inspector .element-id')).toHaveText('svc-a-dp');
  await document.close();
});

test('W-17/20: diagram source links and Agent document index remain readable on both sizes', async ({ page }) => {
  await page.goto('/docs/DIAGRAMS.html#D-08');
  await expect(page.locator('#D-08')).toContainText('xDS');
  await page.getByRole('link', { name: '08-kuma-cp-dp.mmd', exact: true }).click();
  await expect(page).toHaveURL(/\/diagrams\/08-kuma-cp-dp\.html$/);
  await expect(page.locator('figcaption')).toHaveText('Mermaid 원본');
  await expect(page.locator('pre')).toContainText('하나의 서버');
  expect(await page.evaluate(() => document.characterSet)).toBe('UTF-8');
  await page.goto('/docs/index.html');
  await page.getByRole('link', { name: /제품 요구사항.*PRODUCT_SPEC.md/ }).click();
  await expect(page.getByRole('heading', { name: '제품 요구사항', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

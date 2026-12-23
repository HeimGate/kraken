import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Architecture Explorer', exact: true })).toBeVisible();
});

test('W-01/05/06/20: native fullscreen really expands the graph and preserves navigation state', async ({ page }, testInfo) => {
  await page.getByRole('button', { name: '다음 단계', exact: true }).click();
  if (testInfo.project.name === 'desktop') await page.getByRole('button', { name: '확대', exact: true }).click();
  await page.evaluate(() => window.scrollTo(0, 200));
  const scrollBefore = await page.evaluate(() => window.scrollY);
  const before = await page.locator('.graph-viewport').boundingBox();

  await page.getByRole('button', { name: '그래프 전체화면', exact: true }).click();
  await expect.poll(() => page.evaluate(() => document.fullscreenElement?.classList.contains('app-shell') ?? false)).toBe(true);
  await expect(page.locator('.app-shell')).toHaveClass(/graph-expanded/);
  await expect(page.locator('.topbar')).toBeHidden();
  await expect(page.locator('.sidebar')).toBeHidden();
  await expect(page.getByRole('button', { name: '전체화면 닫기', exact: true })).toBeEnabled();
  const enlarged = await page.locator('.graph-viewport').boundingBox();
  expect(enlarged.width).toBeGreaterThan(before.width + 20);
  expect(enlarged.y).toBeLessThan(150);
  if (testInfo.project.name === 'desktop') expect(enlarged.height).toBeGreaterThan(before.height + 50);
  await expect(page.getByTestId('current-step')).toHaveText('01 / 18');
  if (testInfo.project.name === 'desktop') await expect(page.getByText('110%', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: '전체화면 닫기', exact: true }).click();
  await expect.poll(() => page.evaluate(() => document.fullscreenElement === null)).toBe(true);
  await expect(page.locator('.app-shell')).not.toHaveClass(/graph-expanded/);
  await expect(page.locator('.topbar')).toBeVisible();
  await expect(page.locator('.inspector .element-id')).toHaveText('svc-a-dp');
  await expect(page.getByTestId('current-step')).toHaveText('01 / 18');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(scrollBefore);
  await expect(page.getByRole('button', { name: '그래프 전체화면', exact: true })).toBeFocused();

  // Browser-owned exits (including its own fullscreen UI) must also restore the app.
  await page.getByRole('button', { name: '그래프 전체화면', exact: true }).click();
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
  await page.evaluate(() => document.exitFullscreen());
  await expect(page.locator('.app-shell')).not.toHaveClass(/graph-expanded/);

  await page.getByRole('button', { name: '그래프 전체화면', exact: true }).click();
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect.poll(() => page.evaluate(() => document.fullscreenElement === null)).toBe(true);
  await expect(page.locator('.app-shell')).not.toHaveClass(/graph-expanded/);
});

test('W-01/05/06/20: denied or missing fullscreen API still fills the window and Escape restores the graph', async ({ page }) => {
  await page.getByRole('tab', { name: '네트워크', exact: true }).click();
  await page.getByRole('button', { name: '다음 단계', exact: true }).click();
  for (const mode of ['unsupported', 'denied']) {
    await page.evaluate(mode => {
      Object.defineProperty(Element.prototype, 'requestFullscreen', {
        configurable: true,
        value: mode === 'unsupported' ? undefined : () => Promise.reject(new DOMException('Denied in this frame', 'NotAllowedError')),
      });
    }, mode);
    await page.getByRole('button', { name: '그래프 전체화면', exact: true }).click();
    await expect(page.locator('.app-shell')).toHaveClass(/graph-expanded/);
    expect(await page.evaluate(() => document.fullscreenElement)).toBeNull();
    const root = await page.locator('.app-shell').boundingBox();
    const viewport = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
    expect(root.x).toBe(0); expect(root.y).toBe(0);
    expect(Math.abs(root.width - viewport.width)).toBeLessThan(1);
    expect(Math.abs(root.height - viewport.height)).toBeLessThan(1);
    await expect(page.getByRole('tab', { name: '네트워크', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByTestId('current-step')).toHaveText('01 / 18');
    await page.keyboard.press('Escape');
    await expect(page.locator('.app-shell')).not.toHaveClass(/graph-expanded/);
    await expect(page.locator('.inspector .element-id')).toHaveText('svc-a-dp');
    await expect(page.getByRole('tab', { name: '네트워크', exact: true })).toHaveAttribute('aria-selected', 'true');
    expect(await page.evaluate(() => document.body.style.overflow)).not.toBe('hidden');
  }

  // Scenario navigation must leave the expanded view rather than hide the destination.
  await page.getByRole('button', { name: '그래프 전체화면', exact: true }).click();
  await page.locator('.scenario-selector').click();
  await expect(page.getByRole('heading', { name: '직접 재생하며 이해하기' })).toBeVisible();
  await expect(page.locator('.app-shell')).not.toHaveClass(/graph-expanded/);
  await expect(page.locator('.topbar')).toBeVisible();
});

test('W-01/04/20: labeled machine list control actually collapses and expands all hosts', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'The desktop resource tree is replaced by the mobile graph list.');
  const count = await page.getByTestId('resource-count').innerText();
  await expect(page.locator('.sidebar .tree-host-heading[aria-expanded="true"]')).toHaveCount(3);
  await page.getByRole('button', { name: '머신 목록 모두 접기', exact: true }).click();
  await expect(page.locator('.sidebar .tree-host-heading[aria-expanded="false"]')).toHaveCount(3);
  await expect(page.locator('.sidebar .tree-children')).toHaveCount(0);
  await expect(page.getByTestId('resource-count')).toHaveText(count);
  await page.getByRole('button', { name: '머신 목록 모두 펼치기', exact: true }).click();
  await expect(page.locator('.sidebar .tree-host-heading[aria-expanded="true"]')).toHaveCount(3);

  await page.locator('.sidebar .tree-host-heading').filter({ hasText: '머신 B' }).click();
  await page.getByRole('button', { name: '머신 목록 모두 펼치기', exact: true }).click();
  await expect(page.locator('.sidebar .tree-host-heading[aria-expanded="true"]')).toHaveCount(3);
  await page.getByRole('textbox', { name: '구성 요소 검색' }).fill('kuma');
  await expect(page.locator('.tree-toggle')).toBeDisabled();
  await expect(page.locator('.tree-toggle')).toHaveAttribute('title', '검색 결과는 펼친 상태로 표시합니다');
});

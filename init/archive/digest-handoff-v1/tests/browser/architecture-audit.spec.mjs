import { test, expect } from '@playwright/test';

const downloadModel = async page => {
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const waiting = page.waitForEvent('download');
  await page.getByRole('button', { name: /^현재 모델 JSON/ }).click();
  const stream = await (await waiting).createReadStream(); const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  await page.getByRole('button', { name: '닫기', exact: true }).click();
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
};

test('audit W-01/02/05: host access is explained without invented default Agent/SSH deployment cards', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('resource-count')).toHaveText('38');
  await expect(page.locator('.graph-scene .zone-host')).toHaveCount(1);
  await expect(page.getByRole('button', { name: /Host OTel Agent|SSH [ABC] 선택/ })).toHaveCount(0);
  await page.locator('.machine-platform .machine-heading').click();
  await expect(page.locator('.inspector')).toContainText('초기 설치·복구 접속');
  await expect(page.locator('.inspector')).toContainText('별도 배포 자원으로 세지 않습니다');
  await expect(page.locator('.inspector')).toContainText('조건부 요구');
  await page.getByRole('button', { name: '구성 비교', exact: true }).click();
  await expect(page.getByLabel('호스트 수집 예시')).toHaveValue('none');
  await page.getByLabel('호스트 수집 예시').selectOption('example');
  await expect(page.getByTestId('resource-count')).toHaveText('41');
  await page.getByRole('button', { name: '아키텍처', exact: true }).click();
  if (!await page.getByRole('button', { name: '호스트 수집기 예시 C 선택', exact: true }).isVisible()) await page.locator('.machine-workloads .machine-heading').click();
  await page.getByRole('button', { name: '호스트 수집기 예시 C 선택', exact: true }).click();
  await expect(page.getByTestId('implementation-assumption')).toContainText('확정 설계와 구분');
  await expect(page.locator('.inspector')).toContainText('미확정');
  await page.getByRole('button', { name: '구성 비교', exact: true }).click();
  await page.getByLabel('호스트 수집 예시').selectOption('none');
  await expect(page.getByTestId('resource-count')).toHaveText('38');
});

test('audit W-16/18: direct Single Host selection exports desired placement separately from source volume', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Single Host', exact: true }).click();
  const model = await downloadModel(page);
  expect(model.components.find(c => c.id === 'app-postgres').hostId).toBe('machine-a');
  expect(model.persistence.find(p => p.componentId === 'app-postgres')).toMatchObject({ hostId: 'machine-b', desiredHostId: 'machine-a', migrationStatus: 'required' });
  expect(model.metadata.retainedDataHosts.some(h => h.id === 'machine-b')).toBe(true);
  await page.getByRole('button', { name: 'Tiered', exact: true }).click();
  const back = await downloadModel(page);
  expect(back.persistence.find(p => p.componentId === 'app-postgres').hostId).toBe('machine-b');
  expect(back.persistence.find(p => p.componentId === 'app-postgres').migrationStatus).toBeUndefined();
});

test('audit W-12/13: added DB appears in binding choices and CP stays a singleton', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '관리 기능 추가', exact: true }).click();
  await page.getByLabel('구성 요소 플러그인').selectOption('builtin/postgres');
  await page.getByRole('textbox', { name: '자원 ID', exact: true }).fill('business-second');
  await page.getByRole('button', { name: '모델에 추가', exact: true }).click();
  await page.getByRole('button', { name: '구성 비교', exact: true }).click();
  await page.getByLabel('svc-a DB Provider').selectOption('business-second');
  await expect(page.getByLabel('svc-b DB Provider')).toHaveValue('local-postgres');
  const model = await downloadModel(page);
  expect(model.bindings.find(b => b.serviceId === 'svc-a')).toMatchObject({ instanceId: 'business-second', compatible: true, supported: true });
  await page.getByRole('button', { name: '플러그인', exact: true }).click();
  await page.getByRole('button', { name: /Kuma CP.*builtin\/kuma/ }).click();
  await expect(page.getByRole('button', { name: '이 정의로 구성 요소 추가', exact: true })).toBeDisabled();
});

test('audit W-06: response arrow follows current event back along the existing connection', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'Small screens use the readable resource list, not desktop SVG routing');
  await page.goto('/');
  // DB response #11 returns from database-dp to the same svc-a-dp used for outbound requests.
  await page.locator('.timeline > button').nth(10).click();
  await expect(page.getByTestId('event-title')).toHaveText('database-dp → svc-a-dp');
  const path = page.locator('.graph-edge.edge-active');
  await expect(path).toHaveCount(1);
  const direction = await path.evaluate(el => {
    const start = el.getPointAtLength(0); const end = el.getPointAtLength(el.getTotalLength());
    return { start: start.x, end: end.x };
  });
  expect(direction.start).toBeLessThan(direction.end);
});

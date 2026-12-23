import { test, expect } from '@playwright/test';

const openExport = async page => page.getByRole('button', { name: 'Export', exact: true }).click();
const readDownload = async download => { const stream = await download.createReadStream(); const chunks = []; for await (const chunk of stream) chunks.push(chunk); return Buffer.concat(chunks).toString('utf8'); };
const exportSnapshot = async page => {
  await openExport(page); const waiting = page.waitForEvent('download');
  await page.getByRole('button', { name: /^Snapshot JSON/ }).click();
  const text = await readDownload(await waiting); await page.getByRole('button', { name: '닫기', exact: true }).click(); return JSON.parse(text);
};

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('close', () => expect(errors, 'No browser runtime error').toEqual([]));
  await page.goto('/'); await expect(page.getByRole('heading', { name: 'Architecture Explorer', exact: true })).toBeVisible();
});

test('W-01/02/03/04: roles, mode/Hybrid independence and stable resource counts', async ({ page }) => {
  await expect(page.getByTestId('host-count')).toHaveText('3');
  await expect(page.getByRole('button', { name: /A 머신 A ops Manager/ })).toBeVisible();
  const count = await page.getByTestId('resource-count').innerText();
  await page.getByRole('button', { name: 'Single Host', exact: true }).click();
  await expect(page.getByTestId('host-count')).toHaveText('1');
  await page.getByRole('switch', { name: 'Hybrid 외부 연동' }).click();
  await expect(page.getByRole('switch', { name: 'Hybrid 외부 연동' })).toBeChecked();
  await page.getByRole('button', { name: 'Tiered', exact: true }).click();
  await expect(page.getByRole('switch', { name: 'Hybrid 외부 연동' })).toBeChecked();
  await expect(page.getByTestId('resource-count')).toHaveText(count);
  if (!await page.getByRole('button', { name: '.database 영역 펼치기', exact: true }).isVisible()) await page.locator('.machine-platform .machine-heading').click();
  await page.getByRole('button', { name: '.database 영역 펼치기', exact: true }).click();
  await expect(page.getByTestId('resource-count')).toHaveText(count);
  await page.getByRole('button', { name: '.database 영역 접기', exact: true }).click();
  await expect(page.getByTestId('resource-count')).toHaveText(count);
});

test('W-05/06: selection and JSON persist across views; controls match current event', async ({ page }, testInfo) => {
  await page.getByRole('button', { name: 'svc-a-dp 선택', exact: true }).click();
  await page.getByRole('tab', { name: 'JSON', exact: true }).click();
  await expect(page.getByTestId('inspector-json')).toContainText('svc-a-dp.outbound.postgres');
  await page.getByRole('tab', { name: '네트워크', exact: true }).click();
  await expect(page.getByTestId('inspector-json')).toContainText('machine-c');
  await page.getByRole('tab', { name: '머신 배치', exact: true }).click();
  await page.getByRole('button', { name: '이벤트 JSON 보기' }).click();
  await page.getByRole('button', { name: '다음 단계', exact: true }).click();
  await expect(page.getByTestId('current-step')).toHaveText('01 / 18');
  await expect(page.getByTestId('event-json')).toContainText('S-02:0001');
  await expect(page.getByTestId('event-title')).toHaveText('사용자 브라우저 → Cloudflare');
  await page.getByRole('button', { name: '다음 단계', exact: true }).click();
  await expect(page.getByTestId('event-json')).toContainText('cloudflare-to-tunnel');
  await page.getByRole('button', { name: '이전 단계', exact: true }).click();
  await expect(page.getByTestId('event-json')).toContainText('S-02:0001');
  await page.getByRole('button', { name: '재생', exact: true }).click();
  await expect(page.getByRole('button', { name: '일시정지', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '일시정지', exact: true }).click();
  const paused = await page.getByTestId('current-step').innerText();
  await page.waitForTimeout(1700); await expect(page.getByTestId('current-step')).toHaveText(paused);
  await page.getByRole('button', { name: '초기화', exact: true }).click();
  await expect(page.getByTestId('current-step')).toHaveText('00 / 18');
  if (testInfo.project.name === 'desktop') {
    await page.getByRole('button', { name: '확대', exact: true }).click();
    await expect(page.getByText('110%', { exact: true })).toBeVisible();
    await expect.poll(async () => page.getByRole('button', { name: 'edge-dp-to-svc-a-dp 연결 선택', exact: true }).evaluate(el => {
      const path = el.parentElement.querySelector('.graph-edge');
      const end = path.getPointAtLength(path.getTotalLength());
      const screen = new DOMPoint(end.x, end.y).matrixTransform(path.getScreenCTM());
      const target = document.querySelector('.graph-scene [data-anchor="svc-a-dp"]').getBoundingClientRect();
      return Math.hypot(screen.x - target.left, screen.y - (target.y + target.height / 2));
    })).toBeLessThan(2);
  }
});

test('W-08: disconnect actual route in UI then simulation stops at missing connection', async ({ page }) => {
  await page.getByRole('tab', { name: '요청 경로', exact: true }).click();
  await page.getByRole('button', { name: 'edge-dp-to-svc-a-dp', exact: true }).click();
  await page.getByRole('button', { name: '이 연결 끊고 실패 확인' }).click();
  await page.getByRole('button', { name: '이벤트 JSON 보기' }).click();
  await page.locator('.timeline > button').last().click();
  await expect(page.getByTestId('event-json')).toContainText('connection-missing');
  await expect(page.getByTestId('event-json')).toContainText('"result": "failed"');
  await expect(page.locator('.edge-active')).toHaveCount(0);
  await expect(page.getByTestId('event-message')).toContainText('edge-dp-to-svc-a-dp');
});

test('W-09/10/18: schema form adds resource/Companion, management off preserves original in downloaded model', async ({ page }, testInfo) => {
  const before = Number(await page.getByTestId('resource-count').innerText());
  await page.getByRole('button', { name: testInfo.project.name === 'mobile' ? '관리 기능 추가' : '구성 요소 추가', exact: true }).click();
  await expect(page.getByRole('textbox', { name: '영구 저장 용량' })).toHaveValue('10GiB');
  await page.getByRole('textbox', { name: '자원 ID', exact: true }).fill('redis-browser');
  await page.getByRole('button', { name: '모델에 추가', exact: true }).click();
  await expect(page.getByTestId('resource-count')).toHaveText(String(before + 1));
  await expect(page.locator('.inspector h2')).toContainText('redis-browser');
  await page.getByRole('button', { name: /^동적 관리 목록/ }).click();
  const item = page.locator('.management-menu-item').filter({ hasText: 'redis-browser' });
  await expect(item).toContainText('companion');
  await item.click();
  const managementSwitch = page.getByRole('switch', { name: /redis-browser 관리 기능/ });
  await expect(managementSwitch).toBeChecked(); await managementSwitch.click();
  await expect(managementSwitch).not.toBeChecked();
  await openExport(page); const waiting = page.waitForEvent('download');
  await page.getByRole('button', { name: /^현재 모델 JSON/ }).click();
  const model = JSON.parse(await readDownload(await waiting));
  expect(model.components.some(c => c.id === 'redis-browser')).toBe(true);
  expect(model.components.some(c => c.id === 'admin-redisinsight')).toBe(true);
  expect(model.management.some(m => m.targetId === 'redis-browser')).toBe(false);
});

test('W-12: per-service Provider Diff and incompatible binding error are visible', async ({ page }) => {
  await page.getByRole('button', { name: '구성 비교', exact: true }).click();
  await page.getByLabel('svc-a DB Provider').selectOption('external-postgres');
  await expect(page.getByRole('switch', { name: 'Hybrid 외부 연동' })).toBeChecked();
  await expect(page.getByLabel('svc-b DB Provider')).toHaveValue('local-postgres');
  await expect(page.locator('.diff-table')).toContainText('Binding 변경');
  await expect(page.locator('.diff-table')).toContainText('이관 필요');
  await expect(page.getByLabel('기본 파일 저장소 Provider')).toHaveValue('local');
  await expect(page.getByLabel('외부 Web Runtime')).toHaveValue('none');
  await page.getByLabel('기본 파일 저장소 Provider').selectOption('external');
  await expect(page.getByLabel('svc-b DB Provider')).toHaveValue('local-postgres');
  await page.getByLabel('외부 Web Runtime').selectOption('external');
  await expect(page.getByLabel('svc-a DB Provider')).toHaveValue('external-postgres');
  await page.getByRole('switch', { name: 'Hybrid 외부 연동' }).click();
  await expect(page.getByLabel('기본 파일 저장소 Provider')).toHaveValue('local');
  await expect(page.getByLabel('외부 Web Runtime')).toHaveValue('none');
  await page.getByLabel('svc-a DB Provider').selectOption('redis');
  await expect(page.locator('.binding-panel .error-text')).toContainText('프로토콜·기능 불일치');
});

test('W-13: Descriptor registration changes schema form and remains descriptor-only', async ({ page }) => {
  await page.getByRole('button', { name: '플러그인', exact: true }).click();
  await page.getByRole('button', { name: 'AcmeDB 예제 불러오기', exact: true }).click();
  await page.getByRole('button', { name: 'Descriptor 등록', exact: true }).click();
  await page.getByRole('button', { name: /AcmeDB Example.*example\/acme-selfhosted/ }).click();
  await expect(page.locator('.plugin-detail')).toContainText('descriptor-only');
  await expect(page.locator('.plugin-detail')).toContainText('목표 능력 · 실행 미지원');
  await page.getByRole('button', { name: '이 정의로 구성 요소 추가', exact: true }).click();
  await expect(page.getByRole('textbox', { name: '데이터 용량' })).toBeVisible();
  await page.getByRole('textbox', { name: '데이터 용량' }).fill('20GiB');
  await page.getByRole('textbox', { name: '자원 ID', exact: true }).fill('acme-browser');
  await page.getByRole('button', { name: '모델에 추가', exact: true }).click();
  await expect(page.locator('.inspector')).toContainText('unsupported');
});

test('W-07/18/19: real Snapshot download/file Import and share URL restore mode/view/selection/scenario/step', async ({ page, context }) => {
  await page.getByRole('button', { name: 'Single Host', exact: true }).click();
  await page.getByRole('switch', { name: 'Hybrid 외부 연동' }).click();
  await page.getByRole('tab', { name: '네트워크', exact: true }).click();
  await page.getByRole('button', { name: '다음 단계', exact: true }).click();
  const snapshot = await exportSnapshot(page);
  expect(snapshot.configuration.topology).toBe('single-host'); expect(snapshot.step).toBe(1); expect(snapshot.view).toBe('networks');
  await page.getByRole('button', { name: '공유', exact: true }).click();
  const link = await page.getByRole('textbox', { name: '공유 링크' }).inputValue();
  const restored = await context.newPage(); await restored.goto(link);
  await expect(restored.getByRole('button', { name: 'Single Host', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(restored.getByRole('switch', { name: 'Hybrid 외부 연동' })).toBeChecked();
  await expect(restored.getByRole('tab', { name: '네트워크', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(restored.getByTestId('current-step')).toHaveText(`01 / ${String(snapshot.events.length).padStart(2, '0')}`); await restored.close();
  await page.getByRole('button', { name: '닫기', exact: true }).click();
  await page.getByRole('button', { name: 'Tiered', exact: true }).click();
  await page.getByLabel('Snapshot 파일 Import').setInputFiles({ name: 'restore.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(snapshot)) });
  await expect(page.getByTestId('host-count')).toHaveText('1');
  await expect(page.getByTestId('current-step')).toHaveText(`01 / ${String(snapshot.events.length).padStart(2, '0')}`);
  const replayed = await exportSnapshot(page); expect(replayed).toEqual(snapshot);
});

test('W-17/20/21: JSON endpoints, keyboard, reduced motion and readable mobile have no external traffic', async ({ page, request }, testInfo) => {
  const manifest = await (await request.get('/agent/manifest.json')).json();
  for (const url of [manifest.architecture, manifest.scenarioIndex, manifest.limitations, ...Object.values(manifest.schemas)]) expect((await request.get(url)).status()).toBe(200);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('body').click({ position: { x: 1, y: 1 } });
  await page.keyboard.press('ArrowRight'); await expect(page.getByTestId('current-step')).toHaveText('01 / 18');
  await page.keyboard.press('ArrowLeft'); await expect(page.getByTestId('current-step')).toHaveText('00 / 18');
  const outgoing = []; page.on('request', req => { if (!req.url().startsWith('http://127.0.0.1:5186') && !req.url().startsWith('data:')) outgoing.push(req.url()); });
  await page.getByRole('button', { name: '다음 단계', exact: true }).click();
  expect(outgoing).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  if (testInfo.project.name === 'mobile') {
    await expect(page.locator('.mobile-graph-hint')).toBeVisible();
    await expect(page.locator('.graph-scene')).toHaveCSS('flex-direction', 'column');
  }
  await page.screenshot({ path: `test-results/${testInfo.project.name}-verified.png`, fullPage: true });
});

test('S-01 through S-08 are selectable and show real event transitions', async ({ page }, testInfo) => {
  for (const id of ['S-01', 'S-02', 'S-03', 'S-04', 'S-05', 'S-06', 'S-07', 'S-08']) {
    await page.getByRole('button', { name: '시나리오', exact: true }).click();
    await page.locator('.scenario-card').filter({ has: page.locator('.scenario-id', { hasText: id }) }).click();
    if (id === 'S-01') await page.getByLabel('대상 토폴로지').selectOption('single-host');
    if (id === 'S-03') await page.getByLabel('관리 시나리오 플러그인').selectOption('builtin/vault');
    if (id === 'S-08') await page.getByLabel('DB 이관 대상').selectOption('machine-c');
    await page.getByRole('button', { name: '이 시나리오 열기', exact: true }).click();
    await page.getByRole('button', { name: '이벤트 JSON 보기' }).click();
    if (id === 'S-07') {
      await page.getByRole('button', { name: '다음 단계', exact: true }).click();
      await page.getByRole('button', { name: '다음 단계', exact: true }).click();
      await expect(page.locator('.control-impact')).toContainText('제어 API · 중단');
      await expect(page.locator('.control-impact')).toContainText('기존 서비스 요청 · 유지');
    }
    await page.locator('.timeline > button').last().click();
    await expect(page.getByTestId('event-json')).toContainText(`"scenarioId": "${id}"`);
    await page.getByRole('button', { name: '이벤트 JSON 보기' }).click();
    await page.getByRole('button', { name: '초기화', exact: true }).click();
  }
});

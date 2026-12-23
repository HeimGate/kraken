import { SCENARIOS } from './catalog.ts';
import { addResource, diffModels, planConfigurationChange } from './configuration.ts';
import { bindingOptions, cloneConfiguration, componentForEndpoint, resolveConfiguration } from './model.ts';
import type { Configuration, Connection, Model, Purpose, SimEvent, SimulationState } from './types.ts';

type EventInput = Partial<SimEvent> & { title: string; message: string; kind: string };

export function checkConnection(model: Model, connectionId: string): { code: string; precondition: string; resourceIds: string[]; nextAction: string } | null {
  const c = model.connections.find(c => c.id === connectionId);
  if (!c) return { code: 'connection-missing', precondition: connectionId, resourceIds: [], nextAction: '설정에서 끊은 연결을 복원하세요.' };
  const source = model.endpoints.find(e => e.id === c.sourceEndpointId);
  const target = model.endpoints.find(e => e.id === c.targetEndpointId);
  if (!source || !target) return { code: 'endpoint-missing', precondition: 'endpoint-exists', resourceIds: [], nextAction: '모델 endpoint 참조를 확인하세요.' };
  const resourceIds = [...new Set([source.componentId, target.componentId])];
  if (resourceIds.some(id => !model.components.some(x => x.id === id))) return { code: 'endpoint-owner-missing', precondition: 'endpoint-owner-exists', resourceIds, nextAction: '모델 endpoint의 실행 자원 참조를 확인하세요.' };
  if (resourceIds.some(id => model.components.find(x => x.id === id)?.implementationStatus === 'descriptor-only')) return { code: 'provider-unsupported', precondition: 'provider-executable-model', resourceIds, nextAction: '선언 전용 플러그인은 실행 어댑터가 없어 성공 경로로 재생할 수 없습니다.' };
  if (source.protocol !== c.protocol || target.protocol !== c.protocol) return { code: 'protocol-incompatible', precondition: `${source.protocol} → ${c.protocol} → ${target.protocol}`, resourceIds, nextAction: '요청 프로토콜과 대상 Provider 프로토콜을 맞추세요.' };
  if (c.networkId) for (const id of resourceIds) if (!model.components.find(x => x.id === id)?.networkIds.includes(c.networkId)) return { code: 'network-membership-missing', precondition: `${id} ∈ ${c.networkId}`, resourceIds, nextAction: '해당 Overlay 멤버십을 복원하거나 지원되는 명시적 경로를 선택하세요.' };
  if (!['backup', 'control'].includes(c.purpose)) for (const id of resourceIds) {
    const data = model.persistence.find(p => p.componentId === id);
    if (data?.migrationStatus === 'required') return { code: 'data-migration-required', precondition: `${id}: source=${data.hostId}, desired=${data.desiredHostId}`, resourceIds, nextAction: '원본 데이터 이관이 필요한 계획입니다. 이관 전의 새 배치에서 요청 성공을 가정하지 않습니다. 기존 배치 예시로 돌아가거나 이관 시나리오를 확인하세요.' };
  }
  return null;
}

export function runScenario(config: Configuration, scenarioId: string, parameters: Record<string, unknown> = {}): SimEvent[] {
  const scenario = SCENARIOS.find(s => s.id === scenarioId);
  if (!scenario) throw new Error(`알 수 없는 시나리오: ${scenarioId}`);
  const params = { ...scenario.defaultParameters, ...parameters };
  let model = resolveConfiguration(config);
  const events: SimEvent[] = [];
  const emit = (input: EventInput) => {
    const sequence = events.length + 1;
    const { kind, title, message, ...details } = input;
    const event: SimEvent = {
      schemaVersion: '1.0', id: `${scenarioId}:${String(sequence).padStart(4, '0')}`, scenarioId, sequence,
      virtualTimeMs: sequence * 400, kind, correlationId: `example-${scenarioId.toLowerCase()}-1`,
      sourceEndpointId: null, targetEndpointId: null, connectionId: null, resourceIds: [], purpose: 'control',
      result: 'simulated-success', messageKey: kind, messageArgs: {}, title, message,
      requirementRefs: [...scenario.requirementRefs], assumptionRefs: [...scenario.assumptions], simulationOnly: true,
      direction: 'none', patch: {}, ...details,
    };
    events.push(event);
    if (event.patch.configuration) model = resolveConfiguration(event.patch.configuration as Configuration);
    return event;
  };
  const fail = (title: string, code: string, precondition: string, resourceIds: string[], nextAction: string, purpose: Purpose = 'control') => emit({ kind: 'precondition.failed', title, message: `${precondition} 조건을 충족하지 못했습니다. ${nextAction}`, result: 'failed', purpose, resourceIds, error: { code, precondition, resourceIds, nextAction }, patch: ['application-request', 'database'].includes(purpose) ? { requestAvailable: false } : {} });
  const executeRoute = (id: string, reverse = false): boolean => {
    const route = model.routes.find(r => r.id === id);
    if (!route || !route.connectionIds.length) { fail('경로가 없습니다', 'route-missing', id, [], '현재 설정에서 지원하는 경로를 선택하세요.'); return false; }
    const ids = reverse ? [...route.connectionIds].reverse() : route.connectionIds;
    for (const connectionId of ids) {
      const error = checkConnection(model, connectionId);
      if (error) {
        const c = model.connections.find(c => c.id === connectionId);
        emit({ kind: 'precondition.failed', title: '연결 전제조건에서 중단', message: `${connectionId}: ${error.precondition}. ${error.nextAction}`, result: 'failed', error, connectionId,
          sourceEndpointId: c?.sourceEndpointId ?? null, targetEndpointId: c?.targetEndpointId ?? null, resourceIds: error.resourceIds, purpose: c?.purpose ?? 'control', patch: ['public-request', 'database-request'].includes(id) ? { requestAvailable: false } : {} });
        return false;
      }
      const c = model.connections.find(c => c.id === connectionId)!;
      const sourceEndpointId = reverse ? c.targetEndpointId : c.sourceEndpointId;
      const targetEndpointId = reverse ? c.sourceEndpointId : c.targetEndpointId;
      const source = componentForEndpoint(model, sourceEndpointId)!;
      const target = componentForEndpoint(model, targetEndpointId)!;
      const network = model.networks.find(n => n.id === c.networkId);
      const transport = c.transport === 'mesh-mtls' ? 'DP 간 Mesh mTLS' : c.transport === 'management-https' ? 'CP 관리 HTTPS' : c.transport === 'direct-cp-tls' ? 'CP 직접 Bootstrap/xDS TLS' : c.transport.startsWith('pipeline-summary') ? '관측 파이프라인 요약 · 공유 DP 생략(D-09)' : c.transport;
      emit({ kind: reverse ? 'response.returned' : c.purpose === 'xds' ? 'configuration.connected' : 'request.forwarded',
        title: `${source.name} → ${target.name}`, message: `${reverse ? '응답' : purposeLabel(c.purpose)}을 ${source.name}에서 ${target.name}(으)로 전달합니다. ${network ? `${network.name} Overlay · ` : ''}${transport}. ${reverse ? '기존 연결의 응답이며 새 DP나 배포를 만들지 않습니다.' : ''}`,
        sourceEndpointId, targetEndpointId, connectionId, resourceIds: [source.id, target.id], purpose: c.purpose, direction: reverse ? 'response' : 'forward',
        messageArgs: { source: source.id, target: target.id, networkId: c.networkId, routeId: id, transport: c.transport, protocol: c.protocol },
        assumptionRefs: [...new Set([...scenario.assumptions, ...c.assumptionRefs, ...(source.assumptionRefs ?? []), ...(target.assumptionRefs ?? [])])], requirementRefs: [...new Set([...scenario.requirementRefs, ...c.requirementRefs])] });
    }
    return true;
  };
  const validBinding = (serviceId: string): boolean => {
    const binding = model.bindings.find(b => b.serviceId === serviceId);
    if (!binding?.compatible) { fail('DB Binding 호환성 오류', 'protocol-incompatible', `${serviceId}: postgresql + transactions`, [serviceId, binding?.instanceId ?? 'missing-provider'], '프로토콜과 기능을 지원하는 PostgreSQL Provider를 선택하세요.', 'database'); return false; }
    if (!binding.supported) { emit({ kind: 'provider.unsupported', title: 'DB 실행 어댑터 미지원', message: '프로토콜 선언은 호환되지만 Descriptor만 등록되어 있습니다. 실제 실행 지원으로 취급하지 않습니다.', result: 'unsupported', resourceIds: [serviceId, binding.instanceId], purpose: 'database', assumptionRefs: ['descriptor-only'], patch: { requestAvailable: false } }); return false; }
    return true;
  };

  if (scenarioId === 'S-01') {
    const targetTopology = params.targetTopology === 'single-host' || params.targetTopology === 'tiered' ? params.targetTopology : config.topology === 'tiered' ? 'single-host' : 'tiered';
    const next = planConfigurationChange(model, { ...cloneConfiguration(config), topology: targetTopology, placements: {} });
    const resolved = resolveConfiguration(next);
    const diff = diffModels(model, resolved);
    emit({ kind: 'placement.planned', title: `${config.topology} → ${targetTopology}`, message: '역할 그룹과 실제 머신의 연결을 다시 계산합니다. 논리 자원 ID와 Overlay 소속은 유지합니다.', resourceIds: ['infra-server', 'svc-a'], patch: { placementDiff: diff } });
    emit({ kind: 'placement.changed', title: '역할은 유지하고 배치를 변경', message: `${resolved.hosts.length}개 머신에 ops/platform/workloads를 배치합니다. Manager는 머신 A의 active 상태를 유지합니다.`, patch: { configuration: next, dataOrigins: Object.fromEntries(model.persistence.map(p => [p.componentId, p.hostId])) }, resourceIds: ['swarm-manager', 'svc-a', 'kuma-cp'] });
    emit({ kind: 'collectors.recomputed', title: config.hostTelemetry ? '선택한 수집 예시의 노드 수 재계산' : '호스트 수집은 미선택', message: config.hostTelemetry ? `선택한 호스트 수집 예시를 ${resolved.hosts.length}개로 재계산합니다. 설치 방식은 확정 설계가 아닌 가정입니다.` : 'R-24는 호스트 로그·자원 지표를 수집할 때의 조건입니다. 수집기를 선택하지 않았으므로 새 Agent를 자동 생성하지 않습니다.', resourceIds: resolved.components.filter(c => c.role === 'host-collector').map(c => c.id), assumptionRefs: config.hostTelemetry ? ['host-telemetry-example'] : [] });
    emit({ kind: 'data.migration-required', title: '로컬 데이터는 자동 이동하지 않습니다', message: `${diff.filter(d => d.kind === 'migration-required').length}개 상태 자원의 호스트 변경을 검출했습니다. 새 경로는 원하는 위치이며, 실제 파일이 옮겨졌다는 뜻이 아닙니다.`, resourceIds: diff.filter(d => d.kind === 'migration-required').map(d => d.id), patch: { migration: diff.some(d => d.kind === 'migration-required') ? 'required' : 'not-required' } });
  } else if (scenarioId === 'S-02') {
    if (!validBinding('svc-a')) return events;
    if (!executeRoute('public-request') || !executeRoute('database-request')) return events;
    if (!executeRoute('database-request', true)) return events;
    executeRoute('public-request', true);
  } else if (scenarioId === 'S-03') {
    const pluginId = String(params.pluginId ?? 'builtin/redis');
    const plugin = model.providers.find(p => p.id === pluginId);
    if (!plugin) { fail('플러그인이 없습니다', 'plugin-missing', pluginId, [], 'Descriptor를 먼저 등록하세요.'); return events; }
    if (plugin.implementationStatus === 'descriptor-only') { emit({ kind: 'plugin.unsupported', title: 'Descriptor 전용 플러그인', message: '폼과 목표 능력을 제공하지만 실행 어댑터가 없어 배포·관리 성공으로 처리하지 않습니다.', result: 'unsupported', resourceIds: [], assumptionRefs: ['descriptor-only'] }); return events; }
    const id = `demo-${plugin.engine}`;
    const additionConfig: Record<string, unknown> = Object.fromEntries(Object.entries(plugin.configSchema.properties ?? {}).map(([key, schema]) => [key, key.endsWith('Ref') ? 'example/credential-reference' : schema.default ?? (schema.type === 'number' ? 1 : schema.type === 'boolean' ? false : '10GiB')]));
    const added = config.additions.some(a => a.id === id) ? cloneConfiguration(config) : addResource(config, { id, pluginId, config: additionConfig });
    const without = { ...added, managementDisabled: [...new Set([...added.managementDisabled, id])] };
    emit({ kind: 'resource.added', title: `${plugin.name} 자원 추가`, message: '원본 자원과 관리 기능을 별도로 모델링합니다. 아직 관리 경로를 만들지 않았습니다.', resourceIds: [id], patch: { configuration: without } });
    const enabled = { ...added, managementDisabled: added.managementDisabled.filter(x => x !== id) };
    const enabledModel = resolveConfiguration(enabled);
    const management = enabledModel.management.find(m => m.targetId === id)!;
    emit({ kind: 'management.derived', title: `${management.type} 관리 계획 생성`, message: management.appId ? `${plugin.management.name}은 ops/.mgmt에서 실행됩니다. 공유 여부는 어댑터의 ${management.sharing} 계약으로 결정합니다.` : '원본 제품의 내장 UI/API로 연결합니다. 별도 UI 컨테이너를 만들지 않습니다.', resourceIds: [id, ...(management.appId ? [management.appId] : [])], patch: { configuration: enabled, managementDiff: diffModels(resolveConfiguration(without), enabledModel) } });
    if (!executeRoute(management.routeId)) return events;
    emit({ kind: 'management.disabled', title: '관리를 해제하고 원본을 보존', message: `${id}의 관리 경로·메뉴·타깃 등록만 제거합니다. 다른 타깃이 사용 중인 공유 관리 앱과 원본 DB·영구 데이터는 유지합니다.`, resourceIds: [id], patch: { configuration: without, originalResourcePreserved: true } });
  } else if (scenarioId === 'S-04') {
    if (!executeRoute('kuma-management')) return events;
    emit({ kind: 'cp.endpoint-distinguished', title: 'GUI/API와 xDS는 같은 CP에 있습니다', message: 'kuma-cp.admin과 kuma-cp.xds는 하나의 kuma-cp 프로세스의 endpoint입니다. 관리 HTTPS는 DP 간 mTLS와 구분합니다.', resourceIds: ['kuma-cp'], purpose: 'management' });
    if (!executeRoute('svc-xds')) return events;
    executeRoute('mesh-data');
  } else if (scenarioId === 'S-05') {
    const providerId = String(params.providerId ?? 'external-postgres');
    if (!bindingOptions(model).some(option => option.id === providerId)) { fail('지원되지 않는 Provider', 'provider-unsupported', providerId, ['svc-a'], '목록에서 등록된 업무용 DB 자원 또는 외부 reference를 선택하세요.'); return events; }
    const next = { ...cloneConfiguration(config), hybrid: config.hybrid || providerId === 'external-postgres', bindings: { ...config.bindings, 'svc-a': providerId } };
    const desired = resolveConfiguration(next);
    const binding = desired.bindings.find(b => b.serviceId === 'svc-a')!;
    if (!binding.compatible) { fail('프로토콜·기능 요구 불일치', 'protocol-incompatible', `svc-a requires postgresql + transactions; selected ${providerId}`, ['svc-a', binding.instanceId], '호환 PostgreSQL Provider를 선택하세요. SQL/드라이버를 자동 변환하지 않습니다.', 'database'); return events; }
    if (!binding.supported) { emit({ kind: 'provider.unsupported', title: '선언 전용 DB Provider', message: '선언된 프로토콜은 호환되지만 실행 어댑터는 미지원입니다. Binding 성공으로 처리하지 않습니다.', result: 'unsupported', resourceIds: [binding.instanceId], assumptionRefs: ['descriptor-only'] }); return events; }
    const previousBinding = model.bindings.find(b => b.serviceId === 'svc-a')!;
    const changed = previousBinding.instanceId !== binding.instanceId;
    const referenced = binding.lifecycle === 'reference';
    emit({ kind: 'binding.validated', title: '서비스 A의 DB 요구 확인', message: 'postgresql 프로토콜과 transactions 기능을 확인합니다. 서비스 B의 Binding은 변경하지 않습니다.', resourceIds: ['svc-a'], purpose: 'database' });
    emit({ kind: referenced ? 'provider.referenced' : 'provider.selected', title: `${binding.instanceId} ${referenced ? '참조' : '로컬 연결'} 계획`, message: referenced ? 'reference 제공자는 기존 자원의 연결 정보만 참조합니다. 실제 계정 생성·삭제 요청은 실행하지 않습니다.' : '기존 로컬 DB를 선택합니다. 외부 자원이나 reference 수명주기를 추가하지 않습니다.', resourceIds: [binding.instanceId], patch: { configuration: next, configurationDiff: diffModels(model, desired) } });
    if (!executeRoute('database-request')) return events;
    emit({ kind: 'binding.changed', title: 'Binding과 관리 항목의 Diff', message: referenced ? '외부 자원은 Swarm 호스트나 DP로 표현하지 않습니다. 외부 콘솔은 external-link이며 로컬 DB와 서비스 B는 보존합니다.' : `로컬 DB ${binding.instanceId}와 기존 관리 방식을 사용합니다. 서비스 B의 Binding은 유지합니다.`, resourceIds: ['svc-a', binding.instanceId, 'app-postgres', 'svc-b'] });
    emit({ kind: changed ? 'data.migration-required' : 'binding.unchanged', title: changed ? '연결 변경과 데이터 이관을 분리' : '같은 DB 선택 · 데이터 이동 없음', message: changed ? '원본 DB를 보존했습니다. Binding 변경으로 데이터가 자동 복사되거나 SQL이 변환되지 않습니다.' : '기존 Binding과 동일하므로 새 데이터 이관을 요구하지 않습니다.', resourceIds: [...new Set([previousBinding.instanceId, binding.instanceId])].filter(id => model.components.some(c => c.id === id)), messageArgs: { sourceInstanceId: previousBinding.instanceId, targetInstanceId: binding.instanceId }, patch: { migration: changed ? 'required' : 'not-required' } });
  } else if (scenarioId === 'S-06') {
    if (config.hostTelemetry) { for (const host of model.hosts) if (!executeRoute(`host-logs-${host.id}`)) return events; }
    else emit({ kind: 'telemetry.host-not-selected', title: '호스트 수집 예시는 미선택', message: '앱 서버 계측과 브라우저 Replay 경로를 재생합니다. 호스트별 Agent는 필수 서비스로 자동 추가하지 않습니다.', purpose: 'telemetry', resourceIds: [] });
    for (const id of ['server-logs', 'server-traces', 'server-metrics']) if (!executeRoute(id)) return events;
    emit({ kind: 'telemetry.separated', title: '서버 관측은 Grafana에서 조회', message: '서버 로그=Loki, 트레이스=Tempo, 메트릭=Prometheus입니다. Tempo 데이터가 HyperDX에 자동으로 나타나지 않습니다.', resourceIds: ['grafana', 'loki', 'tempo', 'prometheus'], purpose: 'telemetry' });
    for (const id of ['grafana-loki', 'grafana-tempo', 'grafana-prometheus']) if (!executeRoute(id)) return events;
    if (!executeRoute('browser-replay') || !executeRoute('replay-query') || !executeRoute('hyperdx-state')) return events;
    emit({ kind: 'replay.storage-distinguished', title: 'Replay는 ClickHouse · 앱 상태는 MongoDB', message: '브라우저 로그·Replay 이벤트는 ClickHouse에 있습니다. MongoDB는 HyperDX의 사용자·대시보드 상태입니다. 합성 예시만 사용하며 방문자 DOM을 실제 수집하지 않습니다.', resourceIds: ['clickhouse', 'mongodb', 'hyperdx'], purpose: 'replay' });
  } else if (scenarioId === 'S-07') {
    emit({ kind: 'control.stopped', title: 'Infra Server만 중단', message: '이미 구성된 Swarm·CP·DP·서비스와 네트워크는 유지된다고 가정합니다. 로컬 JS가 실제 서버 프로세스를 중단하지 않습니다.', resourceIds: ['infra-server'], patch: { controlAvailable: false } });
    emit({ kind: 'control.unavailable', title: '새 Plan·배포·상태 조회는 중단', message: '공통 API와 제어 엔진이 중단되어 새로운 제어 작업을 처리할 수 없습니다. 이는 서비스 데이터 요청의 실패를 뜻하지 않습니다.', resourceIds: ['infra-server', 'cli'], result: 'failed', error: { code: 'control-unavailable', precondition: 'infra-server-running', resourceIds: ['infra-server'], nextAction: 'SSH/Unix Socket으로 호스트 서비스를 복구하세요.' }, patch: { controlAvailable: false } });
    if (!validBinding('svc-a') || !executeRoute('public-request') || !executeRoute('database-request')) return events;
    emit({ kind: 'request.independent', title: '기존 요청 경로는 계속 동작', message: '사용자 요청은 Infra Server를 경유하지 않습니다. 이 결과는 구성된 서비스가 유지된다는 전제의 시뮬레이션입니다.', resourceIds: ['svc-a', model.bindings.find(b => b.serviceId === 'svc-a')!.instanceId], purpose: 'application-request', patch: { requestAvailable: true } });
    emit({ kind: 'control.recovered', title: '호스트 복구 경로', message: 'SSH/Unix Socket으로 Infra Server를 복구하고 체크포인트와 실제 상태를 확인하는 후속 단계가 필요합니다. 기존 Job의 exactly-once나 자동 롤백을 보장하지 않습니다.', resourceIds: ['infra-server', model.hosts[0].id], patch: { controlAvailable: true } });
  } else if (scenarioId === 'S-08') {
    const originalHostId = model.persistence.find(p => p.componentId === 'app-postgres')!.hostId;
    const targetHostId = String(params.targetHostId ?? (originalHostId === 'machine-c' ? 'machine-b' : 'machine-c'));
    const next = planConfigurationChange(model, { ...cloneConfiguration(config), topology: 'tiered', placements: { ...config.placements, 'app-postgres': targetHostId } });
    if (!['machine-a', 'machine-b', 'machine-c'].includes(targetHostId) || targetHostId === originalHostId) { fail('이관 대상 확인 필요', 'migration-target-invalid', `${originalHostId} → ${targetHostId}`, ['app-postgres'], '현재 머신과 다른 실제 대상 머신을 선택하세요.'); return events; }
    emit({ kind: 'data.migration-required', title: `${originalHostId} → ${targetHostId} 이관 필요`, message: '원하는 배치만 바뀌었습니다. 원본 데이터는 원래 머신에 있으며 명시적인 이관 Job이 필요합니다.', resourceIds: ['app-postgres'], patch: { configuration: next, migration: 'required', dataSourceHostId: originalHostId, dataTargetHostId: targetHostId, dataOrigins: next.dataOrigins } });
    emit({ kind: 'backup.exported', title: '제품별 일관성 있는 Export 생성', message: `원본 ${originalHostId}에서 PostgreSQL Export를 만드는 단계를 시뮬레이션합니다. A의 서버가 다른 머신의 Bind Mount를 로컬로 읽지 않습니다. 실행 중 파일 복사로 대신하지 않습니다.`, resourceIds: ['app-postgres'], purpose: 'backup', patch: { backupExport: 'simulated-created' } });
    if (!executeRoute('backup-upload')) return events;
    emit({ kind: 'backup.uploaded', title: 'Repository 업로드', message: '기본 파일 저장소 RustFS와 백업 Repository는 별도입니다. 업로드 성공만으로 복원 성공을 표시하지 않습니다.', resourceIds: ['backup-repository', 'rustfs'], purpose: 'backup', patch: { backupUpload: 'simulated-uploaded' } });
    emit({ kind: 'backup.restore-pending', title: '복원 검증은 아직 대기', message: '별도 목적지에 복원하고 데이터 일관성을 검증하기 전까지는 restoreVerification=pending입니다.', resourceIds: ['app-postgres'], purpose: 'backup', patch: { restoreVerification: 'pending' } });
    emit({ kind: 'backup.restore-verified', title: '합성 데이터로 복원 검증 단계 재생', message: '결정적 합성 데이터의 검증 단계를 재생했습니다. 실제 백업 파일·DB·머신을 검증한 결과가 아닙니다. 실제 이관 필요 상태는 유지합니다.', resourceIds: ['app-postgres', 'backup-repository'], purpose: 'backup', patch: { restoreVerification: 'simulated-verified', migration: 'required' } });
  }
  return events;
}

export function initialSimulationState(): SimulationState {
  return { step: 0, activeResourceIds: [], activeConnectionId: null, currentEvent: null, simulatedStatus: 'ready', controlAvailable: true, requestAvailable: true, migration: 'not-started', backupExport: 'not-started', backupUpload: 'not-started', restoreVerification: 'not-started', completedEventIds: [], facts: {} };
}

export function reduceEvents(events: SimEvent[], step = events.length): SimulationState {
  const state = initialSimulationState();
  for (const event of events.slice(0, Math.max(0, Math.min(step, events.length)))) {
    state.step = event.sequence; state.currentEvent = event; state.activeResourceIds = [...event.resourceIds];
    state.activeConnectionId = event.connectionId; state.simulatedStatus = event.result;
    for (const key of ['controlAvailable', 'requestAvailable', 'migration', 'backupExport', 'backupUpload', 'restoreVerification'] as const) {
      if (key in event.patch) Object.assign(state, { [key]: event.patch[key] });
    }
    state.facts = { ...state.facts, ...structuredClone(event.patch) };
    state.completedEventIds.push(event.id);
  }
  return state;
}

export function modelAtStep(config: Configuration, events: SimEvent[], step: number): Model {
  const state = reduceEvents(events, step);
  const model = resolveConfiguration((state.facts.configuration as Configuration | undefined) ?? config);
  const origins = state.facts.dataOrigins as Record<string, string> | undefined;
  if (origins) for (const p of model.persistence) if (origins[p.componentId] && origins[p.componentId] !== p.hostId) {
    p.desiredHostId = p.hostId; p.hostId = origins[p.componentId]; p.migrationStatus = 'required';
  }
  const originalHosts = resolveConfiguration(config).hosts;
  model.metadata.retainedDataHosts = [...(model.metadata.retainedDataHosts ?? []), ...originalHosts.filter(h => model.persistence.some(p => p.hostId === h.id) && !model.hosts.some(active => active.id === h.id) && !model.metadata.retainedDataHosts?.some(known => known.id === h.id))];
  return model;
}

export function purposeLabel(purpose: Purpose) {
  return ({ 'application-request': '사용자 요청', database: 'DB 연결', management: '관리 요청', xds: 'xDS 설정 연결', control: '제어 작업', telemetry: '서버 관측', replay: '브라우저 Replay', backup: '백업 데이터' })[purpose];
}

export function connectionResourceIds(model: Model, c: Connection) { return [componentForEndpoint(model, c.sourceEndpointId)?.id, componentForEndpoint(model, c.targetEndpointId)?.id].filter((id): id is string => Boolean(id)); }

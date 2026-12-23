import { BUILTIN_PLUGINS, SCENARIOS } from './catalog.ts';
import type { Component, Configuration, Connection, Endpoint, Model, PluginDescriptor, Purpose } from './types.ts';

export const MODEL_VERSION = '1.1.0';
export const SCHEMA_VERSION = '1.0';
export const DEFAULT_CONFIGURATION: Configuration = {
  topology: 'tiered', hybrid: false, bindings: { 'svc-a': 'local-postgres', 'svc-b': 'local-postgres' },
  externalObjectStorage: false, externalWebRuntime: false,
  hostTelemetry: false, dataOrigins: {},
  managementDisabled: [], additions: [], plugins: [], placements: {}, disabledConnections: [], detachedMemberships: [],
};

const networkDefinitions = [
  ['bastion', '.bastion', 'VPN으로 들어오는 관리 접속 영역'],
  ['mgmt', '.mgmt', '정상 관리 접속과 Companion 관리 앱'],
  ['edge', '.edge', '공개 요청과 브라우저 수집 데이터의 진입점'],
  ['mesh-control', '.mesh-control', 'CP 설정 연결과 DP 간 데이터 연결을 함께 운반하는 Overlay'],
  ['auth-secret', '.auth-secret', '공유 인증 서비스와 Secret 저장소'],
  ['database', '.database', '업무 DB, 캐시, 메시지, Object Storage'],
  ['agent', '.agent', '서버 관측·브라우저 Replay 수집기'],
  ['agg', '.agg', '관측 저장소와 HyperDX 앱 상태'],
  ['svc-a', '.svc-a', '서비스 A와 영역 공유 DP'],
  ['svc-b', '.svc-b', '서비스 B와 영역 공유 DP'],
];

const tieredHosts: Model['hosts'] = [
  { id: 'machine-a', name: '머신 A', roles: ['ops'], swarmRole: 'manager', availability: 'active', bootstrapAccess: ['SSH', 'Unix Socket · Infra Server 로컬 복구'] },
  { id: 'machine-b', name: '머신 B', roles: ['platform'], swarmRole: 'worker', availability: 'active', bootstrapAccess: ['SSH'] },
  { id: 'machine-c', name: '머신 C', roles: ['workloads'], swarmRole: 'worker', availability: 'active', bootstrapAccess: ['SSH'] },
];

type Seed = [string, string, string, string, string, string, boolean?, string?];
const seeds: Seed[] = [
  ['infra-server', 'Infra Server', 'ops', 'host', 'control-server', 'API, 검증, Planner, 영구 Job, Observer, Scheduler, Registry와 SQLite를 가진 하나의 호스트 프로세스입니다.'],
  ['swarm-manager', 'Swarm Manager', 'ops', 'host', 'orchestrator', '유일한 Manager입니다. Tiered에서 머신 A는 active 상태로 ops 컨테이너도 실행합니다.'],
  ['wireguard', 'WireGuard', 'ops', 'bastion', 'vpn', '관리자는 VPN을 거쳐 관리 영역에 접근합니다. SSH는 별도 호스트 서비스입니다.'],
  ['mgmt-traefik', '관리 Traefik', 'ops', 'mgmt', 'gateway', '정상 관리 UI/API 경로를 제공하는 전용 인스턴스입니다. 공개 Traefik과 분리합니다.'],
  ['mgmt-dp', 'mgmt-dp', 'ops', 'mgmt', 'shared-dp', '관리 영역의 공유 kuma-dp / Envoy 실행 단위입니다. 제품별 관리 요청을 전달합니다.'],
  ['grafana', 'Grafana', 'ops', 'mgmt', 'query', 'Prometheus, Loki, Tempo의 서버 관측 데이터를 조회합니다.', false, 'builtin/grafana'],
  ['jenkins', 'Jenkins', 'ops', 'mgmt', 'automation', '관리 영역에서 실행되는 자동화 도구입니다.', true, 'builtin/jenkins'],
  ['hyperdx', 'HyperDX', 'ops', 'mgmt', 'query', 'ClickHouse의 브라우저 로그와 Replay를 조회합니다. 앱 상태는 MongoDB에 저장합니다.', false, 'builtin/hyperdx'],
  ['cloudflared', 'cloudflared', 'platform', 'edge', 'tunnel', 'Cloudflare Tunnel을 통해 들어온 공개 요청을 공개 Traefik으로 전달합니다.'],
  ['public-traefik', '공개 Traefik', 'platform', 'edge', 'gateway', '공개 서비스 요청과 브라우저 수집 경로를 제공하는 전용 게이트웨이입니다.'],
  ['edge-dp', 'edge-dp', 'platform', 'edge', 'shared-dp', '공개 영역의 공유 DP입니다. 서비스·로그인·브라우저 수집 경로를 전달합니다.'],
  ['kuma-cp', 'Kuma CP', 'platform', 'mesh-control', 'control-plane', '하나의 CP 프로세스가 내장 GUI/API와 Bootstrap/xDS/인증서를 제공합니다.', false, 'builtin/kuma'],
  ['kuma-postgres', 'kuma-postgres', 'platform', 'mesh-control', 'database', 'Kuma 전용 PostgreSQL 단일 인스턴스입니다. CP에서 직접 연결합니다.', true, 'builtin/postgres'],
  ['auth-dp', 'auth-dp', 'platform', 'auth-secret', 'shared-dp', '인증·Secret 영역의 공유 DP입니다. 같은 영역 직접 통신도 허용합니다.'],
  ['keycloak', 'Keycloak', 'platform', 'auth-secret', 'identity', '여러 서비스 도메인이 공유하는 인증 서버입니다. Realm과 Client를 분리하며 앱 인가와 구분합니다.', false, 'builtin/keycloak'],
  ['keycloak-postgres', 'keycloak-postgres', 'platform', 'auth-secret', 'database', 'Keycloak 전용 PostgreSQL 단일 인스턴스입니다.', true, 'builtin/postgres'],
  ['vault', 'Vault', 'platform', 'auth-secret', 'secrets', '단일 서버와 file 저장소를 사용합니다. 내장 UI/API가 원본 서버에 있습니다.', true, 'builtin/vault'],
  ['database-dp', 'database-dp', 'platform', 'database', 'shared-dp', '업무 데이터 영역의 공유 DP입니다. DB 프로토콜과 내장 관리 경로를 구분합니다.'],
  ['app-postgres', 'app-postgres', 'platform', 'database', 'database', '서비스가 Binding으로 사용하는 업무용 PostgreSQL입니다. 전용 DB들과 별개입니다.', true, 'builtin/postgres'],
  ['redis', 'Redis', 'platform', 'database', 'database', '캐시를 제공하며 관리 기능은 Companion 어댑터에서 생성합니다.', true, 'builtin/redis'],
  ['rabbitmq', 'RabbitMQ', 'platform', 'database', 'messaging', '메시지 서비스입니다. 관리 UI/API는 RabbitMQ 서버에 내장됩니다.', true, 'builtin/rabbitmq'],
  ['rustfs', 'RustFS', 'platform', 'database', 'object-storage', '기본 파일 저장소입니다. 백업 Repository와 독립적이며 Console/API가 내장됩니다.', true, 'builtin/rustfs'],
  ['agent-dp', 'agent-dp', 'platform', 'agent', 'shared-dp', '수집 영역의 공유 DP입니다. 서버 수집과 브라우저 수집 경로를 구분합니다.'],
  ['server-collector', 'Server OTel Collector', 'platform', 'agent', 'collector', '호스트별 OTel Agent와 서버 계측의 로그·트레이스·메트릭을 처리합니다.'],
  ['clickstack-collector', 'ClickStack Collector', 'platform', 'agent', 'collector', '공개 .edge 경로로 수신한 브라우저 로그와 Replay 이벤트를 ClickHouse로 보냅니다.'],
  ['agg-dp', 'agg-dp', 'platform', 'agg', 'shared-dp', '관측 저장소 영역의 공유 DP입니다. MongoDB 앱 상태 경로도 담당합니다.'],
  ['prometheus', 'Prometheus', 'platform', 'agg', 'metrics-store', '서버 메트릭을 수집하고 보관합니다.', true],
  ['loki', 'Loki', 'platform', 'agg', 'log-store', '서버 로그 저장소입니다. 브라우저 Replay 저장소와 분리합니다.', true],
  ['tempo', 'Tempo', 'platform', 'agg', 'trace-store', '서버 트레이스 저장소입니다. HyperDX에 자동으로 나타나지 않습니다.', true],
  ['clickhouse', 'ClickHouse', 'platform', 'agg', 'replay-store', 'ClickStack의 브라우저 로그와 Replay 이벤트 저장소입니다.', true],
  ['mongodb', 'MongoDB', 'platform', 'agg', 'app-state-store', 'HyperDX의 사용자·대시보드 등 앱 상태를 저장합니다. Replay 이벤트 저장소가 아닙니다.', true, 'builtin/mongodb'],
  ['svc-a-dp', 'svc-a-dp', 'workloads', 'svc-a', 'shared-dp', '서비스 A 영역의 하나의 공유 DP입니다. HTTP Inbound와 DB Outbound는 같은 실행 단위입니다.'],
  ['svc-a', '서비스 A', 'workloads', 'svc-a', 'application', '공개 HTTP 요청을 처리하며 PostgreSQL protocol과 transactions 기능을 요구하는 예제 앱입니다.'],
  ['svc-b-dp', 'svc-b-dp', 'workloads', 'svc-b', 'shared-dp', '서비스 B 영역의 공유 DP입니다. 서비스 A의 Provider 변경에 영향을 받지 않습니다.'],
  ['svc-b', '서비스 B', 'workloads', 'svc-b', 'application', '독립적인 DB Binding을 가진 두 번째 예제 서비스입니다.'],
];

export function cloneConfiguration(config: Configuration = DEFAULT_CONFIGURATION): Configuration {
  return structuredClone(config);
}

export function resolveConfiguration(input: Configuration = DEFAULT_CONFIGURATION): Model {
  const config = cloneConfiguration(input);
  const hosts: Model['hosts'] = config.topology === 'single-host'
    ? [{ ...structuredClone(tieredHosts[0]), roles: ['ops', 'platform', 'workloads'] }]
    : structuredClone(tieredHosts);
  const groups = ['ops', 'platform', 'workloads'].map(id => ({ id, hostIds: [hosts.find(h => h.roles.includes(id))!.id] }));
  const providers = [...structuredClone(BUILTIN_PLUGINS), ...structuredClone(config.plugins)];
  const components: Component[] = seeds.map(([id, name, group, zone, role, description, stateful = false, pluginId]) => ({
    id, name, group, zone, role, description, runtime: zone === 'host' ? 'host-service' : 'swarm-service',
    hostId: config.placements[id] ?? groups.find(g => g.id === group)!.hostIds[0],
    networkIds: zone === 'host' ? [] : [...new Set([`net-${zone}`, ...(role === 'shared-dp' ? ['net-mesh-control'] : [])])],
    replicas: 1, stateful, pluginId, engine: providers.find(p => p.id === pluginId)?.engine,
    providerId: 'self-hosted', lifecycle: 'managed',
    implementationStatus: 'simulation-only', supportStatus: role === 'shared-dp' ? 'unverified' : 'modelled',
    definitionStatus: role === 'application' || zone.startsWith('svc-') ? 'example' : 'specified',
    assumptionRefs: role === 'shared-dp' ? ['shared-dp'] : [],
    requirementRefs: role === 'shared-dp' ? ['R-41', 'R-42', 'R-43', 'R-44', 'R-45'] : ['R-20', 'R-30', ...(stateful ? ['R-22'] : [])],
    diagramRefs: ['D-03', 'D-04', ...(role === 'shared-dp' ? ['D-06', 'D-08'] : [])],
  }));
  const infra = components.find(c => c.id === 'infra-server')!;
  infra.modules = ['API', 'Validator', 'Planner', 'Job', 'Executor', 'Observer', 'Scheduler', 'Provider Registry', 'Event Stream'];
  infra.internalStorage = 'SQLite · 로컬 1개'; infra.stateful = true;
  infra.requirementRefs = ['R-01', 'R-03', 'R-04', 'R-36', 'R-80', 'R-81', 'R-82', 'R-83', 'R-84'];
  infra.diagramRefs = ['D-01', 'D-02', 'D-11', 'D-12'];
  const vault = components.find(c => c.id === 'vault')!;
  vault.storageMode = 'file'; vault.requirementRefs.push('R-21');
  for (const id of ['kuma-postgres', 'keycloak-postgres', 'app-postgres']) components.find(c => c.id === id)!.requirementRefs.push('R-31');
  components.find(c => c.id === 'swarm-manager')!.requirementRefs.push('R-23');
  for (const c of components.filter(c => ['agent', 'agg'].includes(c.zone) || ['grafana', 'hyperdx'].includes(c.id))) {
    c.requirementRefs.push('R-32', 'R-33'); c.diagramRefs.push('D-09');
  }
  components.find(c => c.id === 'keycloak')!.requirementRefs.push('R-90', 'R-91', 'R-92', 'R-93');
  // R-24 is conditional. A host-process collector is an opt-in example, not a fixed deployment decision.
  if (config.hostTelemetry) for (const h of hosts) components.push({
    id: `host-otel-${h.id}`, name: `호스트 수집기 예시 ${h.id.slice(-1).toUpperCase()}`,
    description: 'R-24의 호스트별 수집 요구를 설명하는 선택 예시입니다. OTel 수집기를 호스트 프로세스로 두는 설치 방식과 수신 경로는 미확정이며, 전용 관리 Node Agent를 추가하는 설계가 아닙니다.',
    role: 'host-collector', runtime: 'host-service', group: h.roles[0], zone: 'host', hostId: h.id,
    networkIds: [], replicas: 1, stateful: false, definitionStatus: 'assumption', assumptionRefs: ['host-telemetry-example'],
    implementationStatus: 'simulation-only', supportStatus: 'unverified', requirementRefs: ['R-24'], diagramRefs: ['D-09'],
  });
  const external = (id: string, name: string, role: string, description: string): Component => ({ id, name, description, role, runtime: 'external', group: 'external', zone: 'external', hostId: null, networkIds: [], replicas: 1, stateful: false, definitionStatus: 'example', providerId: role === 'actor' ? 'conceptual' : 'external-example', lifecycle: role === 'actor' ? 'conceptual' : 'reference', implementationStatus: 'simulation-only', supportStatus: 'reference-example', requirementRefs: ['R-12', 'R-66', 'R-71', 'R-72'], diagramRefs: ['D-05'] });
  components.push(
    external('browser', '사용자 브라우저', 'actor', '합성 HTTP 요청과 Replay 이벤트의 출발점입니다. 실제 브라우저 데이터를 수집하지 않습니다.'),
    external('cloudflare', 'Cloudflare', 'edge-provider', '공개 HTTP 요청이 Tunnel에 진입하는 외부 경로입니다.'),
    external('administrator', '관리자', 'actor', 'VPN을 거쳐 관리 경로로 접근합니다.'),
    external('cli', 'CLI / TUI / Web', 'actor', '동일 Infra Server API를 이용하는 클라이언트입니다.'),
    external('backup-repository', '백업 Repository', 'backup-repository', '원본 Object Storage와 별개인 외부 백업 목적지 예시입니다. 실제 외부 계정이나 주소는 없습니다.'),
  );
  if (config.hybrid && Object.values(config.bindings).includes('external-postgres')) components.push(
    { ...external('external-postgres', '외부 PostgreSQL', 'database', '선택한 서비스에서만 사용하는 reference DB 예시입니다. 등록 해제는 원본 삭제가 아닙니다.'), engine: 'postgresql', pluginId: 'builtin/postgres', logicalResourceId: 'main-db' },
  );
  if (config.hybrid && config.externalObjectStorage) components.push(external('external-objects', '외부 Object Storage', 'object-storage', '선택한 서비스 A의 기본 파일 저장소 reference 예시입니다. 백업 Repository와 별개입니다.'));
  if (config.hybrid && config.externalWebRuntime) components.push(external('external-web', '외부 Web Runtime', 'external-runtime', 'Swarm Node·컨테이너·DP가 아닌 외부 앱 실행 환경 예시입니다. 자체 앱 API는 기존 공개 경로로 호출합니다.'));
  for (const addition of config.additions) {
    const p = providers.find(p => p.id === addition.pluginId);
    if (!p) throw new Error(`등록되지 않은 플러그인: ${addition.pluginId}`);
    if (components.some(c => c.id === addition.id)) throw new Error(`중복 자원 ID: ${addition.id}`);
    const zone = p.management.networkId.replace('net-', '');
    const group = p.management.networkId === 'net-mgmt' ? 'ops' : 'platform';
    components.push({ id: addition.id, name: `${p.name} · ${addition.id}`, description: `${p.name} ${p.version} 정의에서 생성한 자원입니다. ${p.implementationStatus === 'descriptor-only' ? '선언 전용이며 실행 어댑터가 없습니다.' : '시뮬레이션 모델이며 실제 배포는 하지 않습니다.'}`, role: p.features.includes('web-console') ? 'management-app' : p.features.includes('mesh-control') ? 'control-plane' : 'database', runtime: 'swarm-service', group, zone, hostId: config.placements[addition.id] ?? groups.find(g => g.id === group)!.hostIds[0], networkIds: [p.management.networkId], replicas: 1, stateful: true, engine: p.engine, pluginId: p.id, definitionStatus: 'example', implementationStatus: p.implementationStatus, supportStatus: p.implementationStatus === 'descriptor-only' ? 'unsupported' : 'modelled', requirementRefs: ['R-50', 'R-60', 'R-61', 'R-64'], diagramRefs: ['D-10'] });
  }

  const endpoints: Endpoint[] = [];
  const connections: Connection[] = [];
  const routes: Model['routes'] = [];
  function endpoint(id: string, purpose: Purpose, protocol: string, kind: Endpoint['kind'] = 'listener', port: number | null = null) {
    if (!endpoints.some(e => e.id === id)) {
      const componentId = id.split('.')[0];
      endpoints.push({ id, componentId, purpose, protocol, port, kind: id.includes('.outbound.') ? 'outbound' : kind, address: `${componentId} / ${id.slice(componentId.length + 1)} (논리 주소)`, verification: 'unverified · 예시 계약' });
    }
    return id;
  }
  function link(id: string, source: string, target: string, purpose: Purpose, protocol: string, networkId: string | null, transport = 'explicit-listener', assumptions: string[] = []) {
    endpoint(source, purpose, protocol, 'outbound'); endpoint(target, purpose, protocol);
    connections.push({ id, sourceEndpointId: source, targetEndpointId: target, purpose, protocol, networkId, transport,
      preconditions: ['endpoint-exists', 'protocol-compatible', ...(!['backup', 'control'].includes(purpose) ? ['persistent-data-placement'] : []), ...(networkId ? ['network-membership'] : ['explicit-external-or-host-route'])],
      assumptionRefs: assumptions,
      requirementRefs: ({ xds: ['R-47'], management: ['R-50', 'R-55'], database: ['R-41', 'R-45', 'R-65'], control: ['R-01', 'R-03'], telemetry: ['R-24', 'R-33'], replay: ['R-32', 'R-34'], backup: ['R-73', 'R-74', 'R-75'], 'application-request': ['R-04', 'R-35', 'R-41', 'R-45'] })[purpose],
      diagramRefs: purpose === 'xds' ? ['D-08'] : purpose === 'management' ? ['D-07'] : purpose === 'control' ? ['D-01', 'D-02'] : purpose === 'backup' ? ['D-13'] : purpose === 'replay' || purpose === 'telemetry' ? ['D-09'] : ['D-06'] });
    return id;
  }
  function route(id: string, title: string, ids: string[], refs = ['R-41', 'R-45'], diagrams = ['D-06']) {
    routes.push({ id, title, connectionIds: ids, requirementRefs: refs, diagramRefs: diagrams });
    for (const c of connections.filter(c => ids.includes(c.id))) {
      c.requirementRefs = [...new Set([...c.requirementRefs, ...refs])];
      c.diagramRefs = [...new Set([...c.diagramRefs, ...diagrams])];
    }
  }

  route('public-request', '사용자 요청', [
    link('browser-to-cloudflare', 'browser.http', 'cloudflare.http', 'application-request', 'https', null, 'internet-tls'),
    link('cloudflare-to-tunnel', 'cloudflare.tunnel', 'cloudflared.tunnel', 'application-request', 'https', null, 'cloudflare-tunnel'),
    link('tunnel-to-public-traefik', 'cloudflared.http', 'public-traefik.http', 'application-request', 'http', 'net-edge'),
    link('public-traefik-to-edge-dp', 'public-traefik.app', 'edge-dp.inbound.http', 'application-request', 'http', 'net-edge'),
    link('edge-dp-to-svc-a-dp', 'edge-dp.outbound.svc-a', 'svc-a-dp.inbound.http', 'application-request', 'http', 'net-mesh-control', 'mesh-mtls', ['shared-dp']),
    link('svc-a-dp-to-app', 'svc-a-dp.backend.http', 'svc-a.http', 'application-request', 'http', 'net-svc-a'),
  ]);
  route('login', '공유 Keycloak 로그인', [
    ...routes.find(r => r.id === 'public-request')!.connectionIds.slice(0, 4),
    link('edge-to-auth', 'edge-dp.outbound.oidc', 'auth-dp.inbound.oidc', 'application-request', 'https', 'net-mesh-control', 'mesh-mtls'),
    link('auth-to-keycloak', 'auth-dp.backend.oidc', 'keycloak.oidc', 'application-request', 'https', 'net-auth-secret'),
  ], ['R-90', 'R-91', 'R-92']);
  link('kuma-direct-db', 'kuma-cp.database', 'kuma-postgres.database', 'control', 'postgresql', 'net-mesh-control', 'direct-db');
  link('keycloak-direct-db', 'keycloak.database', 'keycloak-postgres.database', 'database', 'postgresql', 'net-auth-secret', 'direct-db');
  const bindings: Model['bindings'] = [];
  for (const serviceId of ['svc-a', 'svc-b']) {
    const providerId = config.bindings[serviceId] ?? 'local-postgres';
    const instanceId = providerId === 'local-postgres' ? 'app-postgres' : providerId;
    const target = components.find(c => c.id === instanceId);
    const plugin = providers.find(p => p.id === target?.pluginId);
    const compatible = Boolean(target && plugin?.protocols.includes('postgresql') && plugin.features.includes('transactions'));
    const supported = Boolean(target && plugin && plugin.implementationStatus !== 'descriptor-only');
    bindings.push({ serviceId, logicalResourceId: `${serviceId}-database`, providerId, instanceId, protocol: 'postgresql', compatible, supported, lifecycle: target?.runtime === 'external' ? 'reference' : 'managed' });
    const ids = [link(`${serviceId}-to-dp-db`, `${serviceId}.database`, `${serviceId}-dp.outbound.postgres`, 'database', 'postgresql', `net-${serviceId}`)];
    if (providerId === 'external-postgres' && target) ids.push(link(`${serviceId}-dp-to-external-db`, `${serviceId}-dp.egress.postgres`, 'external-postgres.database', 'database', 'postgresql', null, 'external-tls', ['data-migration']));
    else if (target) {
      const targetDp = components.find(c => c.role === 'shared-dp' && c.zone === target.zone);
      if (targetDp) ids.push(
        link(`${serviceId}-dp-to-database-dp`, `${serviceId}-dp.egress.postgres`, `${targetDp.id}.inbound.${serviceId}`, 'database', 'postgresql', 'net-mesh-control', 'mesh-mtls', ['shared-dp']),
        link(`database-dp-to-${serviceId}-db`, `${targetDp.id}.backend.${serviceId}`, `${instanceId}.database`, 'database', plugin?.protocols[0] ?? 'unknown', `net-${target.zone}`),
      );
    }
    route(serviceId === 'svc-a' ? 'database-request' : 'database-request-b', `${serviceId} DB 요청`, ids);
  }
  endpoint('kuma-cp.admin', 'management', 'https', 'api', 5682);
  endpoint('kuma-cp.xds', 'xds', 'xds-tls', 'api', 5678);
  for (const dp of components.filter(c => c.role === 'shared-dp')) {
    const id = link(`${dp.id}-xds`, `${dp.id}.xds`, 'kuma-cp.xds', 'xds', 'xds-tls', 'net-mesh-control', 'direct-cp-tls', ['shared-dp']);
    if (dp.id === 'svc-a-dp') route('svc-xds', 'DP → CP 직접 xDS', [id], ['R-47'], ['D-08']);
  }
  route('mesh-data', 'DP 간 데이터 · .mesh-control', [link('dp-mesh-data', 'svc-a-dp.mesh.data', 'database-dp.mesh.data', 'database', 'mesh-data', 'net-mesh-control', 'mesh-mtls', ['shared-dp'])], ['R-44'], ['D-08']);
  link('cli-api', 'cli.api', 'infra-server.api', 'control', 'http', null, 'unix-socket-or-management', ['host-bridge']);
  link('server-to-manager', 'infra-server.swarm', 'swarm-manager.api', 'control', 'docker-api', null, 'host-local');
  link('server-to-kuma', 'infra-server.kuma', 'kuma-cp.admin', 'control', 'https', null, 'host-internal-configured-route');
  link('management-host-bridge', 'mgmt-traefik.infra', 'infra-server.web', 'management', 'http', null, 'explicit-host-bridge', ['host-bridge']);
  link('administrator-vpn', 'administrator.vpn', 'wireguard.vpn', 'management', 'wireguard', null, 'vpn');
  link('vpn-to-management', 'wireguard.management', 'mgmt-traefik.management', 'management', 'https', null, 'configured-vpn-route');
  route('infra-management', 'Infra Server 정상 관리 경로', ['administrator-vpn', 'vpn-to-management', 'management-host-bridge'], ['R-36', 'R-84', 'R-85'], ['D-03', 'D-04', 'D-12']);
  connections.find(c => c.id === 'management-host-bridge')!.assumptionRefs.push('management-auth');

  const management: Model['management'] = [];
  const managedTargets = [...components].filter(c => c.pluginId && !config.managementDisabled.includes(c.id));
  for (const target of managedTargets) {
    const p = providers.find(p => p.id === target.pluginId)!;
    if (!p.capabilities.management || p.management.type === 'none') continue;
    const externalTarget = target.runtime === 'external';
    const type = externalTarget ? 'external-link' : p.management.type;
    const routeId = target.id === 'kuma-cp' ? 'kuma-management' : `manage-${target.id}`;
    const ready = p.implementationStatus !== 'descriptor-only';
    let appId: string | null = null;
    const ids: string[] = [];
    if (type === 'companion' && ready) {
      const targetDp = components.find(c => c.role === 'shared-dp' && c.zone === target.zone);
      const directFromManagement = target.networkIds.includes('net-mesh-control');
      appId = p.management.sharing === 'multi-target' ? `admin-${p.management.adapter.replaceAll('/', '-')}` : `admin-${target.id}`;
      if (!components.some(c => c.id === appId)) components.push({ id: appId, name: p.management.name, description: `정의 ${p.id}의 관리 어댑터가 생성한 Companion입니다. 실제 버전·연결·라이선스는 미검증입니다.`, role: 'companion', runtime: 'swarm-service', group: 'ops', zone: 'mgmt', hostId: groups[0].hostIds[0], networkIds: ['net-mgmt'], replicas: 1, stateful: true, definitionStatus: 'assumption', assumptionRefs: ['management-adapters'], implementationStatus: 'simulation-only', supportStatus: 'unverified', requirementRefs: ['R-50', 'R-52', 'R-53', 'R-56'], diagramRefs: ['D-07'] });
      ids.push(link(`${routeId}-ui-api`, `mgmt-traefik.route.${target.id}`, `${appId}.ui-api`, 'management', 'http', 'net-mgmt'));
      ids.push(link(`${routeId}-app-to-dp`, `${appId}.target.${target.id}`, `mgmt-dp.outbound.${target.id}`, 'management', p.protocols[0], 'net-mgmt'));
      if (directFromManagement) ids.push(link(`${routeId}-target`, `mgmt-dp.egress.${target.id}`, `${target.id}.database`, 'management', p.protocols[0], 'net-mesh-control', 'explicit-dedicated-db-access', ['management-adapters']));
      else if (targetDp) {
        ids.push(link(`${routeId}-mesh`, `mgmt-dp.egress.${target.id}`, `${targetDp.id}.manage.${target.id}`, 'management', p.protocols[0], 'net-mesh-control', 'mesh-mtls', ['management-adapters']));
        ids.push(link(`${routeId}-target`, `${targetDp.id}.backend.${target.id}`, `${target.id}.database`, 'management', p.protocols[0], `net-${target.zone}`));
      }
    } else if (type === 'embedded' && ready && target.networkIds.includes('net-mgmt')) {
      ids.push(link(`${routeId}-ui-api`, `mgmt-traefik.route.${target.id}`, `${target.id}.ui-api`, 'management', p.protocols[0], 'net-mgmt', 'same-area-direct-ui-api', ['management-adapters']));
    } else if (type === 'embedded' && ready) {
      ids.push(link(`${routeId}-gateway`, `mgmt-traefik.route.${target.id}`, `mgmt-dp.admin.${target.id}`, 'management', 'https', 'net-mgmt'));
      if (target.id === 'kuma-cp') ids.push(link('mgmt-dp-to-cp-admin', 'mgmt-dp.outbound.cp-admin', 'kuma-cp.admin', 'management', 'https', 'net-mesh-control', 'management-https', ['cp-management']));
      else {
        ids.push(link(`${routeId}-mesh`, `mgmt-dp.egress.${target.id}`, `${p.management.dpId}.manage.${target.id}`, 'management', 'https', 'net-mesh-control', 'mesh-mtls', ['management-adapters']));
        ids.push(link(`${routeId}-target`, `${p.management.dpId}.backend.admin.${target.id}`, `${target.id}.admin`, 'management', 'https', p.management.networkId));
      }
    }
    route(routeId, `${target.name} 관리 UI/API`, ids, ['R-50', 'R-55'], ['D-07']);
    management.push({ id: `management-${target.id}`, targetId: target.id, type, adapterId: p.management.adapter, appId, routeId, path: type === 'external-link' ? `external-reference://${target.id}/console` : `/management/${target.id}`, status: ready ? 'simulated-planned · 연결 미검증' : 'unsupported · descriptor-only', sharing: p.management.sharing, uiApi: p.management.uiApi, websocket: p.management.websocket, requirementRefs: ['R-50', 'R-51', 'R-55', 'R-57', 'R-58'] });
  }

  if (config.hostTelemetry) for (const host of hosts) route(`host-logs-${host.id}`, `${host.name} 로그 · 수집 예시`, [link(`host-${host.id}-to-collector`, `host-otel-${host.id}.logs`, 'server-collector.host-logs', 'telemetry', 'otlp', null, 'configured-host-ingest', ['host-telemetry-example'])], ['R-24'], ['D-09']);

  // D-09 omits proxies for readability. The executable model keeps their actual network checks.
  function observedPath(id: string, source: string, target: string, purpose: Purpose, protocol: string): string[] {
    const a = components.find(c => c.id === source)!;
    const b = components.find(c => c.id === target)!;
    const sourceDp = components.find(c => c.role === 'shared-dp' && c.zone === a.zone)!;
    const targetDp = components.find(c => c.role === 'shared-dp' && c.zone === b.zone)!;
    return [
      link(`${id}-source`, `${source}.${id}.send`, `${sourceDp.id}.outbound.${id}`, purpose, protocol, `net-${a.zone}`, 'explicit-listener', ['observability-adapters']),
      link(`${id}-mesh`, `${sourceDp.id}.egress.${id}`, `${targetDp.id}.inbound.${id}`, purpose, protocol, 'net-mesh-control', 'mesh-mtls', ['shared-dp', 'observability-adapters']),
      link(id, `${targetDp.id}.backend.${id}`, `${target}.${id}.receive`, purpose, protocol, `net-${b.zone}`, 'explicit-listener', ['observability-adapters']),
    ];
  }
  route('server-logs', '서버 로그 → Loki', [
    link('app-to-agent', 'svc-a.telemetry', 'svc-a-dp.outbound.otlp', 'telemetry', 'otlp', 'net-svc-a'),
    link('svc-dp-to-agent-dp', 'svc-a-dp.egress.otlp', 'agent-dp.inbound.otlp', 'telemetry', 'otlp', 'net-mesh-control', 'mesh-mtls'),
    link('agent-dp-to-server-collector', 'agent-dp.backend.otlp', 'server-collector.otlp', 'telemetry', 'otlp', 'net-agent'),
    ...observedPath('collector-to-loki', 'server-collector', 'loki', 'telemetry', 'adapter-defined'),
  ], ['R-33'], ['D-09']);
  route('server-traces', '서버 트레이스 → Tempo', observedPath('collector-to-tempo', 'server-collector', 'tempo', 'telemetry', 'adapter-defined'), ['R-33'], ['D-09']);
  route('server-metrics', 'Prometheus 메트릭 수집', observedPath('prometheus-scrape', 'prometheus', 'server-collector', 'telemetry', 'prometheus'), ['R-24', 'R-33'], ['D-09']);
  route('browser-replay', '브라우저 Replay → ClickHouse', [
    link('browser-replay-cloudflare', 'browser.replay', 'cloudflare.replay', 'replay', 'https', null, 'synthetic-sdk-only'),
    link('replay-cloudflare-tunnel', 'cloudflare.replay-tunnel', 'cloudflared.replay', 'replay', 'https', null, 'cloudflare-tunnel'),
    link('replay-tunnel-traefik', 'cloudflared.replay-http', 'public-traefik.replay', 'replay', 'http', 'net-edge'),
    link('replay-traefik-edge', 'public-traefik.replay-forward', 'edge-dp.inbound.replay', 'replay', 'http', 'net-edge'),
    link('edge-to-agent-replay', 'edge-dp.outbound.replay', 'agent-dp.inbound.replay', 'replay', 'http', 'net-mesh-control', 'mesh-mtls'),
    link('agent-to-clickstack', 'agent-dp.backend.replay', 'clickstack-collector.replay', 'replay', 'http', 'net-agent'),
    ...observedPath('clickstack-to-clickhouse', 'clickstack-collector', 'clickhouse', 'replay', 'adapter-defined'),
  ], ['R-32', 'R-34'], ['D-09']);
  route('replay-query', 'HyperDX → ClickHouse Replay 조회', observedPath('hyperdx-clickhouse', 'hyperdx', 'clickhouse', 'replay', 'http'), ['R-32'], ['D-09']);
  route('hyperdx-state', 'HyperDX 앱 상태 → MongoDB', observedPath('hyperdx-mongodb', 'hyperdx', 'mongodb', 'telemetry', 'mongodb'), ['R-32'], ['D-09']);
  for (const store of ['loki', 'tempo', 'prometheus']) route(`grafana-${store}`, `Grafana → ${store} 조회`, observedPath(`grafana-${store}`, 'grafana', store, 'telemetry', 'http'), ['R-33'], ['D-09']);
  route('backup-upload', '원본에서 생성한 백업 → Repository', [link('backup-upload', 'app-postgres.consistent-export', 'backup-repository.upload', 'backup', 'artifact', null, 'explicit-product-export', ['data-migration'])], ['R-73', 'R-74', 'R-75'], ['D-13']);
  const objectConnections = [link('app-to-dp-objects', 'svc-a.objects', 'svc-a-dp.outbound.s3', 'application-request', 's3', 'net-svc-a')];
  if (config.hybrid && config.externalObjectStorage) objectConnections.push(link('svc-a-object-storage', 'svc-a-dp.egress.s3', 'external-objects.s3', 'application-request', 's3', null, 'external-reference'));
  else objectConnections.push(link('svc-to-database-objects', 'svc-a-dp.egress.s3', 'database-dp.inbound.s3', 'application-request', 's3', 'net-mesh-control', 'mesh-mtls'), link('database-to-rustfs', 'database-dp.backend.s3', 'rustfs.objects', 'application-request', 's3', 'net-database'));
  route('object-storage', '서비스 A 기본 파일 저장소', objectConnections, ['R-70', 'R-73'], ['D-05']);
  if (config.hybrid && config.externalWebRuntime) link('external-web-public-api', 'external-web.api', 'cloudflare.http', 'application-request', 'https', null, 'existing-public-api');
  const networks: Model['networks'] = networkDefinitions.map(([key, name, description]) => ({ id: `net-${key}`, name, type: 'overlay', description, memberIds: [] }));
  for (const component of components) {
    component.lifecycle ??= component.runtime === 'external' ? 'reference' : 'managed';
    component.providerId ??= component.runtime === 'external' ? 'external-example' : 'self-hosted';
    component.networkIds = component.networkIds.filter(n => !config.detachedMemberships.includes(`${component.id}:${n}`));
    for (const id of component.networkIds) networks.find(n => n.id === id)?.memberIds.push(component.id);
  }
  const persistence: Model['persistence'] = components.filter(c => c.stateful && c.hostId).map(c => ({
    id: `data-${c.id}`, componentId: c.id, hostId: config.dataOrigins?.[c.id] ?? c.hostId!, path: `/srv/homeinfra/${c.id}`,
    mode: c.id === 'vault' ? 'file' : c.id === 'infra-server' ? 'sqlite' : 'host-local', migrationCondition: '다른 호스트 또는 Provider로 이동하면 명시적인 일관성 있는 이관 필요',
    ...(config.dataOrigins?.[c.id] && config.dataOrigins[c.id] !== c.hostId ? { desiredHostId: c.hostId!, migrationStatus: 'required' } : {}),
  }));
  const dependencies: Model['dependencies'] = [
    { sourceId: 'infra-server', targetId: 'swarm-manager', type: 'bootstrap-after-host-server' },
    { sourceId: 'kuma-postgres', targetId: 'kuma-cp', type: 'startup' },
    { sourceId: 'keycloak-postgres', targetId: 'keycloak', type: 'startup' },
    ...components.filter(c => c.role === 'shared-dp').map(c => ({ sourceId: 'kuma-cp', targetId: c.id, type: 'configuration' })),
    { sourceId: 'mgmt-dp', targetId: 'mgmt-traefik', type: 'normal-management-route-only' },
    { sourceId: 'keycloak', targetId: 'mgmt-traefik', type: 'normal-management-auth-only' },
  ];
  const activeConnections = connections.filter(c => !config.disabledConnections.includes(c.id));
  const allElements = [...components, ...activeConnections, ...routes];
  const requirementIds = [...new Set(allElements.flatMap(e => e.requirementRefs))].sort();
  return {
    metadata: { schemaVersion: SCHEMA_VERSION, modelVersion: MODEL_VERSION, sources: ['PRODUCT_SPEC.md', 'DIAGRAMS.md', ...Array.from({ length: 13 }, (_, i) => `D-${String(i + 1).padStart(2, '0')}`)], verificationScope: '모델·시뮬레이션 검증만 제공 · 실제 Docker/Kuma/제품 호환성 미검증', simulationOnly: true,
      retainedDataHosts: tieredHosts.filter(h => persistence.some(p => p.hostId === h.id) && !hosts.some(active => active.id === h.id)),
      jobContract: { process: 'infra-server', storage: 'local-sqlite', clients: ['CLI', 'TUI', 'Web Console'], transport: ['REST', 'SSE'], revisionCheck: true, environmentApplyLock: true, checkpointRetry: true, exactlyOnce: false, automaticRollback: false, browserOwnsBackgroundJobs: false } },
    configuration: config, hosts, groups, networks, components, endpoints, connections: activeConnections, dependencies, persistence, providers, management, routes,
    bindings, scenarios: structuredClone(SCENARIOS), requirementRefs: requirementIds.map(id => ({ id, elementIds: allElements.filter(e => e.requirementRefs.includes(id)).map(e => e.id) })),
  };
}

export function componentForEndpoint(model: Model, endpointId: string | null) {
  return model.components.find(c => c.id === model.endpoints.find(e => e.id === endpointId)?.componentId);
}

export function executionCount(model: Model) { return model.components.filter(c => c.runtime !== 'external').length; }

export function bindingOptions(model: Model) {
  return [
    { id: 'local-postgres', instanceId: 'app-postgres', name: '로컬 PostgreSQL', supported: true },
    { id: 'external-postgres', instanceId: 'external-postgres', name: '외부 PostgreSQL · reference', supported: true },
    ...model.components.filter(c => c.pluginId && c.role === 'database' && !['app-postgres', 'kuma-postgres', 'keycloak-postgres', 'external-postgres'].includes(c.id)).map(c => ({
      id: c.id, instanceId: c.id, name: `${c.name}${c.implementationStatus === 'descriptor-only' ? ' · 선언 전용' : c.engine === 'redis' ? ' · 호환성 오류 예시' : ''}`,
      supported: c.implementationStatus !== 'descriptor-only',
    })),
  ];
}

export function inspectElement(model: Model, id: string): Record<string, unknown> | null {
  const component = model.components.find(c => c.id === id);
  if (component) return { ...component, host: model.hosts.find(h => h.id === component.hostId) ?? null,
    networks: model.networks.filter(n => component.networkIds.includes(n.id)), endpoints: model.endpoints.filter(e => e.componentId === id),
    connections: model.connections.filter(c => [c.sourceEndpointId, c.targetEndpointId].some(e => model.endpoints.find(ep => ep.id === e)?.componentId === id)),
    dependencies: model.dependencies.filter(d => d.sourceId === id || d.targetId === id), persistence: model.persistence.filter(p => p.componentId === id), management: model.management.filter(m => m.targetId === id || m.appId === id) };
  const endpoint = model.endpoints.find(e => e.id === id);
  if (endpoint) return { ...endpoint, component: model.components.find(c => c.id === endpoint.componentId), connections: model.connections.filter(c => c.sourceEndpointId === id || c.targetEndpointId === id) };
  return model.connections.find(c => c.id === id) as unknown as Record<string, unknown> ?? model.networks.find(n => n.id === id) as unknown as Record<string, unknown> ?? model.hosts.find(h => h.id === id) as unknown as Record<string, unknown> ?? null;
}

export function validateModel(model: Model): string[] {
  const errors: string[] = [];
  const componentIds = new Set(model.components.map(c => c.id));
  if (componentIds.size !== model.components.length) errors.push('duplicate-component');
  for (const [kind, elements] of Object.entries({ host: model.hosts, network: model.networks, endpoint: model.endpoints, connection: model.connections, route: model.routes })) {
    if (new Set(elements.map(e => e.id)).size !== elements.length) errors.push(`duplicate-${kind}`);
  }
  for (const e of model.endpoints) if (!componentIds.has(e.componentId)) errors.push(`endpoint-owner:${e.id}`);
  for (const c of model.connections) {
    if (!model.endpoints.some(e => e.id === c.sourceEndpointId) || !model.endpoints.some(e => e.id === c.targetEndpointId)) errors.push(`connection-endpoint:${c.id}`);
    if (c.networkId && !model.networks.some(n => n.id === c.networkId)) errors.push(`connection-network:${c.id}`);
  }
  for (const c of model.components) {
    if (c.hostId && !model.hosts.some(h => h.id === c.hostId)) errors.push(`host-missing:${c.id}`);
    for (const networkId of c.networkIds) if (!model.networks.some(n => n.id === networkId)) errors.push(`network-missing:${c.id}:${networkId}`);
    if (c.role === 'shared-dp' && (!c.networkIds.includes('net-mesh-control') || !c.networkIds.includes(`net-${c.zone}`))) errors.push(`dp-membership:${c.id}`);
    if (c.role === 'companion' && (c.group !== 'ops' || !c.networkIds.includes('net-mgmt'))) errors.push(`companion-placement:${c.id}`);
    if (c.runtime === 'external' && (c.hostId || c.networkIds.length)) errors.push(`external-boundary:${c.id}`);
  }
  const opsHost = model.groups.find(g => g.id === 'ops')?.hostIds[0];
  for (const [id, role] of [['infra-server', 'control-server'], ['swarm-manager', 'orchestrator'], ['kuma-cp', 'control-plane']]) {
    if (model.components.filter(c => c.role === role).length !== 1) errors.push(`singleton:${id}`);
  }
  for (const id of ['infra-server', 'swarm-manager']) if (model.components.find(c => c.id === id)?.hostId !== opsHost) errors.push(`ops-placement:${id}`);
  if (model.hosts.filter(h => h.swarmRole === 'manager').length !== 1 || model.hosts.find(h => h.swarmRole === 'manager')?.id !== opsHost) errors.push('manager-role');
  if (model.components.find(c => c.id === 'infra-server')?.networkIds.length) errors.push('infra-overlay');
  if (model.components.find(c => c.id === 'vault')?.storageMode !== 'file') errors.push('vault-storage');
  if (model.components.some(c => c.replicas !== 1)) errors.push('replica-default');
  for (const network of model.networks) for (const id of network.memberIds) if (!model.components.find(c => c.id === id)?.networkIds.includes(network.id)) errors.push(`network-member:${network.id}:${id}`);
  for (const d of model.dependencies) if (!componentIds.has(d.sourceId) || !componentIds.has(d.targetId)) errors.push(`dependency-reference:${d.sourceId}:${d.targetId}`);
  for (const m of model.management) if (!componentIds.has(m.targetId) || (m.appId && !componentIds.has(m.appId)) || !model.routes.some(r => r.id === m.routeId)) errors.push(`management-reference:${m.id}`);
  for (const route of model.routes) for (const id of route.connectionIds) if (!model.connections.some(c => c.id === id)) errors.push(`route-missing:${route.id}:${id}`);
  for (const p of model.persistence) if (model.components.find(c => c.id === p.componentId)?.hostId !== p.hostId && !(p.migrationStatus === 'required' && p.desiredHostId === model.components.find(c => c.id === p.componentId)?.hostId)) errors.push(`persistence-host:${p.id}`);
  return errors;
}

export function findPlugin(model: Model, id: string): PluginDescriptor | undefined { return model.providers.find(p => p.id === id); }

import type { PluginDescriptor, Scenario } from './types.ts';

const secretSchema = { type: 'string', title: '자격증명 Secret 참조', minLength: 1 };
const definitions = [
  ['postgres', 'PostgreSQL', 'postgresql', 'companion', 'pgadmin', 'pgAdmin', 'multi-target', 'net-database', 'database-dp', ['transactions']],
  ['redis', 'Redis', 'redis', 'companion', 'redisinsight', 'Redis Insight', 'multi-target', 'net-database', 'database-dp', ['cache']],
  ['mongodb', 'MongoDB', 'mongodb', 'companion', 'mongo-express', 'mongo-express', 'per-resource', 'net-agg', 'agg-dp', ['documents']],
  ['vault', 'Vault', 'https', 'embedded', 'vault-embedded', 'Vault UI / API', 'per-resource', 'net-auth-secret', 'auth-dp', ['secrets']],
  ['rustfs', 'RustFS', 's3', 'embedded', 'rustfs-embedded', 'RustFS Console / API', 'per-resource', 'net-database', 'database-dp', ['objects']],
  ['rabbitmq', 'RabbitMQ', 'amqp', 'embedded', 'rabbitmq-embedded', 'RabbitMQ UI / API', 'per-resource', 'net-database', 'database-dp', ['messaging']],
  ['keycloak', 'Keycloak', 'https', 'embedded', 'keycloak-embedded', 'Keycloak Admin', 'per-resource', 'net-auth-secret', 'auth-dp', ['oidc']],
  ['kuma', 'Kuma CP', 'https', 'embedded', 'kuma-embedded', 'Kuma GUI / API', 'per-resource', 'net-mesh-control', 'mgmt-dp', ['mesh-control']],
  ['grafana', 'Grafana', 'http', 'embedded', 'grafana-embedded', 'Grafana UI / API', 'per-resource', 'net-mgmt', 'mgmt-dp', ['web-console']],
  ['jenkins', 'Jenkins', 'http', 'embedded', 'jenkins-embedded', 'Jenkins UI / API', 'per-resource', 'net-mgmt', 'mgmt-dp', ['web-console']],
  ['hyperdx', 'HyperDX', 'http', 'embedded', 'hyperdx-embedded', 'HyperDX UI / API', 'per-resource', 'net-mgmt', 'mgmt-dp', ['web-console']],
] as const;

export const BUILTIN_PLUGINS: PluginDescriptor[] = definitions.map(([id, name, protocol, type, adapter, managementName, sharing, networkId, dpId, features]) => ({
  id: `builtin/${id}`, version: '1.0.0', pluginApiVersion: '1.0', name, engine: id === 'postgres' ? 'postgresql' : id,
  protocols: [protocol], features: [...features], implementationStatus: 'simulation-only',
  license: '제품·어댑터 라이선스는 고정 버전의 실제 구현 시 별도 확인 필요',
  capabilities: { provision: true, reference: true, management: true, backup: id === 'postgres', restore: id === 'postgres' },
  configSchema: { type: 'object', additionalProperties: false, required: ['storageSize', 'credentialsSecretRef'], properties: {
    storageSize: { type: 'string', title: '영구 저장 용량', minLength: 1, default: '10GiB' }, credentialsSecretRef: secretSchema,
  } },
  management: { type, adapter, name: managementName, sharing, networkId, dpId, uiApi: true, websocket: 'unverified' },
}));

export const ACME_PLUGIN: PluginDescriptor = {
  id: 'example/acme-selfhosted', version: '1.0.0', pluginApiVersion: '1.0', name: 'AcmeDB Example', engine: 'acmedb',
  protocols: ['acmedb'], features: [], implementationStatus: 'descriptor-only', license: '가상 계약 예시 · 제품 없음',
  capabilities: { provision: true, reference: false, management: true, backup: false, restore: false },
  configSchema: { type: 'object', additionalProperties: false, required: ['storageSize', 'credentialsSecretRef'], properties: {
    storageSize: { type: 'string', title: '데이터 용량', minLength: 1 }, credentialsSecretRef: secretSchema,
  } },
  management: { type: 'companion', adapter: 'example/acme-admin', name: 'Acme Admin (미구현)', sharing: 'per-resource', networkId: 'net-database', dpId: 'database-dp', uiApi: false, websocket: 'unsupported' },
};

export const LIMITATIONS = [
  { id: 'simulation-only', status: 'assumption', message: '모든 상태와 시간은 합성 데이터다. Docker·DB·외부 계정에 접근하거나 변경하지 않는다.' },
  { id: 'shared-dp', status: 'unverified', message: '공유 Kuma DP의 다중 Listener/Backend/Outbound와 Swarm 주소 처리는 고정 버전에서 실제 통합 검증이 필요하다.' },
  { id: 'cp-management', status: 'unverified', message: 'mgmt-dp → CP 관리 API는 MeshExternalService와 명시적 Outbound를 가정한다. 관리 HTTPS와 DP 간 mTLS는 다르다.' },
  { id: 'host-telemetry-example', status: 'assumption', message: 'R-24의 호스트 수집은 조건부다. 기본은 미선택이며, 사용자가 선택한 예시에만 OTel 호스트 프로세스를 배치한다. 제품·설치 방식·호스트 수신 경로는 미확정이다.' },
  { id: 'observability-adapters', status: 'unverified', message: 'D-09의 수집·조회 경로는 기존 공유 DP를 명시해 네트워크 조건을 검사한다. 제품별 Exporter·수신 프로토콜·TLS·설정은 미검증이며 adapter-defined는 미정인 프로토콜을 뜻한다.' },
  { id: 'host-bridge', status: 'assumption', message: '관리 프록시가 호스트 Infra Server의 내부 endpoint에 도달하도록 명시적 호스트 경로가 설정되었다고 가정한다. 자동 Overlay 가입은 없다.' },
  { id: 'running-services', status: 'assumption', message: 'Infra Server가 멈춰도 이미 구성된 Swarm·DP·CP·서비스와 네트워크는 유지되는 상황을 가정한다.' },
  { id: 'management-adapters', status: 'unverified', message: '관리 도구 공유, 기준 URL, UI/API/WebSocket과 TLS의 실제 제품 호환성은 검증하지 않았다. 메뉴 상태는 시뮬레이션 계획이다.' },
  { id: 'management-auth', status: 'unverified', message: '정상 관리 경로는 Keycloak 인증과 접근 정책이 구성되었다는 전제다. 공개 로그인과 관리 API를 구분하지만 실제 프록시의 Admin API 차단·로그인·인가 정책은 통합 검증하지 않았다.' },
  { id: 'descriptor-only', status: 'unsupported', message: 'AcmeDB와 등록한 사용자 Descriptor는 선언과 폼만 제공한다. 실제 배포·관측·관리 실행 어댑터를 설치하지 않는다.' },
  { id: 'data-migration', status: 'assumption', message: '호스트/Provider 변경은 데이터 이동이 아니다. 제품별 일관성 있는 Export·업로드·복원 검증이 별도로 필요하다.' },
  { id: 'ports', status: 'unverified', message: 'Kuma 포트는 원문 기본값 예시(5682/5678)다. 다른 포트는 Adapter 미정(null)이며 실제 제품 버전이나 배포 이미지 버전을 지정하지 않았다.' },
  { id: 'agent-contract', status: 'assumption', message: '/agent 데이터는 설명 사이트의 버전 계약이다. 실제 Infra Server /v1 API와 상주 Job 실행기는 구현하지 않는다.' },
];

const briefs = [
  ['S-01', '머신 배치 전환', '배치 전환', '논리 자원과 Overlay를 유지하면서 실행 위치와 선택한 호스트 수집 예시를 재계산합니다.', [], ['app-postgres'], ['resolve-topology', 'compare-placement', 'mark-migration'], ['R-10', 'R-11', 'R-14', 'R-24'], ['D-03', 'D-04', 'D-13']],
  ['S-02', '사용자 요청과 DB 연결', '사용자 요청', '공개 HTTP 요청과 같은 svc-dp의 DB Outbound, 응답 경로를 따라갑니다.', ['public-request', 'database-request'], ['svc-a', 'svc-a-dp', 'app-postgres'], ['forward-http', 'connect-database', 'return-response'], ['R-04', 'R-41', 'R-44', 'R-45'], ['D-06']],
  ['S-03', '관리 기능 자동 구성', '관리 기능', 'Companion과 Embedded의 차이를 보고, 관리를 해제해도 원본을 보존합니다.', [], ['redis', 'vault', 'rustfs'], ['add-resource', 'derive-management', 'disable-management'], ['R-50', 'R-51', 'R-54', 'R-56', 'R-57'], ['D-07', 'D-10']],
  ['S-04', 'Kuma 관리 요청과 xDS', '관리와 xDS', '같은 CP의 관리 API와 직접 xDS 연결, DP 간 데이터 연결을 구분합니다.', ['kuma-management', 'svc-xds', 'mesh-data'], ['kuma-cp', 'mgmt-dp', 'svc-a-dp'], ['admin-request', 'connect-xds', 'mesh-data'], ['R-43', 'R-44', 'R-47', 'R-48'], ['D-08']],
  ['S-05', 'DB 제공자와 플러그인 변경', 'Provider 변경', '선택한 앱의 Binding만 바꾸고 프로토콜과 기능 요구를 검증합니다.', [], ['svc-a', 'app-postgres'], ['validate-binding', 'reference-provider', 'derive-diff'], ['R-60', 'R-64', 'R-65', 'R-66', 'R-70'], ['D-05', 'D-10']],
  ['S-06', '서버 관측과 브라우저 Replay', '관측과 Replay', '서버 로그·트레이스·메트릭과 브라우저 Replay의 저장소를 구분합니다.', ['server-logs', 'server-traces', 'server-metrics', 'browser-replay', 'replay-query', 'hyperdx-state'], ['clickhouse', 'mongodb', 'tempo'], ['server-telemetry', 'browser-replay', 'query-storage'], ['R-24', 'R-32', 'R-33', 'R-34'], ['D-09']],
  ['S-07', 'Infra Server 중단', '서버 중단', '제어 서버 중단이 새로운 제어 작업과 기존 요청에 미치는 영향을 따로 봅니다.', ['public-request'], ['infra-server', 'svc-a'], ['stop-control', 'attempt-plan', 'forward-request', 'recover-control'], ['R-04', 'R-80', 'R-84'], ['D-01', 'D-02', 'D-11', 'D-12']],
  ['S-08', '데이터 이관과 백업', '이관과 백업', '호스트 변경과 데이터 이동, Export·업로드·복원 검증을 분리합니다.', ['backup-upload'], ['app-postgres', 'backup-repository', 'rustfs'], ['mark-migration', 'consistent-export', 'upload', 'verify-restore'], ['R-14', 'R-22', 'R-73', 'R-74', 'R-75', 'R-76'], ['D-13']],
] as const;

export const SCENARIOS: Scenario[] = briefs.map(([id, title, shortTitle, learningGoal, routeIds, resourceIds, commands, requirementRefs, diagramRefs]) => ({
  id, version: '1.1.0', title, shortTitle, learningGoal, modelVersionRange: '1.1.x', routeIds: [...routeIds], resourceIds: [...resourceIds],
  preconditions: ['모델의 모든 참조가 존재한다.', '경로의 연결·네트워크·프로토콜 조건을 충족한다.'],
  assumptions: id === 'S-04' ? ['shared-dp', 'cp-management'] : id === 'S-07' ? ['running-services'] : id === 'S-08' || id === 'S-01' || id === 'S-05' ? ['data-migration'] : ['simulation-only'],
  verificationScope: '결정적 모델 시뮬레이션 · 제품 통합 미검증',
  parametersSchema: { type: 'object', additionalProperties: false, properties: {
    targetTopology: { type: 'string', title: '대상 배치', enum: ['single-host', 'tiered'] },
    pluginId: { type: 'string', title: '추가할 플러그인' }, providerId: { type: 'string', title: '대상 Provider 또는 등록 자원 ID' },
    targetHostId: { type: 'string', title: '이관 대상', enum: ['machine-a', 'machine-b', 'machine-c'] },
  } },
  defaultParameters: id === 'S-03' ? { pluginId: 'builtin/redis' } : id === 'S-05' ? { providerId: 'external-postgres' } : {},
  commands: [...commands], expectedAssertions: ['모든 이벤트는 simulationOnly=true다.', '같은 입력은 같은 이벤트와 최종 상태를 만든다.', '모델에 없는 연결은 실패한다.'],
  failureCases: ['connection-missing', 'network-membership-missing', 'protocol-incompatible'], requirementRefs: [...requirementRefs], diagramRefs: [...diagramRefs],
}));

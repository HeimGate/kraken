# 구현 아키텍처

배치와 실제 요청 경로는 [DIAGRAMS.md](DIAGRAMS.md)의 13개 다이어그램을 먼저 읽는다. 아래 개요도는 논리적인 호출 관계이며 머신·네트워크 배치를 대체하지 않는다.

## 1. 구성

```mermaid
flowchart TD
    CLI["CLI"] --> API["공통 API"]
    WEB["Web Console"] --> API
    TUI["TUI"] --> API
    API --> CORE["검증 · Plan · 영구 Job 실행"]
    CORE --> STORE["SQLite · 설정 Revision · 작업 이벤트"]
    CORE --> REGISTRY["구성 요소 · Provider · 관리 어댑터"]
    REGISTRY --> SWARM["Swarm Manager API"]
    REGISTRY --> KUMA["Kuma API"]
    REGISTRY --> HOST["호스트 SSH 작업"]
    REGISTRY --> EXT["외부 제공자 API"]
```

하나의 Infra Server 프로세스로 시작한다. API, Planner, Executor, Observer, Plugin Registry, Scheduler는 내부 모듈이다. 역할이 다르다는 이유만으로 프로세스·DB·Queue를 각각 추가하지 않는다.

서버는 Linux ops 호스트의 systemd 서비스로 실행하는 것을 기본 구현안으로 한다. localhost/Unix Socket 접근과 관리 경로 접근을 분리한다. .mgmt 프록시에서 호스트의 내부 API 엔드포인트로 접속할 방법을 설정한다. Web Console 정적 파일을 서버에 내장해도 된다.

## 2. 상태와 실행 흐름

1. YAML/UI 입력 → 표준 모델 정규화 → JSON Schema와 제품별 검증.
2. 현재 관측 상태 및 직전 관리 상태와 비교하여 Plan 생성.
3. Plan에 기준 Revision, 제품/플러그인 버전, 작업과 의존성, 생성/변경/제거/이관 요약 기록.
4. Apply 시 Revision 및 Plan 유효성 검사, 환경 단위 실행 잠금, 영구 Job 생성.
5. 의존성에 맞춰 실행하고 외부 작업 전후 상태·체크포인트 기록.
6. Job/Event를 SSE와 조회 API로 제공.
7. 관측 결과를 desired/applied/observed로 구분하여 갱신.

계획 단계는 실제 DB 생성·삭제·이미지 배포 같은 변경을 실행하지 않는다. 원격 조회나 연결 검사 여부는 작업 성격을 표시한다.

UI에서 구성 요소를 추가한 후 같은 설정을 CLI로 Apply해도 중복 자원이 생기지 않아야 한다. 자원 ID와 소유권을 안정적으로 유지한다.

## 3. 데이터 모델

| 엔터티 | 핵심 정보 |
| --- | --- |
| Environment | ID, 이름, 설정 Revision, 토폴로지 |
| DesiredRevision | 정규화한 설정, 작성자, 작성 시점, 해시 |
| Resource | 고유 ID, 종류, 소유 환경, Provider, 관리 외부 ID |
| ObservedState | 자원 상태, 확인 시각, 오류, 실제 버전 |
| Plan | 기준 Revision, 변경 요약, 작업 DAG, 잠긴 버전, 유효성 |
| Job | 상태, Plan ID, 시작/종료, 취소 요청, 오류 |
| JobStep | 작업 유형, 멱등성 키, 시도 횟수, 체크포인트 |
| JobEvent | 단조 증가 이벤트 ID, Job ID, 단계, 시각, 내용 |
| ManagementEndpoint | 원본 자원 ID, 관리 방식, 주소, 상태, 공유 도구 참조 |
| PluginInstallation | 플러그인 ID/버전, API 호환 버전, 기능, 설치 상태 |
| BackupRecord | 원본 자원, 방식, 위치, 상태, 복원 검증 결과 |
| SecretReference | 참조 정보; API에서 원문을 반환하지 않음 |

일반 API 응답·SSE·Plan 출력에서 비밀번호/토큰/비밀키를 제거한다. Seed/SSH/제공자 자격증명은 설정의 secretRef로 연결하며 Vault가 아직 설치되지 않았을 때의 제한된 로컬 Bootstrap 저장 방법을 문서화한다.

## 4. API 계약 초안

아래는 구현을 시작하기 위한 계약이다. 필요하면 호환성을 유지하는 범위에서 세부 경로를 정리하고 OpenAPI와 SDK를 함께 갱신한다.

| API | 역할 |
| --- | --- |
| GET /v1/environments | 환경 목록 |
| GET /v1/environments/{id} | 구성 Revision과 상태 |
| POST /v1/environments/{id}/plans | 입력 Spec과 기준 Revision으로 Plan 생성 |
| GET /v1/plans/{id} | Plan 상세와 변경 영향 |
| POST /v1/plans/{id}/apply | 202 + Job ID 반환 |
| GET /v1/jobs/{id} | 작업 상태와 단계 |
| GET /v1/jobs/{id}/events | SSE, Last-Event-ID 기반 재연결 |
| POST /v1/jobs/{id}/cancel | 안전한 중단 요청; 이미 완료된 외부 작업은 취소되지 않음 |
| GET /v1/environments/{id}/resources | 원하는/적용한/관측한 자원 |
| GET /v1/environments/{id}/topology | 호스트·네트워크·서비스·연결 그래프 |
| GET /v1/environments/{id}/management/endpoints | 동적으로 생성한 관리 항목 |
| GET /v1/plugins | 설치한 플러그인과 지원 기능 |
| GET /v1/plugins/{id}/schema | JSON Schema와 UI 힌트 |
| POST /v1/plugins | 관리자가 제공한 플러그인 설치 작업 |
| POST /v1/connections/validate | 제공자/접속 설정 검증 |

Apply 요청은 요청 ID로 중복 제출을 처리한다. 기준 Revision 충돌은 명시적인 Conflict 응답을 제공한다. 완료는 HTTP 요청 성공과 구분한다. 공통 오류에는 code/message/resourceId/stepId/retryable 필드를 제공한다.

SSE의 전달 재개를 지원하되 이벤트 구독을 Job 실행의 생존 조건으로 삼지 않는다. 느린 구독자가 Executor를 멈추지 않도록 한다.

## 5. Job 실행

- 상태 예시: queued, running, succeeded, failed, cancel-requested, cancelled, needs-attention.
- 단일 서버에서도 DB 잠금/실행 소유권으로 같은 환경의 충돌하는 Apply를 직렬화한다.
- 외부 호출과 DB 기록 사이에 장애가 생길 수 있다. 재시작 시 관측으로 생성 여부를 확인한 후 재시도한다.
- 자동 재시도 가능 여부, 취소 가능한 경계, 보상 작업 가능 여부를 각 Step이 선언한다.
- 서버 복구 후 재개할 수 없는 단계는 needs-attention으로 표시하고 이유를 제공한다.
- 데이터 스키마 변경과 볼륨 이동을 일반 컨테이너 이미지 롤백과 동일하게 취급하지 않는다.
- 데이터 제거는 기본 정리 동작에서 제외한다. 외부 reference 자원은 실제 삭제하지 않는다.

## 6. 플러그인 계약

기본 제품은 Provider Registry에 등록한다. 프런트엔드나 핵심 Planner가 제품명 switch로 배포·관리 방법을 결정하지 않는다.

### Descriptor

- pluginId, pluginVersion, pluginApiVersion.
- engine, supportedDeploymentModes, protocols, testedCompatibility 범위.
- configSchema, uiHints, 민감 정보 입력 정의.
- capabilities: provision, reference, management, backup, restore 등.
- 제품 버전별 이미지/포트/헬스체크/설정 템플릿.
- 관리 방식과 어댑터, 공유 범위 및 의존 자원.

### Provider

```text
Describe() -> Descriptor
Validate(config, environment) -> ValidationResult
Plan(desired, observed, environment) -> ResourcePlan
Observe(resourceRef) -> ObservedState
ResolveConnection(bindingContext) -> ConnectionSpec
ManagementAdapter? -> ManagementPlan
BackupAdapter? -> BackupPlan / RestorePlan
```

단순 Provider는 Schema + 선언형 템플릿으로 구현할 수 있다. 실행형 Provider는 별도 프로세스와 버전이 있는 RPC 계약을 사용하는 방향으로 설계한다. 초기에 사용할 프로토콜은 ADR에 고정하고 버전/기능 협상과 오류 형식을 검증한다.

Provider는 요구 자원과 작업을 선언하고 공통 엔진이 placement/network/secret/ownership을 적용한다. 새 제품이 자체적으로 UI나 TUI 코드를 수정해야만 설치될 수 있는 구조는 피한다.

외부 플러그인은 인프라 권한을 갖는 코드다. UI 열람만으로 실행 파일을 설치·실행하지 않는다. 관리자가 등록한 버전 고정 패키지를 처리하며 설치/활성화 상태를 기록한다.

## 7. 동적 관리 어댑터

Embedded는 실제 제품에 있는 UI/API의 라우팅과 필요한 활성화 설정을 제공한다. Companion은 .mgmt의 앱·볼륨·연결 등록을 계획한다. External-link는 외부 도메인을 표시한다. None은 미지원 상태다.

- 고유 resource ID로 충돌 없는 관리 주소를 만든다.
- 네트워크 공개 여부와 관리 접근 정책은 관리 앱의 존재 여부와 분리한다.
- 제품 UI가 호출하는 API와 기준 URL까지 검증한다. RustFS의 콘솔/서비스 연결과 Keycloak의 관리 호스트/공개 Admin API 제한 같은 제품별 요구를 어댑터가 처리한다.
- 별도 관리 앱의 DB 연결도 일반 Connection Binding을 이용하고 필요한 DP 경로를 생성한다.
- 어댑터가 여러 타깃 등록을 실제 지원할 때만 앱을 공유한다. 공유 대상 제거는 연결 등록과 참조를 정리하며 앱의 남은 의존성을 검사한다.
- Web Console은 관리 항목을 검색·필터링하고 준비 중/실패/미지원 상태를 보여준다. 제품별 상세 UI를 복제하지 않는다.

## 8. 부팅 의존성과 접근

초기 설치기는 SSH로 호스트 조건, 디렉터리, 서버 설치를 준비한다. 서버의 Unix Socket/로컬 Bootstrap 자격증명으로 초기 구성 작업을 수행한다. 이후 Swarm, 제품별 저장소/CP, DP/라우팅, 정상 인증 경로를 구성한다.

호스트 서비스와 Docker Socket은 Web 브라우저에 직접 제공하지 않는다. 정상 관리 API는 .mgmt 경로에서 인증한다. Keycloak 정상화 전의 Bootstrap 접근을 설치 후에도 공개 경로로 남기지 않는다. 로컬 복구 경로는 유지한다.

Kuma 관리 API를 mgmt-dp로 전달하는 설정은 CP와 DP가 준비된 후 적용한다. DP 자신이 설정을 받는 연결까지 DP 경유로 만들지 않는다. 최초 CP 초기화와 장애 복구에는 직접 내부 관리 접근 경로가 필요하다.

## 9. Web Console 요구 화면

1. 환경 개요: 토폴로지, 자원 수, 실패/진행 작업, 최근 관측 시각.
2. 배치/네트워크 그래프: 호스트/영역/서비스/DP, 외부 자원 및 연결. 선택한 요소의 상세 패널 제공.
3. 구성 요소 추가/편집: 플러그인 스키마 기반 폼과 의존성 설명.
4. DB/외부 자원 연결: engine/provider/lifecycle, 연결 검사와 서비스 Binding.
5. 관리 도구: 서버가 반환한 동적 목록과 관리 상태.
6. 변경 계획: 생성/변경/제거/이관과 영향을 받는 자원.
7. 작업 상세: 단계별 상태, 로그·이벤트, 실패 원인, 재시도 가능 여부.
8. 백업: 대상/Repository/주기/기록/복원 검증.
9. 플러그인: 버전/지원 기능/설정 스키마/설치 상태.

## 10. 제안 저장소 구조

기존 저장소가 없다면 아래 정도로 시작할 수 있다. 패키지명 자체는 확정 요구가 아니다.

```text
cmd/infra/                 CLI, server, bootstrap 진입점
internal/api/              공통 API와 인증
internal/domain/           표준 모델, Revision, 자원 소유권
internal/planner/          검증, Diff, 작업 DAG
internal/jobs/             영구 작업 실행과 이벤트
internal/store/            SQLite와 Migration
internal/providers/        제품·배포 어댑터
internal/management/       관리 앱과 엔드포인트 생성
internal/host/             SSH 호스트 작업
internal/observe/          실제 상태 수집
sdk/                       공통 클라이언트/플러그인 계약
web/                       Web Console
schemas/                   표준 설정·플러그인 Schema
examples/                  예제 설정
tests/integration/         실제 Docker/Kuma 통합 시나리오
docs/adr/                  중요한 구현 선택과 검증 결과
```

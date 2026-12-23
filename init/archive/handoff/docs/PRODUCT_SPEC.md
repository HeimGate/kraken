# 제품 요구사항

## 1. 목적과 범위

[확정] 개인 홈 인프라의 설치·설정·운영을 돕는 자체 호스팅 툴이다. 서비스별 제품 UI를 전부 재구현하는 것이 아니라 전체 인프라 구성과 작업을 관리하고 상세 관리 도구로 연결한다.

- R-01: 중앙 Infra Server 1개가 원하는 구성, 변경 계획, 작업, 플러그인, 관측 상태를 관리한다.
- R-02: Web Console이 주 인터페이스다. CLI는 최초 설치와 자동화·복구를 지원한다. TUI는 같은 API를 사용하는 후속 클라이언트다.
- R-03: 단일 서버 프로세스에 API·작업 실행·상태 저장·플러그인 처리를 모듈로 구성한다. 초기부터 마이크로서비스로 나누지 않는다.
- R-04: Infra Server 장애가 기존 서비스의 실행 경로를 끊지 않아야 한다. 서버는 배포·운영 제어를 담당하며 일반 앱 요청의 필수 중계기가 아니다.

## 2. 배치 모드

[확정]

- R-10: single-host는 ops/platform/workloads가 같은 머신을 사용한다.
- R-11: tiered의 기본 배치는 A=ops, B=platform, C=workloads다. 그룹과 실제 머신을 설정으로 연결하며 역할별 추가 머신을 표현할 수 있는 모델을 사용한다. 머신 추가가 HA나 데이터 복제를 자동으로 의미하지 않는다.
- R-12: hybrid는 별도 배타적 토폴로지가 아니다. 두 토폴로지에서 자원·서비스별 외부 제공자를 선택할 수 있다.
- R-13: 머신 역할, 네트워크 소속, 외부 공개 여부를 별도 속성으로 표현한다. public/static/dynamic이라는 이름만으로 노출을 결정하지 않는다.
- R-14: 모드 전환 시 로컬 데이터 이동은 명시적인 이관 작업이다. Swarm 배치 변경만으로 데이터가 이동했다고 처리하지 않는다.

## 3. 단일 인스턴스 기본값

[확정]

- R-20: Swarm Manager 1개, Infra Server 1개, 일반 구성 요소 replica 1을 기본으로 한다.
- R-21: Vault는 단일 서버와 file 저장소를 사용한다. Raft·다중 Vault 노드·외부 Vault DB를 기본값으로 도입하지 않는다.
- R-22: 상태를 가진 서비스는 호스트 로컬 영구 디렉터리를 사용하며 데이터가 있는 머신에 고정한다. 기본 루트는 /srv/homeinfra다.
- R-23: Tiered의 A는 Manager이면서 ops 컨테이너를 실행한다. B/C는 Worker다. A를 Drain 처리하여 ops 서비스가 다른 노드로 이동하게 하지 않는다.
- R-24: 호스트 로그·자원 지표를 수집할 경우 노드별 수집기가 필요하다. 노드별 수집기는 일반 replica 1 기본값과 구분하여 지원한다.

## 4. 기본 플랫폼 목록

[확정] 아래는 home-full 구성의 목표 목록이다. 각 항목을 켜고 끄거나 지원하는 제공자로 교체할 수 있어야 한다. 의존성이 있으면 검증하고 설명한다.

| 기본 실행 그룹 | 영역 | 구성 요소 |
| --- | --- | --- |
| ops | .bastion | WireGuard; SSH는 호스트 서비스 |
| ops | .mgmt | 관리용 Traefik, mgmt-dp, Grafana, Jenkins, HyperDX, 동적으로 생성된 별도 관리 앱 |
| platform | .edge | cloudflared, 공개용 Traefik, edge-dp |
| platform | .mesh-control | Kuma CP, kuma-postgres |
| platform | .auth-secret | auth-dp, Keycloak, keycloak-postgres, Vault |
| platform | .database | database-dp, app-postgres, Redis, RabbitMQ, RustFS |
| platform | .agent | agent-dp, 서버용 OTel Collector, ClickStack OTel Collector |
| platform | .agg | agg-dp, Prometheus, Loki, Tempo, ClickHouse, MongoDB |
| workloads | .svc-* | 서비스 App과 해당 영역의 공유 svc-dp |

- R-30: 네트워크는 Overlay이며 여러 머신에 걸칠 수 있다. 위 표는 기본 서비스 배치이고 네트워크를 특정 머신에 가두는 표가 아니다.
- R-31: Kuma용, Keycloak용, 업무용 PostgreSQL은 기본적으로 서로 다른 단일 인스턴스다.
- R-32: ClickStack은 Collector, ClickHouse, HyperDX, MongoDB로 구성한다. HyperDX는 .mgmt, Collector는 .agent, ClickHouse와 MongoDB는 .agg에 배치한다.
- R-33: 서버 관측용 Prometheus/Loki/Tempo/Grafana와 브라우저 수집·Replay용 ClickStack을 기본 분리한다. Tempo에 있는 데이터가 HyperDX에 자동으로 보인다고 가정하지 않는다.
- R-34: 브라우저 SDK가 보내는 데이터의 외부 수신 경로는 .edge에 제공하고 실제 Collector는 .agent에 둔다.
- R-35: 공개용/관리용 Traefik은 각각 별도 인스턴스다. 이는 역할 분리이며 HA가 아니다.
- R-36: Infra Server는 ops 머신의 호스트 서비스로 실행하는 것을 기본 구현안으로 한다. 호스트 프로세스가 .mgmt Overlay에 자동 가입한다고 가정하지 않는다. 정상 관리 경로는 .mgmt로 제공한다.

## 5. Kuma와 공유 DP

[확정된 목표 + 구현 전 호환성 검증 필요]

- R-40: go-control-plane을 새 CP로 개발하지 않고 Kuma CP를 사용한다.
- R-41: 영역별 공유 kuma-dp/Envoy 방식을 유지한다. 개별 App마다 Sidecar를 붙이는 방식으로 임의 전환하지 않는다.
- R-42: kuma-dp가 관리하는 Envoy는 해당 DP의 실행 단위다. 별도 프로세스를 임의로 또 생성해 1쌍을 2개의 독립 프록시로 오해하지 않는다.
- R-43: 공유 DP는 사용자 정의 게이트웨이 구성이다. 일반적인 Kuma Sidecar 자동 주입과 같은 지원 범위라고 주장하지 않는다. 고정한 Kuma 버전에서 다중 Inbound/Backend/Outbound와 Swarm 주소 처리를 먼저 검증한다.
- R-44: 각 DP는 자신의 영역과 .mesh-control에 연결한다. .mesh-control은 CP 연결과 DP 간 데이터 연결을 함께 운반한다. .mesh-data라는 새 필수 네트워크를 만들지 않는다.
- R-45: 초기에는 Transparent Proxy를 전제로 하지 않는다. 별도 컨테이너의 App이 접근 가능한 DP Listener 주소를 명시한다. 별도 컨테이너 사이에 127.0.0.1을 잘못 사용하지 않는다.
- R-46: 같은 영역의 직접 통신은 허용한다. 모든 트래픽이 DP를 강제로 통과하거나 컨테이너별 신원을 보장한다고 표현하지 않는다.
- R-47: DP의 Bootstrap/xDS/인증서 연결은 CP로 직접 연결한다. CP의 DB 연결도 직접 연결한다.
- R-48: Kuma 관리 GUI/API는 CP에 내장된다. 관리 요청은 .mgmt의 mgmt-dp에서 CP 관리 엔드포인트로 전달할 수 있도록 구현한다. 고정 버전의 MeshExternalService와 명시적 Outbound 지원을 검증한다. 이 구간의 TLS는 DP 간 Mesh mTLS와 구분한다.
- R-49: CP 설정과 DP 배포·갱신을 툴이 자동화한다. Swarm에 Kuma 자동 주입·자동 발견 기능이 있다고 가정하지 않는다.

## 6. 동적 관리 기능

[확정]

- R-50: 관리 화면의 제품 목록을 프런트엔드에 하드코딩하지 않는다. 선언된 구성 요소와 제품 정의에서 생성한다.
- R-51: 관리 방식은 embedded(내장), companion(별도 관리 앱), external-link(외부 콘솔), none을 지원한다.
- R-52: 별도 관리 앱은 ops의 .mgmt에 배치한다. 내장 UI/API는 실제 제품에 두고 .mgmt 관리 주소로 연결한다.
- R-53: Redis/MongoDB/PostgreSQL용 도구는 관리 어댑터로 교체할 수 있다. 초기 후보는 Redis Insight, mongo-express, pgAdmin이며 실제 버전·지원 범위·라이선스를 기록한다.
- R-54: RustFS/Vault/Keycloak/RabbitMQ/Kuma는 내장 관리 엔드포인트를 사용한다. 메뉴마다 가상의 전용 UI 컨테이너를 생성하지 않는다.
- R-55: UI뿐 아니라 해당 UI의 API, 외부 기준 URL, WebSocket, TLS 등 필요한 연결도 생성한다. 지원 여부를 어댑터가 명시한다.
- R-56: 여러 대상을 지원하는 도구의 공유 여부는 어댑터 능력에 따라 결정한다. 마지막 사용 대상이 제거되기 전에는 공유 앱을 삭제하지 않는다.
- R-57: 관리 기능을 끄는 것은 원본 DB 삭제와 다르다. 제거 시 데이터는 기본적으로 보존한다.
- R-58: 관리 상태는 준비 중/사용 가능/연결 실패/미지원 등을 구분한다. 경로 등록만으로 사용 가능이라고 표시하지 않는다.
- R-59: 등록된 구성 요소만 자동 관리한다. 네트워크 포트 스캔으로 발견한 제품을 임의 공개하지 않는다.

## 7. DB 및 제공자 확장

[확정]

- R-60: engine, provider, lifecycle(managed/reference)를 분리한다.
- R-61: 새로운 DB를 제품 정의·설정 스키마·어댑터로 추가할 수 있다. 핵심 엔진이나 UI의 제품별 switch문을 늘리는 방식에 의존하지 않는다.
- R-62: Provider는 검증, 배포 계획, 관측, 접속 정보, 선택적 관리/백업 능력을 제공한다.
- R-63: 단순 제품은 선언형 템플릿, 복잡한 제품은 실행형 어댑터를 지원할 수 있게 설계한다. 실행형 플러그인의 통신 계약과 버전 협상을 문서화한다.
- R-64: UI는 플러그인의 JSON Schema에서 폼을 생성한다. 특수 UI 확장은 선택 사항이다.
- R-65: 서비스는 요구 프로토콜/기능을 선언하고 DB Binding을 선택한다. 새 DB 설치가 앱의 SQL/드라이버 호환성을 자동으로 해결하지는 않는다.
- R-66: 기존 외부 DB를 reference로 연결했으면 환경 제거 시 실제 외부 DB를 삭제하지 않는다.

## 8. 외부 연동과 백업

[확정]

- R-70: 앱별 DB·파일 저장소·외부 실행 환경을 선택할 수 있다. 전체 DB를 한 번에 Supabase로 치환하는 전역 토글만 제공하지 않는다.
- R-71: Vercel 같은 외부 실행 환경은 Swarm Node/컨테이너/DP로 위장하지 않는다.
- R-72: 초기 외부 자원 연결은 reference부터 제공하고, 생성·삭제 기능은 지원하는 Provider에만 명시적으로 제공한다.
- R-73: 서비스의 기본 저장소와 백업 Repository를 구분한다. S3를 기본 저장소로 쓰는 것과 백업 목적지로 쓰는 것은 별도 설정이다.
- R-74: 백업은 해당 제품의 일관성 있는 Export/Snapshot 방식으로 수행한다. 실행 중인 DB의 파일을 복사한 것만으로 정상 백업을 주장하지 않는다.
- R-75: 백업 Job은 데이터에 접근 가능한 호스트/환경에서 실행한다. A의 서버가 B의 Bind Mount를 로컬 경로로 읽는다고 가정하지 않는다.
- R-76: 백업 주기·시간대·보존·복원 검증 결과를 기록한다. 미지원 복원 기능은 명시한다.

## 9. 서버·클라이언트와 운영

[확정]

- R-80: 긴 작업은 영구 Job으로 수행하고 브라우저/CLI 종료 후에도 계속된다.
- R-81: 동일 환경의 충돌하는 적용 작업을 직렬화하고 Plan의 기준 Revision을 검사한다.
- R-82: 작업 재시도는 관측·체크포인트·멱등성 키를 사용한다. exactly-once 실행이나 모든 변경의 자동 롤백을 보장하지 않는다.
- R-83: YAML 입력과 UI 입력은 하나의 표준 모델로 정규화한다. 저장된 설정 Revision이 기준이며 YAML은 Import/Export와 자동화 인터페이스다.
- R-84: 최초 설치·복구는 Unix Socket/SSH로 접근할 수 있어야 한다. Keycloak/Traefik/Kuma 설치 전에 해당 제품의 정상 동작을 요구하지 않는다.
- R-85: 정상 Web Console/API 접근은 .mgmt의 관리 경로와 인증을 사용한다. 공개 .edge에 관리 API를 기본 노출하지 않는다.
- R-86: Drift 관측은 원하는 구성과 실제 상태를 구분해 보여준다. 초기 기본 동작은 차이 보고이며, DB 삭제나 데이터 이동을 자동 복구로 실행하지 않는다.

## 10. 제안 기본값

[제안 기본값: 사용자 직접 확정은 아님]

- 기존 저장소가 없으면 서버/CLI는 Go, Web Console은 TypeScript/React를 기준으로 시작한다. 현재 지원 버전과 의존성은 구현 시 검증하고 고정한다.
- 서버 API는 OpenAPI로 정의하고 REST + SSE를 사용한다. 초기에는 WebSocket·gRPC를 필수로 만들지 않는다.
- 상태 저장소는 로컬 SQLite 1개로 시작한다. 외부 PostgreSQL/RabbitMQ가 없어도 서버가 시작된다.
- Web 정적 파일은 서버가 함께 제공할 수 있다. 별도 프런트엔드 서버는 필수가 아니다.
- 호스트 조작은 초기 SSH 방식을 사용한다. 전용 Node Agent는 후속 확장이다.
- 공개/관리 Traefik 설정은 툴이 관리하는 자원과 게이트웨이 정보에서 생성하는 방식을 우선 검토한다. Swarm Provider를 사용한다면 Worker에서 Manager API 접근 방식까지 실제로 해결해야 한다.

## 11. 초기 범위에서 제외하는 것

- 요청하지 않은 HA, 다중 Manager, Vault Raft 클러스터, Kubernetes 전환.
- 모든 벤더·클라우드의 실제 생성 API를 첫 단계부터 지원하는 것.
- DB 간 자동 SQL 변환, 앱 코드 자동 포팅.
- Grafana·HyperDX·벤더 관리 UI 전체를 새 Console에 복제하는 것.
- 화면 목업만으로 배포 성공을 표시하는 것.

## 12. 인증 구성의 경계

[확정된 기존 인프라 방향]

- R-90: 여러 서비스 도메인은 하나의 Keycloak 배포를 공유할 수 있도록 구성한다. Realm과 Client는 설정에서 분리하며 도메인마다 Keycloak 서버를 강제로 추가하지 않는다.
- R-91: 공개 로그인 엔드포인트와 관리 UI/API 접근을 구분한다. 관리 호스트명 설정만으로 공개 경로의 Admin API가 차단되었다고 판단하지 않는다.
- R-92: Kuma의 서비스 연결·mTLS와 앱 사용자의 인증·인가를 구분한다. DP 설정만으로 사용자의 리소스 권한 검사를 완성했다고 표현하지 않는다.
- R-93: OPA/Cerbos를 기본 필수 요소로 추가하지 않는다. 기존 앱의 세부 권한 로직을 이 인프라 툴이 자동으로 구현한다는 범위도 포함하지 않는다.

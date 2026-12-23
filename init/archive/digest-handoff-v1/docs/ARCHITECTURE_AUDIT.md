# 설계 정합성 재검토

2026-10-28 · 모델 1.1.0 · 근거: `../../handoff/AGENTS.md`, `WEBSITE_AGENT_START.txt`, `PRODUCT_SPEC.md`, `ARCHITECTURE.md`, `DIAGRAMS.md`, Mermaid 원본 13개, Explorer 명세·데이터 계약·W 검수.

## 결론

기본 A/B/C 역할, Infra Server와 Swarm Manager의 단일 인스턴스, 영역별 공유 DP, 내장 관리 UI, 서비스별 Hybrid 선택은 전달 설계를 유지했다. 그러나 이전 구현에는 조건부 수집기를 기본 배포로 단정하고, 두 전용 DB의 관리 경로를 잘못 생성하며, 배치 변경과 실제 데이터 위치를 혼동하는 오류가 있었다. 이전 W-22 통과 표시는 이 오류들을 검출하지 못한 불충분한 검수였다.

이번 검토는 단순히 기존 테스트가 통과하는지 확인하지 않았다. 문서의 조건과 각 구성 요소·실제 경로를 다시 비교하고, 기본 시나리오 밖의 모든 연결과 반례를 검사해 아래 오류를 수정했다. 원본 전달 자료의 아키텍처·Mermaid·요구사항은 수정하지 않았다.

## 발견한 문제와 수정

| 문제 | 이전 구현의 재현 근거 | 수정 | 근거 / 검수 |
| --- | --- | --- | --- |
| 조건부 OTel 수집기를 고정 서비스로 표시 | 기본 설정에서 A/B/C에 `host-otel-*`를 항상 생성하고 설치 방식을 `host-service`로 고정 | 기본 `hostTelemetry=false`. 구성 비교에서 선택한 호스트 프로세스 예시에만 생성. 카드·상세·이벤트·Agent JSON에 `definitionStatus=assumption`, 미검증 근거 표시 | R-24, D-09, W-02/05/22 |
| SSH 접속 기능을 추가 실행 자원으로 계산 | 각 머신의 `ssh-*` 카드가 `executionCount`에 포함 | `hosts[].bootstrapAccess`로 접속 경로를 설명. 별도 배포 카드·replica에서 제외. 기본 실행 단위 44→38; 명세상의 Infra Server/Manager 및 플랫폼 서비스는 유지 | R-20/84, D-12, W-04/05 |
| 전용 PostgreSQL 관리 경로가 잘못된 네트워크를 사용 | `manage-kuma-postgres-target`, `manage-keycloak-postgres-target`가 `.database` 소속을 요구해 기본 모델에서도 `network-membership-missing` 발생 | 실제 대상 영역에서 경로 계산. Keycloak DB는 `auth-dp/.auth-secret`, Kuma DB는 `mgmt-dp/.mesh-control`의 명시적 관리 접근 예시. 새 네트워크·CP Sidecar를 추가하지 않음. 실제 접근/ACL은 `management-adapters` 미검증 상태 유지 | R-31/46/52/53, D-07/08, W-09/22 |
| 직접 모드 전환에서 데이터가 이동한 것으로 표시 | 상단 Single Host 선택이 `persistence.hostId`까지 B→A로 즉시 재계산. Single Host에서 S-08을 실행하면 대상 외 볼륨의 원본도 사라짐 | `planConfigurationChange`와 `configuration.dataOrigins`로 모든 원본 볼륨 유지. 원하는 배치와 이관 필요 상태 분리. 원본 호스트가 현재 배치에서 빠져도 `retainedDataHosts` 보존. 미이관 DB로 요청하면 구조화된 실패 | R-14/22/75, D-13, W-16/18/19 |
| 관측 경로가 DP 네트워크 오류를 우회 | `pipeline-summary-via-shared-dp` 연결이 `networkId=null`이어서 `agg-dp` 소속 제거 후에도 S-06 성공 | 기존 `agent-dp`, `agg-dp`, `mgmt-dp` 홉을 모델에 명시하고 실제 소속 검사. Grafana 조회도 검사. 저장 제품별 미정 프로토콜은 `adapter-defined`와 미검증 근거로 표시 | R-33/44, D-09, W-08/14 |
| 단일 CP 및 보호된 배치 제약 누락 | `builtin/kuma` 추가로 두 번째 CP를 만들 수 있었고 Import가 Infra Server/Manager를 C로 옮기는 설정을 허용 | 두 번째 CP 생성 차단. Infra Server/Manager/Companion의 ops 배치 검증, 알려지지 않은 자원·호스트·ID 충돌 거부. 모델 검사에 단일 인스턴스·Vault file·replica 제약 포함 | R-20/21/36/41/52, W-04/13/22 |
| DB Binding이 제품 이름 분기에 묶임 | `local-postgres/external-postgres/redis/acmedb` 분기만 사용. 추가 DB를 선택할 수 없고 같은 연결 ID의 대상 변경이 Diff에서 누락 | 등록 자원과 Descriptor로 선택 목록·호환성·경로 생성. 전용 CP/Keycloak DB는 업무용 선택에서 제외. Descriptor-only는 프로토콜 선언이 맞아도 실행 미지원. 연결의 대상/프로토콜/네트워크 변경도 Diff에 포함 | R-31/61/65, D-10, W-12/13/18 |
| 시나리오 설명·상태가 선택과 불일치 | S-05에서 같은 로컬 DB를 선택해도 외부 reference와 이관 필요를 주장. 외부→로컬 전환 후 제거된 ID를 강조. S-07의 경로 실패 후 `requestAvailable=true` 유지 | 실제 수명주기·변경 유무에 따라 설명과 이관 상태 계산. 남아 있는 자원만 강조하고 원본 ID는 메시지 인자로 보존. 경로 실패 시 요청 가능 상태를 false로 변경 | R-04/12/60, S-05/07, W-06/08 |
| 다른 관점의 Export·화살표가 구조를 오해하게 함 | 네트워크 Mermaid에서 하나의 DP를 여러 subgraph 안에 재선언. 응답 이벤트에도 요청 방향 화살표 사용 | Mermaid는 자원을 한 번 선언하고 다중 네트워크 소속을 별도 관계로 표현. 요청 관점은 실제 경로의 자원만 출력. 응답 화살표는 현재 이벤트 방향을 사용 | R-42/44, W-04/06/18/22 |
| 일부 상세 설명과 근거가 고정 문구에 의존 | Hybrid에서도 가이드가 로컬 DB 경로를 단정. 제어·백업 연결의 기본 D-ID가 사용자 요청 D-06으로 처리. 엔드포인트 단독 조회 누락 | 현재 모델에서 가이드·Binding 설명 생성. 연결 목적과 경로의 근거를 합성. 정상 Infra Server 관리 경로와 공개 로그인 분기 명시. 엔드포인트 소유자·의존성·구현 가정을 상세와 JSON에서 확인 | R-01/36/85/90/91, W-05/11/22 |

## 유지한 설계

- Tiered는 A=ops+Manager(active), B=platform Worker, C=workloads Worker다. Single Host는 같은 역할과 논리 자원을 한 머신에 모은다.
- Infra Server/SQLite와 Manager는 각각 하나다. 요청 경로는 Infra Server를 경유하지 않는다. 내부 API/Planner/Job/Observer/Scheduler/Registry는 별도 컨테이너가 아니다.
- 각 공유 DP/Envoy는 한 실행 단위이며 자기 영역과 `.mesh-control`에 연결한다. `.mesh-control`은 xDS와 DP 간 데이터 연결을 모두 운반한다. CP에 새 DP를 붙이지 않았다.
- Kuma·Keycloak·업무 PostgreSQL은 별개다. Vault는 단일 서버/file이다. 공개용·관리용 Traefik은 역할별 두 인스턴스다.
- Companion은 ops/.mgmt에 생성하고, Embedded UI/API는 원본 제품에 둔다. 관리 해제는 원본 DB 삭제가 아니다.
- Hybrid는 머신 배치와 독립이며, 서비스 A DB를 외부화해도 B·전용 DB·Object Storage·외부 Runtime은 함께 변경하지 않는다. 외부 자원은 reference이며 Swarm Node/DP로 세지 않는다.
- 서버 관측은 Prometheus/Loki/Tempo/Grafana, 브라우저 Replay는 ClickHouse/HyperDX, HyperDX 앱 상태는 MongoDB로 구분한다.
- 데이터 원본, 원하는 배치, Export, Repository 업로드, 합성 복원 검증은 서로 다른 상태다.

## 검증

- `tests/architecture-audit.test.mjs`: 위 오류의 반례 12개. 36개 구성의 모든 연결·관리 경로, 두 배치×Hybrid×선택 수집 예시의 모든 S-ID 양성 이벤트, 내장 제품 추가 경로 검사.
- 기본 모델의 107개 연결에서 네트워크·엔드포인트·프로토콜 오류가 없다. 이는 모델 계약 검사이며 실제 통신 검증이 아니다.
- `tests/browser/architecture-audit.spec.mjs`: 기본 카드/조건부 예시, 실제 모델 다운로드의 원본 데이터 위치, 동적 Binding 목록, 단일 CP 제한, 응답 화살표 방향을 데스크톱·모바일에서 검사한다.
- 전체 Unit/Contract 및 Browser 최종 결과는 [REQUIREMENTS_STATUS.md](/docs/REQUIREMENTS_STATUS.html)에 기록한다.

## 남아 있는 범위와 미확정 사항

1. OTel 수집기의 제품 버전, 호스트 프로세스/컨테이너 설치 방식, 호스트→Collector 수신 경로는 확정하지 않았다. 선택 예시는 이를 가정으로 표시한다. 전용 관리 Node Agent는 추가하지 않았다.
2. 실제 Docker/Swarm/Kuma/DB/외부 제공자 통합은 실행하지 않았다. 공유 DP, MeshExternalService, 전용 DB 관리 접근, Exporter, 제품 UI/API/WebSocket/TLS/인증·ACL은 미검증이다. 공개 로그인과 관리 엔드포인트를 분리한 모델만으로 실제 Admin API 차단을 보장하지 않는다.
3. R-11의 역할별 추가 머신·임의 역할 매핑 편집은 현재 resolver/UI에 구현하지 않았다. 이번 사이트의 배치 예시는 Single Host와 고정 A/B/C다. 이를 제품 전체 요구사항 완료로 보고하지 않는다.
4. 사용자 Descriptor는 선언 전용이며 실제 실행 어댑터는 없다. 초기 폼은 primitive/enum을 지원한다. 실제 Infra Server/영구 Job/API·라이브 관측·데이터 이관은 웹사이트 범위 밖이다.
5. 모델/시나리오 버전은 1.1.0이다. 이전 버전의 이벤트와 단계가 동일하다고 취급하지 않으며, 1.0.0 Snapshot/공유 링크는 버전 불일치로 거부한다. 새 Export를 기준으로 재현한다.

남은 항목은 확정 설계를 다른 구조로 대체한 결정이 아니다. 아직 구체화·구현·실제 검증하지 않은 범위다.

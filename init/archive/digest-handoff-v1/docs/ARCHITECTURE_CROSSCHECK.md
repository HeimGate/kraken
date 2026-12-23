# 원본 아키텍처와 공통 모델 대조

근거는 `../../handoff/docs/PRODUCT_SPEC.md`, `DIAGRAMS.md`, 13개 `diagrams/*.mmd`다. 원본은 수정하지 않았다. 아래 표는 모델 정합성과 설명 범위이며 실제 인프라 구현의 A-ID 검수가 아니다. 2026-10-28 전체 재검토의 발견 사항·수정·남은 범위는 [ARCHITECTURE_AUDIT.md](ARCHITECTURE_AUDIT.md)에 기록한다.

| 그림 | 모델/화면에서 확인할 요소 | 유지한 제약 / 검증 |
| --- | --- | --- |
| D-01 | `infra-server`, `cli`, 공개 요청 route, S-07 | 공통 API와 하나의 서버. 일반 사용자 요청은 서버를 경유하지 않음. 제어 서버 중단 후 요청 독립성 계약 테스트. |
| D-02 | `infra-server.modules`, `internalStorage`, `metadata.jobContract` | API/Planner/Job/Observer/Scheduler/Registry는 내부 모듈. SQLite 1개. 별도 마이크로서비스/DB/Queue 미추가. |
| D-03 | Single Host, `groups`, S-01 | ops/platform/workloads가 머신 A에 함께 배치. 논리 ID/네트워크 유지. 호스트 프로세스와 Overlay 경계 분리. SSH는 호스트 접속 기능이며 조건부 수집 예시는 기본 미선택. |
| D-04 | 기본 Tiered 그래프, `hosts` | A=ops+Manager(active), B=platform Worker, C=workloads Worker. 기본 replica 1, 추가 머신=자동 HA 아님. |
| D-05 | Hybrid, `bindings`, `external-*`, S-05 | 배치와 독립. 서비스 A만 외부 DB로 변경 가능. 외부 Runtime/Storage는 Swarm/DP로 위장하지 않음. 원본 reference 보존. |
| D-06 | `public-request`, `database-request`, `login`, S-02 | Cloudflare→Tunnel→공개 Traefik→edge DP→svc DP→App. 같은 svc DP의 DB Outbound. 응답은 기존 연결. 공유 Keycloak과 앱 인가 구분. |
| D-07 | 동적 `management`, 관리 route, S-03 | Companion은 ops/.mgmt, Embedded는 원본 제품의 UI/API. 마지막 타깃까지 공유 도구 보존. 관리 해제와 DB 삭제 분리. |
| D-08 | `kuma-cp.admin`, `kuma-cp.xds`, DP별 xDS, `mesh-data`, S-04 | GUI/API/xDS가 같은 CP. xDS는 직접 CP 연결. 관리 HTTPS와 DP mTLS 구분. .mesh-control은 제어와 데이터 겸용. 가상 CP Sidecar 없음. |
| D-09 | `server-*`, `browser-replay`, `hyperdx-state`, S-06 | OTel/Prometheus/Loki/Tempo/Grafana와 ClickStack 분리. Replay=ClickHouse, HyperDX 상태=MongoDB. 문서에서 생략한 기존 공유 DP를 실행 모델에 명시. 모든 Overlay 소속 검사. 미정 제품별 프로토콜은 adapter-defined로 표시. |
| D-10 | Descriptor 등록, Schema 폼, 자원 기반 Binding, capabilities, S-03/S-05 | 제품별 UI switch 대신 선언 Registry. Acme 가상 예제는 descriptor-only. 호환 프로토콜을 선언해도 실행 미지원. 실제 실행 어댑터 없음. |
| D-11 | `metadata.jobContract`, 내부 Job 모듈, S-07 설명 | 실제 서버의 Revision/환경 잠금/체크포인트/REST+SSE 계약을 모델 메타데이터로 보존. 웹 JS가 영구 Job을 실행한다고 주장하지 않음. 실제 Job 엔진은 별도 범위. |
| D-12 | 호스트 `bootstrapAccess`, `dependencies`, host bridge, 가이드 | 최초 호스트 서버 접근은 Docker/Keycloak/DP에 의존하지 않음. SSH 접속 기능을 별도 배포 replica로 세지 않음. 정상 관리 경로와 SSH/Socket 복구 구분. 관리 Host bridge는 명시적인 가정. |
| D-13 | `dataOrigins`, `persistence`, `retainedDataHosts`, UI 전환/S-08 | `/srv/homeinfra`와 원본 host 보존. 직접 UI 전환과 모든 시나리오에서 원하는 배치와 원본 데이터 위치 분리. 미이관 배치의 요청 성공 차단. Export/Upload/Restore 상태 분리. 원본 호스트에서 Export. 저장소와 백업 Repository 분리. |

PostgreSQL 세 인스턴스(`kuma-postgres`, `keycloak-postgres`, `app-postgres`)는 별개다. Vault=file 단일 서버. 모든 공유 DP는 자기 영역과 .mesh-control을 사용하고 Envoy를 별도 실행 단위로 세지 않는다. `mgmt-traefik`과 `public-traefik`은 역할을 분리한 두 인스턴스이며 HA가 아니다. 네트워크는 특정 머신이나 인터넷 공개 여부를 뜻하지 않는다.

Kuma 공유 게이트웨이, MeshExternalService, 다중 Listener, 관리 UI/API/기준 URL/WebSocket/TLS, 실제 수집/백업/복원 및 제품별 이미지/라이선스는 실제 통합 미검증이다. 사이트가 이를 성공 상태로 표현하지 않도록 supportStatus/implementationStatus와 simulatedStatus를 구분한다.

R-11의 역할별 추가 머신과 임의 그룹/호스트 매핑 편집은 현재 resolver/UI에 미구현이다. Single Host 및 기본 A/B/C 대조 결과를 전체 제품 요구사항 완료로 해석하지 않는다.

# Explorer 요구사항 구현·검증 결과

2026-10-28 · Schema 1.0 / 모델·시나리오 버전 1.1.0 · 설명·탐색·시뮬레이션 웹사이트 범위.

공통 모델과 S-01~S-08을 구현했다. 아래의 통과는 **웹사이트 W 검수**이며 실제 관리 툴의 A-ID, Docker 배포 성공 또는 Kuma 제품 호환성 검증을 뜻하지 않는다.

## 검수 결과

| ID | 결과 | 구현 위치 | 실행 검증 / 범위 |
| --- | --- | --- | --- |
| W-01 | 통과 | `src/App.tsx`, `components/Graph.tsx` | 기본 Tiered A/B/C 역할, Single Host/Tiered, 요청 재생, 전체 구조/관리 추가 시작 동작을 desktop/mobile Chromium에서 확인. |
| W-02 | 통과 | `core/model.ts`, `simulation.ts` S-01 | 토폴로지 전환에도 논리 ID/네트워크 동일. 선택한 호스트 수집 예시만 재계산. SSH는 호스트 접속 기능이며 실행 자원에서 제외. Unit + browser 모드 전환. |
| W-03 | 통과 | `Configuration.hybrid`, `bindings` | 두 배치에서 Hybrid 독립. DB/기본 파일 저장소/Web Runtime 개별 선택. 서비스 A 외부 DB 변경 후 B/전용 DB/Storage/Runtime 보존. Unit + browser. |
| W-04 | 통과 | `executionCount`, zone UI | 접힘/펼침 자원 수 불변. 기본 실행 단위 38개, 선택 수집 예시만 별도 추가. 추가 CP 생성 차단. CP GUI/API/xDS와 DP Listener는 endpoint로 표현. Unit + browser. |
| W-05 | 통과 | `inspectElement`, Inspector | host/network/endpoint/purpose/requirement를 동일 객체에서 설명/JSON에 제공. 관점 전환에도 선택 유지. Unit + browser. |
| W-06 | 통과 | `runScenario`, `reduceEvents`, Player | S-02 재생/일시정지/이전/다음/초기화와 event JSON/설명/강조 동기화. Unit + browser. |
| W-07 | 통과 | `createSnapshot`, `parseSnapshot` | 동일 입력 이벤트/최종 상태 동일, 실제 다운로드→Import→Export 및 공유 링크 재실행 동일. Unit + browser. |
| W-08 | 통과 | `checkConnection`, 연결 상세 | 실제 연결·관측 DP 멤버십 제거 및 데이터 미이관 시 해당 hop에서 구조화된 실패. 브라우저에서 끊은 선의 성공 강조 없음. Unit/contract + browser. |
| W-09 | 통과 | Descriptor 기반 management resolver, 동적 관리 목록 | Redis Companion, Vault/RustFS Embedded를 구별. 전용 PostgreSQL의 실제 영역에 맞게 관리 경로 생성. .mgmt 앱/경로/메뉴를 모델에서 생성. Unit + browser(Companion/Embedded/메뉴). |
| W-10 | 통과 | managementDisabled / sharing | 관리 해제 후 원본·영구 데이터 보존. 남은 타깃이 있으면 공유 관리 앱 보존. 마지막 타깃 시 앱 등록 정리. Unit + browser. |
| W-11 | 통과 | `kuma-management`, `svc-xds`, `mesh-data` | 같은 CP의 관리 HTTPS, 직접 xDS, DP mTLS를 다른 연결로 표시. 미검증 가정 유지. Unit + browser S-04. |
| W-12 | 통과 | Binding validation, `diffModels` | 등록 DB 자원별 Binding/Provider Diff/관리 링크/이관 필요. 같은 ID의 연결 대상 변경도 비교. Redis 등 비호환 시 오류. 자동 SQL 변환·이관 없음. Unit + browser. |
| W-13 | 통과 | `registerPlugin`, Schema 폼, 플러그인 화면 | Acme Descriptor 등록→새 폼/능력 생성. descriptor-only 강제, 실제 실행 미지원. Unit + browser. |
| W-14 | 통과 | telemetry/replay routes, S-06 | Loki/Tempo/Prometheus와 ClickHouse Replay, MongoDB HyperDX 상태 구분. 기존 공유 DP를 명시하고 소속 제거 실패를 검사. Unit + browser S-06. |
| W-15 | 통과 | S-07, reducer, `.control-impact` | 제어 API 중단과 기존 요청 유지를 별도 표시. 유지 가정 명시, 브라우저 백그라운드 Job 주장 없음. Unit + browser S-07. |
| W-16 | 통과 | persistence/retainedDataHosts, S-08 | 상단 UI 전환과 모든 시나리오에서 원하는 배치와 원본 데이터 host 분리. Snapshot에 dataOrigins 보존. 미이관 DB의 요청 성공 차단. Export/Upload/Restore 상태 독립. 합성 복원 검증 뒤에도 실제 이관 필요 유지. Unit + browser S-08. |
| W-17 | 통과 | `schemas.ts`, `generate-agent.mjs`, `public/agent` | Manifest 모든 참조 파일 존재. 실제 모델/시나리오/이벤트를 Ajv로 검증. 생성 JSON과 core 결과 일치. HTTP 데이터 경로 확인. Contract + browser. |
| W-18 | 통과 | 동일 core 모델의 UI / Export | UI 추가 자원·관리 해제·Provider 설정이 다운로드 모델/Snapshot/Diff에 동일 반영. Unit + browser. |
| W-19 | 통과 | 공유 URL / Snapshot Import | 배치/Hybrid/관점/선택/시나리오/파라미터/단계/영역 접힘 복원. Import 이벤트 주장은 신뢰하지 않고 재생성. Unit + browser. |
| W-20 | 통과 | 접근 가능한 button/tab/switch, 반응형 CSS | Tab/Enter 탐색과 ←/→ 단계 제어, 선 패턴/라벨, reduced motion, 모바일 수직 목록/단계 재생, 가로 넘침 없음. Chromium desktop/mobile 검증. |
| W-21 | 통과 | 순수 core, 논리 관리 주소 | 시나리오 실행 중 fetch 없이 동작. 브라우저 테스트에서 외부 요청 없음. 실제 Docker/DB/Provider 변경 경로 없음. Unit + browser. |
| W-22 | 기본 구조 통과 / 범위 제한 | `docs/ARCHITECTURE_CROSSCHECK.md` | D-01~D-13 재대조 및 오류 반례 12개 추가. 36개 구성 모든 연결 검사. R-11의 역할별 추가 머신/임의 매핑 편집은 미구현. 자세한 결과는 docs/ARCHITECTURE_AUDIT.md. |

## 실행한 검증

- **Unit / Contract:** `npm test` — 39개 테스트. 네 가지 topology×Hybrid 조합, 모든 S-ID의 결정성/참조 무결성, 연결·네트워크·프로토콜 실패, 관리 도구 공유/보존, 데이터 원본 위치, JSON Schema, 생성 파일 동일성, Snapshot 재실행, 문서 UTF-8/원문/렌더링 계약. 설계 감사 회귀 12개에는 36개 구성의 전체 연결·호스트 수집 조건·전용 DB 관리 경로·원본 볼륨·동적 Binding·미지원·네트워크 Mermaid·양성 이벤트 참조를 포함한다.
- **Browser:** `npm run test:e2e` — Chromium desktop 1600×1100 및 mobile iPhone 13 크기/터치 에뮬레이션. 38개 항목 중 36개 통과, 2개 비대상 생략(모바일에서 제공하지 않는 데스크톱 탐색 트리와 SVG 응답 화살표). 실제 다운로드와 파일 Import, 공유 링크 새 탭 복원, Schema 폼/플러그인/동적 메뉴, 모든 시나리오, 재생/키보드/반응형, 전체화면/목록 제어, 문서 한글/anchor/다운로드 검증.
- **Build:** `npm run build` — TypeScript 검사 + Agent 데이터 생성 + Vite 프로덕션 정적 빌드. 산출물 `dist/`.
- **육안 검토:** desktop/mobile 전체 화면 캡처로 배치/글자/스크롤/선택 상세/재생기 확인. 좁은 화면은 머신 역할 목록을 먼저 보이고 상세를 접고 펼친다.

## 라이트 모드와 가독성 개선

사용자 후속 요청에 따라 기본 UI를 흰색/낮은 채도의 하늘색 바탕, 코발트 블루 주요 동작, 보라색 선택 강조로 변경했다. 구현 위치는 `src/styles.css`, `src/responsive-refinements.css`, `index.html`, `public/favicon.svg`이며 결정은 `docs/adr/002-light-mode.md`에 기록한다.

- 상세 본문 15px, 그래프 이름 desktop 14px/mobile 13px, 노드 보조 설명 12px. 이름 줄바꿈, 상세 패널 너비, 폼과 버튼 간격을 조정했다.
- 기존 18개 Chromium desktop/mobile 브라우저 테스트를 다시 실행해 모두 통과했다. 공통 모델/시뮬레이션 로직은 이번 UI 작업에서 변경하지 않았다.
- 1600px, 1440px, 820px, 390px 화면에서 가로 넘침과 메뉴 겹침을 확인했다. 주요 표본의 대비는 본문 8.89:1, 노드 이름 10.64:1, 노드 보조 설명 5.17:1, 주요 버튼 6.79:1, 단계 설명 5.60:1이었다.
- 아키텍처, 구성 비교, 플러그인, Agent Reference, Export 대화상자를 라이트 모드로 육안 검토했다. 현재 미리보기는 `docs/screenshots/`에 저장한다.

## 전체화면과 머신 목록 버튼 수정

완료 검수 ID는 W-01/W-04/W-05/W-06/W-20이다. 구현은 `src/App.tsx`, `src/useExpandedView.ts`, `src/view-controls.css`, 결정은 `docs/adr/003-explorer-controls.md`, 회귀 검증은 `tests/browser/view-controls.spec.mjs`에 있다.

- 보기 초기화에 연결되어 있던 확대 아이콘을 실제 `전체화면` 동작으로 교체했다. 브라우저 Fullscreen API 요청과 창 내부 확대 대체 레이아웃을 함께 제공한다.
- 실제 Chromium에서 `document.fullscreenElement`를 확인하고 진입/버튼 닫기/브라우저 자체 종료/Esc 종료를 검증했다. 그래프가 넓어지고 원래 스크롤·버튼 포커스·선택 ID·시나리오 단계·확대 비율이 복원됨을 확인했다.
- API 미지원 및 거부 경로는 테스트에서 모의하여 현재 창을 가득 채우는 레이아웃, Esc 복귀, 관점/선택/단계 보존, 페이지 전환 시 종료를 검증했다. 실제 iOS Safari 또는 개별 임베디드 브라우저의 네이티브 전체화면 호환성을 검증했다는 의미는 아니다.
- 왼쪽 목록의 단방향 펼치기 아이콘을 `모두 접기 / 모두 펼치기` 글자 버튼으로 교체했다. 기본/혼합 상태에서 실제 열림 상태가 바뀌고 자원 수는 유지됨을 확인했다. 검색 중에는 검색 결과의 펼침 규칙을 안내한다.

## 문서 한글 인코딩과 읽기 화면 수정

완료 검수 ID는 W-05/W-17/W-20이다. 원본 UTF-8 바이트는 정상이었으며 기존 `text/markdown` 응답의 charset 누락을 확인했다. `scripts/document-server.mjs`와 `vite.config.ts`에서 개발/preview 응답을 수정하고, `scripts/render-documents.mjs`, `src/document-reader.css`로 같은 문서의 읽기 화면을 생성한다. 결정은 `docs/adr/004-document-encoding.md`에 기록했다.

- 브라우저의 기존 `.md`/`.mmd` 주소는 UTF-8 HTML로 이동한다. Agent/fetch 및 다운로드 원문은 UTF-8 charset을 명시하고 원본 바이트를 유지한다.
- Inspector의 R-ID/D-ID와 Agent Reference 문서 링크를 읽기 화면에 연결했다. 본문 16px, 라이트 모드, 목차, 표, 코드, 원문 다운로드를 제공한다.
- Unit/Contract 4개와 desktop/mobile 문서 Browser 6개를 추가했다. 실제 `document.characterSet=UTF-8`, 한글 제목/본문/표, R-41 문단, 다이어그램 상대 링크, 원문 다운로드 바이트, 새 탭을 열 때 탐색 상태 보존을 검증했다.
- 프로덕션 preview에서도 기존 문서 URL 이동, UTF-8 원문 응답, 한글과 D-08 링크를 별도로 확인했다. 화면은 `docs/screenshots/document-reader.png`, `document-reader-mobile.png`에 저장했다.

## 전체 구조 재검토와 수정

사용자의 설계 정합성 검토 요청에 따라 원본 요구사항과 Mermaid 13개를 공통 모델·UI·시뮬레이션·Agent JSON과 다시 대조했다. 이전 검수는 기본 시나리오 중심이어서 잘못된 전용 DB 관리 경로와 조건부 호스트 수집기 고정을 놓쳤다. 재검토 결과와 수정 근거는 [설계 재검토 문서](/docs/ARCHITECTURE_AUDIT.html), 결정은 `docs/adr/005-architecture-audit.md`에 기록한다.

- OTel/SSH 자동 카드를 정리했다. 기본은 호스트 수집 미선택이며 SSH는 호스트의 접속 기능이다. 수집 배치 예시는 사용자가 선택했을 때만 생성하고 구현 가정으로 표시한다.
- 실제 소속에 맞춘 전용 DB 관리 경로, 관측 DP의 모든 네트워크 검사, 단일 CP/ops 배치 제약, 등록 자원 기반 Binding, 로컬/외부 시나리오 설명을 수정했다.
- 직접 UI 배치 변경과 Single Host에서 S-08 실행에도 모든 원본 볼륨 위치를 유지한다. 이관이 필요한 새 배치의 DB 요청은 실패한다. 같은 Binding 재선택은 새 이관을 요구하지 않는다.
- 네트워크 Mermaid의 중복 노드 선언, 응답 화살표 방향, 고정 가이드와 일부 근거 연결을 수정했다. 실행 모델·시나리오 버전은 1.1.0이며 이전 버전 Snapshot을 같은 이벤트로 재해석하지 않는다.
- Unit/Contract 회귀 12개 및 Browser 8개 항목을 추가했다. 기본 모델의 107개 연결과 36개 구성의 모든 연결에 대해 엔드포인트·프로토콜·네트워크 조건을 검사했다. 실제 인프라 통신 검증을 뜻하지 않는다.

## 실제 통합 검증과 제한

R-11의 역할별 추가 머신 및 임의 역할/호스트 매핑 편집은 현재 미구현이다. 기본 배치 예시는 Single Host와 A/B/C다.

실제 Docker/Swarm/Kuma/DB/외부 계정 통합 테스트는 **미실행**이다. 고정 Kuma 버전의 공유 DP 다중 Listener/Backend/Outbound, MeshExternalService, Swarm 주소 처리 및 제품 UI/API/WebSocket/TLS 호환성은 **미검증**이다. 실제 Infra Server·영구 Job 실행기·제공자 실행 어댑터·실제 Export/백업/복원은 이번 범위에 없다.

사용자가 등록한 플러그인은 **descriptor-only**다. 초기 Schema 폼은 primitive string/number/boolean 및 enum을 지원하며 중첩/특수 폼은 지원하지 않는다. 브라우저 검증은 Chromium에서 실행했으며 실제 iOS Safari/WebKit·Firefox와 실물 모바일 장치 검증은 수행하지 않았다.

선택한 포트는 실제 인프라 접속 정보가 아니다. 관리 경로는 논리 계획이다. 정적 `/agent/architecture.json`은 기준 모델이며 현재 변경안은 UI의 Export를 사용한다. 모든 시간과 성공 상태는 합성 시뮬레이션이다.

## 실행과 경로

저장소 루트에서 `cd init/archive/digest-handoff-v1 && npm ci && npm run dev` → `http://127.0.0.1:5186/`.

페이지는 같은 앱 안의 아키텍처/시나리오/구성 비교/플러그인/Agent Reference 메뉴로 이동한다. `/agent/manifest.json`, `/agent/architecture.json`, `/agent/schemas/*`, `/agent/scenarios/*`, `/agent/limitations.json`, `/docs/*`, `/diagrams/*`를 제공한다. 상세 실행/확장 방법은 `README.md`와 `docs/DEVELOPMENT.md`를 참조한다.

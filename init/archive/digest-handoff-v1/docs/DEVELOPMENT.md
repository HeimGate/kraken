# Architecture Explorer 개발 안내

Node 24 이상에서 `npm ci`, `npm run generate`, `npm run dev`를 실행한다. 기본 주소는 `http://127.0.0.1:5186`이다. `npm test`는 순수 모델/시뮬레이션 및 JSON Schema 계약을 검사하고 `npm run test:e2e`는 실제 Chromium에서 UI를 조작한다. `npm run build`는 TypeScript 검사, 공통 모델의 Agent 산출물 생성, Vite 정적 빌드를 수행한다.

## 공통 모델

`src/core/model.ts`가 구성 해석의 진입점이다. `resolveConfiguration(configuration)`의 반환값을 그래프·Inspector·설정 비교·Agent Export가 공유한다. 제품 정의는 `catalog.ts`, 설정 검증과 Diff는 `configuration.ts`, 결정적 이벤트는 `simulation.ts`, Snapshot/공유/Mermaid는 `export.ts`, Schema는 `schemas.ts`에 있다. UI가 제품별 관리 도구 목록이나 별도 Agent 구조를 관리하지 않는다.

모델은 원하는 구성의 합성 예시다. 실제 관측 상태는 없다. 시나리오에서 배치 변경을 재생하면 원본 데이터 위치는 `persistence.hostId`, 원하는 위치는 `desiredHostId`, 이관 상태는 `migrationStatus=required`로 구분한다. 전환 전 호스트가 원하는 토폴로지에서 빠지면 `metadata.retainedDataHosts`에 원본 위치 문맥을 보존한다. 자동 데이터 이동은 수행하지 않는다.

Hybrid는 외부 연동 선택을 허용하는 독립 플래그다. `bindings[serviceId]`, `externalObjectStorage`, `externalWebRuntime`을 각각 선택해야 해당 reference와 연결을 생성한다. DB 변경만으로 파일 저장소나 Web Runtime을 함께 추가하지 않는다. Binding의 논리 ID는 서비스별로 안정적이며 실제 instanceId, providerId, lifecycle과 구분한다. 런타임·네트워크·관리/백업 범주도 별개다.

## 구성 요소 추가

1. 기존 실행 단위는 `model.ts`의 선언 seed를 확장하거나 `Configuration.additions`를 사용한다. 안정적인 소문자 ID를 지정한다.
2. 네트워크와 실행 그룹을 별도로 선언한다. 공유 DP에는 자기 영역과 `net-mesh-control`을 모두 연결한다. 영역/endpoint/내부 모듈을 실행 단위로 추가하지 않는다.
3. endpoint와 connection은 `link`로 모델에 등록하고 시나리오는 route ID를 참조한다. 전제조건을 충족하지 않는 선은 실패 이벤트가 되어야 한다.
4. R-ID/D-ID 근거, 설명, 미검증 범위를 기록한다. Mermaid를 실행 모델이라고 임의 파싱하지 않는다.

## Provider/관리 어댑터 확장

`PluginDescriptor`는 API 버전 `1.0`을 사용한다. id/version, engine, protocols, features, capabilities, configSchema, management, license를 제공한다. 웹의 플러그인 화면에서 JSON Descriptor를 등록할 수 있다. 폼은 Schema의 primitive string/number/boolean과 enum을 지원한다. 중첩 객체/배열 또는 특수 UI 확장은 초기 버전에서 지원하지 않으며 등록 시 오류를 반환한다. 비밀번호·토큰 원문 필드 대신 `credentialsSecretRef`와 같은 참조를 사용한다.

`management.type`은 embedded/companion/external-link/none이다. companion은 ops/.mgmt에 생성하며 `sharing=multi-target`일 때만 도구를 공유한다. 마지막 타깃까지 제거되기 전에는 공유 앱을 보존한다. embedded는 원본 제품 UI/API의 경로만 생성한다. WebSocket과 실제 기준 URL/TLS 호환성은 미검증이다. 외부 reference는 Swarm과 Overlay에 가입하지 않는다.

사용자가 등록한 Descriptor는 항상 `descriptor-only`로 정규화한다. 목표 capabilities가 true여도 실제 실행 지원을 의미하지 않는다. AcmeDB 예제는 전달 자료의 가상 계약을 정규화한 것으로 실제 제품·이미지·제공자 URL이 없다. 실행형 플러그인 프로세스·RPC·실제 Docker 배포는 이 사이트의 범위 밖이다.

## 시나리오와 이벤트

`runScenario(configuration, scenarioId, parameters)`는 모델의 연결·endpoint·프로토콜·네트워크 소속을 검사하고 순서가 고정된 이벤트를 만든다. `reduceEvents(events, step)`은 이전/다음 이동을 위한 상태를 재구성한다. 시각은 `sequence * 400ms`인 가상 시간이며 성능 예측이 아니다. UI 재생 간격은 학습용이며 측정값이 아니다.

이벤트의 source/target/connection과 resourceIds, messageKey/Args, 설명, patch가 화면의 상태와 JSON을 함께 공급한다. 설정 전환도 configuration patch를 통해 같은 이벤트에서 적용한다. 시뮬레이션 성공은 `simulated-success`, 미지원은 `unsupported`, 실패는 원인/자원/다음 동작을 가진 `failed`다. 제품 호환성 검증은 별도다.

## Agent 데이터 / 재현

`npm run generate`가 같은 core 모듈로 `/agent/manifest.json`, 기준 모델, 세 Schema, S-01~08 시나리오와 예제 이벤트, 한계, Snapshot과 Plugin 예제를 생성한다. 정적 `/agent/architecture.json`은 기본 Tiered 모델이다. UI의 변경안은 Export 메뉴의 현재 모델 JSON 또는 Snapshot으로 얻는다.

Snapshot에는 기준 구성·현재 시나리오·파라미터·단계·선택·관점·접힘 상태와 이벤트·Diff·가정이 포함된다. Import 시 이벤트/상태 주장을 실행하지 않고 버전과 설정을 검증한 뒤 순수 엔진에서 재생성한다. 공유 URL에도 같은 재현 입력을 담으며 24,000자를 넘으면 Snapshot을 사용하도록 안내한다. 원문 Secret은 Schema에서 거부한다.

`/docs`와 `/diagrams`는 전달 자료의 근거 사본이다. 실제 Infra Server의 `/v1` API가 구현되었다는 의미가 아니다. 게시나 외부 서비스 접속 없이 로컬 정적 사이트로 사용할 수 있다.

`scripts/render-documents.mjs`는 같은 Markdown에서 UTF-8 HTML 읽기 화면과 `/docs/index.html`을 생성한다. `marked`는 빌드 시에만 사용한다. `/docs/PRODUCT_SPEC.html#R-41`과 `/docs/DIAGRAMS.html#D-08`처럼 명세 번호로 직접 이동한다. Mermaid는 원본 코드로 표시하며 별도 외부 스크립트를 실행하지 않는다.

`scripts/document-server.mjs`는 개발/preview 서버에서 `.md`/`.mmd` 원문에 UTF-8 charset을 명시한다. 브라우저의 HTML 요청은 읽기 화면으로 연결하고, 일반 fetch/Agent 요청과 `?raw=1`은 원문 바이트를 반환한다. 정적 HTML은 자체 UTF-8 meta를 가진다. 별도 정적 호스팅에서 원문도 브라우저로 열려면 함께 제공한 `_headers`를 지원하거나 동일한 UTF-8 응답 헤더를 설정한다.

## 검증의 구분

- Unit: 배치·네트워크·불변 조건·관리 어댑터 계획·Diff·순수 reducer.
- Contract: 실제 모델/시나리오/이벤트의 JSON Schema, 참조 무결성, 실패 이벤트, Snapshot 재실행.
- Browser: Chromium의 모드 전환·선택·재생 제어·공유 복원·실제 다운로드/파일 Import·플러그인 폼·모바일.
- 실제 Docker/Kuma/DB/Provider 통합: 미실행. 공유 DP 게이트웨이와 관리 UI/API 제품 호환성: 미검증.

검수별 결과는 프로젝트 루트 `REQUIREMENTS_STATUS.md`, 원본 다이어그램과 대조한 표는 `docs/ARCHITECTURE_CROSSCHECK.md`에 기록한다.


## 설계 재검토 이후의 모델 규칙

모델/시나리오는 1.1.0이다. 상세 근거는 `ARCHITECTURE_AUDIT.md`와 ADR-005를 따른다. 이전 1.0.0 Snapshot은 버전 불일치로 거부하며, 새 Export의 설정과 이벤트로 재현한다.

- R-24 수집은 `hostTelemetry=false`가 기본이다. 선택 예시의 호스트 프로세스 설치 방식은 `definitionStatus=assumption`으로 표시한다. SSH는 `hosts[].bootstrapAccess`이며 실행 자원에 추가하지 않는다.
- UI 구성 변경은 `planConfigurationChange(beforeModel, requestedConfiguration)`를 사용한다. `dataOrigins`와 `persistence`의 원본 호스트를 보존하고 이관 전 새 배치의 데이터 요청을 성공시키지 않는다.
- Binding 목록은 `bindingOptions(model)`에서 생성한다. `local-postgres`는 기준 `app-postgres`의 별칭이며 추가 DB는 자원 ID로 선택한다. Descriptor-only는 프로토콜 호환 여부와 실행 지원 여부를 따로 판단한다.
- 관리 경로는 실제 대상 영역으로 계산한다. 관측 경로는 기존 DP를 명시해 네트워크 조건을 검사하고 제품별 미정 프로토콜은 `adapter-defined`로 표시한다.
- 추가 머신/임의 역할 매핑 편집 및 실제 인프라 통합은 아직 지원하지 않는다. 이를 구현할 때 원문 R-11과 관련 그림·검수도 함께 대조한다.

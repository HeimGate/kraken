# Explorer 공통 모델과 시뮬레이션 계약

아래는 웹사이트 구현을 위한 제안 계약이다. Agent는 이를 JSON Schema와 타입으로 구체화하고 버전을 고정한다. 별도 프런트엔드 목업 데이터와 별도 Agent JSON을 수동으로 관리하지 않는다.

## 1. 모델 구성

| 영역 | 필수 정보 |
| --- | --- |
| metadata | schemaVersion, modelVersion, 명세 출처, 모델의 검증 범위 |
| hosts | 고유 ID, 역할, Swarm 역할, 표시 이름 |
| groups | ops/platform/workloads와 host ID 매핑 |
| networks | 고유 ID, 이름, 종류, 멤버 참조 |
| components | 실행 단위 ID, 역할, runtime, placement, network IDs, 설명 |
| endpoints | 소유 component ID, 목적, 프로토콜, 포트, Listener/Outbound 구분 |
| connections | 출발/도착 endpoint ID, 목적, 프로토콜, 전제조건 |
| dependencies | 시작·설정·데이터 의존성 |
| persistence | 원본 자원, 실제 host ID, 저장 경로, 이관 조건 |
| providers | engine, 제공 방식, lifecycle, 기능, 지원·검증 범위 |
| management | embedded/companion/external-link/none, 대상, 공유 조건, 경로 |
| routes | 특정 요청이 따라가는 endpoint/connection 순서 |
| scenarios | 시나리오 입력·전제·명령·예상 검증 조건 |
| requirementRefs | R-ID/D-ID와 데이터 요소의 대응 |

### ID 규칙

- 기존 구성 요소의 이름을 바탕으로 안정적인 ID를 사용한다. 예: kuma-cp, kuma-postgres, mgmt-dp, svc-a-dp, app-postgres.
- kuma-cp.admin과 kuma-cp.xds는 같은 kuma-cp에 속한 endpoint ID다. 별도 CP 인스턴스로 세지 않는다.
- svc-a-dp.inbound.http와 svc-a-dp.outbound.postgres는 같은 DP의 인터페이스다.
- UI의 묶음 그룹 ID와 실행 자원의 ID를 구분한다. 묶음을 펼쳤다고 자원 수가 늘어나지 않는다.
- 모드 전환은 배치 변경이다. 같은 논리 자원의 ID를 새로 생성하지 않는다. Provider를 바꿀 때는 논리 자원과 실제 제공자 인스턴스 ID를 구분한다.

### 종류와 상태

- runtime은 host-service / swarm-service / external을 구분한다.
- module, endpoint, visual-group은 배포 단위로 세지 않는다.
- 모델의 implementationStatus/supportStatus와 시뮬레이션의 simulatedStatus를 구분한다.
- 실제 관측 데이터가 없는 사이트에서 live/healthy 같은 실서비스 상태를 표시하지 않는다.

## 2. 모델 불변 조건

1. single-host는 세 역할 그룹이 동일한 호스트를 사용한다.
2. tiered의 기본 A/B/C 배치는 기존 명세를 따른다.
3. hybrid와 토폴로지는 독립된 설정이다.
4. 네트워크 멤버십은 다대다다. 네트워크를 한 머신에 고정하지 않는다.
5. 각 공유 DP는 자신의 영역과 .mesh-control에 연결한다.
6. .mesh-control의 이름 때문에 데이터 요청 연결을 금지하지 않는다.
7. CP 관리 요청과 xDS 연결을 별도 endpoint/connection으로 표현한다.
8. GUI/API가 내장된 제품에 가상의 관리 서버를 추가하지 않는다.
9. Companion 관리 앱은 ops/.mgmt에 배치한다.
10. Infra Server 호스트 서비스가 .mgmt Overlay에 자동 가입했다고 표현하지 않는다.
11. 기본 Vault는 file 저장소의 단일 인스턴스다.
12. 로컬 영구 데이터는 실제 host에 속한다. 단순 배치 변경이 데이터 이동은 아니다.
13. reference 외부 자원 제거는 실제 원본 삭제를 뜻하지 않는다.
14. 경로의 모든 endpoint·connection·component ID는 모델에 존재해야 한다.

## 3. 시뮬레이션 입력과 상태

```text
SimulationInput = ModelVersion + DesiredConfiguration + Scenario + Parameters
InitialState = resolveConfiguration(SimulationInput)
Events = runScenario(InitialState, Scenario, Parameters)
StateAtStep = reduceEvents(InitialState, Events[0..step])
```

설정 해석과 상태 전이는 UI 프레임워크 밖에서도 실행 가능한 순수 모듈로 만든다. 그래프, Node 상세, 단계 설명과 JSON Export가 같은 결과를 소비한다.

오류가 생기면 실패한 전제조건, 관련 자원, 가능한 다음 동작을 구조화해서 반환한다. 동작을 지원하지 않으면 unsupported, 제품 동작을 검증하지 않았다면 unverified/assumption을 구분한다.

## 4. 이벤트 계약

이벤트에는 최소한 다음 필드가 필요하다.

```json
{
  "schemaVersion": "1.0",
  "id": "public-request:0004",
  "scenarioId": "public-request",
  "sequence": 4,
  "virtualTimeMs": 400,
  "kind": "request.forwarded",
  "correlationId": "example-request-1",
  "sourceEndpointId": "edge-dp.outbound.svc-a",
  "targetEndpointId": "svc-a-dp.inbound.http",
  "connectionId": "edge-dp-to-svc-a-dp",
  "purpose": "application-request",
  "result": "simulated-success",
  "messageKey": "request.forwarded",
  "messageArgs": {"source": "edge-dp", "target": "svc-a-dp"},
  "requirementRefs": ["R-41", "R-45"],
  "assumptionRefs": [],
  "simulationOnly": true
}
```

이 예시는 이벤트 형식의 계약이다. endpoint ID와 connection ID는 구현할 기준 모델에 실제로 정의해야 한다. 예제 시간이 실제 응답 지연을 뜻하지 않는다.

응답은 기존 연결의 응답 방향임을 명시한다. DB 연결, HTTP 요청, xDS 연결, Job 단계에 맞는 추가 필드를 스키마로 정의한다. 비밀번호·토큰 원문은 이벤트에 포함하지 않는다.

## 5. 시나리오 계약

- id, version, title, learningGoal.
- modelVersionRange와 참조하는 route/resource ID.
- preconditions와 assumptions, 근거/검증 범위.
- parametersSchema와 기본 파라미터.
- commands 또는 단계 생성 규칙.
- expectedAssertions와 실패 케이스.
- R-ID/D-ID/S-ID 연결.

고정된 텍스트 단계만 보여주고 실제 모델과 관계없이 성공 처리하는 구현은 허용하지 않는다. 네트워크 연결을 제거하거나 프로토콜이 맞지 않으면 해당 경로의 실행 결과도 달라져야 한다.

## 6. Agent Manifest와 Snapshot

Manifest는 모델/Schema/Scenario Index/Limitations의 URL과 모델 버전을 제공한다. URL은 실제 빌드 결과에서 접근 가능해야 하며 깨진 링크를 제공하지 않는다.

Snapshot에는 다음을 포함한다.

- 모델·스키마·시나리오 버전.
- 선택한 토폴로지와 외부 자원 설정.
- 시나리오 파라미터, 현재 단계, 선택 요소, 관점.
- 재현에 필요한 명령 또는 이벤트 목록.
- 현재 설정 Diff, 가정과 미지원 상태.

공유 URL은 선택 상태를 복원한다. 모든 설정을 URL에 담기 어려우면 URL에는 기본 예제와 파라미터를 넣고 복잡한 변경안은 Snapshot Import/Export로 재현한다. 원문 Secret은 어느 방식에도 넣지 않는다.

## 7. 설명과 검증 상태

설명은 구조 데이터와 messageKey/Args를 사용한다. 명칭·위치·경로 같은 사실을 화면별로 중복 작성하지 않는다. 학습용 문장은 관련 모델 ID와 문서 ID에 연결한다.

실제 Kuma 공유 DP 호환성처럼 구현 검증이 필요한 항목은 기존 명세의 상태를 유지한다. 시뮬레이션이 재생된 것과 실제 Docker/Kuma 통합 검증이 끝난 것을 구분한다.

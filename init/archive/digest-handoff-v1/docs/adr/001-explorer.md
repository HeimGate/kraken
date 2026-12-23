# ADR-001: 로컬 모델 기반 Architecture Explorer

후속 가독성·색상 결정은 [ADR-002](002-light-mode.md)의 라이트 모드 계획을 따른다.

결정: TypeScript/React와 Vite를 사용한다. 순수 `src/core` 모듈이 모델 해석, 플러그인 기반 관리 계획, 설정 Diff, 시나리오 및 이벤트 환원을 소유한다. UI, 정적 Agent 산출물, Snapshot은 이 모듈의 결과를 소비한다. Node 24의 TypeScript type stripping으로 동일 모듈을 테스트와 데이터 생성에서도 실행한다. 실제 Docker/DB/Provider API는 호출하지 않는다.

디자인 근거: 사용자가 지정한 [Uizard reference](https://getdesign.md/design-md/uizard?page=8)의 공개 Home 이미지를 확인했다. 참조 이미지는 검토 용도로만 사용하고 사이트 자산으로 복제하지 않는다. Hybrid는 자원별 독립 선택으로 해석하여 DB 변경이 Storage/Runtime을 자동 추가하지 않도록 한다.

확정 인프라 구조는 변경하지 않는다. `init/archive/handoff`는 읽기 전용 근거이며, 실제 Infra Server 구현과 게시/배포는 이번 로컬 웹사이트 작업의 범위 밖이다. 관리 주소는 다운로드 가능한 논리 경로이며 실서비스 링크를 제공하지 않는다. 포트는 원문에 명시된 Kuma 예시 외에는 Adapter 정의값을 미확정(null)으로 둔다.

모델의 host-service는 Overlay에 자동 가입하지 않는다. 정상 관리 경로는 별도 host bridge endpoint와 명시적인 전제를 가진다. 각 DP는 영역과 .mesh-control에 연결하며 Envoy는 같은 실행 단위다. 외부 reference 등록 해제 및 관리 기능 해제 시 원본과 데이터는 보존한다.

UI 계획: 배경 Ink `#100e17`, 패널 Graphite `#191620`, 경계 Slate `#312a3e`, 강조 Violet `#9b6bff`, 요청 Aqua `#57d9cb`, 글자 Mist `#f4f0fa`. Uizard의 검정/보라색과 제품 작업 화면을 참고한다. 시스템의 한국어 sans와 SF Pro 계열을 사용하고 기술 ID만 monospace로 구분한다. 왼쪽 탐색, 가운데 호스트별 구조, 오른쪽 선택 설명, 아래 재생기를 배치한다.

```
brand / navigation                           share / export
title + short context                  topology / hybrid
tree | view tabs + host graph + route | resource inspector
     | timeline + deterministic event player              |
```

첫 검토에서 마케팅형 대형 hero 대신 전체 아키텍처가 바로 보이는 작업 화면으로 조정했다. 장식성 광원은 상단 한 곳으로 제한하고 보라는 현재 선택/재생에 집중한다. 논리 영역은 점선 컨테이너, 실제 실행 단위는 실선 노드로 표현한다. 모바일은 읽을 수 있는 자원 목록과 재생기부터 제공한다.

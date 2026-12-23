# Home Infrastructure Manager — Agent 전달 패키지

이 패키지는 지금까지 논의한 인프라와 이를 관리할 툴을 개발 Agent에게 전달하기 위한 구현 명세다. 구현 코드나 배포 완료 결과가 아니다. 예제의 도메인·주소·이미지는 교체해야 하는 예시이며 실제 시스템에 접속하지 않는다.

## 사용하는 방법

1. 개발 저장소에 이 패키지를 제공한다. 기존 AGENTS.md가 있다면 덮어쓰지 말고 이 패키지의 프로젝트 규칙을 병합한다.
2. Agent에게 AGENT_START.txt를 붙여넣는다.
3. Agent는 PRODUCT_SPEC.md, DIAGRAMS.md, ARCHITECTURE.md, ACCEPTANCE.md, IMPLEMENTATION_PLAN.md, examples 순서로 읽고 작업한다.
4. 진척은 요구사항 ID와 실제 검증 결과로 확인한다. 화면만 완성한 상태를 인프라 자동화 완료로 인정하지 않는다.

## 설명·시뮬레이션 웹사이트를 개발할 때

이번 목표가 실제 관리 툴이 아니라 아키텍처 탐색·설명·시뮬레이션 사이트라면 WEBSITE_AGENT_START.txt를 전달한다. 이 파일이 별도 워크스트림의 지시문이다. 기존 AGENT_START.txt는 실제 인프라 관리 툴 개발용으로 유지한다.

웹사이트 개발은 PRODUCT_SPEC/DIAGRAMS를 구조 근거로 삼고, EXPLORER_WEBSITE_SPEC/EXPLORER_DATA_CONTRACT/EXPLORER_ACCEPTANCE를 구현 범위와 완료 기준으로 삼는다. 사이트 구현을 위해 실제 Docker 배포나 상주 Infra Server 구현을 먼저 완료할 필요는 없다.

## 파일 안내

| 파일 | 용도 |
| --- | --- |
| AGENT_START.txt | Agent에게 붙여넣을 시작 지시문 |
| WEBSITE_AGENT_START.txt | 설명·시뮬레이션 웹사이트 개발을 요청할 시작 지시문 |
| AGENTS.md | 구현 과정의 프로젝트 규칙 |
| docs/PRODUCT_SPEC.md | 제품 범위와 변경하면 안 되는 요구사항 |
| docs/DIAGRAMS.md | 배치·네트워크·서버·플러그인·작업·백업 구조 다이어그램 13개 |
| diagrams/*.mmd | 다이어그램별 편집 가능한 Mermaid 원본 |
| diagrams/index.yaml | 각 그림의 설명·주의점·관련 요구사항 |
| docs/ARCHITECTURE.md | 서버·클라이언트·플러그인·데이터·API 설계 |
| docs/ACCEPTANCE.md | 요구사항별 검수 시나리오 |
| docs/IMPLEMENTATION_PLAN.md | 구현 순서와 증빙 방법 |
| docs/EXPLORER_WEBSITE_SPEC.md | 웹사이트 UX·8개 시나리오·Agent Reference 요구사항 |
| docs/EXPLORER_DATA_CONTRACT.md | 공통 모델·상태 전이·이벤트·Export 계약 |
| docs/EXPLORER_ACCEPTANCE.md | 웹사이트용 검수 시나리오 22개 |
| examples/*.yaml | Single Host / Tiered / Hybrid 설정 예시 |
| examples/plugins/acme-db/plugin.yaml | 신규 DB 플러그인 정의 예시 |
| scripts/build_diagram_docs.py | 원본에서 다이어그램 문서 재생성 |

## 확정 요구사항과 구현 기본값

PRODUCT_SPEC의 [확정] 항목은 대화에서 합의된 사용자 요구다. [제안 기본값] 항목은 이 패키지를 작성하면서 선택한 구현 기준이며, 기존 저장소에 일관된 기술 선택이 있다면 우선 재사용한다. 제품 동작을 바꾸지 않는 라이브러리·디렉터리 선택은 ADR에 근거를 남기고 진행한다.

새 요구가 있으면 실제 사용자 지시를 우선한다. 문서끼리 충돌하면 PRODUCT_SPEC의 명시적 요구사항을 우선하며, 기술적 모순을 발견하면 숨기지 말고 구체적인 검증 결과와 대안을 기록한다.

어떤 프롬프트도 결과를 보장하지 않는다. 이 패키지의 목적은 추측을 줄이고, 구현과 검증 결과를 요구사항에 연결하는 것이다.

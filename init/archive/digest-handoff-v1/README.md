# Kraken Architecture Explorer

기본 UI는 코발트 블루·낮은 채도의 하늘색·보라색을 사용한 라이트 모드다. 상세 본문 15px, 그래프 이름 13~14px, 보조 설명 12px로 제공한다.

그래프 우측 `전체화면`은 탐색 화면을 크게 열며 `닫기` 또는 Esc로 복귀한다. 선택/단계/확대 비율을 유지하고, 전체화면 API 미지원·거부 환경에서는 현재 창을 가득 채운다. 왼쪽 `모두 접기 / 모두 펼치기`는 머신 탐색 목록의 열림 상태를 바꾼다. `전체 구조 보기`는 그래프 관점과 강조·확대 설정을 초기화하는 별도 동작이다.

제품 명세와 다이어그램 문서는 `/docs/index.html`에서 읽는다. 문서 링크는 UTF-8 HTML 읽기 화면으로 열리며, 요구사항 번호는 해당 문단으로 연결된다. 개발/preview 서버에서 기존 `.md` 주소도 읽기 화면으로 이동한다. 원문 다운로드와 Agent의 Markdown 경로는 유지한다.

전달 자료의 확정 아키텍처를 설명·탐색·시뮬레이션하는 로컬 웹사이트다. 실제 머신/Docker/DB/외부 계정에 변경을 실행하지 않는다.

```sh
cd init/archive/digest-handoff-v1
npm ci
npm run generate
npm run dev
```

브라우저: http://127.0.0.1:5186/

```sh
npm test
npm run test:e2e
npm run build
npm run preview -- --port 4186
```

Node 24 이상이 필요하다. 브라우저 검증 시 Chromium이 없으면 `npx playwright install chromium`을 실행한다. 테스트가 실행할 개발 서버는 5186 포트를 사용한다. 빌드 결과는 `dist/`이며 정적 호스팅이 가능하다. 기본적인 사이트 동작에 외부 네트워크나 실행 중인 Infra Server는 필요 없다.

상단 메뉴: 아키텍처 / 시나리오 / 구성 비교 / 플러그인 / Agent Reference. S-01~S-08 전체를 제공한다. 키보드는 Tab/Enter로 탐색하고, 일반 화면에서 ←/→로 단계 이동, Space로 재생/일시정지, `/`로 검색한다. 작은 화면은 수직 자원 목록과 단계 재생기로 전환한다.

데이터 진입점은 `/agent/manifest.json`이다. 기준 모델 `/agent/architecture.json`, Schema `/agent/schemas/`, 시나리오와 이벤트 `/agent/scenarios/`, 한계 `/agent/limitations.json`을 제공한다. 현재 변경안은 Export 메뉴의 모델/Snapshot/이벤트/Mermaid로 생성한다. 공유 링크와 Snapshot Import가 현재 상태를 복원한다.

확장 안내는 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md), 아키텍처 대조표는 [docs/ARCHITECTURE_CROSSCHECK.md](docs/ARCHITECTURE_CROSSCHECK.md), 검수 결과는 [REQUIREMENTS_STATUS.md](REQUIREMENTS_STATUS.md)를 참조한다. 사용한 라이브러리의 고정 버전과 라이선스는 [docs/DEPENDENCIES.md](docs/DEPENDENCIES.md)에 기록한다.

실제 Infra Server·영구 Job 실행기·Docker 배포·공유 Kuma DP/Swarm 호환성·실제 제품 관리 UI·백업/복원 통합은 구현/검증하지 않았다. 시뮬레이션 성공은 실제 배포 성공이 아니다.


설계 재검토 결과와 수정 사항은 [docs/ARCHITECTURE_AUDIT.md](docs/ARCHITECTURE_AUDIT.md)에 있다. 기본 OTel/SSH 배포 카드를 제거했으며 호스트 수집은 조건부 예시로 선택한다. 모드 전환은 원본 데이터 위치를 보존하고 미이관 DB 요청을 성공 처리하지 않는다. 모델/시나리오 1.1.0을 사용하며 이전 버전 Snapshot과 이벤트를 동일하게 취급하지 않는다.

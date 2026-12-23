# ADR-004: UTF-8 문서 응답과 정적 문서 읽기 화면

브라우저에서 `/docs/PRODUCT_SPEC.md`의 한글이 깨지는 문제를 재현했다. 원본/복사본/빌드 산출물의 문자열은 UTF-8로 정상이며 replacement character도 없었다. 기존 응답은 `Content-Type: text/markdown`으로 charset을 명시하지 않았다.

개발 서버와 preview 서버에서 문서 원문 응답의 charset을 UTF-8로 명시한다. HTML을 요청하는 브라우저의 기존 `.md`/`.mmd` 주소는 생성된 `.html` 읽기 화면으로 연결하고, fetch/Agent 및 `?raw=1`은 원문 바이트를 제공한다. 문서 응답은 Accept에 따라 구분한다. 파일 경로는 docs/diagrams 아래 허용된 단일 파일명으로 제한한다.

`marked` 18.1.2(MIT)를 개발 의존성으로 고정하여 문서 복사 후 정적 HTML을 생성한다. 각 페이지에 `lang=ko`, UTF-8 meta, 밝은 배경, 본문 16px, 목차, 표/코드, 원문 다운로드를 제공한다. R-ID/D-ID 링크는 해당 단락을 가리키도록 한다. 원문의 의미를 별도 작성하지 않고 같은 Markdown을 렌더링한다. 원시 HTML은 문자로 표시하고 허용된 프로토콜의 링크만 만든다. Mermaid는 원본 코드로 명확히 표시하며 추가 런타임이나 외부 CDN을 사용하지 않는다.

Inspector와 Agent Reference의 사람이 읽는 문서 링크를 `.html`로 바꾼다. Agent Manifest의 기존 Markdown 원문 경로와 아키텍처·시나리오 계약은 유지한다. 정적 HTML은 meta charset으로 해석되며, 원문 배포 서버도 UTF-8 응답을 설정하도록 `_headers`를 함께 제공한다.

검증은 브라우저의 실제 `document.characterSet`, 한글 제목/본문/표, R/D anchor, 기존 URL 이동, 원문 응답 바이트 및 MIME charset, 개발/preview 두 환경을 구분하여 수행한다.

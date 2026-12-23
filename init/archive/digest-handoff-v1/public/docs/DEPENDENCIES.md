# 의존성 버전과 라이선스

2026-10-28 npm registry와 설치된 package.json을 확인하고 정확한 버전을 고정했다.

| 라이브러리 | 버전 | 라이선스 | 용도 |
| --- | --- | --- | --- |
| react | 19.3.1 | MIT | 웹사이트 실행 |
| react-dom | 19.3.1 | MIT | 웹사이트 실행 |
| lucide-react | 1.63.0 | ISC | 웹사이트 실행 |
| @playwright/test | 1.64.1 | Apache-2.0 | 개발/검증 |
| @types/react | 19.3.0 | MIT | 개발/검증 |
| @types/react-dom | 19.3.0 | MIT | 개발/검증 |
| @vitejs/plugin-react | 6.1.2 | MIT | 개발/검증 |
| ajv | 8.20.0 | MIT | 개발/검증 |
| typescript | 7.0.2 | Apache-2.0 | 개발/검증 |
| vite | 8.3.5 | MIT | 개발/검증 |
| marked | 18.1.2 | MIT | 빌드 시 Markdown 문서 HTML 생성 |

Node.js 24.14.0 (MIT 및 번들 라이선스), npm 11.9.0 환경에서 구현했다. `package-lock.json`으로 전이 의존성을 고정한다. 그래픽 아이콘은 lucide-react(ISC)이며 외부 이미지나 폰트를 사이트 실행 중 다운로드하지 않는다. Uizard 디자인 참고 이미지는 검토만 했으며 배포 자산에 포함하지 않았다.

인프라 제품과 관리 도구는 실제 이미지/버전/배포 라이선스를 고정하지 않았다. 이 사이트는 제품의 실행 코드나 컨테이너를 배포하지 않고 구조를 설명한다. Redis Insight/pgAdmin/mongo-express 등의 후보를 일괄적으로 같은 오픈소스 라이선스라고 주장하지 않는다. 실제 구현 시 고정 제품 버전의 라이선스와 지원 범위를 별도로 기록해야 한다.

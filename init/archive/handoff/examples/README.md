# 설정 예제 안내

이 파일들은 Agent가 구현할 표준 설정 계약의 예시다. 현재 동작하는 배포 툴의 설정이 아니며 그대로 실행할 수 있다고 주장하지 않는다.

- single-host.yaml: 하나의 호스트에 세 논리 그룹을 배치한다.
- tiered.yaml: ops/platform/workloads를 A/B/C로 나눈다.
- hybrid.yaml: Tiered 배치를 유지하면서 특정 서비스에 외부 DB/Object Storage와 외부 앱 reference를 연결한다.
- plugins/acme-db/plugin.yaml: 가상 DB 벤더의 플러그인 정의다. 실제 이미지나 실행형 어댑터가 포함되어 있지 않다. 스키마/목록 테스트용이며 실제 배포 지원으로 표시하면 안 된다.

도메인 example.com, registry.example.com과 192.0.2.0/24 주소는 문서용이다. 접속하지 않는다. secretRef는 이름만 있으며 실제 자격증명이 아니다.

apiVersion/kind는 설정 버전과 종류를 구분하는 봉투다. Kubernetes를 사용한다는 뜻이 아니다.

home-full에 포함된 실제 인스턴스는 componentRef로 연결한다. Resource Binding을 선언했다고 같은 app-postgres나 RustFS를 중복 배포하지 않는다.

플랫폼 구성 요소 이름, Override 키와 각 설정 Schema를 구현 문서로 고정한다. 알 수 없는 핵심 키는 오류로 처리하고, Provider의 config만 해당 플러그인 스키마로 검증한다.

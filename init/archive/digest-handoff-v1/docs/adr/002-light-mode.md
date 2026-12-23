# ADR-002: 코발트·하늘색·보라색 라이트 모드

사용자가 어두운 화면과 작은 글씨의 개선을 요청했다. 기본 테마를 밝게 바꾸고 읽기 크기와 대비를 함께 조정한다.

색상 토큰은 Cloud `#f5f8fc`(화면 배경), Paper `#ffffff`(패널), Sky `#eaf1f8`(낮은 채도의 하늘색 구역), Cobalt `#2854bd`(주요 동작·사용자 요청), Violet `#7355a6`(선택·관리 강조), Ink `#23334d`(본문)다. 보조 글씨는 `#536881`로 두고 중요한 내용에 흐린 색이나 낮은 opacity를 적용하지 않는다.

시스템 sans 서체를 유지한다. 본문 14~15px, 그래프 이름 13~14px, 보조 설명 12px를 기준으로 사용한다. 코드와 기술 ID는 monospace 12px 이상으로 읽는다. 노드 이름은 필요한 경우 줄바꿈하고 버튼·폼·행간도 글자 크기에 맞춘다.

```
white header / cobalt navigation
sky sidebar | white canvas / role areas | white inspector
            | cobalt request / violet selection          |
            | larger step explanation and player         |
```

검토: 사용자가 지정한 팔레트를 역할과 연결 목적에 배정했다. 대시보드의 구조와 선 패턴은 유지하고, 강조는 동작과 선택에 사용한다. 기존 색상 선언과 반응형 글자 크기를 직접 교체하여 작은 화면에서 어두운 패널이나 작은 글씨로 되돌아가지 않도록 한다. 인프라 아키텍처·공통 모델·시나리오 계약은 같은 상태로 유지한다. 새 라이브러리는 추가하지 않는다.

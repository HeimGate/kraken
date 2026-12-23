#!/usr/bin/env python3
"""Build the architecture diagram document from a single Mermaid source set.

Dependency: PyYAML. This is a documentation utility, not the infrastructure tool.
"""
from pathlib import Path
import yaml

root = Path(__file__).resolve().parents[1]
catalog = yaml.safe_load((root / "diagrams/index.yaml").read_text())
out = [
    "# 아키텍처 다이어그램",
    "",
    "이 문서는 개발 Agent가 구현 전 읽어야 하는 구조 계약이다. PRODUCT_SPEC의 요구사항과 함께 해석한다. 구현의 제약 때문에 구조를 바꾸려면 근거를 확인하고 명세·그림·검수 항목을 함께 갱신한다.",
    "",
    "## 읽는 방법",
    "",
    "- 사각형이 프로세스·모듈·영역 중 무엇을 의미하는지는 각 그림의 범위를 따른다. 모듈이나 영역 상자마다 별도 컨테이너를 만들지 않는다.",
    "- 동일한 이름의 구성 요소가 여러 그림에 반복되면 같은 인스턴스를 다른 관점으로 보여주는 것이다.",
    "- 실선의 의미는 라벨과 그림의 범위를 따른다. 점선은 배포·설정 등 제어 관계를 표시한다.",
    "- 구체적인 제품 목록은 PRODUCT_SPEC 4절을 따른다. 네트워크 소속과 실행 머신은 별개다.",
    "- mmd 파일이 편집 원본이다. 이 문서는 scripts/build_diagram_docs.py로 다시 생성한다.",
    "- 다이어그램은 목표 구조다. 실제 배포 성공이나 공유 DP 호환성 검증을 완료했다는 뜻이 아니다.",
    "",
    "## 그림 목록",
    "",
    "| ID | 구조 | 범위 |",
    "| --- | --- | --- |",
]
for item in catalog["diagrams"]:
    out.append(f'| {item["id"]} | {item["title"]} | {item["scope"]} |')
for item in catalog["diagrams"]:
    source = root / "diagrams" / item["file"]
    text = source.read_text().strip()
    out.extend([
        "", f'## {item["id"]}. {item["title"]}', "",
        f'범위: {item["scope"]}. 관련 요구사항: {", ".join(item["requirements"])}.',
        "", item["explanation"], "", "```mermaid", text, "```", "",
    ])
    out.extend(f"- {note}" for note in item["notes"])
    out.extend(["", f'편집 원본: [{item["file"]}](../diagrams/{item["file"]})'])
(root / "docs/DIAGRAMS.md").write_text("\n".join(out) + "\n")
print(f'Generated {len(catalog["diagrams"])} diagrams in docs/DIAGRAMS.md')

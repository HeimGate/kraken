"""Build the standalone Kraken architecture guide and editable SVG diagrams.

Run from any directory: python3 init/digest-handoff-v2-current/architecture/build.py
"""

from html import escape
import json
from pathlib import Path
import sys

sys.dont_write_bytecode = True
from service_flows import GROUPS, NODES, draw_scenario, make_scenarios, management_html, management_map, system_overview


OUT = Path(__file__).resolve().parent
ROOT = OUT.parents[2]
C = {
    "ink": "#203449", "muted": "#52677c", "line": "#bdcbd7",
    "paper": "#ffffff", "surface": "#f4f7fa", "ops": "#285c94",
    "ops_bg": "#edf4fc", "platform": "#217264", "platform_bg": "#edf7f4",
    "workloads": "#73528f", "workloads_bg": "#f5f0fa",
    "external": "#906018", "external_bg": "#fcf6e9", "mesh": "#315c82",
}


class Diagram:
    def __init__(self, name, title, desc, height):
        terms = "DP는 Data Plane(데이터 플레인)으로 실제 요청을 전달하는 프록시이며, CP는 Control Plane(컨트롤 플레인)으로 DP에 설정을 제공하는 제어 서버입니다. "
        self.name, self.title, self.desc, self.height = name, title, terms + desc, height
        self.items = []
        self.rect(0, 0, 1200, height, "paper", stroke="none", r=0)
        self.text(30, 65, "DP = Data Plane · 요청 전달 프록시     CP = Control Plane · 설정 제공 서버", 17, "muted")

    def rect(self, x, y, w, h, fill="paper", stroke="line", r=12, dash=False):
        fill = C.get(fill, fill)
        stroke = C.get(stroke, stroke)
        dashed = ' stroke-dasharray="7 5"' if dash else ""
        self.items.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{stroke}" stroke-width="1.5"{dashed}/>')

    def text(self, x, y, lines, size=20, color="ink", weight=400, anchor="start", gap=None):
        if isinstance(lines, str):
            lines = [lines]
        gap = gap or size * 1.55
        spans = "".join(f'<tspan x="{x}" y="{y + i * gap:g}">{escape(line)}</tspan>' for i, line in enumerate(lines))
        self.items.append(f'<text font-size="{size}" font-weight="{weight}" fill="{C.get(color, color)}" text-anchor="{anchor}">{spans}</text>')

    def path(self, path, color="muted", dashed=False, arrow=True, width=2):
        attrs = ' stroke-dasharray="7 6"' if dashed else ""
        if arrow:
            attrs += f' marker-end="url(#{self.name}-arrow-{color})"'
        self.items.append(f'<path d="{path}" fill="none" stroke="{C.get(color, color)}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round"{attrs}/>')

    def role(self, x, y, w, h, role, lines, channels):
        names = {"ops": "운영·관리", "platform": "공통 기반", "workloads": "서비스 실행"}
        self.rect(x, y, w, h, f"{role}_bg", role)
        self.text(x + 20, y + 34, names[role], 24, role, 600)
        self.text(x + 20, y + 62, role, 17, "muted")
        self.text(x + 20, y + 102, lines, 19, gap=30)
        self.text(x + 20, y + h - 22, channels, 17, role)

    def svg(self):
        markers = "".join(
            f'<marker id="{self.name}-arrow-{key}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="{C[key]}"/></marker>'
            for key in ["muted", "ops", "platform", "workloads", "external", "mesh"]
        )
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="{self.height}" viewBox="0 0 1200 {self.height}" role="img" aria-labelledby="{self.name}-title {self.name}-desc">'
            f'<title id="{self.name}-title">{escape(self.title)}</title>'
            f'<desc id="{self.name}-desc">{escape(self.desc)}</desc>'
            '<style>text{font-family:"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif}text,path,rect{shape-rendering:geometricPrecision}</style>'
            f'<defs>{markers}</defs>' + "".join(self.items) + '</svg>'
        )


def deployment(topology, hybrid=False):
    single = topology == "single-host"
    name = topology + ("-hybrid" if hybrid else "")
    title = ("Single Host" if single else "Tiered") + (" + Hybrid" if hybrid else "")
    desc = "한 머신에 세 역할을 함께 배치합니다." if single else "A는 운영과 Manager, B는 공통 기반, C는 서비스를 담당합니다."
    if hybrid:
        desc += " 서비스 A만 외부 DB와 파일 저장소에 연결하고 서비스 B는 내부 DB를 유지하는 예시입니다."
    d = Diagram(name, title, desc, 950 if hybrid else 650)
    d.text(30, 38, title, 27, weight=600)
    d.text(1170, 36, "배치도 · 논리적 자원 연결", 17, "muted", anchor="end")

    if single:
        d.rect(24, 76, 1152, 506, "surface", "line", r=16)
        d.text(48, 113, "머신 1대", 24, weight=600)
        d.rect(48, 138, 485, 94)
        d.text(68, 174, "Kraken Infra Server · SQLite", 23, "ops", 600)
        d.text(68, 207, "호스트 서비스 · 구성과 작업 이력 관리", 18)
        d.rect(710, 138, 442, 94)
        d.text(730, 174, "Docker Engine · Swarm Manager", 22, weight=600)
        d.text(730, 207, "Manager 1개 · 컨테이너 배포", 18)
        d.path("M 535 184 L 706 184", "ops", dashed=True)
        d.text(620, 168, "배포 제어", 17, "ops", anchor="middle")
        d.rect(48, 260, 1104, 298, "paper", "line", dash=True)
        d.text(68, 288, "Docker Swarm 서비스", 18, "muted")
        y, h = 308, 224
    else:
        for x, label, role in [(24, "머신 A · Manager", "ops"), (420, "머신 B · Worker", "platform"), (816, "머신 C · Worker", "workloads")]:
            d.rect(x, 76, 360, 506, "surface", "line", r=16)
            d.text(x + 20, 115, label, 23, role, 600)
        d.rect(44, 142, 320, 146)
        d.text(64, 176, ["Kraken Infra Server", "SQLite · 호스트 서비스"], 21, "ops", gap=31)
        d.text(64, 252, "Docker · Swarm Manager", 20, weight=600)
        for x in [440, 836]:
            d.rect(x, 142, 320, 146)
            d.text(x + 20, 184, "Docker Engine · Worker", 21, weight=600)
            d.text(x + 20, 224, ["A의 Manager가", "이 머신의 서비스를 배포"], 19, "muted", gap=30)
        y, h = 308, 248

    positions = [60, 440, 820] if single else [44, 440, 836]
    d.role(positions[0], y, 320, h, "ops", ["WireGuard · 관리 Traefik", "Grafana · Jenkins · HyperDX", "제품별 별도 관리 앱"], ".bastion · .mgmt")
    platform_lines = ["공개 진입점 · Kuma CP", "Keycloak · Vault · 내부 DB", "파일 저장소 · 수집·관측"]
    d.role(positions[1], y, 320, h, "platform", platform_lines, ".edge · .database 등")
    workload_lines = ["서비스 A + 공유 DP", "서비스 B + 공유 DP"]
    if hybrid:
        workload_lines = ["서비스 A → 외부 DB·파일", "서비스 B → 내부 DB", "각 서비스 영역의 공유 DP"]
    d.role(positions[2], y, 320, h, "workloads", workload_lines, ".svc-a · .svc-b")

    if not hybrid:
        d.text(30, 620, "세 역할과 네트워크 영역은 유지됩니다. 바뀌는 것은 실제 실행 머신입니다.", 19, "muted")
        return d

    # The routes below are logical bindings, not a substitute for the DP hop diagram.
    app_x = positions[2]
    d.rect(24, 700, 1152, 200, "external_bg", "external", dash=True)
    d.text(48, 728, "외부 서비스 · 필요한 자원만 선택", 21, "external", 600)
    d.path(f"M {app_x + 220} {y + h} L {app_x + 220} 625 L 980 625 L 980 744", "external")
    d.text(1010, 651, "A의 DB 연결", 17, "external")
    d.path(f"M {app_x + 80} {y + h} L {app_x + 80} 653 L 600 653 L 600 744", "external")
    d.text(622, 679, "A의 파일 저장", 17, "external")
    d.path("M 60 805 L 40 805 L 40 626 L 403 626 L 403 380 L 437 380", "external")
    d.text(240, 609, "공개 API 호출", 17, "external")
    for x, lines in [
        (60, ["외부 Web Runtime", "예: Vercel"]),
        (440, ["외부 파일 저장소", "예: S3"]),
        (820, ["외부 PostgreSQL", "예: Supabase"]),
    ]:
        d.rect(x, 748, 320, 113, "paper", "external")
        d.text(x + 20, 790, lines[0], 22, "external", 600)
        d.text(x + 20, 827, lines[1], 19)
    d.text(30, 932, "외부 자원은 Swarm·Overlay에 가입하지 않습니다. 내부 인증용 DB와 다른 서비스는 유지합니다.", 18, "muted")
    return d


def networks():
    d = Diagram("docker-networks", "Docker Overlay 채널 지도", "영역별 공유 DP는 자기 영역과 .mesh-control에 함께 연결됩니다. 선은 추가 네트워크 소속이며 요청 경로가 아닙니다. .bastion에는 별도 공유 DP를 만들지 않습니다.", 1000)
    d.text(30, 38, "Docker Overlay 채널 지도", 27, weight=600)
    d.text(1170, 36, "실선 = DP의 추가 네트워크 소속", 17, "muted", anchor="end")

    # Central rectangle denotes a network, not an additional running component.
    d.rect(440, 92, 320, 830, "ops_bg", "mesh", dash=True)
    d.text(460, 132, ".mesh-control", 25, "mesh", 600)
    d.text(460, 165, "모든 공유 DP가 함께 연결", 19)
    d.rect(460, 204, 280, 105)
    d.text(480, 242, "Kuma CP · 하나의 서버", 22, "mesh", 600)
    d.text(480, 276, "내장 관리 GUI/API · xDS", 18)
    d.path("M 600 310 L 600 351", "mesh")
    d.rect(460, 356, 280, 78)
    d.text(600, 402, "kuma-postgres · 전용 DB", 20, anchor="middle")
    d.text(465, 502, "설정 연결", 22, "mesh", 600)
    d.text(465, 539, ["각 DP → CP 직접 연결", "Bootstrap · xDS · 인증서"], 19)
    d.text(465, 649, "영역 간 데이터", 22, "mesh", 600)
    d.text(465, 686, ["DP ↔ DP", "Mesh mTLS"], 20)
    d.text(465, 822, ["자기 영역 + 이 Overlay", "하나의 DP가 양쪽에 소속"], 18, "muted")

    def zone(x, y, w, h, name, lines, dp, role="platform"):
        d.rect(x, y, w, h, "paper", "line", dash=True)
        d.text(x + 18, y + 33, name, 23, role, 600)
        d.text(x + 18, y + 69, lines, 18, gap=27)
        d.rect(x + 18, y + h - 47, w - 36, 33, f"{role}_bg", stroke="none", r=5)
        d.text(x + 30, y + h - 23, dp, 18, role, 600)
        port_y = y + h - 31
        if x < 440:
            d.path(f"M {x + w} {port_y} L 440 {port_y}", role, arrow=False)
        else:
            d.path(f"M 760 {port_y} L {x} {port_y}", role, arrow=False)

    zone(30, 92, 350, 180, ".mgmt", ["관리 Traefik · 관리 앱", "Grafana · Jenkins · HyperDX"], "mgmt-dp", "ops")
    zone(30, 317, 350, 170, ".edge", ["cloudflared · 공개 Traefik"], "edge-dp")
    zone(30, 532, 350, 200, ".auth-secret", ["Keycloak · Vault", "keycloak-postgres · 전용 DB"], "auth-dp")
    d.rect(30, 787, 350, 135, "paper", "line", dash=True)
    d.text(48, 822, ".bastion", 23, "ops", 600)
    d.text(48, 857, ["WireGuard · 관리자 진입", "SSH는 호스트 서비스"], 18)
    zone(820, 92, 350, 200, ".database", ["업무 PostgreSQL · Redis", "RabbitMQ · RustFS"], "database-dp")
    zone(820, 337, 350, 170, ".agent", ["서버용 OTel Collector", "ClickStack Collector"], "agent-dp")
    zone(820, 552, 350, 200, ".agg", ["Prometheus · Loki · Tempo", "ClickHouse · MongoDB"], "agg-dp")
    zone(820, 797, 350, 125, ".svc-*", ["해당 서비스 App"], "서비스 영역별 svc-dp", "workloads")
    d.text(30, 970, "영역은 머신 경계가 아닙니다. .mesh-control은 CP 연결과 DP 간 데이터 통신을 함께 운반합니다.", 19, "muted")
    return d


def paths():
    d = Diagram("request-paths", "요청과 설정 연결", "공개 사용자 요청, 서비스의 DB 연결, PostgreSQL 관리용 Companion 경로, 각 DP의 직접 xDS 설정 연결을 구분합니다. 모든 경로는 목표 설계이며 실제 제품 호환성은 미검증입니다.", 1350)
    d.text(30, 40, "요청과 설정 연결", 27, weight=600)
    d.text(1170, 38, "실선 = 요청 · 점선 = 설정", 17, "muted", anchor="end")

    def node(x, y, w, lines, role="platform", h=82):
        d.rect(x, y, w, h, f"{role}_bg", role, r=8)
        if isinstance(lines, str):
            lines = [lines]
        d.text(x + w / 2, y + (h / 2 + 7 if len(lines) == 1 else 33), lines, 19, role, 600, "middle", 28)

    def arrow(x1, x2, y, color="platform"):
        d.path(f"M {x1 + 3} {y} L {x2 - 5} {y}", color)

    d.text(30, 102, "사용자 → 서비스", 24, weight=600)
    d.rect(350, 122, 490, 153, "surface", "line", dash=True)
    d.text(366, 147, ".edge", 17, "muted")
    d.rect(848, 122, 332, 153, "surface", "line", dash=True)
    d.text(864, 147, ".svc-a", 17, "muted")
    public = [["사용자", "브라우저"], "Cloudflare", "cloudflared", ["공개", "Traefik"], "edge-dp", "svc-a-dp", "App"]
    xs = [38 + 164 * i for i in range(7)]
    for i, (x, lines) in enumerate(zip(xs, public)):
        node(x, 169, 140, lines, "workloads" if i >= 5 else "platform")
        if i:
            arrow(xs[i - 1] + 140, x, 210)
    d.text(30, 306, "Infra Server는 이 요청 경로에 들어가지 않습니다.", 18, "muted")

    d.text(30, 374, "서비스 → 업무 DB", 24, weight=600)
    for x, w, label in [(30, 510, ".svc-a"), (660, 510, ".database")]:
        d.rect(x, 396, w, 160, "surface", "line", dash=True)
        d.text(x + 16, 424, label, 17, "muted")
    db_x = [50, 320, 680, 950]
    for i, (x, label) in enumerate(zip(db_x, ["App", "svc-a-dp", "database-dp", "PostgreSQL"])):
        node(x, 449, 200, label, "workloads" if i < 2 else "platform")
        if i:
            arrow(db_x[i - 1] + 200, x, 490, "mesh" if i == 2 else "platform")
    d.text(600, 583, ".mesh-control · DP 간 Mesh mTLS", 18, "mesh", anchor="middle")

    d.text(30, 660, "관리자 → PostgreSQL 관리", 24, weight=600)
    d.rect(216, 682, 576, 156, "surface", "line", dash=True)
    d.text(232, 709, ".mgmt", 17, "muted")
    d.rect(804, 682, 376, 156, "surface", "line", dash=True)
    d.text(820, 709, ".database", 17, "muted")
    mgmt = [["관리자", "WireGuard"], ["관리", "Traefik"], "pgAdmin", "mgmt-dp", "database-dp", "PostgreSQL"]
    for i, label in enumerate(mgmt):
        x = 38 + 194 * i
        node(x, 731, 154, label, "ops" if i < 4 else "platform")
        if i:
            arrow(x - 40, x, 772, "ops")
    d.text(30, 876, "내장 관리 UI/API는 Companion 앱을 추가하지 않고 해당 제품으로 연결합니다.", 18, "muted")

    d.text(30, 956, "각 DP → Kuma CP 설정 연결", 24, weight=600)
    d.text(600, 1001, ".mesh-control · 중간 프록시 없이 직접 연결", 18, "mesh", anchor="middle")
    for y, label, role in [(1040, "mgmt-dp", "ops"), (1140, "svc-a-dp", "workloads"), (1240, "database-dp", "platform")]:
        node(50, y, 250, label, role, 70)
        end_y = {1040: 1110, 1140: 1150, 1240: 1190}[y]
        d.path(f"M 304 {y + 35} C 505 {y + 35}, 545 {end_y}, 766 {end_y}", "mesh", dashed=True)
    d.rect(770, 1070, 380, 170, "ops_bg", "mesh")
    d.text(960, 1120, "하나의 Kuma CP", 25, "mesh", 600, "middle")
    d.text(960, 1164, ["Bootstrap · xDS · 인증서", "관리 GUI/API도 같은 CP에 내장"], 20, anchor="middle")
    return d


def main():
    diagrams = [deployment(t, h) for t in ["single-host", "tiered"] for h in [False, True]]
    diagrams += [networks(), paths()]
    scenes = make_scenarios()
    scene_diagrams = [draw_scenario(Diagram, scene) for scene in scenes]
    ui_map = management_map(Diagram)
    overview = system_overview(Diagram)
    all_diagrams = diagrams + scene_diagrams + [ui_map, overview]
    for diagram in all_diagrams:
        (OUT / f"{diagram.name}.svg").write_text(diagram.svg() + "\n", encoding="utf-8")
    template = (OUT / "template.html").read_text(encoding="utf-8")
    panels = []
    for d in diagrams[:4]:
        hidden = "" if d.name == "single-host" else " hidden"
        panels.append(f'''<section class="config-panel" id="{d.name}" aria-labelledby="{d.name}-heading"{hidden}>
          <div class="diagram-heading"><div><h3 id="{d.name}-heading">{d.title}</h3><p>{d.desc}</p></div>{toolbar(d.name)}</div>
          <div class="diagram-viewport" role="region" aria-label="{d.title} 배치도" tabindex="0">{d.svg()}</div>
        </section>''')
    template = template.replace("<!-- CONFIGURATION_DIAGRAMS -->", "\n".join(panels))
    for key, d in [("NETWORK", diagrams[4]), ("PATHS", diagrams[5])]:
        template = template.replace(f"<!-- {key}_TOOLBAR -->", toolbar(d.name))
        template = template.replace(f"<!-- {key}_DIAGRAM -->", d.svg())
    options = []
    for category in dict.fromkeys(s["category"] for s in scenes):
        options.append(f'<optgroup label="{escape(category)}">')
        for scene in scenes:
            if scene["category"] == category:
                selected = ' selected' if scene["id"] == 'postgres' else ''
                options.append(f'<option value="{scene["id"]}"{selected}>{escape(scene["title"])}</option>')
        options.append('</optgroup>')
    flow_maps = []
    for scene, diagram in zip(scenes, scene_diagrams):
        hidden = '' if scene['id'] == 'postgres' else ' hidden'
        flow_maps.append(f'<div class="flow-map" data-flow-scene="{scene["id"]}"{hidden}>{diagram.svg()}</div>')
    data = {"scope": "offline-explanatory-walkthrough", "groups": GROUPS, "nodes": NODES, "scenarios": scenes}
    encoded = json.dumps(data, ensure_ascii=False, indent=2)
    (OUT / 'service-flows.json').write_text(encoded + '\n', encoding='utf-8')
    template = template.replace('<!-- FLOW_OPTIONS -->', '\n'.join(options))
    template = template.replace('<!-- FLOW_DIAGRAMS -->', '\n'.join(flow_maps))
    template = template.replace('<!-- FLOW_DATA -->', encoded.replace('<', '\\u003c'))
    template = template.replace('<!-- FLOW_SCRIPT -->', (OUT / 'walkthrough.js').read_text(encoding='utf-8'))
    template = template.replace('<!-- MANAGEMENT_ROWS -->', management_html())
    template = template.replace('<!-- MANAGEMENT_DIAGRAM -->', ui_map.svg())
    template = template.replace('<!-- MANAGEMENT_TOOLBAR -->', toolbar(ui_map.name))
    template = template.replace('<!-- OVERVIEW_DIAGRAM -->', overview.svg())
    template = template.replace('<!-- OVERVIEW_TOOLBAR -->', toolbar(overview.name))
    (ROOT / "ARCHITECTURE.html").write_text(template, encoding="utf-8")
    print(f"Generated {ROOT / 'ARCHITECTURE.html'}, {len(all_diagrams)} SVG diagrams and {len(scenes)} walkthroughs in {OUT}")


def toolbar(name):
    filename = ' data-filename="_system-overview.png"' if name == 'system-overview' else ''
    return f'<div class="exports"><button type="button" data-export="svg" data-diagram="{name}">SVG 저장</button><button type="button" data-export="png" data-diagram="{name}"{filename}>PNG 저장</button></div>'


if __name__ == "__main__":
    main()

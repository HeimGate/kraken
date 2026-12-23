"""Concrete, offline walkthroughs derived from the handoff's routing contracts.

These are explanatory sequences, not deployment adapters or product integration tests.
Node residency, rendered routes and step descriptions share the same definitions.
"""

from html import escape
import unicodedata


GROUPS = {
    "outside": ("브라우저·외부", "인프라 외부", "external"),
    "bastion": (".bastion", "머신 A · ops", "ops"),
    "mgmt": (".mgmt", "머신 A · ops", "ops"),
    "host": ("호스트 서비스", "머신 A · Overlay 밖", "ops"),
    "edge": (".edge", "머신 B · platform", "platform"),
    "auth": (".auth-secret", "머신 B · platform", "platform"),
    "database": (".database", "머신 B · platform", "platform"),
    "mesh": (".mesh-control", "머신 B · platform", "platform"),
    "agg": (".agg", "머신 B · platform", "platform"),
    "service": (".svc-a", "머신 C · workloads", "workloads"),
}


def node(name, group, description, ui=False):
    return {"name": name, "group": group, "description": description, "ui": ui}


NODES = {
    "user": node("사용자 브라우저", "outside", "서비스 화면"),
    "admin": node("관리자 브라우저", "outside", "VPN을 사용하는 관리 PC"),
    "cli": node("관리자 터미널", "outside", "설치·복구 CLI"),
    "cloudflare": node("Cloudflare", "outside", "공개 진입 서비스"),
    "wireguard": node("WireGuard", "bastion", "관리자 VPN 진입"),
    "tunnel": node("cloudflared", "edge", "Cloudflare Tunnel 연결"),
    "public-traefik": node("공개 Traefik", "edge", "공개 서비스·로그인 라우팅"),
    "edge-dp": node("edge-dp", "edge", "공유 Envoy · DP"),
    "svc-dp": node("svc-a-dp", "service", "같은 DP의 Inbound/Outbound"),
    "app": node("서비스 A", "service", "화면·앱 API · 예시", True),
    "database-dp": node("database-dp", "database", "공유 Envoy · DP"),
    "postgres": node("업무 PostgreSQL", "database", "서비스 A의 원본 데이터"),
    "redis": node("Redis", "database", "원본 캐시·데이터"),
    "rustfs": node("RustFS", "database", "내장 Console / API", True),
    "rabbitmq": node("RabbitMQ", "database", "내장 관리 UI / API", True),
    "auth-dp": node("auth-dp", "auth", "공유 Envoy · DP"),
    "keycloak": node("Keycloak", "auth", "로그인·Admin UI / API", True),
    "vault": node("Vault", "auth", "내장 UI / API", True),
    "mgmt-traefik": node("관리 Traefik", "mgmt", "관리 UI·API 라우팅"),
    "mgmt-dp": node("mgmt-dp", "mgmt", "공유 Envoy · DP"),
    "pgadmin": node("pgAdmin", "mgmt", "별도 관리 앱 · PostgreSQL", True),
    "redisinsight": node("Redis Insight", "mgmt", "별도 관리 앱 · Redis", True),
    "mongoexpress": node("mongo-express", "mgmt", "별도 관리 앱 · MongoDB", True),
    "grafana": node("Grafana", "mgmt", "서버 관측 UI", True),
    "hyperdx": node("HyperDX", "mgmt", "브라우저 Replay 조회 UI", True),
    "jenkins": node("Jenkins", "mgmt", "내장 작업·빌드 UI", True),
    "agg-dp": node("agg-dp", "agg", "공유 Envoy · DP"),
    "prometheus": node("Prometheus", "agg", "서버 메트릭 저장·조회"),
    "clickhouse": node("ClickHouse", "agg", "Replay·관측 데이터"),
    "mongodb": node("MongoDB", "agg", "HyperDX 앱 상태 등"),
    "kraken": node("Kraken UI / API", "host", "Infra Server · 정적 UI 제공 예시", True),
    "sqlite": node("SQLite", "host", "서버 내부 저장소 · 별도 서비스 아님"),
    "manager": node("Swarm Manager", "host", "Docker Engine의 배포 API"),
    "ssh": node("호스트 SSH", "host", "VPN·Keycloak 정상화 전 복구"),
    "socket": node("Unix Socket", "host", "Infra Server 로컬 API"),
    "kuma": node("Kuma CP", "mesh", "내장 GUI / 관리 API", True),
}

ADMIN_CONDITION = "WireGuard 접근 권한과 정상 관리 인증·접근 정책이 구성된 상황입니다. VPN 접속만으로 제품 로그인·권한 검사가 완료되지는 않습니다."


def step(source, target, title, detail, screen, payload="", phase="요청", protocol=""):
    return {"source": source, "target": target, "title": title, "detail": detail,
            "screen": screen, "payload": payload, "phase": phase,
            "protocol": protocol or transport(source, target)}


def transport(a, b):
    pair = {a, b}
    if "wireguard" in pair and ("admin" in pair):
        return "WireGuard · VPN 경로"
    if a.endswith("-dp") and b.endswith("-dp"):
        return ".mesh-control · DP 간 Mesh mTLS"
    if pair == {"mgmt-dp", "kuma"}:
        return "관리 HTTPS · .mesh-control"
    if "postgres" in pair or "pgadmin" in pair and "mgmt-dp" in pair:
        return "PostgreSQL 접속 프로토콜"
    if "redis" in pair or "redisinsight" in pair and "mgmt-dp" in pair:
        return "Redis 접속 프로토콜"
    if "mongodb" in pair or "mongoexpress" in pair and "mgmt-dp" in pair:
        return "MongoDB 접속 프로토콜"
    if "kraken" in pair and "mgmt-traefik" in pair:
        return "관리 프록시 ↔ 호스트 API · 명시적 경로 필요"
    if "sqlite" in pair:
        return "프로세스 내부 SQLite 읽기·쓰기"
    if "manager" in pair:
        return "Docker API · 호스트 제어 경로"
    if "ssh" in pair:
        return "SSH · 호스트 접속"
    if "socket" in pair:
        return "Unix Socket · 로컬 API"
    if a == b:
        return "사용자 조작 / 내부 처리"
    if NODES[a]["group"] == NODES[b]["group"]:
        return f'{GROUPS[NODES[a]["group"]][0]} · 해당 제품 UI/API 연결'
    return "HTTP(S) · 표시된 진입·라우팅 경로"


def route_steps(route, screen, phase="요청", purpose="화면·API 요청"):
    result = []
    for a, b in zip(route, route[1:]):
        current_screen = screen
        current_payload = purpose
        name = NODES[b]["name"]
        title = f"{name}에 전달"
        detail = f'{NODES[a]["name"]}가 {name}로 {purpose}을 전달합니다. {name}의 위치는 {GROUPS[NODES[b]["group"]][0]}입니다.'
        if b == "wireguard":
            if phase == "관리 API" or "조회 API" in purpose:
                title = "이미 연결된 VPN으로 관리 API 요청"
                detail = "화면에서 보낸 후속 API 요청도 기존 VPN 경로를 사용합니다. WireGuard 터널을 새로 만드는 단계가 아닙니다."
            else:
                title = "관리 PC에서 VPN으로 진입"
                detail = "관리자는 WireGuard로 내부 관리 경로에 들어옵니다. 이 단계는 VPN 진입을 표현하며, 브라우저의 제품 로그인과는 별개입니다."
                current_screen = "관리 PC · WireGuard 접속"
                current_payload = "VPN 경로 확보 · 제품 로그인은 별도"
        elif a == "wireguard" and b == "mgmt-traefik":
            title = "내부 관리 주소로 접속"
            detail = "VPN 경로에서 관리용 Traefik으로 요청합니다. 관리 Traefik이 선택한 UI/API의 목적지를 결정합니다."
        elif b == "mgmt-traefik":
            title = "관리용 라우터로 요청"
        elif b == "kraken":
            title = "호스트의 Kraken UI/API에 도착"
            detail = "관리 Traefik에서 A 호스트의 Infra Server로 연결합니다. 이 가이드에서는 같은 서버가 Web 정적 파일도 제공한다고 가정합니다. 호스트 프로세스가 Overlay에 자동 가입하는 것은 아닙니다."
        elif b in ["pgadmin", "redisinsight", "mongoexpress"]:
            title = f"{name} 화면 서버에 도착"
            detail = f"{name}는 A의 .mgmt에 실행되는 별도 관리 앱입니다. 브라우저가 이 UI를 보는 것과, 이 앱이 원본 DB에 접속하는 것은 다른 연결입니다."
        elif a == "mgmt-dp" and b == "kuma":
            title = "Kuma CP의 내장 관리 API로 연결"
            detail = "mgmt-dp가 같은 .mesh-control의 CP 관리 엔드포인트에 연결합니다. CP 앞에 가상의 DP를 추가하지 않습니다. MeshExternalService·명시적 Outbound·TLS는 버전 고정 후 검증해야 합니다."
        elif a.endswith("-dp") and b.endswith("-dp"):
            title = "공통 Overlay에서 다른 영역 DP로 전달"
            detail = f"{NODES[a]['name']}와 {name}는 각자의 영역 외에 .mesh-control에도 연결됩니다. 이 구간의 데이터 연결은 DP 간 Mesh mTLS입니다."
        elif b == "app":
            title = "서비스 A의 앱 코드가 요청 처리"
            detail = "svc-a-dp의 Inbound가 .svc-a의 앱에 요청을 넘깁니다. 앱의 사용자 권한 검사와 비즈니스 로직은 앱이 담당합니다."
        elif a == "app" and b == "svc-dp":
            title = "앱이 같은 svc-dp의 DB Outbound 사용"
            detail = "앱은 PostgreSQL 드라이버로 명시적인 DP Listener에 접속합니다. 들어올 때 사용한 것과 같은 svc-a-dp이며 별도 프록시를 더 만들지 않습니다."
        elif b in ["vault", "keycloak", "rustfs", "rabbitmq"]:
            title = f"{name}의 내장 화면·API에 도착"
            detail = f"{name}의 UI/API는 원래 제품에 포함됩니다. .mgmt에 복제 UI 컨테이너를 만드는 것이 아니라 {GROUPS[NODES[b]['group']][0]}의 실제 제품으로 요청을 전달합니다."
        elif b in ["postgres", "redis", "mongodb"]:
            title = f"원본 {name}가 요청 처리"
            detail = f"마지막 DP가 자기 영역 안의 {name}에 연결합니다. 원본 데이터는 이 제품에 있으며 관리 UI 컨테이너에 옮겨지는 것이 아닙니다."
        protocol = transport(a, b)
        db_protocol = {"postgres": "PostgreSQL", "redis": "Redis", "mongodb": "MongoDB"}.get(route[-1])
        if db_protocol and not (a.endswith('-dp') and b.endswith('-dp')):
            protocol = db_protocol + ' 접속 프로토콜'
        result.append(step(a, b, title, detail, current_screen, current_payload, phase, protocol))
    return result


def responses(route, screen, payload="처리 결과", phase="응답"):
    result = []
    reverse = list(reversed(route))
    for a, b in zip(reverse, reverse[1:]):
        protocol = transport(a, b)
        db_protocol = {"postgres": "PostgreSQL", "redis": "Redis", "mongodb": "MongoDB"}.get(route[-1])
        if db_protocol and not (a.endswith('-dp') and b.endswith('-dp')):
            protocol = db_protocol + ' 접속 프로토콜'
        result.append(step(a, b, f"{NODES[b]['name']}로 응답 반환",
                           "응답은 앞서 맺은 연결을 따라 반대 방향으로 돌아옵니다. 새 공개 진입 경로를 만드는 단계가 아닙니다.",
                           screen, payload, phase, protocol))
    return result


def scenario(id, title, category, intro, route, steps, condition="", note="", refs=None):
    # Preserve one component per map even when a request visits it repeatedly.
    ids = list(dict.fromkeys(route + [n for s in steps for n in [s["source"], s["target"]]]))
    for s in steps:
        assert s["source"] in NODES and s["target"] in NODES
    return {"id": id, "title": title, "category": category, "intro": intro,
            "nodes": ids, "steps": steps, "condition": condition,
            "note": note, "refs": refs or ["R-50", "R-55", "D-07"], "ui": []}


def make_scenarios():
    scenes = []
    public = ["user", "cloudflare", "tunnel", "public-traefik", "edge-dp", "svc-dp", "app"]
    db = ["app", "svc-dp", "database-dp", "postgres"]
    steps = [step("user", "user", "사용자가 ‘주문 상세 보기’ 클릭", "서비스 A의 업무 예시입니다. 이미 열린 서비스 화면에서 주문 데이터를 요청하는 상황을 따라갑니다.", "서비스 A · 주문 목록", "주문 조회 요청 · 예시", "화면 조작")]
    steps += route_steps(public, "서비스 A · 주문 상세 로딩", purpose="주문 조회 HTTP 요청")
    steps += route_steps(db, "서비스 A · DB 응답 대기", purpose="주문 데이터 조회")
    steps += responses(db, "서비스 A · 앱에서 응답 구성", "주문 조회 결과")
    steps += responses(public, "서비스 A · 응답 수신 중", "앱 API 응답")
    steps += [step("user", "user", "주문 상세가 화면에 표시", "브라우저가 앱 응답으로 주문 상세 화면을 갱신합니다. Infra Server는 이 요청 경로에 참여하지 않습니다.", "서비스 A · 주문 상세 표시", "화면 갱신", "화면 표시")]
    scenes.append(scenario("orders", "사용자 · 주문 상세 조회", "서비스 사용자", "화면의 클릭이 공개 진입점과 서비스 앱, 업무 DB를 거쳐 응답으로 돌아오는 예시입니다.", public + db, steps, "서비스 A가 업무 PostgreSQL을 사용하는 자체 호스팅 예시입니다.", refs=["R-04", "R-41", "R-45", "D-06"]))

    login = public[:5] + ["auth-dp", "keycloak"]
    steps = route_steps(login, "Keycloak 로그인 화면 로딩", purpose="공개 로그인 화면 요청") + responses(login, "브라우저 · Keycloak 로그인 화면", "로그인 화면 응답")
    steps.append(step("user", "user", "Keycloak에서 사용자 인증", "여러 서비스가 하나의 Keycloak 배포를 공유할 수 있습니다. 이후 앱으로 돌아오는 로그인 흐름과 앱의 권한 검사는 각 서비스의 인증 구현에서 처리합니다.", "Keycloak 로그인 → 서비스 복귀", "인증 교환·콜백은 앱별 구현", "화면 조작"))
    scenes.append(scenario("login", "사용자 · Keycloak 로그인", "서비스 사용자", "공개 로그인 경로는 .edge를 통해 .auth-secret의 같은 Keycloak으로 들어갑니다.", login, steps, note="로그인 프로토콜·콜백·세션의 세부 구현과 공개 경로의 Admin API 차단은 별도 검증 대상입니다.", refs=["R-90", "R-91", "R-92", "D-06"]))

    entrance = ["admin", "wireguard", "mgmt-traefik"]
    kraken = entrance + ["kraken"]
    steps = route_steps(kraken, "Kraken Console 로딩", purpose="Kraken 화면·API 요청") + responses(kraken, "Kraken Console · 자원·작업 목록", "Web 화면·관리 API 응답")
    steps.append(step("admin", "admin", "Kraken에서 관리 대상 선택", "Kraken이 등록된 자원의 관리 목록을 제공합니다. 사용자가 pgAdmin·Vault·Grafana 등을 선택하면 각 제품의 관리 경로로 이동합니다. 제품 상세 UI 자체는 해당 제품이 제공합니다.", "Kraken Console · 동적 관리 목록", "관리 UI 링크 선택", "화면 조작"))
    scenes.append(scenario("kraken", "관리자 · Kraken Console 접속", "관리 화면 접속", "VPN으로 관리 경로에 진입한 뒤 A 호스트의 Infra Server가 제공하는 Console을 엽니다.", kraken, steps, ADMIN_CONDITION, "관리 Traefik → 호스트 API 경로와 인증 연동은 구성·검증이 필요합니다.", ["R-36", "R-84", "R-85", "D-12"]))

    admin_login = entrance + ["mgmt-dp", "auth-dp", "keycloak"]
    steps = route_steps(admin_login, "관리 로그인 · Keycloak 화면", purpose="관리 인증을 위한 로그인 UI 요청") + responses(admin_login, "Keycloak · 관리자 로그인 화면", "로그인 UI 응답")
    steps.append(step("admin", "admin", "관리 세션 연동 후 목적 화면으로 복귀", "Keycloak UI는 B의 .auth-secret에 있습니다. 관리 세션·프록시 인증·제품별 로그인 연동 방식은 어댑터에서 확정해야 하며, VPN 연결만으로 인증 완료를 뜻하지 않습니다.", "관리 로그인 · 세션 연동 구성 필요", "관리 세션 연동은 구현 가정", "설계 경계"))
    scenes.append(scenario("admin-login", "관리자 · 로그인 경로와 인증 경계", "관리 화면 접속", "VPN 진입 뒤 필요한 관리 인증 화면이 어디에 있는지 보는 경로 예시입니다.", admin_login, steps, "로그인 UI까지의 관리 접근 예시입니다. 인증 프록시·콜백·제품 세션 연동은 아직 확정·검증하지 않았습니다.", refs=["R-85", "R-90", "R-91", "D-07"]))

    companion_specs = [
        ("postgres", "pgAdmin", "pgadmin", "database-dp", "postgres", "PostgreSQL 데이터 조회"),
        ("redis", "Redis Insight", "redisinsight", "database-dp", "redis", "Redis 키·값 조회"),
        ("mongo", "mongo-express", "mongoexpress", "agg-dp", "mongodb", "MongoDB 문서 조회"),
    ]
    for id, label, ui, dp, target, action in companion_specs:
        ui_route = entrance + [ui]
        query = [ui, "mgmt-dp", dp, target]
        steps = route_steps(ui_route, f"{label} 화면 로딩", purpose="관리 화면 요청")
        steps += responses(ui_route, f"{label} · 대상 선택 화면", "HTML·화면 API 응답", "화면 표시")
        steps.append(step("admin", "admin", f"{label}에서 대상과 조회 작업 선택", f"관리자는 {label}의 화면을 조작합니다. 브라우저의 관리 API 요청이 같은 관리 경로로 UI 서버에 도착한 뒤, {label} 서버가 원본 DB에 접속합니다.", f"{label} · {action}", action, "화면 조작"))
        steps += route_steps(ui_route, f"{label} · 조회 중", phase="관리 API", purpose="관리 화면의 조회 API 요청")
        steps += route_steps(query, f"{label} · 원본 DB 응답 대기", phase="서버 요청", purpose=action)
        steps += responses(query, f"{label} 서버 · 결과 구성", "DB 조회 결과", "서버 응답")
        steps += responses(ui_route, f"{label} · 조회 결과 수신", "관리 UI의 조회 응답")
        steps.append(step("admin", "admin", f"{label} 화면에 결과 표시", f"화면 서버는 A의 .mgmt에 있고, 원본 {NODES[target]['name']}는 B의 {GROUPS[NODES[target]['group']][0]}에 남습니다. 관리 앱을 끄는 것과 DB·데이터 삭제는 다릅니다.", f"{label} · 조회 결과 표시", "화면 갱신", "화면 표시"))
        particle = '으로' if id == 'postgres' else '로'
        scenes.append(scenario(id, f"관리자 · {label}{particle} {NODES[target]['name']} 조회", "관리 UI와 원본 DB", "UI를 여는 연결과 관리 앱 서버가 DB를 조회하는 연결을 나눠 따라갑니다.", ui_route + query, steps, ADMIN_CONDITION, "관리 앱 버전·UI/API·기준 URL·DB 접속 호환성은 실제 검증이 필요합니다."))

    embedded = [
        ("vault", "Vault", "auth-dp", "vault"),
        ("keycloak", "Keycloak Admin", "auth-dp", "keycloak"),
        ("rustfs", "RustFS Console", "database-dp", "rustfs"),
        ("rabbitmq", "RabbitMQ 관리 UI", "database-dp", "rabbitmq"),
        ("kuma", "Kuma GUI", None, "kuma"),
    ]
    for id, label, dp, target in embedded:
        route = entrance + ["mgmt-dp"] + ([dp] if dp else []) + [target]
        steps = route_steps(route, f"{label} 로딩", purpose="내장 관리 UI/API 요청")
        steps += responses(route, f"{label} · 제품의 관리 화면", "제품 UI·API 응답")
        steps.append(step("admin", "admin", "제품 화면에서 관리 작업 수행", f"{label}의 화면과 API는 {GROUPS[NODES[target]['group']][0]}의 원래 제품에 있습니다. 화면에서 발생하는 후속 API 요청도 이 관리 경로가 지원해야 합니다.", f"{label} · 관리 화면 조작", "제품 UI와 API 모두 라우팅 필요", "화면 조작"))
        scenes.append(scenario(id, f"관리자 · {label} 열기", "제품 내장 관리 화면", "내장 UI는 실제 제품에 남고, .mgmt는 접근 경로를 제공합니다.", route, steps, ADMIN_CONDITION, "관리 HTTPS와 DP 간 Mesh mTLS를 구분합니다. 제품별 UI/API·TLS·WebSocket·인증 호환성은 미검증입니다."))

    for id, label, target, action in [
        ("grafana", "Grafana", "prometheus", "서버 메트릭 조회"),
        ("hyperdx", "HyperDX", "clickhouse", "브라우저 Replay 조회"),
    ]:
        ui_route = entrance + [id]
        query = [id, "mgmt-dp", "agg-dp", target]
        steps = route_steps(ui_route, f"{label} 로딩", purpose="관측 UI 요청") + responses(ui_route, f"{label} · 조회 화면", "화면 응답", "화면 표시")
        steps.append(step("admin", "admin", f"{label}에서 {action}", f"브라우저의 화면 조작이 {label} 서버의 데이터 조회를 시작합니다. UI는 A의 .mgmt, 데이터 저장소는 B의 .agg입니다.", f"{label} · 조회 중", action, "화면 조작"))
        steps += route_steps(ui_route, f"{label} · 조회 중", purpose="대시보드 조회 API 요청")
        steps += route_steps(query, f"{label} 서버 · 저장소 응답 대기", "서버 요청", action)
        steps += responses(query, f"{label} 서버 · 결과 구성", "관측 데이터", "서버 응답")
        steps += responses(ui_route, f"{label} · 조회 결과 표시", "대시보드·Replay 응답")
        note = "Grafana는 Prometheus·Loki·Tempo를 조회합니다. 이 예시는 Prometheus의 메트릭 조회 경로입니다." if id == "grafana" else "HyperDX의 Replay 조회 대상은 ClickHouse입니다. MongoDB는 HyperDX 사용자·대시보드 등 앱 상태 저장소이며 Replay 저장소와 구분합니다."
        scenes.append(scenario(id, f"관리자 · {label}에서 {action}", "관측 화면", "같은 .mgmt 안의 UI 접근과, .agg 저장소까지의 조회를 구분합니다.", ui_route + query, steps, ADMIN_CONDITION, note, ["R-32", "R-33", "D-09"]))

    jenkins = entrance + ["jenkins"]
    scenes.append(scenario("jenkins", "관리자 · Jenkins UI 열기", "관측 화면", "Jenkins UI는 A의 .mgmt에 상주하므로 같은 영역에서 관리 Traefik이 직접 전달합니다.", jenkins, route_steps(jenkins, "Jenkins UI 로딩") + responses(jenkins, "Jenkins · 작업 화면", "Jenkins 화면·API 응답"), ADMIN_CONDITION, "빌드 에이전트·배포 파이프라인의 상세 구현은 이 UI 접속 시나리오의 범위 밖입니다."))

    route = ["admin", "wireguard", "mgmt-traefik", "kraken", "sqlite", "manager", "redis", "redisinsight"]
    steps = route_steps(route[:4], "Kraken Console · 자원 추가", purpose="변경 계획 요청")
    steps += [
        step("kraken", "sqlite", "서버가 설정 Revision과 변경 계획 기록", "API·Planner·Job은 하나의 Infra Server 내부 모듈입니다. Redis와 관리 앱의 의존성·배치·연결을 계획하며 이 시점에는 배포하지 않습니다.", "Kraken Console · Plan Diff 검토", "POST /v1/environments/{id}/plans · API 계약 초안", "계획"),
        step("sqlite", "kraken", "계획과 변경 영향을 화면에 제공", "같은 API를 CLI·Web·TUI가 사용합니다. 원본 DB 삭제·데이터 이관 같은 영향도 별도로 설명해야 합니다.", "Kraken Console · 적용 전 검토", "기준 Revision · 생성/변경/제거 계획", "계획"),
        step("admin", "admin", "관리자가 적용 선택", "계획을 확인한 관리자가 적용을 요청합니다. 이어지는 요청은 같은 VPN·관리 Traefik·호스트 API 경로를 사용합니다.", "Kraken Console · 적용 요청", "POST /v1/plans/{id}/apply · API 계약 초안", "화면 조작"),
    ]
    steps += route_steps(route[:4], "Kraken Console · Job 생성 대기", purpose="Plan 적용 API 요청")
    steps += [
        step("kraken", "sqlite", "영구 Job 생성과 충돌 검사", "기준 Revision을 확인하고 환경 단위 적용 잠금을 잡습니다. Job·이벤트·체크포인트를 SQLite에 기록한 뒤 실행합니다.", "Kraken Console · Job 진행 화면", "영구 Job · Revision 검사 · 실행 잠금", "실행"),
        step("kraken", "manager", "Swarm Manager에 배포 작업 지시", "실행 어댑터가 소유권·노드 고정·로컬 영구 디렉터리를 포함한 배포 계획을 적용합니다. 브라우저는 Docker Socket에 직접 접근하지 않습니다.", "Kraken Console · Redis 배포 중", "Docker API · 배포 계획", "실행"),
        step("manager", "redis", "B의 .database에 Redis 배치", "Manager가 Worker B에 원본 Redis 서비스를 배치하는 단계입니다. Swarm 배포 제어와 앱의 데이터 통신 경로는 서로 다릅니다.", "Kraken Console · 원본 자원 관측", "Swarm 서비스 배포", "실행", "Swarm 제어 · DP 데이터 요청 아님"),
        step("manager", "redisinsight", "A의 .mgmt에 관리 앱 배치", "Redis Insight 어댑터를 선택한 예시입니다. 별도 관리 앱·mgmt-dp 경로·원본 Redis 연결을 구성합니다. 공유 여부는 어댑터 능력에 따릅니다.", "Kraken Console · 관리 기능 준비 중", "Companion 배포·연결 등록", "실행", "Swarm 제어 · DP 데이터 요청 아님"),
        step("kraken", "mgmt-traefik", "관리 라우트와 인증 설정 반영", "서버가 관리 라우트와 연결 계획을 구성합니다. 라우트 등록만으로 사용 가능 상태를 선언하지 않고 제품·연결 상태를 관측해야 합니다.", "Kraken Console · 연결 검증 대기", "관리 라우팅 설정 · 제품별 어댑터", "실행", "설정 제어 경로 · 구현 시 검증"),
        step("kraken", "sqlite", "관측·연결 검증 결과를 Job에 기록", "실제 관측과 어댑터 연결 검사가 통과해야 관리 항목을 준비됨으로 표시할 수 있습니다. 실패·미지원이면 그 상태와 원인을 남깁니다.", "Kraken Console · 검증 결과에 따른 상태", "JobEvent · 관측 결과", "검증"),
    ]
    steps += responses(route[:4], "Kraken Console · Job 이벤트·관리 목록 갱신", "Job/Event · SSE 또는 조회 API", "화면 갱신")
    scenes.append(scenario("apply", "운영 · Redis와 관리 기능을 추가한다면", "운영 작업", "관리자의 화면 조작이 Plan·영구 Job·실제 배포 어댑터로 이어지는 목표 워크플로우입니다.", route, steps, ADMIN_CONDITION, "실제 서버·영구 Job·배포 어댑터는 미구현입니다. 이 흐름은 성공 실행 결과가 아니라 계약 설명입니다. 브라우저가 닫혀도 서버 Job이 계속되는 것이 목표입니다.", ["R-50", "R-80", "R-81", "R-82", "D-11", "D-12"]))

    boot = ["cli", "ssh", "socket", "kraken"]
    steps = route_steps(boot, "터미널 · Infra Server 상태 조회", purpose="초기 설치·복구 API 요청") + responses(boot, "터미널 · 서버 상태·복구 결과", "로컬 API 응답")
    scenes.append(scenario("recovery", "운영 · 정상 관리 경로가 없을 때 복구", "운영 작업", "설치·복구는 호스트 SSH와 Unix Socket으로 들어가며 정상 관리 UI의 준비를 선행 조건으로 삼지 않습니다.", boot, steps, "실제 호스트 SSH 접근 권한과 Infra Server 로컬 접근 수단이 필요합니다.", "SSH는 호스트 서비스입니다. .bastion의 별도 SSH 컨테이너나 새로운 Node Agent를 추가한 설계가 아닙니다.", ["R-84", "D-12"]))
    return scenes


UI_ROWS = [
    ("Kraken Web Console", "host", "호스트 서비스", "전체 구성·Plan·Job·동적 관리 목록", "kraken"),
    ("pgAdmin", "mgmt", "별도 관리 앱", "업무 PostgreSQL · .database", "postgres"),
    ("Redis Insight", "mgmt", "별도 관리 앱", "Redis · .database", "redis"),
    ("mongo-express", "mgmt", "별도 관리 앱", "MongoDB · .agg", "mongo"),
    ("Grafana", "mgmt", "제품 UI", "Prometheus·Loki·Tempo · .agg", "grafana"),
    ("HyperDX", "mgmt", "제품 UI", "Replay=ClickHouse / 앱 상태=MongoDB · .agg", "hyperdx"),
    ("Jenkins", "mgmt", "제품 UI", "Jenkins 작업·빌드 화면", "jenkins"),
    ("Vault UI", "auth", "원제품 내장", "Vault · .auth-secret", "vault"),
    ("Keycloak Admin", "auth", "원제품 내장", "공개 로그인과 같은 Keycloak 배포", "keycloak"),
    ("RustFS Console", "database", "원제품 내장", "RustFS API·파일 저장소", "rustfs"),
    ("RabbitMQ 관리 UI", "database", "원제품 내장", "RabbitMQ · .database", "rabbitmq"),
    ("Kuma GUI", "mesh", "원제품 내장", "같은 Kuma CP의 관리 API · xDS는 별도 연결", "kuma"),
]


def draw_scenario(Diagram, scene):
    groups = list(dict.fromkeys(NODES[n]["group"] for n in scene["nodes"]))
    # Use locality rather than first-seen return events to keep each UI and DB distinct.
    order = ["outside", "bastion", "mgmt", "host", "edge", "auth", "mesh", "service", "database", "agg"]
    groups.sort(key=order.index)
    if scene["id"] in ["orders", "login"]:
        groups.sort(key=["outside", "edge", "auth", "service", "database"].index)
    gap = 22
    width = (1140 - gap * (len(groups) - 1)) / len(groups)
    max_rows = max(sum(NODES[n]["group"] == group for n in scene["nodes"]) for group in groups)
    height = 270 + max_rows * 139
    d = Diagram("flow-" + scene["id"], scene["title"], scene["intro"], height)
    d.text(30, 38, scene["title"], 25, weight=600)
    positions = {}
    for col, group in enumerate(groups):
        label, host, role = GROUPS[group]
        x = 30 + col * (width + gap)
        d.rect(x, 108, width, height - 160, "surface", "line", dash=group != "outside")
        d.text(x + 14, 141, label, 21, role, 600)
        d.text(x + 14, 170, host, 16, "muted")
        members = [n for n in scene["nodes"] if NODES[n]["group"] == group]
        for row, id in enumerate(members):
            positions[id] = (x + 14, 204 + row * 139, width - 28, 103)
    pairs = {}
    for s in scene["steps"]:
        a, b = s["source"], s["target"]
        if a == b or tuple(sorted((a, b))) in pairs:
            continue
        pair = tuple(sorted((a, b)))
        index = len(pairs)
        x, y, w, h = positions[a]
        tx, ty, tw, th = positions[b]
        if NODES[a]["group"] == NODES[b]["group"]:
            if abs(y - ty) < 145:
                sx, ex = x + w / 2, tx + tw / 2
                sy, ey = (y + h + 3, ty - 5) if ty > y else (y - 3, ty + th + 5)
                path = f"M {sx:g} {sy:g} L {ex:g} {ey:g}"
            else:
                edge_x = x + w + 8
                path = f"M {x+w:g} {y+h/2:g} L {edge_x:g} {y+h/2:g} L {edge_x:g} {ty+th/2:g} L {tx+tw:g} {ty+th/2:g}"
        else:
            sx, ex = (x + w + 3, tx - 5) if tx > x else (x - 3, tx + tw + 5)
            sy, ey = y + h / 2, ty + th / 2
            if abs(tx - x) > width + gap + 1:
                # Nonadjacent control links use the clear rail beneath the groups.
                rail = height - 28 - index % 3 * 8
                path = f"M {sx:g} {sy:g} L {sx:g} {rail:g} L {ex:g} {rail:g} L {ex:g} {ey:g}"
            else:
                mid = (sx + ex) / 2
                path = f"M {sx:g} {sy:g} C {mid:g} {sy:g}, {mid:g} {ey:g}, {ex:g} {ey:g}"
        d.items.append(f'<path data-flow-edge="{index}" data-source="{a}" data-target="{b}" d="{path}" fill="none" stroke="#a4b4c3" stroke-width="2" marker-end="url(#{d.name}-arrow-muted)"/>')
        pairs[pair] = index
    for id, (x, y, w, h) in positions.items():
        n = NODES[id]
        role = GROUPS[n["group"]][2]
        d.items.append(f'<g data-flow-node="{id}">')
        d.rect(x, y, w, h, role + "_bg", role, r=8)
        d.text(x + 13, y + 34, n["name"], 20, role, 600)
        # Wrap the secondary role without shrinking essential labels.
        lines = [""]
        def estimate(label):
            return sum(16 if unicodedata.east_asian_width(c) in ['W', 'F'] else 8 for c in label)
        for word in n["description"].split():
            candidate = (lines[-1] + ' ' + word).strip()
            if lines[-1] and estimate(candidate) > w - 26:
                lines.append(word)
            else:
                lines[-1] = candidate
        d.text(x + 13, y + 65, lines, 16, gap=23)
        if n["ui"]:
            d.text(x + w - 13, y - 6, "UI 상주", 14, role, anchor="end")
        d.items.append('</g>')
    scene["diagram"] = d.name
    return d


def management_html():
    rows = []
    for name, group, mode, purpose, scene in UI_ROWS:
        network, host, _ = GROUPS[group]
        rows.append(f'<tr><th scope="row">{escape(name)}</th><td>{escape(host)}<br><code>{escape(network)}</code></td><td>{escape(mode)}</td><td>{escape(purpose)}</td><td><button type="button" class="flow-link" data-open-flow="{scene}" aria-label="{escape(name)} 흐름 보기">흐름 보기</button></td></tr>')
    return '\n'.join(rows)


def management_map(Diagram):
    d = Diagram("management-residency", "관리 화면이 실제로 실행되는 곳", "관리자는 VPN과 관리 Traefik으로 진입합니다. 별도 관리 앱과 관측 UI는 .mgmt, 내장 UI는 실제 제품의 네트워크, Kraken Console은 A의 호스트 서비스에 있습니다.", 1000)
    d.text(30, 38, "관리 화면이 실제로 실행되는 곳", 27, weight=600)
    d.text(30, 104, "관리자 PC → WireGuard(.bastion) → 관리 Traefik(.mgmt) → 선택한 UI/API", 21, "ops", 600)
    d.rect(30, 140, 548, 620, "ops_bg", "ops")
    d.text(52, 181, "머신 A · ops", 26, "ops", 600)
    d.rect(52, 210, 504, 340, "paper", "line", dash=True)
    d.text(72, 249, ".mgmt · 여기서 실행되는 UI", 23, "ops", 600)
    d.text(72, 302, ["pgAdmin · Redis Insight · mongo-express", "Grafana · HyperDX · Jenkins"], 22, gap=48)
    d.text(72, 431, ["별도 관리 앱 → mgmt-dp → 대상 DP → 원본 DB", "같은 영역의 UI는 관리 Traefik에서 직접 전달"], 19, gap=39)
    d.rect(52, 584, 504, 150)
    d.text(72, 625, "호스트 · Kraken Web Console / API", 22, "ops", 600)
    d.text(72, 664, ["Infra Server가 UI도 제공하는 예시", ".mgmt에서 명시적 호스트 API 경로로 접근"], 19, gap=32)
    d.rect(622, 140, 548, 790, "platform_bg", "platform")
    d.text(644, 181, "머신 B · 원래 제품에 포함된 UI", 26, "platform", 600)
    for y, network, names, route in [
        (210, ".auth-secret", "Keycloak Admin · Vault UI", "관리 Traefik → mgmt-dp → auth-dp → 제품"),
        (440, ".database", "RustFS Console · RabbitMQ 관리 UI", "관리 Traefik → mgmt-dp → database-dp → 제품"),
        (670, ".mesh-control", "Kuma GUI / API", "관리 Traefik → mgmt-dp → Kuma CP 관리 API"),
    ]:
        d.rect(644, y, 504, 200, "paper", "line", dash=True)
        d.text(664, y + 36, network, 23, "platform", 600)
        d.text(664, y + 85, names, 22)
        # Compact route labels remain secondary to the resident UI names.
        split = route.rfind(" → ")
        d.text(664, y + 132, route[:split], 18)
        d.text(664, y + 164, "→ " + route[split + 3:], 18)
    d.text(30, 810, "외부 제공자 Console", 22, "external", 600)
    d.text(30, 850, ["UI는 외부 제공자에 상주", "Kraken은 링크·연동 상태를 제공"], 20)
    d.text(30, 975, "관리 주소와 UI의 실제 상주 위치는 다릅니다. 내장 UI를 .mgmt로 옮기거나 복제하지 않습니다.", 19, "muted")
    return d


def system_overview(Diagram):
    d = Diagram("system-overview", "Kraken 전체 아키텍처 · 기본 Tiered", "관리자는 VPN과 관리용 Traefik으로, 일반 사용자는 Cloudflare Tunnel과 공개용 Traefik으로 들어옵니다. A는 ops와 단일 Swarm Manager, B는 공통 플랫폼, C는 서비스 앱을 실행합니다. 관리 라벨은 실제 상주 위치에 표시하며, 제품 내장 UI/API는 별도 컨테이너를 뜻하지 않습니다. 네트워크는 머신을 넘어 연결되는 Docker Overlay이며 각 공유 DP는 자기 영역과 .mesh-control에 소속됩니다.", 1030)
    d.text(30, 38, "Kraken 전체 아키텍처 · 기본 Tiered", 27, weight=600)
    d.rect(40, 100, 290, 64, "ops_bg", "ops")
    d.text(185, 127, "관리자 PC", 21, "ops", 600, "middle")
    d.text(185, 151, "VPN으로 관리 경로 진입", 16, "muted", anchor="middle")
    d.rect(395, 100, 500, 64, "platform_bg", "platform")
    d.text(645, 127, "서비스 사용자 · 브라우저 → Cloudflare", 21, "platform", 600, "middle")
    d.text(645, 151, "공개 서비스 요청 · 공개 로그인", 16, "muted", anchor="middle")

    for x, w, title, role in [(20, 330, "머신 A · ops / Manager", "ops"), (375, 540, "머신 B · platform / Worker", "platform"), (940, 240, "머신 C · workloads", "workloads")]:
        d.rect(x, 210, w, 640, "surface", "line", r=14)
        d.text(x + 15, 243, title, 21 if role != "workloads" else 19, role, 600)

    def zone(x, y, w, h, name, lines, role="platform"):
        d.rect(x, y, w, h, "paper", "line", dash=True)
        d.text(x + 13, y + 28, name, 20, role, 600)
        d.text(x + 13, y + 57, lines, 16, gap=25)

    def tag(x, y, label, kind, network, id="", title="", status=False):
        size = 14.5 if not status else 12.5
        width = 20 + sum(size if unicodedata.east_asian_width(c) in ['W', 'F'] else size * (.3 if c == ' ' else .63) for c in label)
        colors = {"companion": ("ops_bg", "ops"), "embedded": ("platform_bg", "platform"), "host": ("surface", "ink"), "status": ("surface", "muted")}
        fill, stroke = colors[kind]
        attr = ('data-resident-legend' if network == 'legend' else
                'data-resident-process' if id == 'swarm-manager' else
                'data-resident-status' if status else 'data-resident-ui')
        d.items.append(f'<g {attr}="{escape(id or label)}" data-network="{escape(network)}" data-resident-kind="{kind}"><title>{escape(title or label)}</title>')
        d.rect(x, y, width, 25, fill, stroke, r=5)
        d.text(x + 10, y + 18, label, size, stroke, 500)
        d.items.append('</g>')
        return width

    def residents(x, y, width, group):
        start_x = x
        network = GROUPS[group][0]
        for name, row_group, mode, purpose, scene in UI_ROWS:
            if row_group != group:
                continue
            label = 'Kraken UI / API' if group == 'host' else ('Kuma GUI / API' if scene == 'kuma' else name)
            kind = 'host' if group == 'host' else ('companion' if mode == '별도 관리 앱' else 'embedded')
            estimated = 20 + sum(14.5 if unicodedata.east_asian_width(c) in ['W', 'F'] else 14.5 * (.3 if c == ' ' else .63) for c in label)
            if x > start_x and x + estimated > start_x + width:
                x = start_x
                y += 32
            title = f'{name} · {mode} · 상주 위치: {network} · 관리 대상: {purpose}'
            x += tag(x, y, label, kind, network, scene, title) + 7

    d.rect(40, 274, 290, 112)
    d.text(53, 298, "Infra Server · SQLite · Docker", 17, "ops", 600)
    residents(53, 309, 264, 'host')
    tag(53, 343, 'Swarm Manager API', 'host', '호스트 서비스', 'swarm-manager', 'Docker Engine의 Swarm 제어 API · 호스트 실행')
    zone(40, 412, 290, 100, ".bastion", ["WireGuard · 관리자 진입"], "ops")
    tag(53, 475, '별도 관리 UI 미배치', 'status', '.bastion', status=True)
    zone(40, 536, 290, 270, ".mgmt", ["관리 Traefik · mgmt-dp"], "ops")
    d.text(53, 613, "상주 관리 UI", 13, "muted")
    residents(53, 624, 264, 'mgmt')
    d.text(53, 785, "원본 DB는 각 제품 영역에 유지", 14, "muted")

    zone(395, 274, 240, 154, ".edge", ["cloudflared · 공개 Traefik", "edge-dp"])
    tag(408, 384, '별도 관리 UI 미배치', 'status', '.edge', status=True)
    zone(655, 274, 240, 154, ".mesh-control", ["Kuma CP · kuma-postgres", "각 공유 DP의 추가 소속"])
    residents(668, 383, 214, 'mesh')
    zone(395, 450, 240, 188, ".auth-secret", ["auth-dp · Keycloak", "keycloak-postgres · Vault"])
    d.text(408, 554, "제품 내장 관리 UI", 13, "muted")
    residents(408, 565, 214, 'auth')
    zone(655, 450, 240, 188, ".database", ["database-dp · 업무 PostgreSQL", "Redis · RabbitMQ · RustFS"])
    d.text(668, 554, "제품 내장 관리 UI", 13, "muted")
    residents(668, 565, 214, 'database')
    zone(395, 662, 240, 156, ".agent", ["agent-dp", "서버용 OTel Collector", "ClickStack Collector"])
    tag(408, 777, '별도 관리 UI 미배치', 'status', '.agent', status=True)
    zone(655, 662, 240, 156, ".agg", ["agg-dp · Prometheus", "Loki · Tempo · ClickHouse", "MongoDB"])
    tag(668, 777, '조회·관리 UI → .mgmt', 'status', '.agg', status=True)
    zone(960, 274, 200, 212, ".svc-a", ["svc-a-dp", "서비스 A App", "화면·앱 API"], "workloads")
    tag(973, 445, '관리 UI: 서비스별 정의', 'status', '.svc-a', status=True)
    zone(960, 526, 200, 212, ".svc-b", ["svc-b-dp", "서비스 B App"], "workloads")
    tag(973, 697, '관리 UI: 서비스별 정의', 'status', '.svc-b', status=True)

    # Major paths only. DP-to-DP hops use the common Overlay; the walkthroughs show every hop.
    d.path("M 185 166 L 185 187 L 12 187 L 12 457 L 36 457", "ops")
    d.path("M 185 514 L 185 531", "ops")
    d.path("M 645 166 L 645 185 L 385 185 L 385 337 L 391 337", "platform")
    d.path("M 637 337 L 645 337 L 645 258 L 927 258 L 927 380 L 956 380", "workloads")
    d.path("M 515 430 L 515 445", "platform")
    d.path("M 958 422 L 926 422 L 926 520 L 899 520", "workloads")
    d.path("M 332 642 L 362 642 L 362 520 L 391 520", "ops")
    d.path("M 332 317 L 356 317 L 356 885 L 1060 885", "ops", dashed=True, arrow=False)
    d.path("M 645 885 L 645 855", "ops", dashed=True)
    d.path("M 1060 885 L 1060 855", "ops", dashed=True)
    d.text(30, 922, "실선: 주요 사용자·관리·DB 요청     점선: 배포·설정 제어     관리 라벨은 실제 상주 위치에 표시", 17, "muted")
    tag(30, 943, '별도 관리 앱', 'companion', 'legend', 'legend-companion')
    tag(190, 943, '제품 내장 UI/API', 'embedded', 'legend', 'legend-embedded')
    tag(405, 943, '호스트 UI/API', 'host', 'legend', 'legend-host')
    tag(595, 943, '기준 미배치·서비스별 정의', 'status', 'legend', status=True)
    d.text(30, 992, "제품 내장 라벨은 별도 컨테이너가 아닙니다. 각 DP는 자기 영역 + .mesh-control에 연결됩니다.", 16, "muted")
    d.text(30, 1018, "Single Host는 같은 역할을 한 머신에 모으고, Hybrid는 외부 자원을 선택합니다.", 16, "muted")
    return d

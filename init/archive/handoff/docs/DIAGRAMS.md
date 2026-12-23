# 아키텍처 다이어그램

이 문서는 개발 Agent가 구현 전 읽어야 하는 구조 계약이다. PRODUCT_SPEC의 요구사항과 함께 해석한다. 구현의 제약 때문에 구조를 바꾸려면 근거를 확인하고 명세·그림·검수 항목을 함께 갱신한다.

## 읽는 방법

- 사각형이 프로세스·모듈·영역 중 무엇을 의미하는지는 각 그림의 범위를 따른다. 모듈이나 영역 상자마다 별도 컨테이너를 만들지 않는다.
- 동일한 이름의 구성 요소가 여러 그림에 반복되면 같은 인스턴스를 다른 관점으로 보여주는 것이다.
- 실선의 의미는 라벨과 그림의 범위를 따른다. 점선은 배포·설정 등 제어 관계를 표시한다.
- 구체적인 제품 목록은 PRODUCT_SPEC 4절을 따른다. 네트워크 소속과 실행 머신은 별개다.
- mmd 파일이 편집 원본이다. 이 문서는 scripts/build_diagram_docs.py로 다시 생성한다.
- 다이어그램은 목표 구조다. 실제 배포 성공이나 공유 DP 호환성 검증을 완료했다는 뜻이 아니다.

## 그림 목록

| ID | 구조 | 범위 |
| --- | --- | --- |
| D-01 | 툴과 관리 대상의 전체 관계 | 논리적 호출 구조 |
| D-02 | Infra Server 내부 모듈 | 단일 프로세스 내부 |
| D-03 | Single Host 물리 배치 | 머신 한 대의 배치 |
| D-04 | Tiered 머신 A·B·C 배치 | 물리 배치와 영역 간 관계 |
| D-05 | Hybrid 외부 서비스 연결 | 자체 자원과 외부 자원 사이의 계약 |
| D-06 | 사용자 요청과 DB 연결 경로 | 데이터 요청 경로 |
| D-07 | 동적 관리 앱과 내장 콘솔 경로 | 정상 관리 접속 경로 |
| D-08 | Kuma 관리 API·xDS·DP 데이터 연결 구분 | 서로 다른 세 가지 연결 |
| D-09 | 서버 관측과 브라우저 Replay 파이프라인 | 데이터 수집·저장·조회 |
| D-10 | DB 벤더 추가와 동적 설정·관리 생성 | 플러그인 확장 흐름 |
| D-11 | Plan·Apply·영구 Job과 재접속 | 요청 순서와 작업 수명 |
| D-12 | 최초 설치와 복구 의존성 | 초기 설치 단계 |
| D-13 | 영구 데이터·백업·머신 이관 | 데이터 위치와 작업 실행 위치 |

## D-01. 툴과 관리 대상의 전체 관계

범위: 논리적 호출 구조. 관련 요구사항: R-01, R-02, R-03, R-04.

CLI·TUI·Web Console은 같은 Infra Server API를 사용한다. 실제 서비스의 사용자 요청은 Infra Server를 경유하지 않는다.

```mermaid
flowchart TD
    CLI["CLI"] --> API["Infra Server · 공통 API"]
    WEB["Web Console"] --> API
    TUI["TUI"] --> API
    API --> CORE["검증 · 변경 계획 · 영구 Job"]
    CORE --> STATE["로컬 SQLite · 설정 · 작업 이력"]
    CORE --> ADAPTER["제품 · 배포 · 관리 어댑터"]
    ADAPTER --> SWARM["Swarm Manager API"]
    ADAPTER --> KUMA["Kuma CP API"]
    ADAPTER --> HOST["호스트 작업 · SSH"]
    ADAPTER --> EXTERNAL["외부 제공자 API"]
    SWARM --> RUNNING["배포된 서비스"]
    USER["서비스 사용자"] --> RUNNING
```

- 서버의 SQLite와 배포한 제품의 DB는 별개다.
- 네트워크 프록시와 인증 세부 경로는 D-06과 D-07을 본다.

편집 원본: [01-system-context.mmd](../diagrams/01-system-context.mmd)

## D-02. Infra Server 내부 모듈

범위: 단일 프로세스 내부. 관련 요구사항: R-03, R-80, R-81, R-82, R-83, R-86.

API·Planner·Job·Observer·Scheduler는 하나의 서버 프로세스 안의 모듈이다. 사각형마다 별도 서비스나 DB를 배포하지 않는다.

```mermaid
flowchart TD
    CLIENT["공통 Client · REST · SSE"] --> API["API · 인증 · 접근 제어"]
    subgraph PROCESS["Infra Server · 하나의 프로세스"]
        API --> VALIDATE["표준 모델 · 설정 검증"]
        VALIDATE --> PLAN["Planner · Diff · 작업 의존성"]
        PLAN --> JOB["영구 Job · 실행 잠금 · 재시도"]
        JOB --> EXEC["Executor · 작업 실행"]
        EXEC --> PLUGIN["Provider Registry · 어댑터"]
        OBSERVE["Observer · 실제 상태 조회"] --> PLUGIN
        PLAN --> DB["SQLite · Revision · 자원 · Job · Event"]
        JOB --> DB
        OBSERVE --> DB
        DB --> STREAM["이벤트 스트림"]
        STREAM --> API
        SCHEDULE["Scheduler · 백업 작업 예약"] --> JOB
    end
    PLUGIN --> TARGET["Docker · Kuma · 제품 API · 호스트 · 외부 서비스"]
```

- 상태 저장은 로컬 SQLite 한 개를 기본으로 한다.
- Provider는 실제 관측과 제품별 처리를 담당하고 공통 엔진이 배치와 소유권을 관리한다.

편집 원본: [02-server-internals.mmd](../diagrams/02-server-internals.mmd)

## D-03. Single Host 물리 배치

범위: 머신 한 대의 배치. 관련 요구사항: R-10, R-20, R-22, R-30, R-36.

ops·platform·workloads 역할과 네트워크 구분을 유지하면서 실행 머신만 한 대로 합친다.

```mermaid
flowchart TD
    ADMIN["관리자"] --> VPN["WireGuard 접속"]
    USER["서비스 사용자"] --> CF["Cloudflare Tunnel"]
    subgraph HOST["머신 1대 · Single Host"]
        SERVER["호스트 서비스 · Infra Server · 로컬 SQLite"]
        MANAGER["Docker Engine · Swarm Manager"]
        OPS["ops · .bastion · .mgmt"]
        PLATFORM["platform · 공통 인프라 영역"]
        WORK["workloads · .svc-* · 서비스 App"]
        SERVER -.->|"배포 제어"| MANAGER
        MANAGER -.-> OPS
        MANAGER -.-> PLATFORM
        MANAGER -.-> WORK
        OPS -->|"정상 관리 경로"| SERVER
        OPS -->|"제품 관리 경로"| PLATFORM
        PLATFORM -->|"공개 게이트웨이 요청"| WORK
        WORK -->|"인증 · DB · 수집"| PLATFORM
    end
    VPN --> OPS
    CF --> PLATFORM
```

- 영역 상자는 여러 구성 요소를 묶은 것이며 컨테이너 한 개를 뜻하지 않는다.
- Infra Server는 호스트 서비스이고 나머지 컨테이너를 Swarm이 실행한다.
- 공통 인프라 목록은 PRODUCT_SPEC 4절의 표를 따른다.

편집 원본: [03-single-host.mmd](../diagrams/03-single-host.mmd)

## D-04. Tiered 머신 A·B·C 배치

범위: 물리 배치와 영역 간 관계. 관련 요구사항: R-11, R-13, R-20, R-23, R-30, R-35, R-36.

A는 ops와 Manager, B는 공통 인프라 Worker, C는 서비스 Worker다. CP는 B의 기본 배치이며 관리 프록시와 독립 관리 앱은 A에 둔다.

```mermaid
flowchart TD
    ADMIN["관리자"] --> MGMT
    USER["서비스 사용자"] --> EDGE
    subgraph A["머신 A · ops"]
        SERVER["Infra Server · SQLite · 호스트 서비스"]
        MANAGER["Docker Engine · Swarm Manager"]
        MGMT[".bastion · .mgmt · WireGuard · 관리 앱"]
        MGMT -->|"관리 API"| SERVER
        SERVER -.->|"배포 제어"| MANAGER
    end
    subgraph B["머신 B · platform · Swarm Worker"]
        EDGE[".edge · cloudflared · 공개용 Traefik · edge-dp"]
        CORE[".auth-secret · .database · 인증 · DB · 저장소"]
        CONTROL[".mesh-control · Kuma CP · 전용 PostgreSQL"]
        OBS[".agent · .agg · 수집 · 관측 저장소"]
    end
    subgraph C["머신 C · workloads · Swarm Worker"]
        APPS[".svc-* · 서비스 App · 영역별 공유 svc-dp"]
    end
    MANAGER -.->|"Swarm 스케줄링"| CORE
    MANAGER -.->|"Swarm 스케줄링"| APPS
    EDGE -->|"서비스 요청"| APPS
    EDGE -->|"로그인 요청"| CORE
    EDGE -->|"브라우저 수집 데이터"| OBS
    APPS -->|"인증 · 데이터 요청"| CORE
    APPS -->|"로그 · 트레이스"| OBS
    MGMT -->|"관리 경로"| CORE
    MGMT -->|"조회"| OBS
    SERVER -.->|"Kuma 설정"| CONTROL
```

- 공개 사용자 요청은 Cloudflare Tunnel을 거쳐 .edge로 들어온다. 그래프의 사용자 선은 이 경로를 요약한다.
- 점선은 제어 관계의 일부를 요약한 것이다. Manager가 다른 플랫폼 요소도 관리한다.
- .mesh-control은 A와 C의 DP도 연결되는 Overlay다. 네트워크가 B에 한정되는 것은 아니다.

편집 원본: [04-tiered.mmd](../diagrams/04-tiered.mmd)

## D-05. Hybrid 외부 서비스 연결

범위: 자체 자원과 외부 자원 사이의 계약. 관련 요구사항: R-12, R-60, R-66, R-70, R-71, R-72, R-73.

머신 배치를 바꾸지 않고 서비스별 DB·Object Storage·실행 환경을 선택한다. 기본 저장소와 백업 저장소는 독립된 자원이다.

```mermaid
flowchart TD
    subgraph SELF["자체 인프라 · Single Host 또는 Tiered"]
        SERVER["Infra Server · 설정 · 자원 연결"]
        APP["서비스 App"]
        LOCALDB["로컬 DB · 지정한 서비스에서 사용"]
        BACKUP["원본 데이터에 접근하는 백업 작업"]
        CONSOLE[".mgmt · 관리 목록"]
        APP --> LOCALDB
        SERVER -.-> APP
        SERVER -.-> BACKUP
        SERVER -.-> CONSOLE
    end
    subgraph EXTERNAL["외부 서비스 · Swarm에 포함되지 않음"]
        DATABASE["외부 DB · 예: Supabase PostgreSQL"]
        OBJECT["기본 파일 저장소 · 예: S3"]
        REPO["백업 Repository · 예: S3 또는 Drive"]
        WEB["외부 실행 앱 · 예: Vercel"]
    end
    APP -->|"선택한 자원 Binding"| DATABASE
    APP -->|"파일 저장 · 조회"| OBJECT
    BACKUP -->|"일관성 있는 백업본 업로드"| REPO
    WEB -->|"앱 API 요청"| APP
    CONSOLE -->|"외부 콘솔 링크"| DATABASE
    SERVER -.->|"연결 · 지원하는 수명주기 작업"| DATABASE
```

- 외부 앱에서 자체 앱으로 가는 HTTP 요청은 기존 .edge 공개 API 경로를 사용하며 Overlay에 직접 가입하지 않는다.
- 외부 콘솔은 .mgmt로 옮겨지는 것이 아니라 링크와 연동 상태를 제공한다.
- reference 자원을 등록 해제해도 실제 외부 자원을 삭제하지 않는다.

편집 원본: [05-hybrid.mmd](../diagrams/05-hybrid.mmd)

## D-06. 사용자 요청과 DB 연결 경로

범위: 데이터 요청 경로. 관련 요구사항: R-35, R-41, R-44, R-45, R-46, R-90, R-91.

공개 요청은 edge-dp와 해당 서비스의 공유 DP를 거쳐 App에 전달된다. App의 DB 연결은 같은 svc-dp의 별도 Outbound를 사용한다.

```mermaid
flowchart TD
    BROWSER["사용자 브라우저"] --> CF["Cloudflare"]
    subgraph EDGE[".edge"]
        TUNNEL["cloudflared"] --> TRAEFIK["공개용 Traefik"]
        TRAEFIK --> EDP["edge-dp · Envoy"]
    end
    subgraph SVC[".svc-a"]
        SDP["공유 svc-a-dp · Inbound와 Outbound"]
        APP["서비스 App"]
        SDP -->|"Inbound · 앱 요청"| APP
        APP -->|"Outbound · DB 요청"| SDP
    end
    subgraph DATABASE[".database"]
        DDP["database-dp"] --> DB["업무 DB"]
    end
    subgraph AUTH[".auth-secret"]
        ADP["auth-dp"] --> KC["Keycloak · 로그인 엔드포인트"]
    end
    CF --> TUNNEL
    EDP -->|"앱 경로"| SDP
    EDP -->|"로그인 경로"| ADP
    SDP -->|"DB Outbound 경로"| DDP
```

- svc-dp 상자 하나가 Inbound와 Outbound를 함께 가진다. 같은 App을 위해 DP 두 개를 배포하는 그림이 아니다.
- 응답은 사용한 연결을 통해 돌아오며 그림에는 요청 방향을 표시한다.
- 영역 내부 직접 통신은 허용한다. 그림이 모든 통신의 강제 경유를 뜻하지 않는다.
- Keycloak 로그인 흐름과 앱의 실제 인가 검사는 별도 기능이다.

편집 원본: [06-public-request.mmd](../diagrams/06-public-request.mmd)

## D-07. 동적 관리 앱과 내장 콘솔 경로

범위: 정상 관리 접속 경로. 관련 요구사항: R-50, R-51, R-52, R-54, R-55, R-56, R-57, R-58.

Companion은 A에 실행하고 DB 프로토콜로 대상에 연결한다. Embedded는 실제 제품의 UI/API로 브라우저 요청을 전달한다. 관리 목록은 등록한 구성 요소에서 생성한다.

```mermaid
flowchart TD
    ADMIN["관리자 · WireGuard"] --> TRAEFIK
    subgraph A["머신 A · .mgmt"]
        TRAEFIK["관리용 Traefik"]
        MENU["툴 Console · 동적 관리 목록"]
        TOOL["Companion 관리 앱 · 대상별 또는 공유"]
        MDP["mgmt-dp"]
        TRAEFIK --> MENU
        TRAEFIK --> TOOL
        TRAEFIK -->|"Embedded UI/API 요청"| MDP
        TOOL -->|"제품 접속 프로토콜"| MDP
    end
    subgraph B["머신 B · 실제 제품"]
        DDP["database-dp"] --> DB["Redis · PostgreSQL"]
        DDP --> RUST["RustFS · 내장 Console/API"]
        AGGDP["agg-dp"] --> MONGO["MongoDB"]
        AUTHDP["auth-dp"] --> VAULT["Vault · 내장 UI/API"]
    end
    MDP --> DDP
    MDP --> AGGDP
    MDP --> AUTHDP
    MENU -->|"External-link"| EXTERNAL["외부 제공자 Console"]
    REGISTRY["구성 요소 · 관리 어댑터 정의"] -.->|"앱 · 연결 · 경로 · 메뉴 계획"| MENU
```

- 여기의 Console은 메뉴를 제공한다. 링크 클릭 시 모든 제품의 요청을 Infra Server가 프록시하는 구조는 아니다.
- 같은 database-dp가 업무 DB와 RustFS 관리 엔드포인트를 함께 처리할 수 있도록 Listener를 구분한다.
- 초기 관리 도구 후보는 Redis Insight·mongo-express·pgAdmin이며 실제 설치는 지원하는 어댑터에 따른다.
- GUI만 전달하지 말고 GUI가 호출하는 API와 기준 URL도 함께 구성한다.

편집 원본: [07-dynamic-management.mmd](../diagrams/07-dynamic-management.mmd)

## D-08. Kuma 관리 API·xDS·DP 데이터 연결 구분

범위: 서로 다른 세 가지 연결. 관련 요구사항: R-40, R-41, R-42, R-43, R-44, R-47, R-48, R-49.

GUI/API와 xDS는 같은 kuma-cp 프로세스가 제공하는 인터페이스다. 관리 요청은 mgmt-dp를 거치고 DP 자체의 설정 연결은 CP로 직접 연결한다.

```mermaid
flowchart TD
    ADMIN["관리자 · WireGuard"] --> TRAEFIK
    subgraph A["머신 A · .mgmt"]
        TRAEFIK["관리용 Traefik"] -->|"관리 요청"| MDP["mgmt-dp"]
    end
    subgraph B["머신 B · .mesh-control"]
        subgraph CP["kuma-cp · 하나의 서버"]
            API["내장 GUI/API · 5681 또는 5682"]
            XDS["Bootstrap · xDS · 인증서 · 5678"]
        end
        PG["kuma-postgres · 로컬 영구 데이터"]
        API -->|"설정 저장 · 조회"| PG
        XDS -->|"설정 조회"| PG
        DDP["database-dp · .database에도 연결"]
    end
    SDP["머신 C · svc-dp · .svc-*에도 연결"]
    MDP -->|"MeshExternalService · 관리 HTTPS"| API
    MDP -.->|"자기 설정 연결 · 직접"| XDS
    DDP -.->|"자기 설정 연결 · 직접"| XDS
    SDP -.->|"자기 설정 연결 · 직접"| XDS
    MDP -->|"DP 간 데이터 · Mesh mTLS"| DDP
    SDP -->|"DP 간 데이터 · Mesh mTLS"| DDP
```

- 실선의 관리 HTTPS와 DP 간 Mesh mTLS는 다른 연결이다. CP에 DP를 새로 붙이는 그림이 아니다.
- 포트는 기본값이며 실제 고정 제품 버전에서 확인한다. 관리 TLS를 구성했다면 5682를 사용한다.
- mgmt-dp는 .mgmt와 .mesh-control, database-dp는 .database와 .mesh-control, svc-dp는 .svc-*와 .mesh-control에 연결한다.
- 공유 게이트웨이는 구현 전 고정 Kuma 버전과 Swarm 주소 처리 검증이 필요하다. 일반 Sidecar 자동 주입으로 간주하지 않는다.

편집 원본: [08-kuma-cp-dp.mmd](../diagrams/08-kuma-cp-dp.mmd)

## D-09. 서버 관측과 브라우저 Replay 파이프라인

범위: 데이터 수집·저장·조회. 관련 요구사항: R-24, R-32, R-33, R-34.

서버 로그·트레이스·메트릭과 브라우저 로그·Replay의 저장 및 조회 경로를 분리한다. Replay 데이터는 ClickHouse에, HyperDX 앱 상태는 MongoDB에 저장한다.

```mermaid
flowchart TD
    HOST["호스트별 OTel Agent · 서버 계측"] --> SC[".agent · 서버용 OTel Collector"]
    SC -->|"로그"| LOKI[".agg · Loki"]
    SC -->|"트레이스"| TEMPO[".agg · Tempo"]
    PROM[".agg · Prometheus"] -->|"메트릭 수집"| SC
    GRAFANA[".mgmt · Grafana"] --> PROM
    GRAFANA --> LOKI
    GRAFANA --> TEMPO
    SDK["브라우저 · ClickStack SDK"] --> EDGE["기존 .edge · 수집 전용 경로"]
    EDGE --> CC[".agent · ClickStack Collector"]
    CC -->|"클라이언트 로그 · Replay 이벤트"| CH[".agg · ClickHouse"]
    HYPERDX[".mgmt · HyperDX"] -->|"조회 · Replay"| CH
    HYPERDX -->|"사용자 · 대시보드 등 앱 상태"| MONGO[".agg · MongoDB"]
    ADMIN["관리자 · 기존 .mgmt 접속"] --> GRAFANA
    ADMIN --> HYPERDX
```

- 이 그림에서는 기존 공유 DP와 관리 프록시를 생략하고 파이프라인에 집중한다.
- Collector의 메트릭 노출·Aggregation과 Prometheus 수집 대상은 호스트 구분을 유지하도록 제품 설정으로 생성한다.
- HyperDX에 서버 트레이스까지 함께 표시하려면 별도 Export와 Trace Context 연동이 필요하다.
- ClickStack Collector 설정 동기화 같은 제어 연결은 이 데이터 그림에서 생략한다.

편집 원본: [09-observability.mmd](../diagrams/09-observability.mmd)

## D-10. DB 벤더 추가와 동적 설정·관리 생성

범위: 플러그인 확장 흐름. 관련 요구사항: R-50, R-60, R-61, R-62, R-63, R-64, R-65.

새 벤더를 Provider로 등록하면 스키마와 지원 기능을 읽어 폼·검증·배포·관리·백업 계획에 연결한다.

```mermaid
flowchart TD
    PACKAGE["신규 DB Provider 패키지"] --> REGISTRY["플러그인 등록 · 버전 · 지원 기능"]
    REGISTRY --> SCHEMA["설정 Schema · UI 힌트"]
    SCHEMA --> FORM["CLI 입력 검증 · Web 설정 폼"]
    FORM --> VALIDATE["제품 검증 · Binding 호환성 검사"]
    REGISTRY -->|"제품별 Validate와 Plan"| VALIDATE
    VALIDATE --> PLAN["공통 Plan · 배치 · 의존성"]
    PLAN --> DEPLOY["자체 배포 또는 외부 자원 연결"]
    PLAN --> CONNECT["Secret · 접속 정보 · DP 경로"]
    PLAN --> MGMT[".mgmt 관리 앱 또는 내장 UI 경로"]
    PLAN --> BACKUP["지원하는 백업 · 복원 작업"]
    OBSERVE["Provider Observe · 실제 상태"] --> REGISTRY
```

- 백업·복원처럼 선택적인 기능은 지원할 때만 생성한다.
- 플러그인은 역할별 머신을 하드코딩하지 않는다. 공통 엔진이 토폴로지에 따라 배치한다.
- 가상 Descriptor를 등록한 것과 실제 배포 어댑터가 준비된 상태를 구분한다.

편집 원본: [10-plugin-extension.mmd](../diagrams/10-plugin-extension.mmd)

## D-11. Plan·Apply·영구 Job과 재접속

범위: 요청 순서와 작업 수명. 관련 요구사항: R-80, R-81, R-82, R-83.

Plan 생성은 변경을 실행하지 않는다. Apply는 Job ID를 반환하고 실행기가 별도로 작업을 수행한다. 클라이언트 재접속 시 저장한 상태와 이벤트를 조회한다.

```mermaid
sequenceDiagram
    participant C as CLI 또는 Web
    participant A as 서버 API
    participant S as 영구 상태
    participant E as Job 실행기
    participant P as 실제 제공자
    C->>A: Spec과 기준 Revision으로 Plan 요청
    A->>S: 현재 Revision과 관측 상태 조회
    S-->>A: 기준 상태
    A->>S: 부작용 없는 Plan 저장
    A-->>C: 변경 계획
    C->>A: Plan 적용과 요청 ID
    A->>S: Revision 검사와 Job 생성
    A-->>C: 202와 Job ID
    E->>S: Job 인수와 체크포인트 조회
    loop 작업 단계
        E->>P: 관측 후 필요한 작업 실행
        P-->>E: 실행 결과
        E->>S: 상태와 이벤트 저장
    end
    Note over C,E: 클라이언트 연결이 끊겨도 서버 작업은 계속됨
    C->>A: Job 조회 또는 SSE 재연결
    A->>S: 상태와 이후 이벤트 조회
    S-->>A: 작업 기록
    A-->>C: 진행 상황과 최종 결과
```

- Revision 충돌이면 Job 적용 전에 중단한다.
- 서버 재시작 복구는 체크포인트와 실제 상태 관측으로 수행한다. 모든 외부 작업의 exactly-once 실행을 뜻하지 않는다.

편집 원본: [11-job-lifecycle.mmd](../diagrams/11-job-lifecycle.mmd)

## D-12. 최초 설치와 복구 의존성

범위: 초기 설치 단계. 관련 요구사항: R-36, R-47, R-48, R-84, R-85.

Infra Server의 최초 설치와 로컬 접근은 Docker·Keycloak·Traefik·Kuma 정상 동작에 의존하지 않는다. 정상 관리 경로를 만든 후에도 로컬 복구 접근을 유지한다.

```mermaid
flowchart TD
    CLI["설치 CLI · SSH"] --> HOST["호스트 준비 · 경로 · 서비스 설치"]
    HOST --> SERVER["Infra Server · systemd · SQLite"]
    LOCAL["로컬 CLI · Unix Socket · 복구 접근"] --> SERVER
    SERVER --> SWARM["Docker Swarm · Manager와 Worker"]
    SWARM --> CP["Kuma CP · 전용 PostgreSQL"]
    SWARM --> KC["Keycloak · 전용 PostgreSQL"]
    CP --> DP["공유 DP · 초기 설정 연결"]
    DP --> ROUTES[".mgmt · 관리 Traefik · 정상 관리 경로"]
    KC --> LOGIN["정상 관리 로그인 설정"]
    ROUTES --> NORMAL["Web Console · 원격 Client"]
    LOGIN --> NORMAL
    NORMAL -->|"정상 운영 API"| SERVER
```

- CP와 Keycloak의 PostgreSQL은 각각 별도 단일 인스턴스다.
- 실제 제품별 전체 시작 DAG는 Planner가 계산한다. 이 그림은 순환 의존을 피하는 핵심 선행 조건을 표시한다.

편집 원본: [12-bootstrap-recovery.mmd](../diagrams/12-bootstrap-recovery.mmd)

## D-13. 영구 데이터·백업·머신 이관

범위: 데이터 위치와 작업 실행 위치. 관련 요구사항: R-14, R-22, R-73, R-74, R-75, R-76.

로컬 데이터는 실제 실행 호스트의 전용 디렉터리에 저장한다. 중앙 서버는 작업을 지시하고 해당 원본에 접근할 수 있는 위치에서 백업을 만든다.

```mermaid
flowchart TD
    subgraph A["머신 A"]
        SERVER["Infra Server · Job과 예약"] --> STATE["로컬 SQLite · 설정 · 작업 이력"]
        MGMT["관리 앱"] --> AVOL["A의 전용 영구 디렉터리"]
    end
    subgraph B["머신 B"]
        DB["DB · 상태를 가진 제품"] --> BVOL["B의 전용 영구 디렉터리"]
        EXPORT["제품별 Export 또는 일관성 있는 Snapshot"]
        STAGE["백업 산출물 · 검증 상태"]
        DB --> EXPORT --> STAGE
    end
    SERVER -.->|"SSH 등으로 작업 지시"| EXPORT
    STAGE -->|"업로드"| REPO["백업 Repository · S3 또는 Drive"]
    REPO -->|"복원 입력"| RESTORE["별도 복원 대상 · 데이터 검증"]
    SERVER -.->|"명시적인 이관 Job"| MIGRATE["데이터 이관 · 별도 계획"]
    BVOL --> MIGRATE
    MIGRATE --> CVOL["목적지 머신의 영구 디렉터리"]
```

- B의 경로를 A의 로컬 경로로 읽을 수 있다고 가정하지 않는다.
- 원본 DB 백업과 Infra Server 자체 SQLite의 백업은 각자 일관성 있는 방법을 사용한다.
- 머신 이관은 제품별 정지·Snapshot·Export 등으로 일관성을 확보하는 별도 Job이다. 실행 중 DB 파일을 그대로 복사하는 기본 동작이 아니다.
- Repository 업로드 성공과 실제 복원 검증 성공은 별도로 기록한다.

편집 원본: [13-persistence-backup.mmd](../diagrams/13-persistence-backup.mmd)

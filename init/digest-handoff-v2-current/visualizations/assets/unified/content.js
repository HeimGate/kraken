(() => {
  const icons = {
    constellation:'<path d="m4 16 5-10 6 12 5-9M4 16l11 2M9 6l11 3"/><circle cx="4" cy="16" r="1.5"/><circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="18" r="1.5"/><circle cx="20" cy="9" r="1.5"/>',
    grid:'<rect x="4" y="4" width="6" height="6" rx="1.2"/><rect x="14" y="4" width="6" height="6" rx="1.2"/><rect x="4" y="14" width="6" height="6" rx="1.2"/><rect x="14" y="14" width="6" height="6" rx="1.2"/>',
    server:'<rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/><path d="M7 7h.01M7 17h.01M15 7h3M15 17h3"/>',
    activity:'<path d="M3 12h4l3-7 4 14 3-7h4"/>',
    settings:'<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3"/><circle cx="16" cy="17" r="3"/>',
    route:'<path d="M4 17h7a4 4 0 0 0 4-4V7M11 7h8M16 4l3 3-3 3"/><circle cx="5" cy="17" r="2"/>',
    key:'<circle cx="8" cy="9" r="4"/><path d="m11 12 8 8m-4-4 3-3m-6 0 3-3"/>',
    database:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    chart:'<path d="M4 4v16h17M8 15l4-6 4 3 5-7"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    chevron:'<path d="m9 5 7 7-7 7"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>',
    check:'<path d="m5 12 4 4 10-10"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    arrow:'<path d="M5 12h14m-5-5 5 5-5 5"/>',
    layers:'<path d="m3 8 9-5 9 5-9 5-9-5Zm0 5 9 5 9-5M3 18l9 5 9-5"/>',
    moon:'<path d="M20 15.4A9 9 0 0 1 8.6 4 9 9 0 1 0 20 15.4Z"/>',
    globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>'
  };
  const services = [
    {id:'traefik',name:'Traefik',role:'외부 요청 라우팅',host:'platform-01',icon:'route',status:'running',version:'3.2.1',address:'gateway.home.arpa',port:'443',cpu:2.4,memory:'128 MB',uptime:'14일 8시간',group:'네트워크'},
    {id:'keycloak',name:'Keycloak',role:'인증과 접근 관리',host:'platform-01',icon:'key',status:'running',version:'26.0.5',address:'auth.home.arpa',port:'8443',cpu:4.8,memory:'742 MB',uptime:'14일 8시간',group:'인증'},
    {id:'postgresql',name:'PostgreSQL',role:'애플리케이션 데이터',host:'platform-01',icon:'database',status:'running',version:'17.0',address:'db.home.arpa',port:'5432',cpu:1.2,memory:'356 MB',uptime:'7일 2시간',group:'데이터'},
    {id:'grafana',name:'Grafana',role:'지표와 대시보드',host:'ops-01',icon:'chart',status:'checking',version:'11.3.0',address:'metrics.home.arpa',port:'3000',cpu:0.8,memory:'182 MB',uptime:'상태 확인 대기',group:'관측'}
  ];
  const hosts=[{name:'ops-01',role:'운영 · 관측',address:'192.168.10.11',cpu:14,memory:32,count:1},{name:'platform-01',role:'인증 · 데이터 · 네트워크',address:'192.168.10.12',cpu:23,memory:46,count:3},{name:'workloads-01',role:'애플리케이션',address:'192.168.10.13',cpu:4,memory:12,count:0}];
  const events=[{time:'14:20',title:'PostgreSQL 백업 완료',detail:'자동 백업 · 124 MB',icon:'database'},{time:'13:48',title:'Traefik 인증서 갱신',detail:'gateway.home.arpa',icon:'route'},{time:'11:06',title:'Keycloak 설정 적용',detail:'변경 사항 2개',icon:'key'}];

  icons.sun='<circle cx="12" cy="12" r="3.5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>';
  icons.map='<circle cx="5" cy="6" r="2"/><circle cx="19" cy="8" r="2"/><circle cx="11" cy="19" r="2"/><path d="m7 6 10 2M6 8l4 9m3 1 5-8"/>';
  icons.compare='<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M12 4v16"/>';
  icons.download='<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>';
  window.ASGARD_CONTENT={icons,services,hosts,events};
})();

window.ASGARD_UNIFIED_CSS = "/* Asgard: Halo light / Orbit dark. Shared geometry, paired semantic colors. */\n:root {\n  --ag-font: 'Pretendard Variable', -apple-system, sans-serif;\n  --ag-text-base: 15px;\n  --ag-text-secondary: 13px;\n  --ag-text-heading: 28px;\n  --ag-line-height: 1.5;\n  --ag-radius-window: 22px;\n  --ag-radius-panel: 12px;\n  --ag-radius-control: 9px;\n  --ag-sidebar-width: 190px;\n  --ag-space-1: 4px;\n  --ag-space-2: 8px;\n  --ag-space-3: 12px;\n  --ag-space-4: 16px;\n  --ag-space-6: 24px;\n  --ag-space-8: 32px;\n  --ag-duration: 180ms;\n}\n:root, [data-theme='light'] {\n  color-scheme: light;\n  --ag-canvas: #D5E0F1;\n  --ag-surface: #F9FBFF;\n  --ag-sidebar: #EAF0FA;\n  --ag-raised: #EBF1FB;\n  --ag-ink: #28344E;\n  --ag-muted: #53637E;\n  --ag-line: #D6E0EF;\n  --ag-control: #7F92B1;\n  --ag-accent: #526BA5;\n  --ag-selection: #E1E9F8;\n  --ag-primary: #DCE6FB;\n  --ag-on-primary: #344E80;\n  --ag-focus: #4C66A1;\n  --ag-window-border: #FFFFFF;\n  --ag-window-shadow: 0 28px 70px #657D9F26;\n  --ag-shell-fill: #F9FBFFF5;\n  --ag-sidebar-fill: #EAF0FAE8;\n  --ag-map: #F1F5FC;\n  --ag-map-line: #9AAED0;\n  --ag-star: #6F8AB3;\n  --ag-star-opacity: .23;\n  --ag-scrim: #243D6638;\n}\n[data-theme='dark'] {\n  color-scheme: dark;\n  --ag-canvas: #070C16;\n  --ag-surface: #101A2A;\n  --ag-sidebar: #0A111E;\n  --ag-raised: #19273A;\n  --ag-ink: #EDF3FF;\n  --ag-muted: #A2B2CD;\n  --ag-line: #293B54;\n  --ag-control: #69829F;\n  --ag-accent: #AACCF6;\n  --ag-selection: #1B314E;\n  --ag-primary: #B9CFF5;\n  --ag-on-primary: #152238;\n  --ag-focus: #BDD9FF;\n  --ag-window-border: #324761;\n  --ag-window-shadow: 0 30px 85px #00000042;\n  --ag-shell-fill: #101A2AF7;\n  --ag-sidebar-fill: #0A111EF5;\n  --ag-map: #0A1321;\n  --ag-map-line: #7496C5;\n  --ag-star: #C1D9FE;\n  --ag-star-opacity: .56;\n  --ag-scrim: #02071085;\n}\n";

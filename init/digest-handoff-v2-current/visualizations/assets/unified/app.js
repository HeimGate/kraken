(() => {
  'use strict';
  const {icons, services, hosts, events} = window.ASGARD_CONTENT;
  const $ = selector => document.querySelector(selector);
  const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon = (name, extra = '') => `<svg class="icon ${extra}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.grid}</svg>`;
  const params = new URLSearchParams(location.search);
  const pages = {services:'서비스',map:'연결 지도',servers:'서버',jobs:'작업 기록',settings:'화면 설정'};
  let savedTheme = 'light';
  try { savedTheme = localStorage.getItem('asgard-unified-theme') || 'light'; } catch {}
  const state = {view:pages[params.get('view')] ? params.get('view') : 'services', theme:(params.get('theme') || savedTheme) === 'dark' ? 'dark' : 'light', selected:'postgresql', query:'', filter:'all', embed:params.get('embed') === '1'};
  document.body.classList.toggle('embedded', state.embed);
  const current = () => services.find(item => item.id === state.selected) || services[0];
  const matching = () => services.filter(item => (state.filter === 'all' || item.status === state.filter) && `${item.name} ${item.role} ${item.host}`.toLowerCase().includes(state.query.toLowerCase()));
  const status = item => `<span class="status ${item.status}"><i></i>${item.status === 'running' ? '실행 중' : '확인 대기'}</span>`;
  const serviceIcon = item => `<span class="service-icon">${icon(item.icon)}</span>`;
  function persistURL() {
    const query = new URLSearchParams(location.search);
    query.set('theme',state.theme); query.set('view',state.view);
    history.replaceState(null,'',`${location.pathname}?${query}`);
    $('#compare-link').href = `asgard-halo-orbit-compare.html?view=${state.view}`;
  }
  function heightMessage() {
    requestAnimationFrame(() => parent.postMessage({type:'asgard-unified-height',height:Math.ceil(document.body.getBoundingClientRect().height)},'*'));
  }
  function setTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = state.theme;
    document.querySelectorAll('[data-theme-choice]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.themeChoice === state.theme)));
    $('#theme-caption').textContent = state.theme === 'light' ? '달무리 · 라이트 모드' : '궤도 · 다크 모드';
    if(!state.embed) try { localStorage.setItem('asgard-unified-theme',state.theme); } catch {}
    persistURL();
  }
  function renderSidebar() {
    $('#sidebar').innerHTML = `<a class="brand" href="?view=services" data-view="services">${icon('constellation')}<span>asgard</span></a><div class="workspace-identity"><span class="workspace-mark">H</span><div><strong>Home</strong><small>개인 인프라</small></div></div><nav class="app-nav" aria-label="주 탐색">${[['services','grid'],['map','map'],['servers','server'],['jobs','activity']].map(([view,glyph])=>`<button class="nav-item ${state.view === view?'active':''}" data-view="${view}" ${state.view === view?'aria-current="page"':''}>${icon(glyph)}<span>${pages[view]}</span>${view === 'services'?`<small>${services.length}</small>`:''}</button>`).join('')}</nav><div class="sidebar-footer"><div class="infra-connection"><span class="status-dot"></span><span>Infra Server 연결됨</span></div><button class="nav-item settings-link ${state.view==='settings'?'active':''}" data-view="settings">${icon('settings')}<span>화면 설정</span></button></div>`;
  }
  const heading = (title, description, add = false) => `<div class="page-heading"><div><h1>${title}</h1><p>${description}</p></div>${add?`<button class="button primary" data-add>${icon('plus')}서비스 추가</button>`:''}</div>`;
  function serviceRows(items = matching()) {
    if(!items.length) return '<div class="empty-state"><strong>일치하는 서비스가 없습니다.</strong><p>검색어나 상태 필터를 바꿔보세요.</p><button class="button" data-reset>필터 초기화</button></div>';
    return `<div class="service-list">${items.map(item=>`<button class="service-row" data-service="${item.id}">${serviceIcon(item)}<span class="service-name"><strong>${escape(item.name)}</strong><small>${escape(item.role)}</small></span><span class="service-host">${item.host}</span>${status(item)}${icon('chevron','row-arrow')}</button>`).join('')}</div>`;
  }
  function serviceView() {
    return `${heading('서비스','연결된 서비스와 서버 상태를 확인하세요.',true)}<div class="service-tools"><div class="filter-tabs" role="group" aria-label="서비스 상태 필터">${[['all','전체'],['running','실행 중'],['checking','확인 대기']].map(([id,label])=>`<button data-filter="${id}" aria-pressed="${id === state.filter}">${label}${id === 'all'?` <span>${services.length}</span>`:''}</button>`).join('')}</div><label class="search-field">${icon('search')}<input type="search" placeholder="서비스 검색" aria-label="서비스 검색" value="${escape(state.query)}"></label></div>${serviceRows()}<div class="connection-strip"><div class="connection-summary"><span class="status-dot"></span><strong>서버 3대 연결됨</strong><small>ops-01, platform-01, workloads-01</small></div><button class="text-button" data-view="map">연결 지도 보기 ${icon('chevron')}</button></div><div class="last-event">${icon('check')}<span>PostgreSQL 백업 완료</span><time>12분 전</time><button class="text-button" data-view="jobs">작업 기록</button></div>`;
  }
  function inspector(item = current()) {
    return `<div class="inspector-heading">${serviceIcon(item)}<div><h2>${escape(item.name)}</h2><p>${escape(item.role)}</p></div></div>${status(item)}<dl class="detail-list"><div><dt>설치 서버</dt><dd>${item.host}</dd></div><div><dt>버전</dt><dd>${item.version}</dd></div><div><dt>가동 시간</dt><dd>${item.uptime}</dd></div><div><dt>접속 주소</dt><dd>${escape(item.address)}</dd></div></dl><h3>리소스 사용량</h3><div class="resource-pair"><div><span>CPU</span><strong>${item.cpu}<small>%</small></strong><span class="meter"><i style="width:${Math.min(95,item.cpu*8)}%"></i></span></div><div><span>메모리</span><strong>${item.memory}</strong><span class="meter"><i style="width:${item.cpu ? 36 : 0}%"></i></span></div></div><button class="button full" data-copy="${escape(item.address)}">${icon('globe')}주소 복사</button>`;
  }
  function starMarkup(count) {
    return Array.from({length:count},(_,i)=>`<i style="left:${(i*43+17)%100}%;top:${(i*i*7+29)%100}%;--intensity:${.2+(i%5)*.17};--size:${i%13===0?'2px':'1px'}"></i>`).join('');
  }
  function mapView() {
    const positions=[{x:21,y:25},{x:78,y:22},{x:23,y:76},{x:79,y:74}];
    return `${heading('연결 지도','서버와 서비스가 연결된 모습을 확인합니다.')}<div class="map-workspace"><section class="network-map" aria-label="홈 네트워크 서비스 연결 지도"><div class="map-stars" aria-hidden="true">${starMarkup(70)}</div><div class="map-label">홈 네트워크<small>192.168.10.0 / 24</small></div><svg class="network-lines" viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="500" cy="245" rx="330" ry="166"/><ellipse cx="500" cy="245" rx="230" ry="112"/>${positions.map((pos,index)=>`<path class="${index===3?'pending-path':''}" d="M500 245 L${pos.x*10} ${pos.y*5}"/>`).join('')}</svg><div class="map-root"><span>${icon('constellation')}</span><strong>Asgard</strong><small>Infra Server</small></div>${services.slice(0,4).map((item,index)=>`<button class="map-node ${item.status} ${item.id===state.selected?'selected':''}" data-map-service="${item.id}" style="left:${positions[index].x}%;top:${positions[index].y}%" aria-pressed="${item.id===state.selected}"><span class="node-pin"></span><span class="map-node-label">${icon(item.icon)}<span><strong>${item.name}</strong><small>${item.host}</small></span></span></button>`).join('')}<div class="map-legend"><span class="status-dot"></span>실행 중<span class="pending-dot"></span>확인 대기</div></section><aside class="map-inspector" aria-label="선택한 서비스 상세">${inspector()}</aside></div><div class="map-hosts">${hosts.map(host=>`<button data-host="${host.name}">${icon('server')}<span><strong>${host.name}</strong><small>${host.role}</small></span><span class="status-dot"></span></button>`).join('')}</div>${services.length>4?`<section class="extra-services"><h2>추가된 서비스</h2>${serviceRows(services.slice(4))}</section>`:''}`;
  }
  function serversView() {
    return `${heading('서버','홈 네트워크에 연결된 서버 3대입니다.')}<div class="server-grid">${hosts.map(host=>`<button class="server-panel" data-host="${host.name}"><div>${icon('server')}<span class="status-dot"></span></div><h2>${host.name}</h2><p>${host.role}</p><span class="server-address">${host.address}</span><div class="server-resources"><span>CPU <strong>${host.cpu}%</strong></span><span>메모리 <strong>${host.memory}%</strong></span></div><span class="meter"><i style="width:${host.memory}%"></i></span><small>서비스 ${services.filter(s=>s.host===host.name).length}개</small></button>`).join('')}</div><section class="server-register"><h2>서버별 서비스</h2>${hosts.map(host=>`<div><strong>${host.name}</strong><span>${services.filter(item=>item.host===host.name).map(item=>escape(item.name)).join(', ')||'등록된 서비스 없음'}</span></div>`).join('')}</section>`;
  }
  function jobsView() {
    return `${heading('작업 기록','오늘 실행한 작업과 처리 결과입니다.')}<div class="job-list">${events.map(event=>`<button class="job-row" data-job="${event.time}"><time>${event.time}</time><span class="service-icon">${icon(event.icon)}</span><span><strong>${event.title}</strong><small>${event.detail}</small></span><span class="job-result">${icon('check')}완료</span>${icon('chevron','row-arrow')}</button>`).join('')}</div><div class="connection-strip"><div class="connection-summary">${icon('database')}<strong>최근 백업</strong><small>PostgreSQL · 124 MB · 8초</small></div><span class="quiet">오늘 14:20</span></div>`;
  }
  function settingsView() {
    return `${heading('화면 설정','작업 환경에 맞게 화면의 밝기를 선택하세요.')}<div class="appearance-options"><button data-theme-choice="light" aria-pressed="${state.theme==='light'}"><span class="appearance-swatch light-swatch">${icon('sun')}</span><strong>달무리</strong><small>라이트 모드</small>${icon('check','appearance-check')}</button><button data-theme-choice="dark" aria-pressed="${state.theme==='dark'}"><span class="appearance-swatch dark-swatch">${icon('moon')}</span><strong>궤도</strong><small>다크 모드</small>${icon('check','appearance-check')}</button></div><p class="settings-note">선택한 모드는 이 브라우저에 저장됩니다.</p>`;
  }
  function renderContent(restoreSearch = false) {
    const caret = restoreSearch ? $('input[type="search"]')?.selectionStart : null;
    $('#main').innerHTML = ({services:serviceView,map:mapView,servers:serversView,jobs:jobsView,settings:settingsView})[state.view]();
    $('#breadcrumb-page').textContent = pages[state.view];
    if(restoreSearch) { const input=$('input[type="search"]'); input?.focus(); if(caret !== null) try { input?.setSelectionRange(caret,caret); } catch {} }
    heightMessage();
  }
  function navigate(view, broadcast = true) {
    if(!pages[view]) return;
    state.view=view; renderSidebar(); renderContent(); persistURL();
    if(broadcast && state.embed) parent.postMessage({type:'asgard-unified-view',view},'*');
  }
  const detailDialog = $('#detail-dialog');
  let toastTimeout;
  function toast(message) { $('#toast').textContent=message; $('#toast').classList.add('visible'); clearTimeout(toastTimeout); toastTimeout=setTimeout(()=>$('#toast').classList.remove('visible'),2600); }
  function showDetail(html) {
    detailDialog.innerHTML=`<form method="dialog"><button class="icon-button close-dialog" aria-label="닫기">${icon('close')}</button></form><div class="dialog-content">${html}</div>`;
    detailDialog.showModal();
  }
  document.addEventListener('click',event=>{
    const element=event.target.closest('button, a'); if(!element) return;
    if(element.dataset.themeChoice) { setTheme(element.dataset.themeChoice); return; }
    if(element.dataset.view) { event.preventDefault(); navigate(element.dataset.view); return; }
    if(element.dataset.filter) { state.filter=element.dataset.filter; renderContent(); return; }
    if(element.dataset.service) { state.selected=element.dataset.service; showDetail(inspector()); return; }
    if(element.dataset.mapService) { state.selected=element.dataset.mapService; renderContent(); $(`[data-map-service="${state.selected}"]`)?.focus({preventScroll:true}); return; }
    if(element.hasAttribute('data-add')) { $('#add-dialog').showModal(); return; }
    if(element.hasAttribute('data-close')) { element.closest('dialog').close(); return; }
    if(element.hasAttribute('data-reset')) { state.query='';state.filter='all';renderContent();return; }
    if(element.dataset.host) {
      const host=hosts.find(item=>item.name===element.dataset.host);
      showDetail(`<div class="inspector-heading"><span class="service-icon">${icon('server')}</span><div><h2>${host.name}</h2><p>${host.role}</p></div></div><dl class="detail-list"><div><dt>주소</dt><dd>${host.address}</dd></div><div><dt>CPU</dt><dd>${host.cpu}%</dd></div><div><dt>메모리</dt><dd>${host.memory}%</dd></div></dl><h3>설치된 서비스</h3><p class="dialog-description">${services.filter(item=>item.host===host.name).map(item=>escape(item.name)).join(', ')||'등록된 서비스가 없습니다.'}</p>`);return;
    }
    if(element.dataset.job) { const job=events.find(item=>item.time===element.dataset.job);showDetail(`<div class="inspector-heading"><span class="service-icon">${icon(job.icon)}</span><div><h2>${job.title}</h2><p>오늘 ${job.time}</p></div></div><p class="dialog-description">${job.detail}</p><div class="job-complete">${icon('check')}작업을 완료했습니다.</div>`);return; }
    if(element.dataset.copy) { if(navigator.clipboard) navigator.clipboard.writeText(element.dataset.copy).then(()=>toast('주소를 복사했습니다.')).catch(()=>toast(element.dataset.copy)); else toast(element.dataset.copy); }
  });
  $('#main').addEventListener('input',event=>{if(event.target.matches('input[type="search"]')) { state.query=event.target.value;renderContent(true); }});
  $('#add-form').addEventListener('submit',event=>{
    event.preventDefault();const fields=new FormData(event.target),name=String(fields.get('name')).trim();if(!name)return;
    services.push({id:`custom-${services.length}`,name,role:String(fields.get('description')).trim()||'새 서비스',host:String(fields.get('host')),icon:'layers',status:'checking',version:'1.0',uptime:'상태 확인 대기',address:`service-${services.length}.home.arpa`,cpu:0,memory:'0 MB'});
    $('#add-dialog').close();event.target.reset();state.query='';state.filter='all';renderSidebar();renderContent();toast('미리보기에 서비스를 추가했습니다.');
  });
  document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();}));
  $('#token-download').addEventListener('click',event=>{
    event.preventDefault();const url=URL.createObjectURL(new Blob([window.ASGARD_UNIFIED_CSS],{type:'text/css;charset=utf-8'}));
    const link=document.createElement('a');link.href=url;link.download='asgard-halo-orbit.css';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  window.addEventListener('message',event=>{if(event.source===parent&&state.embed&&event.data?.type==='asgard-unified-navigate')navigate(event.data.view,false);});
  window.addEventListener('resize',heightMessage);
  $('.ambient-stars').innerHTML=starMarkup(88);
  document.querySelectorAll('[data-theme-choice]').forEach(button=>button.insertAdjacentHTML('afterbegin',icon(button.dataset.themeChoice==='light'?'sun':'moon')));
  renderSidebar();renderContent();setTheme(state.theme);document.fonts.ready.then(heightMessage);
})();

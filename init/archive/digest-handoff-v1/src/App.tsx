import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Braces, Check, ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown, CircleHelp, Code2, Copy, Download, ExternalLink, Focus, GitCompareArrows, Globe, Layers3, Maximize2, Minimize2, Network, Package, Play, Plus, Search, Server, Share2, Sparkles, Upload, Workflow, X, ZoomIn, ZoomOut } from 'lucide-react';
import { AgentPage, ComparePage, PluginsPage, ScenariosPage } from './components/Pages.tsx';
import { Graph, ResourceIcon } from './components/Graph.tsx';
import { Inspector } from './components/Inspector.tsx';
import { Modal } from './components/Modal.tsx';
import { Player } from './components/Player.tsx';
import { useExpandedView } from './useExpandedView.ts';
import { SCENARIOS } from './core/catalog.ts';
import { addResource, diffModels, planConfigurationChange, registerPlugin } from './core/configuration.ts';
import { createSnapshot, mermaidExport, parseShareUrl, parseSnapshot, shareUrl } from './core/export.ts';
import type { ViewState } from './core/export.ts';
import { cloneConfiguration, DEFAULT_CONFIGURATION, executionCount, MODEL_VERSION, resolveConfiguration } from './core/model.ts';
import { modelAtStep, reduceEvents, runScenario } from './core/simulation.ts';
import type { Configuration, PluginDescriptor, View } from './core/types.ts';

type Page = 'explorer' | 'scenarios' | 'compare' | 'plugins' | 'agent';
type Dialog = 'add' | 'export' | 'share' | 'guide' | 'management' | null;
const initialView = (): ViewState => {
  try { const imported = parseShareUrl(window.location.href); if (imported) return imported; } catch (error) { console.warn('공유 상태를 복원하지 못했습니다.', error); }
  return { configuration: cloneConfiguration(), scenarioId: 'S-02', parameters: {}, step: 0, selectedId: 'svc-a-dp', view: 'hosts', expandedZones: ['edge', 'svc-a'] };
};
const nav = [
  { id: 'explorer', label: '아키텍처', Icon: Workflow }, { id: 'scenarios', label: '시나리오', Icon: Play },
  { id: 'compare', label: '구성 비교', Icon: GitCompareArrows }, { id: 'plugins', label: '플러그인', Icon: Package }, { id: 'agent', label: 'Agent Reference', Icon: Code2 },
] as const;

function download(name: string, content: unknown, type = 'application/json') {
  const blob = new Blob([typeof content === 'string' ? content : JSON.stringify(content, null, 2)], { type });
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
}

export default function App() {
  const [session, setSession] = useState<ViewState>(initialView);
  const [page, setPage] = useState<Page>('explorer');
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [search, setSearch] = useState('');
  const [collapsedHosts, setCollapsedHosts] = useState<string[]>([]);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [toast, setToast] = useState('');
  const [neighborsOnly, setNeighborsOnly] = useState(false);
  const [focusRoute, setFocusRoute] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [pluginId, setPluginId] = useState('builtin/redis');
  const [resourceId, setResourceId] = useState('redis-cache');
  const [fields, setFields] = useState<Record<string, unknown>>({ storageSize: '10GiB', credentialsSecretRef: 'example/db-credentials' });
  const [formError, setFormError] = useState('');
  const [shareLink, setShareLink] = useState('');
  const [guideStep, setGuideStep] = useState(0);
  const importRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const expandedView = useExpandedView(page === 'explorer', Boolean(dialog));
  const events = useMemo(() => runScenario(session.configuration, session.scenarioId, session.parameters), [session.configuration, session.scenarioId, session.parameters]);
  const state = useMemo(() => reduceEvents(events, session.step), [events, session.step]);
  const model = useMemo(() => modelAtStep(session.configuration, events, session.step), [session.configuration, events, session.step]);
  const diff = useMemo(() => diffModels(resolveConfiguration(DEFAULT_CONFIGURATION), model), [model]);
  const scenario = SCENARIOS.find(s => s.id === session.scenarioId)!;
  const selectedPlugin = model.providers.find(p => p.id === pluginId) ?? model.providers[0];
  const allHostsExpanded = model.hosts.every(host => !collapsedHosts.includes(host.id));
  const stepTo = (step: number) => { setPlaying(false); setSession(s => ({ ...s, step: Math.max(0, Math.min(step, events.length)) })); };
  const togglePlay = () => { if (!playing && session.step >= events.length) setSession(s => ({ ...s, step: 0 })); setPlaying(v => !v); };
  const updateConfig = (config: Configuration) => { setPlaying(false); const planned = planConfigurationChange(model, config); setSession(s => ({ ...s, configuration: planned, step: 0 })); };
  const select = (id: string) => setSession(s => ({ ...s, selectedId: id }));
  const chooseScenario = (id: string, parameters: Record<string, unknown> = {}) => { setPlaying(false); setSession(s => ({ ...s, scenarioId: id, parameters, step: 0 })); setPage('explorer'); };
  const openAdd = (id = 'builtin/redis') => {
    const p = model.providers.find(p => p.id === id)!;
    setPluginId(id); setResourceId(`${p.engine}-new`); setFormError('');
    setFields(Object.fromEntries(Object.entries(p.configSchema.properties ?? {}).map(([key, schema]) => [key, key.endsWith('Ref') ? 'example/db-credentials' : schema.default ?? (schema.type === 'number' ? 1 : schema.type === 'boolean' ? false : '')])));
    setDialog('add');
  };
  const changeBinding = (serviceId: string, providerId: string) => updateConfig({ ...model.configuration, hybrid: model.configuration.hybrid || providerId === 'external-postgres', bindings: { ...model.configuration.bindings, [serviceId]: providerId } });
  const toggleHybrid = () => updateConfig({ ...model.configuration, hybrid: !model.configuration.hybrid,
    externalObjectStorage: model.configuration.hybrid ? false : model.configuration.externalObjectStorage,
    externalWebRuntime: model.configuration.hybrid ? false : model.configuration.externalWebRuntime,
    bindings: model.configuration.hybrid ? Object.fromEntries(Object.entries(model.configuration.bindings).map(([key, value]) => [key, value === 'external-postgres' ? 'local-postgres' : value])) : model.configuration.bindings });
  const requestPlay = () => { setSession(s => ({ ...s, scenarioId: 'S-02', parameters: {}, step: 0 })); setPlaying(true); setPage('explorer'); };
  const notify = (text: string) => setToast(text);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(''), 5500); return () => clearTimeout(timer); }, [toast]);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setSession(s => {
      if (s.step >= events.length) { setPlaying(false); return s; }
      return { ...s, step: s.step + 1 };
    }), 1500 / speed);
    return () => clearInterval(timer);
  }, [playing, events.length, speed]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (dialog || ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName) || target.isContentEditable) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); stepTo(session.step + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepTo(session.step - 1); }
      if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
      if (e.key === '/') { e.preventDefault(); searchRef.current?.focus(); }
    };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  });

  const guide = [
    { title: '머신은 실행 위치, 역할은 책임', id: 'machine-a', body: `${model.hosts.map(h => `${h.name}=${h.roles.join('/')} (${h.swarmRole})`).join(', ')}입니다. Single Host는 같은 역할을 한 머신에 모읍니다. Hybrid는 이 배치와 독립적입니다.` },
    { title: 'CP는 설정을, DP는 연결을 담당', id: 'kuma-cp', body: 'Kuma CP의 GUI/API와 xDS는 같은 프로세스의 endpoint입니다. 각 영역은 App별 Sidecar 대신 하나의 공유 DP/Envoy를 사용합니다.' },
    { title: '같은 svc-dp의 Inbound와 Outbound', id: 'svc-a-dp', body: `사용자 요청은 edge-dp → svc-a-dp → App으로 갑니다. 서비스 A의 DB Outbound 대상은 ${model.bindings.find(b => b.serviceId === 'svc-a')?.instanceId}입니다. 선택한 Binding의 경로를 사용하며 Infra Server를 경유하지 않습니다.` },
    { title: '관리 앱은 제품 정의에서 생성', id: 'vault', body: 'Vault/RustFS 등은 원본 내장 UI/API를 사용합니다. Redis/PostgreSQL 등 Companion은 ops/.mgmt에 배치합니다. 관리 해제는 원본 삭제가 아닙니다.' },
    { title: '서버 관측과 브라우저 Replay 분리', id: 'clickhouse', body: 'Grafana는 Prometheus/Loki/Tempo를 조회합니다. HyperDX의 Replay는 ClickHouse에, HyperDX 앱 상태는 MongoDB에 저장합니다.' },
  ];
  const openGuide = () => { setGuideStep(0); select('machine-a'); setDialog('guide'); };
  const share = async () => {
    try { const link = shareUrl(session, window.location.href); setShareLink(link); setDialog('share'); } catch (error) { notify((error as Error).message); }
  };

  return <div ref={expandedView.rootRef} className={`app-shell ${expandedView.expanded ? 'graph-expanded' : ''}`}>
    <a href="#workspace" className="skip-link">탐색 화면으로 건너뛰기</a>
    <header className="topbar"><button className="brand" onClick={() => setPage('explorer')} aria-label="Kraken 아키텍처 홈"><span className="brand-mark"><svg width="20" height="22" viewBox="0 0 20 22" fill="none" aria-hidden="true"><path d="M3 3v16M17 3l-9 8 9 8M3 11h5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg></span><strong>kraken</strong><span className="brand-divider" /><span>Architecture Explorer</span></button><nav className="topnav" aria-label="주 메뉴">{nav.map(({ id, label }) => <button key={id} className={page === id ? 'active' : ''} aria-current={page === id ? 'page' : undefined} onClick={() => setPage(id)}>{label}</button>)}</nav><div className="top-actions"><button className="icon-button help-button" onClick={openGuide} aria-label="가이드 열기"><CircleHelp size={18} /></button><span className="avatar">H</span></div></header>
    <div className="body-shell"><aside className="sidebar" aria-label="인프라 탐색"><div className="workspace-selector"><span className="workspace-icon"><Layers3 size={20} /></span><span><strong>Home Lab</strong><small>home-full 구성</small></span><ChevronDown size={14} /></div><div className="sidebar-label"><span>인프라 탐색</span><button className="tree-toggle" aria-label={allHostsExpanded ? '머신 목록 모두 접기' : '머신 목록 모두 펼치기'} aria-expanded={allHostsExpanded} aria-controls="resource-tree" disabled={Boolean(search)} title={search ? '검색 결과는 펼친 상태로 표시합니다' : allHostsExpanded ? '왼쪽 머신 목록을 모두 접습니다' : '왼쪽 머신 목록을 모두 펼칩니다'} onClick={() => setCollapsedHosts(allHostsExpanded ? model.hosts.map(host => host.id) : [])}>{allHostsExpanded ? <ChevronsDownUp size={13} /> : <ChevronsUpDown size={13} />}<span>{allHostsExpanded ? '모두 접기' : '모두 펼치기'}</span></button></div><label className="search-box"><Search size={14} /><input ref={searchRef} value={search} onChange={e => setSearch(e.target.value)} placeholder="구성 요소 검색" aria-label="구성 요소 검색" /><kbd>/</kbd></label><div id="resource-tree" className="resource-tree">{model.hosts.map(host => {
      const found = model.components.filter(c => c.hostId === host.id && (!search || `${c.name} ${c.id} ${c.zone}`.toLowerCase().includes(search.toLowerCase())));
      if (search && !found.length) return null;
      const collapsed = collapsedHosts.includes(host.id) && !search;
      return <section className="tree-host" key={host.id}><button className="tree-host-heading" aria-expanded={!collapsed} onClick={() => setCollapsedHosts(s => s.includes(host.id) ? s.filter(x => x !== host.id) : [...s, host.id])}>{collapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}<Server size={14} /><strong>{host.name}</strong><small>{host.roles.join('/')}</small></button>{!collapsed && <div className="tree-children">{[...new Set(found.map(c => c.zone))].map(zone => <div key={zone}><button className={`tree-zone ${session.expandedZones.includes(zone) ? 'expanded' : ''}`} onClick={() => { setSession(s => ({ ...s, expandedZones: s.expandedZones.includes(zone) ? s.expandedZones.filter(z => z !== zone) : [...s.expandedZones, zone] })); setPage('explorer'); }}><span className="tree-dot" /><span>{zone === 'host' ? '호스트 프로세스' : `.${zone}`}</span><small>{found.filter(c => c.zone === zone).length}</small></button>{(search || session.expandedZones.includes(zone)) && found.filter(c => c.zone === zone).map(c => <button key={c.id} className={`tree-resource ${session.selectedId === c.id ? 'selected' : ''}`} onClick={() => { select(c.id); setPage('explorer'); }}><ResourceIcon component={c} size={12} /><span>{c.name}</span>{session.selectedId === c.id && <span className="selected-dot" />}</button>)}</div>)}</div>}</section>;
    })}{search && !model.components.some(c => `${c.name} ${c.id} ${c.zone}`.toLowerCase().includes(search.toLowerCase())) && <p className="empty-search">검색 결과가 없습니다.</p>}{model.configuration.hybrid && <div className="tree-external"><CloudIcon /><strong>외부 reference</strong>{model.components.filter(c => c.runtime === 'external' && c.id.startsWith('external-')).map(c => <button key={c.id} className="tree-resource" onClick={() => { select(c.id); setPage('explorer'); }}>{c.name}</button>)}</div>}</div><button className="add-sidebar-button" onClick={() => openAdd()}><Plus size={14} />구성 요소 추가</button><div className="sidebar-bottom"><div className="model-version"><span className="version-dot" />모델 v{MODEL_VERSION}<span>로컬</span></div><button onClick={openGuide}><BookOpen size={14} /><span>구조가 처음이라면?<small>5단계 가이드로 시작하기</small></span><ArrowRight size={13} /></button></div></aside>
    <main id="workspace" className="workspace" tabIndex={-1}><div className="workspace-heading"><div><div className="breadcrumbs"><span>Home Lab</span><ChevronRight size={11} /><span>{nav.find(n => n.id === page)?.label}</span></div><h1>{page === 'explorer' ? 'Architecture Explorer' : nav.find(n => n.id === page)?.label}</h1><p>{page === 'explorer' ? '구조를 살펴보고, 연결을 따라 한 단계씩 이해하세요.' : '하나의 공통 모델에서 설명과 시뮬레이션을 생성합니다.'}</p></div><div className="heading-actions"><button className="button subtle" onClick={share}><Share2 size={14} />공유</button><button className="button subtle" onClick={() => setDialog('export')}><Download size={14} />Export<ChevronDown size={12} /></button><button className="button primary" onClick={requestPlay}><Play size={13} fill="currentColor" />요청 재생</button></div></div>
      <section className="configuration-bar" aria-label="현재 구성"><div className="topology-control"><span>배치 모드</span><div className="segmented"><button aria-pressed={model.configuration.topology === 'single-host'} className={model.configuration.topology === 'single-host' ? 'active' : ''} onClick={() => updateConfig({ ...model.configuration, topology: 'single-host', placements: {} })}>Single Host</button><button aria-pressed={model.configuration.topology === 'tiered'} className={model.configuration.topology === 'tiered' ? 'active' : ''} onClick={() => updateConfig({ ...model.configuration, topology: 'tiered', placements: {} })}>Tiered</button></div></div><span className="control-divider" /><label className="hybrid-control"><button role="switch" aria-label="Hybrid 외부 연동" aria-checked={model.configuration.hybrid} className={`switch ${model.configuration.hybrid ? 'on' : ''}`} onClick={toggleHybrid}><span /></button><span>Hybrid</span><small>외부 연동</small></label><div className="configuration-stats"><span><Server size={12} /><strong data-testid="host-count">{model.hosts.length}</strong> 머신</span><span><BoxIcon /><strong data-testid="resource-count">{executionCount(model)}</strong> 실행 단위</span><span><Network size={12} /><strong>{model.networks.length}</strong> 네트워크</span></div><div className="simulation-badge"><span />시뮬레이션 전용</div></section>
      <div className={`workbench ${page !== 'explorer' ? 'page-workbench' : ''}`}>
      {page === 'explorer' && <div className="quick-actions"><button onClick={() => { setZoom(100); setNeighborsOnly(false); setFocusRoute(false); setSession(s => ({ ...s, view: 'hosts', expandedZones: ['edge', 'svc-a'] })); }}><Workflow size={12} />전체 구조 보기</button><button onClick={() => openAdd()}><Plus size={12} />관리 기능 추가</button><button onClick={() => setDialog('management')}><Layers3 size={12} />동적 관리 목록 <span>{model.management.length}</span></button></div>}
      {page === 'explorer' ? <><div className="exploration-main"><div className="graph-toolbar"><div className="view-tabs" role="tablist" aria-label="그래프 관점">{([{ id: 'hosts', label: '머신 배치', Icon: Server }, { id: 'networks', label: '네트워크', Icon: Network }, { id: 'requests', label: '요청 경로', Icon: Workflow }] as const).map(({ id, label, Icon }) => <button role="tab" aria-selected={session.view === id} className={session.view === id ? 'active' : ''} key={id} onClick={() => setSession(s => ({ ...s, view: id }))}><Icon size={14} />{label}</button>)}</div><div className="graph-tools"><button className={`icon-button ${neighborsOnly ? 'active' : ''}`} aria-label="선택 요소 주변 보기" title="선택한 요소와 주변 연결 강조" aria-pressed={neighborsOnly} onClick={() => setNeighborsOnly(v => !v)}><Focus size={15} /></button><button ref={expandedView.buttonRef} className={`graph-fullscreen-button ${expandedView.expanded ? 'active' : ''}`} aria-label={expandedView.expanded ? '전체화면 닫기' : '그래프 전체화면'} aria-pressed={expandedView.expanded} title={expandedView.expanded ? '전체화면 닫기 (Esc)' : '그래프를 전체화면으로 보기'} disabled={expandedView.switching} onClick={() => { void expandedView.toggle(); }}>{expandedView.expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}<span>{expandedView.expanded ? '닫기' : '전체화면'}</span></button></div></div><div className="graph-context"><span><span className="context-dot" />{model.configuration.topology === 'tiered' ? 'Tiered architecture' : 'Single Host architecture'}</span><button className={focusRoute ? 'active' : ''} onClick={() => setFocusRoute(v => !v)}><Workflow size={12} />요청 경로 강조</button></div><div className="graph-viewport"><Graph model={model} view={session.view} selectedId={session.selectedId} onSelect={select} expandedZones={session.expandedZones} onToggleZone={id => setSession(s => ({ ...s, expandedZones: s.expandedZones.includes(id) ? s.expandedZones.filter(z => z !== id) : [...s.expandedZones, id] }))} currentEvent={state.currentEvent} neighborsOnly={neighborsOnly} focusRoute={focusRoute} zoom={zoom} /><div className="mobile-graph-hint">구성 요소를 선택하면 아래에서 상세 정보를 볼 수 있습니다.</div></div><div className="graph-footer"><div className="legend">{[['application-request', '사용자 요청'], ['database', 'DB 연결'], ['management', '관리 요청'], ['xds', 'xDS 설정'], ['control', '제어 작업'], ['telemetry', '서버 관측'], ['replay', '브라우저 Replay'], ['backup', '백업']].map(([id, label]) => <span key={id}><i className={`legend-line ${id}`} />{label}</span>)}</div><div className="zoom-controls"><button className="icon-button" aria-label="축소" onClick={() => setZoom(v => Math.max(80, v - 10))}><ZoomOut size={13} /></button><span>{zoom}%</span><button className="icon-button" aria-label="확대" onClick={() => setZoom(v => Math.min(140, v + 10))}><ZoomIn size={13} /></button></div></div><Player scenario={scenario} events={events} state={state} playing={playing} onPlay={togglePlay} onStep={stepTo} onReset={() => stepTo(0)} onScenario={() => setPage('scenarios')} speed={speed} onSpeed={setSpeed} /></div><Inspector model={model} selectedId={session.selectedId} onSelect={select} onToggleManagement={id => updateConfig({ ...model.configuration, managementDisabled: model.configuration.managementDisabled.includes(id) ? model.configuration.managementDisabled.filter(x => x !== id) : [...model.configuration.managementDisabled, id] })} onDisconnect={id => { updateConfig({ ...model.configuration, disabledConnections: [...new Set([...model.configuration.disabledConnections, id])] }); notify('연결을 끊었습니다. 재생하여 실패 전제조건을 확인하세요.'); }} /></> : page === 'scenarios' ? <ScenariosPage model={model} onChoose={chooseScenario} /> : page === 'compare' ? <ComparePage model={model} diff={diff} onBinding={changeBinding} onHostTelemetry={enabled => updateConfig({ ...model.configuration, hostTelemetry: enabled })} onExternalResource={(key, enabled) => updateConfig({ ...model.configuration, [key]: enabled, hybrid: model.configuration.hybrid || enabled })} onRestore={() => { setPlaying(false); setSession(s => ({ ...s, configuration: cloneConfiguration(DEFAULT_CONFIGURATION), step: 0 })); }} onSelect={id => { select(id); setPage('explorer'); }} /> : page === 'plugins' ? <PluginsPage model={model} onAdd={openAdd} onRegister={text => { try { const next = registerPlugin(model.configuration, JSON.parse(text)); updateConfig(next); notify('Descriptor를 선언 전용으로 등록했습니다. 폼과 지원 능력에 반영됩니다.'); } catch (error) { notify((error as Error).message); } }} /> : <AgentPage model={model} onExport={() => setDialog('export')} onGuide={openGuide} />}
      </div><footer className="workspace-footer"><span><span className="status-dot" />모델 기반 탐색 · 실제 인프라 변경 없음</span><span>← → 단계 이동<span className="footer-separator" />Space 재생 / 일시정지<span className="footer-separator" /><button onClick={() => setPage('agent')}>가정과 검증 범위 <ExternalLink size={10} /></button></span></footer>
    </main></div>
    <input ref={importRef} type="file" accept=".json,application/json" aria-label="Snapshot 파일 Import" className="hidden-input" onChange={async e => { const file = e.target.files?.[0]; if (!file) return; try { const restored = parseSnapshot(await file.text()); setSession(restored); setPlaying(false); setDialog(null); setPage('explorer'); notify('Snapshot을 복원하고 이벤트를 동일 입력으로 재생성했습니다.'); } catch (error) { notify(`Import 실패: ${(error as Error).message}`); } e.target.value = ''; }} />
    {dialog === 'add' && <Modal title="구성 요소 추가" subtitle="플러그인 Schema에서 생성한 폼입니다. 실제 인프라에는 배포하지 않습니다." onClose={() => setDialog(null)}><form onSubmit={e => { e.preventDefault(); try { const next = addResource(model.configuration, { id: resourceId, pluginId, config: fields }); updateConfig(next); select(resourceId); setSession(s => ({ ...s, selectedId: resourceId, expandedZones: [...new Set([...s.expandedZones, selectedPlugin.management.networkId.replace('net-', '')])] })); setPage('explorer'); setDialog(null); notify(`${resourceId} 자원과 관리 계획을 모델에 추가했습니다.`); } catch (error) { setFormError((error as Error).message); } }}><label className="form-field">플러그인<select aria-label="구성 요소 플러그인" value={pluginId} onChange={e => openAdd(e.target.value)}>{model.providers.map(p => <option key={p.id} value={p.id}>{p.name} · {p.management.type}</option>)}</select></label><label className="form-field">자원 ID<input aria-label="자원 ID" value={resourceId} onChange={e => setResourceId(e.target.value)} required pattern="[a-z][a-z0-9-]{1,50}" /></label><div className="schema-form-fields">{Object.entries(selectedPlugin.configSchema.properties ?? {}).map(([key, schema]) => <label className="form-field" key={key}>{schema.title ?? key}<small>{key}{selectedPlugin.configSchema.required?.includes(key) ? ' · 필수' : ''}</small>{schema.enum ? <select aria-label={schema.title ?? key} value={String(fields[key] ?? '')} onChange={e => setFields(v => ({ ...v, [key]: e.target.value }))}>{schema.enum.map(x => <option key={x}>{x}</option>)}</select> : schema.type === 'boolean' ? <input type="checkbox" checked={Boolean(fields[key])} onChange={e => setFields(v => ({ ...v, [key]: e.target.checked }))} /> : <input aria-label={schema.title ?? key} type={schema.type === 'number' ? 'number' : 'text'} required={selectedPlugin.configSchema.required?.includes(key)} minLength={schema.minLength} min={schema.minimum} value={String(fields[key] ?? '')} onChange={e => setFields(v => ({ ...v, [key]: schema.type === 'number' ? Number(e.target.value) : e.target.value }))} />}</label>)}</div><div className="notice"><InfoIcon /><span>{selectedPlugin.implementationStatus === 'descriptor-only' ? '선언 전용: 실제 배포·관리 실행은 미지원입니다.' : `${selectedPlugin.management.type} 관리 · ${selectedPlugin.management.name} · ${selectedPlugin.management.sharing}`}</span></div>{formError && <p className="form-error" role="alert">{formError}</p>}<div className="modal-actions"><button type="button" className="button subtle" onClick={() => setDialog(null)}>취소</button><button type="submit" className="button primary"><Plus size={14} />모델에 추가</button></div></form></Modal>}
    {dialog === 'export' && <Modal title="설정과 데이터 Export" subtitle="현재 설정에서 공통 모델과 이벤트를 생성합니다. 원문 Secret은 포함하지 않습니다." onClose={() => setDialog(null)}><div className="export-options">{[
      { label: 'Snapshot JSON', desc: '설정·관점·선택·단계와 재실행 이벤트', action: () => download('kraken.snapshot.json', createSnapshot(session)) },
      { label: '현재 모델 JSON', desc: '현재 단계의 host / network / endpoint / connection', action: () => download('kraken.architecture.json', model) },
      { label: '이벤트 로그 JSON', desc: '동일 입력의 전체 결정적 이벤트', action: () => download('kraken.events.json', events) },
      { label: '현재 관점 Mermaid', desc: '같은 모델에서 생성한 구조 다이어그램', action: () => download('kraken.architecture.mmd', mermaidExport(model.configuration, session.view), 'text/plain') },
    ].map(option => <button key={option.label} onClick={() => { option.action(); notify(`${option.label} 파일을 생성했습니다.`); }}><Braces size={20} /><span><strong>{option.label}</strong><small>{option.desc}</small></span><Download size={16} /></button>)}</div><button className="button import-button" onClick={() => importRef.current?.click()}><Upload size={16} />Snapshot Import</button><p className="muted small">Import는 저장된 이벤트를 신뢰해 실행하지 않고 순수 엔진에서 다시 계산합니다.</p></Modal>}
    {dialog === 'share' && <Modal title="현재 탐색 상태 공유" subtitle="토폴로지·Hybrid·변경안·관점·선택·시나리오·단계를 복원합니다." onClose={() => setDialog(null)}><label className="form-field">공유 링크<textarea aria-label="공유 링크" value={shareLink} readOnly rows={5} /></label><div className="notice"><Check size={15} />복잡한 설정은 Snapshot Export/Import로도 재현할 수 있습니다.</div><div className="modal-actions"><button className="button primary" onClick={async () => { try { await navigator.clipboard.writeText(shareLink); notify('공유 링크를 복사했습니다.'); } catch { notify('공유 링크를 선택해 복사하세요.'); } }}><Copy size={14} />링크 복사</button></div></Modal>}
    {dialog === 'guide' && <Modal title="구조를 이해하는 5단계" subtitle="머신 역할부터 관측 파이프라인까지 연결해 봅니다." onClose={() => setDialog(null)}><div className="guide-progress">{guide.map((g, i) => <button key={g.id} aria-label={`가이드 ${i + 1}단계`} className={i <= guideStep ? 'active' : ''} onClick={() => { setGuideStep(i); select(g.id); }}>{i + 1}</button>)}</div><div className="guide-content"><span className="plain-tag">{guideStep + 1} / 5</span><h3>{guide[guideStep].title}</h3><p>{guide[guideStep].body}</p><code>{guide[guideStep].id}</code></div><div className="modal-actions"><button className="button subtle" disabled={guideStep === 0} onClick={() => { const next = guideStep - 1; setGuideStep(next); select(guide[next].id); }}><ArrowLeft size={14} />이전</button><button className="button primary" onClick={() => { if (guideStep === guide.length - 1) { setDialog(null); setPage('explorer'); } else { const next = guideStep + 1; setGuideStep(next); select(guide[next].id); } }}>{guideStep === guide.length - 1 ? '탐색 시작' : '다음'}<ArrowRight size={14} /></button></div></Modal>}
    {dialog === 'management' && <Modal title="구성에서 생성한 관리 목록" subtitle="구성 요소와 관리 어댑터 정의에서 자동 생성합니다. 아래 경로는 논리 계획이며 실제 제품에 접속하지 않습니다." onClose={() => setDialog(null)} wide><div className="management-menu">{model.management.map(m => <button className="management-menu-item" key={m.id} onClick={() => { select(m.targetId); setDialog(null); setPage('explorer'); }}><strong>{model.components.find(c => c.id === m.targetId)?.name}</strong><span className="kind-pill">{m.type}</span><code>{m.path}</code><small>{m.appId ?? '별도 관리 앱 없음'}<br />{m.status}<br />UI/API {m.uiApi ? '계약 있음' : '미지원'} · WebSocket {m.websocket}</small></button>)}</div></Modal>}
    {toast && <div className="toast" role="status"><Check size={16} /><span>{toast}</span><button aria-label="알림 닫기" onClick={() => setToast('')}><X size={14} /></button></div>}
  </div>;
}

function CloudIcon() { return <Globe size={14} />; }
function BoxIcon() { return <Package size={12} />; }
function InfoIcon() { return <CircleHelp size={15} />; }

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, Box, ChevronDown, ChevronRight, Cloud, Cpu, Database, Eye, Fingerprint, Globe, Layers3, LockKeyhole, Network, Radio, Server, Shield, Workflow } from 'lucide-react';
import type { Component, Model, SimEvent, View } from '../core/types.ts';
import { componentForEndpoint } from '../core/model.ts';
import { purposeLabel } from '../core/simulation.ts';

export function ResourceIcon({ component, size = 16 }: { component?: Component; size?: number }) {
  const Icon = component?.role === 'shared-dp' ? Network : component?.role === 'control-server' ? Cpu : component?.role === 'control-plane' ? Workflow : component?.role === 'identity' ? Fingerprint : component?.role === 'vpn' || component?.role === 'ssh' ? Shield : component?.role === 'collector' || component?.role === 'host-collector' ? Radio : component?.role === 'query' ? Eye : component?.role === 'secrets' ? LockKeyhole : component?.role === 'gateway' || component?.role === 'edge-provider' ? Globe : component?.role === 'database' || component?.stateful ? Database : component?.runtime === 'external' ? Cloud : Box;
  return <Icon size={size} strokeWidth={1.7} aria-hidden="true" />;
}

interface Props {
  model: Model; view: View; selectedId: string; onSelect: (id: string) => void;
  expandedZones: string[]; onToggleZone: (id: string) => void; currentEvent: SimEvent | null;
  neighborsOnly: boolean; focusRoute: boolean; zoom: number;
}

const zoneLabels: Record<string, string> = { host: '호스트 서비스', bastion: '관리 접속', mgmt: '운영과 관리', edge: '공개 진입점', 'mesh-control': 'Mesh 제어', 'auth-secret': '인증과 Secret', database: '데이터 서비스', agent: '데이터 수집', agg: '관측 저장소', 'svc-a': '서비스 A', 'svc-b': '서비스 B' };

export function Graph({ model, view, selectedId, onSelect, expandedZones, onToggleZone, currentEvent, neighborsOnly, focusRoute, zoom }: Props) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<{ id: string; d: string; x: number; y: number; purpose: string; active: boolean }[]>([]);
  const [mobileOpenHosts, setMobileOpenHosts] = useState<string[]>(['machine-c']);
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 760px)').matches);
  useEffect(() => { const query = window.matchMedia('(max-width: 760px)'); const update = () => setIsMobile(query.matches); query.addEventListener('change', update); return () => query.removeEventListener('change', update); }, []);
  const activeIds = currentEvent?.resourceIds ?? [];
  const selected = model.components.find(c => c.id === selectedId);
  const connectedIds = new Set([selectedId, ...model.connections.filter(c => [componentForEndpoint(model, c.sourceEndpointId)?.id, componentForEndpoint(model, c.targetEndpointId)?.id].includes(selectedId)).flatMap(c => [componentForEndpoint(model, c.sourceEndpointId)?.id, componentForEndpoint(model, c.targetEndpointId)?.id])]);
  const nodeButton = (c: Component, compact = false) => <button key={c.id} data-anchor={c.id} data-resource-id={c.id} onClick={e => { e.stopPropagation(); onSelect(c.id); }}
    className={`resource ${compact ? 'compact' : ''} ${selectedId === c.id ? 'selected' : ''} ${activeIds.includes(c.id) ? 'event-active' : ''} ${neighborsOnly && selected && !connectedIds.has(c.id) ? 'dimmed' : ''}`}
    aria-label={`${c.name} 선택`} aria-pressed={selectedId === c.id}>
    <span className={`resource-icon ${c.role}`}><ResourceIcon component={c} /></span><span className="resource-label">{c.name}<small>{c.definitionStatus === 'assumption' ? c.role === 'companion' ? '관리 어댑터 예시 · 미검증' : '선택 예시 · 설치 방식 가정' : c.role === 'shared-dp' ? '공유 kuma-dp / Envoy' : c.runtime === 'host-service' ? '호스트 프로세스' : c.runtime === 'external' ? '외부 reference 예시' : c.role === 'application' ? '예제 App' : c.stateful ? '로컬 영구 데이터' : 'replica 1'}</small></span>
    {c.role === 'shared-dp' && <span className="dp-tag">DP</span>}
  </button>;
  const zoneCard = (zone: string, components: Component[], context = '') => {
    const expanded = expandedZones.includes(zone);
    const isActive = components.some(c => activeIds.includes(c.id));
    const visible = expanded ? components : components.slice(0, zone === 'host' ? 2 : 1);
    return <section key={`${context}${zone}`} className={`zone zone-${zone} ${isActive ? 'zone-active' : ''}`} data-anchor={`zone-${context}${zone}`}>
      <button className="zone-heading" onClick={() => onToggleZone(zone)} aria-expanded={expanded} aria-label={`${zone === 'host' ? '호스트 서비스' : '.' + zone} 영역 ${expanded ? '접기' : '펼치기'}`}>
        <span>{zone === 'host' ? <Cpu size={12} /> : <span className="zone-dot" />}{zone === 'host' ? '호스트 프로세스' : `.${zone}`}</span><span className="zone-count">{components.length}{expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}</span>
      </button>
      <div className="zone-resources">{visible.map(c => nodeButton(c, true))}</div>
      {!expanded && components.length > visible.length && <button className="more-resources" onClick={() => onToggleZone(zone)}>+{components.length - visible.length} 구성 요소 <ChevronDown size={10} /></button>}
      {zone === 'host' && <span className="host-boundary-note">Overlay 자동 가입 없음</span>}
    </section>;
  };

  useLayoutEffect(() => {
    const root = sceneRef.current;
    if (!root || view !== 'hosts') return;
    const measure = () => {
      const bounds = root.getBoundingClientRect();
      const scale = bounds.width / Number.parseFloat(getComputedStyle(root).width) || 1;
      const ids = new Set(['edge-dp-to-svc-a-dp', 'svc-a-dp-to-database-dp', 'mgmt-dp-to-cp-admin', 'mgmt-dp-xds', 'edge-to-agent-replay', ...(currentEvent?.connectionId ? [currentEvent.connectionId] : [])]);
      const locate = (id: string) => {
        const c = model.components.find(c => c.id === id);
        const anchors = Array.from((root.parentElement ?? root).querySelectorAll<HTMLElement>('[data-anchor]'));
        const exact = anchors.find(el => el.dataset.anchor === id);
        const fallback = anchors.find(el => el.dataset.anchor === `zone-${c?.hostId ?? ''}${c?.zone}`);
        return exact ?? fallback;
      };
      const next = model.connections.filter(c => ids.has(c.id) && (!focusRoute || c.purpose === 'application-request' || c.purpose === 'database' || c.id === currentEvent?.connectionId)).flatMap(c => {
        const reverse = currentEvent?.connectionId === c.id && currentEvent.direction === 'response';
        const source = componentForEndpoint(model, reverse ? c.targetEndpointId : c.sourceEndpointId); const target = componentForEndpoint(model, reverse ? c.sourceEndpointId : c.targetEndpointId);
        const a = locate(source?.id ?? ''); const b = locate(target?.id ?? '');
        if (!a || !b || a === b) return [];
        const ra = a.getBoundingClientRect(); const rb = b.getBoundingClientRect();
        const leftToRight = ra.x < rb.x;
        const ax = ((leftToRight ? ra.right : ra.left) - bounds.left) / scale; const ay = (ra.y + ra.height / 2 - bounds.top) / scale;
        const bx = ((leftToRight ? rb.left : rb.right) - bounds.left) / scale; const by = (rb.y + rb.height / 2 - bounds.top) / scale;
        const offset = Math.max(35, Math.abs(bx - ax) / 2);
        const d = Math.abs(ra.x - rb.x) < 20 ? `M ${ax} ${ay} C ${ax + 45} ${ay}, ${bx + 45} ${by}, ${bx} ${by}` : `M ${ax} ${ay} C ${ax + (leftToRight ? offset : -offset)} ${ay}, ${bx - (leftToRight ? offset : -offset)} ${by}, ${bx} ${by}`;
        return [{ id: c.id, d, x: (ax + bx) / 2, y: (ay + by) / 2, purpose: c.purpose, active: c.id === currentEvent?.connectionId && currentEvent.result === 'simulated-success' }];
      });
      setLines(next);
    };
    const observer = new ResizeObserver(measure); observer.observe(root); root.querySelectorAll('[data-anchor]').forEach(el => observer.observe(el));
    measure(); return () => observer.disconnect();
  }, [model, view, expandedZones, currentEvent, focusRoute, zoom]);

  if (view === 'requests') {
    const routeIds = ['public-request', 'database-request'];
    return <div className="request-view">
      <div className="view-intro"><Workflow size={20} /><div><h3>요청은 Infra Server를 거치지 않습니다</h3><p>각 항목은 머신·네트워크 보기와 같은 자원 ID를 사용합니다.</p></div></div>
      {routeIds.map(id => {
        const route = model.routes.find(r => r.id === id)!;
        const connections = route.connectionIds.map(cid => model.connections.find(c => c.id === cid));
        const ids = [...new Set(connections.flatMap(c => c ? [componentForEndpoint(model, c.sourceEndpointId)?.id, componentForEndpoint(model, c.targetEndpointId)?.id] : []).filter((id): id is string => Boolean(id)))];
        return <section className="route-lane" key={id}><div className="route-lane-title"><span className={`legend-line ${id === 'public-request' ? 'application-request' : 'database'}`} /><h3>{route.title}</h3><span>{route.connectionIds.length} connections</span></div><div className="route-nodes">{ids.map((cid, i) => <div className="route-node-wrap" key={cid}>{nodeButton(model.components.find(c => c.id === cid)!)}{i < ids.length - 1 && <ArrowRight size={16} className="route-arrow" />}</div>)}</div>
          <div className="connection-list">{route.connectionIds.map(cid => <button key={cid} className={`connection-token ${cid === currentEvent?.connectionId ? 'active' : ''}`} onClick={() => onSelect(cid)}>{model.connections.some(c => c.id === cid) ? <span className="connection-state" /> : <span className="broken-state">×</span>}{cid}</button>)}</div>
        </section>;
      })}
      <div className="graph-note"><Layers3 size={15} /> svc-a-dp의 Inbound와 Outbound는 하나의 실행 단위입니다. 응답은 같은 연결로 돌아갑니다.</div>
    </div>;
  }
  if (view === 'networks') return <div className="network-view"><div className="view-intro"><Network size={20} /><div><h3>네트워크는 머신의 경계와 다릅니다</h3><p>Overlay는 여러 호스트에 걸칩니다. 같은 DP가 여러 네트워크에 표시되어도 실행 자원은 하나입니다.</p></div></div><div className="network-grid">{model.networks.map(n => <section className={`network-card ${selectedId === n.id ? 'selected' : ''}`} key={n.id}>
    <button className="network-title" onClick={() => onSelect(n.id)}><Network size={14} /><strong>{n.name}</strong><span>{n.memberIds.length} members</span></button><p>{n.description}</p><div className="network-members">{n.memberIds.map(id => <button key={id} onClick={() => onSelect(id)} className={`member-chip ${id === selectedId || activeIds.includes(id) ? 'active' : ''}`}><ResourceIcon component={model.components.find(c => c.id === id)} size={12} />{id}<small>{model.components.find(c => c.id === id)?.hostId?.replace('machine-', '').toUpperCase()}</small></button>)}</div></section>)}</div></div>;

  return <div className="host-graph" style={{ '--graph-zoom': zoom / 100 } as React.CSSProperties}>
    <div className="external-ingress"><button className={activeIds.includes('browser') ? 'ingress-active' : ''} onClick={() => onSelect('browser')} data-resource-id="browser" data-anchor="browser"><Globe size={14} />사용자 브라우저</button><span className="ingress-connector" /><button className={activeIds.includes('cloudflare') ? 'ingress-active' : ''} onClick={() => onSelect('cloudflare')} data-anchor="cloudflare"><Cloud size={16} />Cloudflare Tunnel</button><span className="ingress-label">공개 요청 <ArrowDown size={12} /></span></div>
    <div ref={sceneRef} className={`graph-scene ${model.hosts.length === 1 ? 'single-host' : ''}`}>
      <svg className="graph-connections" aria-label="구성 요소 연결"><defs>{['application-request', 'database', 'management', 'xds', 'control', 'telemetry', 'replay', 'backup'].map(p => <marker key={p} id={`arrow-${p}`} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6" className={`marker-${p}`} /></marker>)}</defs>{lines.map(l => <g key={l.id}><path d={l.d} className={`graph-edge ${l.purpose} ${l.active ? 'edge-active' : ''} ${selectedId === l.id ? 'edge-selected' : ''}`} markerEnd={`url(#arrow-${l.purpose})`} /><path d={l.d} className="edge-hit" tabIndex={0} role="button" aria-label={`${l.id} 연결 선택`} onClick={() => onSelect(l.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(l.id); } }}><title>{l.id} · {l.purpose}</title></path></g>)}</svg>
      {model.hosts.map(host => {
        const hostComponents = model.components.filter(c => c.hostId === host.id);
        const zones = [...new Set(hostComponents.map(c => c.zone))];
        const mobileOpen = mobileOpenHosts.includes(host.id);
        return <article key={host.id} className={`machine machine-${host.roles[0]} ${mobileOpen ? 'mobile-machine-open' : 'mobile-machine-collapsed'}`}>
          <button className="machine-heading" aria-expanded={isMobile ? mobileOpen : undefined} onClick={() => { onSelect(host.id); if (isMobile) setMobileOpenHosts(ids => ids.includes(host.id) ? ids.filter(id => id !== host.id) : [...ids, host.id]); }}><span className="machine-letter">{host.id.slice(-1).toUpperCase()}</span><span><strong>{host.name}</strong><small>{host.roles.join(' + ')}</small></span><span className="swarm-role">{host.swarmRole === 'manager' ? 'Manager' : 'Worker'}</span><ChevronDown size={13} className="mobile-host-chevron" aria-hidden="true" /></button>
          <div className="machine-description">{host.roles.length > 1 ? '한 머신에 세 역할을 함께 배치' : host.roles[0] === 'ops' ? '제어와 운영을 담당합니다' : host.roles[0] === 'platform' ? '공통 인프라를 제공합니다' : '서비스 애플리케이션을 실행합니다'}</div>
          <div className="machine-zones">{zones.map(zone => zoneCard(zone, hostComponents.filter(c => c.zone === zone), host.id))}</div>
        </article>;
      })}
    </div>
    {model.configuration.hybrid && model.components.some(c => c.id.startsWith('external-')) && <section className="external-resources"><span><Cloud size={15} />외부 reference</span>{model.components.filter(c => c.runtime === 'external' && !['actor', 'edge-provider', 'backup-repository'].includes(c.role)).map(c => nodeButton(c, true))}</section>}
    <div className="graph-bottom-note"><span><Shield size={13} />1 Manager · 1 Infra Server · replica 1</span><span><Layers3 size={13} />영역별 공유 DP · Overlay 네트워크</span></div>
  </div>;
}

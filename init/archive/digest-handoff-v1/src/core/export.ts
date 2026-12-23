import { LIMITATIONS, SCENARIOS } from './catalog.ts';
import { diffModels, validateConfiguration, validateFields } from './configuration.ts';
import { componentForEndpoint, DEFAULT_CONFIGURATION, MODEL_VERSION, resolveConfiguration } from './model.ts';
import { modelAtStep, reduceEvents, runScenario } from './simulation.ts';
import type { Configuration, Snapshot, View } from './types.ts';

export interface ViewState {
  configuration: Configuration; scenarioId: string; parameters: Record<string, unknown>; step: number;
  selectedId: string; view: View; expandedZones: string[];
}

export function createSnapshot(view: ViewState): Snapshot {
  const scenario = SCENARIOS.find(s => s.id === view.scenarioId)!;
  const events = runScenario(view.configuration, view.scenarioId, view.parameters);
  const state = reduceEvents(events, view.step);
  const model = modelAtStep(view.configuration, events, view.step);
  return { schemaVersion: '1.0', modelVersion: MODEL_VERSION, scenarioVersion: scenario.version, ...structuredClone(view), step: state.step,
    events, state, diff: diffModels(resolveConfiguration(DEFAULT_CONFIGURATION), model), assumptions: [...new Set(events.flatMap(e => e.assumptionRefs))], limitations: structuredClone(LIMITATIONS) };
}

export function parseSnapshot(text: string): ViewState {
  if (text.length > 2_000_000) throw new Error('Snapshot은 2MB 이하여야 합니다.');
  const raw = JSON.parse(text);
  if (raw.schemaVersion !== '1.0' || raw.modelVersion !== MODEL_VERSION) throw new Error('지원하지 않는 Snapshot 모델/스키마 버전입니다.');
  const configuration = validateConfiguration(raw.configuration);
  const scenario = SCENARIOS.find(s => s.id === raw.scenarioId);
  if (!scenario || (raw.scenarioVersion && raw.scenarioVersion !== scenario.version)) throw new Error('지원하지 않는 시나리오 버전입니다.');
  const parameters = raw.parameters ?? {};
  const errors = validateFields(scenario.parametersSchema, parameters);
  if (errors.length) throw new Error(errors.join('\n'));
  if (!['hosts', 'networks', 'requests'].includes(raw.view) || !Number.isInteger(raw.step) || raw.step < 0) throw new Error('관점/단계 값을 확인하세요.');
  if (typeof raw.selectedId !== 'string' || raw.selectedId.length > 180 || !Array.isArray(raw.expandedZones) || raw.expandedZones.some((v: unknown) => typeof v !== 'string')) throw new Error('선택/영역 정보를 확인하세요.');
  const events = runScenario(configuration, scenario.id, parameters);
  // Imported event/state claims are not trusted. Re-run the pure transition engine.
  return { configuration, scenarioId: scenario.id, parameters, step: Math.min(raw.step, events.length), selectedId: raw.selectedId, view: raw.view, expandedZones: raw.expandedZones };
}

export function shareUrl(view: ViewState, origin: string): string {
  const url = new URL(origin);
  url.search = '';
  url.hash = new URLSearchParams({ state: JSON.stringify({ schemaVersion: '1.0', modelVersion: MODEL_VERSION, scenarioVersion: SCENARIOS.find(s => s.id === view.scenarioId)!.version, ...view }) }).toString();
  if (url.href.length > 24_000) throw new Error('이 설정은 공유 링크보다 큽니다. Snapshot Export/Import를 사용하세요.');
  return url.href;
}

export function parseShareUrl(url: string): ViewState | null {
  const state = new URLSearchParams(new URL(url).hash.slice(1)).get('state');
  return state ? parseSnapshot(state) : null;
}

export function mermaidExport(configuration: Configuration, view: View = 'hosts'): string {
  const model = resolveConfiguration(configuration);
  const safe = (id: string) => id.replaceAll('-', '_');
  const label = (name: string) => name.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('\n', ' ');
  const lines = ['flowchart LR', '  %% modelVersion=' + MODEL_VERSION + ' simulationOnly=true'];
  const connectionIds = view === 'requests' ? new Set(model.routes.filter(r => ['public-request', 'database-request'].includes(r.id)).flatMap(r => r.connectionIds)) : null;
  const connections = model.connections.filter(c => !connectionIds || connectionIds.has(c.id));
  const visible = new Set(view === 'requests' ? connections.flatMap(c => [componentForEndpoint(model, c.sourceEndpointId)?.id, componentForEndpoint(model, c.targetEndpointId)?.id]) : model.components.map(c => c.id));
  if (view === 'networks') {
    // A DP belongs to multiple networks. Defining it inside several Mermaid subgraphs would reparent one node.
    for (const c of model.components) lines.push(`  ${safe(c.id)}["${label(c.name)}"]`);
    for (const n of model.networks) {
      lines.push(`  ${safe(n.id)}{{"${label(n.name)} · Overlay"}}`);
      for (const id of n.memberIds) lines.push(`  ${safe(id)} ---|"소속"| ${safe(n.id)}`);
    }
  } else {
    const groups = [...model.hosts.map(h => ({ id: h.id, name: `${h.name} / ${h.roles.join(', ')}`, ids: model.components.filter(c => c.hostId === h.id).map(c => c.id) })), { id: 'external', name: '외부 / reference', ids: model.components.filter(c => c.runtime === 'external').map(c => c.id) }];
    for (const group of groups) {
      const ids = group.ids.filter(id => visible.has(id));
      if (!ids.length) continue;
      lines.push(`  subgraph ${safe(group.id)}["${label(group.name)}"]`);
      for (const id of ids) lines.push(`    ${safe(id)}["${label(model.components.find(c => c.id === id)!.name)}"]`);
      lines.push('  end');
    }
  }
  for (const p of model.persistence.filter(p => p.migrationStatus === 'required')) lines.push(`  %% ${p.componentId}: source-data-host=${p.hostId} desired-host=${p.desiredHostId} migration-required=true`);
  for (const c of connections) {
    const source = componentForEndpoint(model, c.sourceEndpointId); const target = componentForEndpoint(model, c.targetEndpointId);
    if (source && target) lines.push(`  ${safe(source.id)} ${['xds', 'control'].includes(c.purpose) ? '-.->' : '-->'}|"${c.purpose}"| ${safe(target.id)}`);
  }
  return lines.join('\n');
}

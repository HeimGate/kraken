import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import Ajv from 'ajv';
import { ACME_PLUGIN, SCENARIOS } from '../src/core/catalog.ts';
import { addResource, diffModels, registerPlugin, validateConfiguration, validatePlugin } from '../src/core/configuration.ts';
import { createSnapshot, mermaidExport, parseShareUrl, parseSnapshot, shareUrl } from '../src/core/export.ts';
import { cloneConfiguration, componentForEndpoint, executionCount, inspectElement, resolveConfiguration, validateModel } from '../src/core/model.ts';
import { checkConnection, modelAtStep, reduceEvents, runScenario } from '../src/core/simulation.ts';
import { architectureSchema, eventSchema, scenarioSchema } from '../src/core/schemas.ts';

const base = () => cloneConfiguration();
const added = (config, id, pluginId = 'builtin/redis') => addResource(config, { id, pluginId, config: { storageSize: '10GiB', credentialsSecretRef: 'example/credentials' } });
const snapshotView = (overrides = {}) => ({ configuration: base(), scenarioId: 'S-02', parameters: {}, step: 5, selectedId: 'svc-a-dp', view: 'hosts', expandedZones: ['edge', 'svc-a'], ...overrides });

test('W-01/W-22: default A=ops manager active, B=platform, C=workloads, singletons', () => {
  const m = resolveConfiguration();
  assert.deepEqual(m.hosts.map(h => [h.id, h.roles, h.swarmRole, h.availability]), [['machine-a', ['ops'], 'manager', 'active'], ['machine-b', ['platform'], 'worker', 'active'], ['machine-c', ['workloads'], 'worker', 'active']]);
  assert.equal(m.components.filter(c => c.id === 'infra-server').length, 1);
  assert.equal(m.components.filter(c => c.id === 'kuma-cp').length, 1);
  assert.equal(m.components.find(c => c.id === 'infra-server').runtime, 'host-service');
  assert.deepEqual(m.components.find(c => c.id === 'infra-server').networkIds, []);
  assert.equal(m.components.find(c => c.id === 'vault').storageMode, 'file');
  assert(m.components.every(c => c.replicas === 1));
  assert.deepEqual(validateModel(m), []);
});

test('W-02: topology keeps logical IDs/networks and recalculates per-host collectors', () => {
  const t = resolveConfiguration(); const s = resolveConfiguration({ ...base(), topology: 'single-host' });
  const stable = m => m.components.filter(c => !['host-collector', 'ssh'].includes(c.role)).map(c => [c.id, c.networkIds]);
  assert.deepEqual(stable(t), stable(s));
  assert.equal(s.hosts.length, 1); assert(s.groups.every(g => g.hostIds[0] === 'machine-a'));
  assert.equal(t.components.filter(c => c.role === 'host-collector').length, 0);
  assert.equal(s.components.filter(c => c.role === 'host-collector').length, 0);
  assert.equal(resolveConfiguration({ ...base(), hostTelemetry: true }).components.filter(c => c.role === 'host-collector').length, 3);
  assert.equal(resolveConfiguration({ ...base(), topology: 'single-host', hostTelemetry: true }).components.filter(c => c.role === 'host-collector').length, 1);
  assert(diffModels(t, s).some(d => d.id === 'app-postgres' && d.kind === 'migration-required'));
});

test('W-03: Hybrid works in both topologies and keeps service B/internal dedicated DBs local', () => {
  for (const topology of ['tiered', 'single-host']) {
    const m = resolveConfiguration({ ...base(), topology, hybrid: true, bindings: { 'svc-a': 'external-postgres', 'svc-b': 'local-postgres' } });
    assert.equal(m.bindings.find(b => b.serviceId === 'svc-a').instanceId, 'external-postgres');
    assert.equal(m.bindings.find(b => b.serviceId === 'svc-b').instanceId, 'app-postgres');
    for (const id of ['kuma-postgres', 'keycloak-postgres', 'app-postgres']) assert.equal(m.components.find(c => c.id === id).runtime, 'swarm-service');
    assert(!m.components.some(c => ['external-objects', 'external-web'].includes(c.id)));
    assert.equal(m.bindings.find(b => b.serviceId === 'svc-a').lifecycle, 'reference');
    for (const c of m.components.filter(c => c.runtime === 'external')) { assert.equal(c.hostId, null); assert.deepEqual(c.networkIds, []); }
    assert.deepEqual(validateModel(m), []);
    const onlyObjects = resolveConfiguration({ ...base(), topology, hybrid: true, externalObjectStorage: true });
    assert(onlyObjects.components.some(c => c.id === 'external-objects'));
    assert(!onlyObjects.components.some(c => ['external-postgres', 'external-web'].includes(c.id)));
    assert(onlyObjects.bindings.every(b => b.providerId === 'local-postgres'));
    const onlyWeb = resolveConfiguration({ ...base(), topology, hybrid: true, externalWebRuntime: true });
    assert(onlyWeb.components.some(c => c.id === 'external-web' && c.lifecycle === 'reference' && c.hostId === null));
    assert(!onlyWeb.components.some(c => ['external-postgres', 'external-objects'].includes(c.id)));
  }
});

test('W-04: modules/endpoints are not execution units; CP/admin/xDS and shared DP are single instances', () => {
  const m = resolveConfiguration(); const before = executionCount(m);
  assert(m.components.find(c => c.id === 'infra-server').modules.includes('Planner'));
  assert.equal(m.endpoints.find(e => e.id === 'kuma-cp.admin').componentId, m.endpoints.find(e => e.id === 'kuma-cp.xds').componentId);
  assert.equal(m.endpoints.find(e => e.id === 'svc-a-dp.inbound.http').componentId, m.endpoints.find(e => e.id === 'svc-a-dp.outbound.postgres').componentId);
  inspectElement(m, 'svc-a-dp'); inspectElement(m, 'net-mgmt'); assert.equal(executionCount(m), before);
  assert(!m.networks.some(n => n.name === '.mesh-data'));
  for (const c of m.components.filter(c => c.role === 'shared-dp')) assert.deepEqual(new Set(c.networkIds), new Set([`net-${c.zone}`, 'net-mesh-control']));
});

test('W-05: one inspected object supplies host/network/endpoints/connections and requirements', () => {
  const m = resolveConfiguration(); const d = inspectElement(m, 'svc-a-dp');
  assert.equal(d.host.id, 'machine-c'); assert(d.networks.some(n => n.id === 'net-mesh-control'));
  assert(d.endpoints.some(e => e.id === 'svc-a-dp.outbound.postgres'));
  assert(d.connections.some(c => c.id === 'edge-dp-to-svc-a-dp')); assert(d.requirementRefs.includes('R-41'));
});

test('W-06/W-07: request events deterministic; backwards replay produces identical state', () => {
  const a = runScenario(base(), 'S-02'); const b = runScenario(base(), 'S-02');
  assert.deepEqual(a, b); assert.equal(a.length, 18);
  assert.deepEqual(a.slice(0, 6).map(e => e.resourceIds[1]), ['cloudflare', 'cloudflared', 'public-traefik', 'edge-dp', 'svc-a-dp', 'svc-a']);
  assert(a.slice(9).every(e => e.direction === 'response'));
  assert.deepEqual(reduceEvents(a, 5), reduceEvents(b, 5));
  assert.equal(reduceEvents(a, 5).activeConnectionId, a[4].connectionId);
  assert.equal(reduceEvents(a, 0).currentEvent, null);
  const count = executionCount(modelAtStep(base(), a, a.length)); assert.equal(count, executionCount(resolveConfiguration()));
});

test('W-08: severed connection fails at that hop and never forwards over missing edge', () => {
  const config = { ...base(), disabledConnections: ['edge-dp-to-svc-a-dp'] };
  const events = runScenario(config, 'S-02');
  assert.equal(events.length, 5); assert.equal(events[4].result, 'failed');
  assert.equal(events[4].error.code, 'connection-missing');
  assert(!events.some(e => e.connectionId === 'edge-dp-to-svc-a-dp' && e.result === 'simulated-success'));
});

test('W-08: removed mesh membership changes scenario result, not just diagram style', () => {
  const config = { ...base(), detachedMemberships: ['svc-a-dp:net-mesh-control'] };
  const events = runScenario(config, 'S-02');
  assert.equal(events.at(-1).result, 'failed'); assert.equal(events.at(-1).error.code, 'network-membership-missing');
  assert.equal(events.at(-1).connectionId, 'edge-dp-to-svc-a-dp');
});

test('W-09: Companion derived from descriptor; Embedded adds no UI container', () => {
  const b = resolveConfiguration(); const redis = resolveConfiguration(added(base(), 'cache-extra'));
  const rm = redis.management.find(m => m.targetId === 'cache-extra'); assert.equal(rm.type, 'companion'); assert.equal(rm.appId, 'admin-redisinsight');
  const app = redis.components.find(c => c.id === rm.appId); assert.equal(app.group, 'ops'); assert.deepEqual(app.networkIds, ['net-mgmt']);
  for (const [id, plugin] of [['vault-extra', 'builtin/vault'], ['files-extra', 'builtin/rustfs']]) {
    const m = resolveConfiguration(added(base(), id, plugin)); const management = m.management.find(x => x.targetId === id);
    assert.equal(management.type, 'embedded'); assert.equal(management.appId, null);
    assert.equal(executionCount(m), executionCount(b) + 1); assert(m.routes.find(r => r.id === management.routeId).connectionIds.length > 0);
  }
  for (const target of ['grafana', 'hyperdx', 'jenkins']) {
    const management = b.management.find(m => m.targetId === target); assert.equal(management.appId, null);
    const route = b.routes.find(r => r.id === management.routeId); assert.equal(route.connectionIds.length, 1);
    assert.equal(b.connections.find(c => c.id === route.connectionIds[0]).transport, 'same-area-direct-ui-api');
  }
});

test('W-10: management off preserves original DB/data and shared tool until last target', () => {
  const config = added(base(), 'redis-second'); config.managementDisabled = ['redis'];
  let m = resolveConfiguration(config); assert(m.components.some(c => c.id === 'redis')); assert(m.persistence.some(p => p.componentId === 'redis'));
  assert(m.components.some(c => c.id === 'admin-redisinsight')); assert(m.management.some(x => x.targetId === 'redis-second'));
  config.managementDisabled.push('redis-second'); m = resolveConfiguration(config);
  assert(!m.components.some(c => c.id === 'admin-redisinsight')); assert(m.components.some(c => c.id === 'redis-second'));
  assert(m.persistence.some(p => p.componentId === 'redis-second'));
});

test('W-11: CP management and direct xDS endpoints/transports are distinct', () => {
  const m = resolveConfiguration(); const admin = m.connections.find(c => c.id === 'mgmt-dp-to-cp-admin'); const xds = m.connections.find(c => c.id === 'svc-a-dp-xds');
  assert.equal(admin.targetEndpointId, 'kuma-cp.admin'); assert.equal(admin.transport, 'management-https');
  assert.equal(xds.targetEndpointId, 'kuma-cp.xds'); assert.equal(xds.transport, 'direct-cp-tls');
  assert(admin.assumptionRefs.includes('cp-management'));
  assert.equal(m.connections.find(c => c.id === 'kuma-direct-db').transport, 'direct-db');
  for (const topology of ['tiered', 'single-host']) for (const hybrid of [false, true]) {
    const config = { ...base(), topology, hybrid, bindings: { 'svc-a': hybrid ? 'external-postgres' : 'local-postgres', 'svc-b': 'local-postgres' } };
    assert(runScenario(config, 'S-04').every(e => e.result === 'simulated-success'));
  }
});

test('W-12: Provider change affects one Binding; incompatible protocol yields structured error', () => {
  const events = runScenario(base(), 'S-05'); const m = modelAtStep(base(), events, events.length);
  assert.equal(m.bindings.find(b => b.serviceId === 'svc-a').instanceId, 'external-postgres');
  assert.equal(m.bindings.find(b => b.serviceId === 'svc-b').instanceId, 'app-postgres');
  assert.equal(m.management.find(x => x.targetId === 'external-postgres').type, 'external-link');
  assert(m.components.some(c => c.id === 'app-postgres'));
  assert(diffModels(resolveConfiguration(), m).some(d => d.kind === 'binding'));
  assert.equal(reduceEvents(events).migration, 'required');
  const failed = runScenario(base(), 'S-05', { providerId: 'redis' }); assert.equal(failed.length, 1); assert.equal(failed[0].error.code, 'protocol-incompatible');
});

test('W-13: registering Descriptor generates schema/capabilities and cannot claim executable support', () => {
  assert.deepEqual(validatePlugin(ACME_PLUGIN), []);
  const config = registerPlugin(base(), { ...ACME_PLUGIN, implementationStatus: 'simulation-only' });
  assert.equal(config.plugins[0].implementationStatus, 'descriptor-only');
  const m = resolveConfiguration(added(config, 'acme-first', ACME_PLUGIN.id));
  assert(m.providers.some(p => p.configSchema.properties.storageSize.title === '데이터 용량'));
  assert.equal(m.components.find(c => c.id === 'acme-first').supportStatus, 'unsupported');
  assert.match(m.management.find(x => x.targetId === 'acme-first').status, /unsupported/);
  assert(!m.components.some(c => c.id === 'admin-acme-first'));
  assert.equal(runScenario(config, 'S-03', { pluginId: ACME_PLUGIN.id })[0].result, 'unsupported');
  assert.throws(() => added(base(), 'invalid', 'missing/provider'));
  assert.throws(() => addResource(base(), { id: 'missing-fields', pluginId: 'builtin/redis', config: {} }), /필수/);
});

test('W-14: telemetry/Replay storage paths and HyperDX application state remain separate', () => {
  const m = resolveConfiguration();
  const destinations = route => m.routes.find(r => r.id === route).connectionIds.map(id => componentForEndpoint(m, m.connections.find(c => c.id === id).targetEndpointId).id);
  assert.equal(destinations('server-logs').at(-1), 'loki'); assert.equal(destinations('server-traces').at(-1), 'tempo');
  assert.equal(destinations('browser-replay').at(-1), 'clickhouse'); assert(!destinations('browser-replay').includes('mongodb'));
  assert.equal(destinations('hyperdx-state').at(-1), 'mongodb');
  assert(runScenario(base(), 'S-06').every(e => e.result === 'simulated-success'));
});

test('W-15: stopped control plane rejects plan but forwards existing app requests under explicit assumption', () => {
  const events = runScenario(base(), 'S-07'); const stopped = reduceEvents(events, 2);
  assert.equal(stopped.controlAvailable, false); assert.equal(stopped.requestAvailable, true);
  assert.equal(events[1].error.code, 'control-unavailable');
  assert(events.slice(2).some(e => e.kind === 'request.forwarded' && e.purpose === 'application-request'));
  assert(events.every(e => e.assumptionRefs.includes('running-services')));
  assert.equal(resolveConfiguration().metadata.jobContract.browserOwnsBackgroundJobs, false);
});

test('W-16: desired placement and original persistence differ until explicit migration; backup stages distinct', () => {
  const events = runScenario(base(), 'S-08'); const m = modelAtStep(base(), events, 1);
  assert.equal(m.components.find(c => c.id === 'app-postgres').hostId, 'machine-c');
  const data = m.persistence.find(p => p.componentId === 'app-postgres'); assert.equal(data.hostId, 'machine-b'); assert.equal(data.desiredHostId, 'machine-c');
  assert.equal(reduceEvents(events, 2).backupExport, 'simulated-created'); assert.equal(reduceEvents(events, 2).backupUpload, 'not-started');
  const uploadedAt = events.find(e => e.kind === 'backup.uploaded').sequence; assert.equal(reduceEvents(events, uploadedAt).restoreVerification, 'not-started');
  const final = reduceEvents(events); assert.equal(final.migration, 'required'); assert.equal(final.restoreVerification, 'simulated-verified');
  assert.notEqual(m.components.find(c => c.id === 'rustfs').id, m.components.find(c => c.id === 'backup-repository').id);
  const placement = runScenario(base(), 'S-01'); const single = modelAtStep(base(), placement, placement.length);
  assert(single.metadata.retainedDataHosts.some(h => h.id === 'machine-b')); assert.deepEqual(validateModel(single), []);
});

test('W-17: actual model/scenarios/events validate against substantive JSON Schemas', () => {
  const ajv = new Ajv({ allErrors: true, strict: false });
  const vm = ajv.compile(architectureSchema); const vs = ajv.compile(scenarioSchema); const ve = ajv.compile(eventSchema);
  for (const topology of ['single-host', 'tiered']) for (const hybrid of [true, false]) {
    const config = { ...base(), topology, hybrid }; const m = JSON.parse(JSON.stringify(resolveConfiguration(config)));
    assert(vm(m), JSON.stringify(vm.errors));
    for (const s of SCENARIOS) { assert(vs(s), JSON.stringify(vs.errors)); for (const e of runScenario(config, s.id)) assert(ve(e), JSON.stringify(ve.errors)); }
  }
  const invalid = JSON.parse(JSON.stringify(resolveConfiguration())); invalid.components[0].runtime = 'kubernetes'; assert.equal(vm(invalid), false);
  const invalidEvent = { ...runScenario(base(), 'S-02')[0], simulationOnly: false }; assert.equal(ve(invalidEvent), false);
});

test('W-17: generated manifest and scenario index resolve to real JSON/Markdown artifacts', async () => {
  const read = async path => readFile(new URL(`../public${path}`, import.meta.url), 'utf8');
  const manifest = JSON.parse(await read('/agent/manifest.json'));
  for (const path of [manifest.architecture, manifest.scenarioIndex, manifest.limitations, manifest.pluginExample, manifest.snapshotExample, manifest.sourceDiagrams, manifest.developerGuide, manifest.acceptanceReport, manifest.diagramCrosscheck, manifest.architectureAudit, manifest.dependencies, ...Object.values(manifest.schemas)]) assert((await read(path)).length > 0, path);
  assert.deepEqual(JSON.parse(await read(manifest.architecture)), JSON.parse(JSON.stringify(resolveConfiguration())));
  const index = JSON.parse(await read(manifest.scenarioIndex)); assert.equal(index.length, 8);
  for (const s of index) { assert.equal(JSON.parse(await read(s.url)).id, s.id); assert.deepEqual(JSON.parse(await read(s.eventsUrl)), JSON.parse(JSON.stringify(runScenario(base(), s.id)))); }
});

test('W-18/W-19: UI-compatible mutations match model Export and Snapshot/share replay exactly', () => {
  let config = added(base(), 'cache-snapshot'); config = { ...config, topology: 'single-host', hybrid: true, bindings: { ...config.bindings, 'svc-a': 'external-postgres' } };
  const view = snapshotView({ configuration: config, step: 7, view: 'networks', selectedId: 'cache-snapshot' });
  const snapshot = createSnapshot(view); const restored = parseSnapshot(JSON.stringify(snapshot));
  assert.deepEqual(restored, view); assert.deepEqual(createSnapshot(restored), snapshot);
  assert.deepEqual(parseShareUrl(shareUrl(view, 'http://127.0.0.1:5186/')), view);
  assert(modelAtStep(restored.configuration, snapshot.events, restored.step).components.some(c => c.id === 'cache-snapshot'));
  assert(snapshot.diff.some(d => d.id === 'cache-snapshot' && d.kind === 'added'));
});

test('W-19: Snapshot ignores forged event/state claims and rejects unsupported versions/Secret values', () => {
  const snapshot = createSnapshot(snapshotView()); snapshot.events = []; snapshot.state.controlAvailable = false;
  const recreated = createSnapshot(parseSnapshot(JSON.stringify(snapshot))); assert.equal(recreated.events.length, 18); assert.equal(recreated.state.controlAvailable, true);
  assert.throws(() => parseSnapshot(JSON.stringify({ ...snapshot, modelVersion: '999' })), /버전/);
  assert.throws(() => addResource(base(), { id: 'secret-leak', pluginId: 'builtin/redis', config: { storageSize: '1GiB', credentialsSecretRef: 'example/credentials', password: 'raw-secret' } }), /Secret/);
  assert.throws(() => validateConfiguration({ ...base(), topology: 'kubernetes' }));
  assert.throws(() => registerPlugin(base(), { ...ACME_PLUGIN, password: 'raw-secret' }), /계약에 없는/);
  assert.throws(() => addResource(base(), { id: 'secret-top', pluginId: 'builtin/redis', password: 'raw-secret', config: { storageSize: '1GiB', credentialsSecretRef: 'example/credentials' } }), /계약에 없는/);
});

test('W-21: pure scenario execution has no network/filesystem mutation dependency', () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = () => { throw new Error('No external request is allowed'); };
  try { for (const s of SCENARIOS) assert(runScenario(base(), s.id).every(e => e.simulationOnly && !JSON.stringify(e).includes('raw-secret'))); }
  finally { globalThis.fetch = originalFetch; }
});

test('W-22: Mermaid exported from same model keeps stable IDs and topology/network semantics', () => {
  const hosts = mermaidExport(base(), 'hosts'); const networks = mermaidExport(base(), 'networks'); const requests = mermaidExport(base(), 'requests');
  assert.match(hosts, /subgraph machine_a/); assert.match(networks, /net_mesh_control\{\{/); assert.match(requests, /svc_a_dp/);
  assert.match(requests, /application-request/); assert(!requests.includes('kuma-cp-xds'));
});

test('all event endpoint/connection IDs exist in the model at their step; no successful nonexistent edge', () => {
  for (const scenario of SCENARIOS) {
    const config = base(); const events = runScenario(config, scenario.id);
    for (const event of events) {
      const m = modelAtStep(config, events, event.sequence);
      for (const id of [event.sourceEndpointId, event.targetEndpointId].filter(Boolean)) assert(m.endpoints.some(e => e.id === id), `${event.id} ${id}`);
      if (event.connectionId && event.result === 'simulated-success') assert.equal(checkConnection(m, event.connectionId), null);
    }
  }
});

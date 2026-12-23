import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { ACME_PLUGIN, BUILTIN_PLUGINS, LIMITATIONS, SCENARIOS } from '../src/core/catalog.ts';
import { addResource, diffModels, planConfigurationChange, registerPlugin, validateConfiguration } from '../src/core/configuration.ts';
import { createSnapshot, mermaidExport, parseSnapshot } from '../src/core/export.ts';
import { bindingOptions, cloneConfiguration, componentForEndpoint, executionCount, inspectElement, resolveConfiguration, validateModel } from '../src/core/model.ts';
import { checkConnection, modelAtStep, reduceEvents, runScenario } from '../src/core/simulation.ts';

const base = () => cloneConfiguration();
const add = (config, id, pluginId = 'builtin/postgres') => addResource(config, { id, pluginId, config: { storageSize: '10GiB', credentialsSecretRef: 'example/reference' } });
const view = configuration => ({ configuration, scenarioId: 'S-02', parameters: {}, step: 0, selectedId: 'app-postgres', view: 'hosts', expandedZones: ['database'] });

test('audit R-24/R-84: SSH is a host access capability; collectors are conditional, explicit examples', () => {
  const defaultModel = resolveConfiguration();
  assert(!defaultModel.components.some(c => c.role === 'ssh' || c.role === 'host-collector'));
  assert(defaultModel.hosts.every(h => h.bootstrapAccess.includes('SSH')));
  assert.equal(executionCount(defaultModel), 38);
  for (const topology of ['tiered', 'single-host']) {
    const model = resolveConfiguration({ ...base(), topology, hostTelemetry: true });
    const collectors = model.components.filter(c => c.role === 'host-collector');
    assert.equal(collectors.length, model.hosts.length);
    assert(collectors.every(c => c.definitionStatus === 'assumption' && c.supportStatus === 'unverified' && c.assumptionRefs.includes('host-telemetry-example')));
    assert.equal(executionCount(model), 38 + model.hosts.length);
    const events = runScenario(model.configuration, 'S-06');
    for (const h of model.hosts) assert(events.some(e => e.connectionId === `host-${h.id}-to-collector`));
  }
});

test('audit D-03..09: every connection is executable in all 36 topology/Hybrid/resource/collector combinations', () => {
  let combinations = 0;
  for (const topology of ['tiered', 'single-host']) for (const hostTelemetry of [false, true]) {
    const profiles = [{ hybrid: false }];
    for (const externalDb of [false, true]) for (const externalObjectStorage of [false, true]) for (const externalWebRuntime of [false, true]) profiles.push({ hybrid: true, externalObjectStorage, externalWebRuntime, bindings: { 'svc-a': externalDb ? 'external-postgres' : 'local-postgres', 'svc-b': 'local-postgres' } });
    for (const profile of profiles) {
      const model = resolveConfiguration({ ...base(), topology, hostTelemetry, ...profile });
      assert.deepEqual(validateModel(model), []);
      for (const c of model.connections) assert.equal(checkConnection(model, c.id), null, `${topology}/${JSON.stringify(profile)}: ${c.id}`);
      for (const management of model.management.filter(m => m.type !== 'external-link')) assert(model.routes.find(r => r.id === management.routeId).connectionIds.length > 0);
      combinations++;
    }
  }
  assert.equal(combinations, 36);
});

test('audit R-31/D-07..08: dedicated PostgreSQL management respects actual network membership', () => {
  const m = resolveConfiguration();
  const kuma = m.connections.find(c => c.id === 'manage-kuma-postgres-target');
  const keycloak = m.connections.find(c => c.id === 'manage-keycloak-postgres-target');
  assert.equal(kuma.networkId, 'net-mesh-control');
  assert.equal(componentForEndpoint(m, kuma.sourceEndpointId).id, 'mgmt-dp');
  assert(kuma.assumptionRefs.includes('management-adapters'));
  assert.equal(keycloak.networkId, 'net-auth-secret');
  assert.equal(componentForEndpoint(m, keycloak.sourceEndpointId).id, 'auth-dp');
  assert.deepEqual(m.components.find(c => c.id === 'kuma-postgres').networkIds, ['net-mesh-control']);
  assert.deepEqual(m.components.find(c => c.id === 'keycloak-postgres').networkIds, ['net-auth-secret']);
});

test('audit R-14/R-22: direct topology controls preserve source data through repeated changes and Snapshot Import', () => {
  const before = resolveConfiguration();
  const next = planConfigurationChange(before, { ...base(), topology: 'single-host' });
  const single = resolveConfiguration(next);
  const p = single.persistence.find(p => p.componentId === 'app-postgres');
  assert.equal(p.hostId, 'machine-b'); assert.equal(p.desiredHostId, 'machine-a'); assert.equal(p.migrationStatus, 'required');
  assert(single.metadata.retainedDataHosts.some(h => h.id === 'machine-b'));
  const pending = runScenario(next, 'S-02');
  assert.equal(pending.at(-1).error.code, 'data-migration-required');
  assert.equal(reduceEvents(pending).requestAvailable, false);
  const toggled = planConfigurationChange(single, { ...next, hybrid: true });
  assert.equal(toggled.dataOrigins['app-postgres'], 'machine-b');
  const snapshot = createSnapshot(view(toggled));
  const restored = parseSnapshot(JSON.stringify(snapshot));
  assert.deepEqual(resolveConfiguration(restored.configuration).persistence, resolveConfiguration(toggled).persistence);
  const back = resolveConfiguration(planConfigurationChange(single, { ...next, topology: 'tiered' }));
  assert.equal(back.persistence.find(p => p.componentId === 'app-postgres').hostId, 'machine-b');
  assert.equal(back.persistence.find(p => p.componentId === 'app-postgres').migrationStatus, undefined);
});

test('audit S-08 from Single Host preserves every volume source when introducing Tiered target hosts', () => {
  const config = { ...base(), topology: 'single-host' };
  const events = runScenario(config, 'S-08'); const model = modelAtStep(config, events, 1);
  for (const p of model.persistence) {
    assert.equal(p.hostId, 'machine-a', p.componentId);
    if (model.components.find(c => c.id === p.componentId).hostId !== 'machine-a') assert.equal(p.migrationStatus, 'required');
  }
  assert.deepEqual(validateModel(model), []);
});

test('audit D-09/W-08: a missing aggregation network fails real telemetry and Replay paths', () => {
  for (const detached of ['agg-dp:net-mesh-control', 'agg-dp:net-agg']) {
    const config = { ...base(), detachedMemberships: [detached] };
    const events = runScenario(config, 'S-06');
    assert.equal(events.at(-1).result, 'failed');
    assert.equal(events.at(-1).error.code, 'network-membership-missing');
    assert(!events.some(e => e.kind === 'replay.storage-distinguished'));
  }
  const m = resolveConfiguration();
  for (const id of ['browser-replay', 'hyperdx-state', 'server-logs', 'replay-query', 'server-metrics']) {
    const connections = m.routes.find(r => r.id === id).connectionIds.map(id => m.connections.find(c => c.id === id));
    assert(connections.some(c => c.networkId === 'net-mesh-control'), id);
    assert(connections.every(c => !c.transport.startsWith('pipeline-summary')), id);
  }
});

test('audit R-20/R-36/R-41: extra CP, protected role relocation and namespace collisions are rejected', () => {
  assert.throws(() => add(base(), 'second-kuma', 'builtin/kuma'), /단일 인스턴스/);
  assert.throws(() => add(base(), 'machine-a'), /존재하는 자원 ID/);
  for (const id of ['infra-server', 'swarm-manager', 'admin-pgadmin']) assert.throws(() => validateConfiguration({ ...base(), placements: { [id]: 'machine-c' } }), /ops/);
  assert.throws(() => validateConfiguration({ ...base(), placements: { unknown: 'machine-a' } }), /placements/);
  const invalid = resolveConfiguration(); invalid.components.find(c => c.id === 'swarm-manager').hostId = 'machine-c';
  assert(validateModel(invalid).includes('ops-placement:swarm-manager'));
});

test('audit R-61/R-65: registered DB instances drive binding choices without engine-name switches', () => {
  const config = add(base(), 'second-business-db');
  const options = bindingOptions(resolveConfiguration(config));
  assert(options.some(o => o.id === 'second-business-db'));
  assert(!options.some(o => ['kuma-postgres', 'keycloak-postgres'].includes(o.id)));
  const next = validateConfiguration({ ...config, bindings: { ...config.bindings, 'svc-a': 'second-business-db' } });
  const events = runScenario(next, 'S-02'); assert(events.every(e => e.result === 'simulated-success'));
  assert(events.some(e => e.targetEndpointId === 'second-business-db.database'));
  const diff = diffModels(resolveConfiguration(config), resolveConfiguration(next));
  assert(diff.some(d => d.kind === 'connection' && d.id === 'database-dp-to-svc-a-db' && d.before && d.after));
});

test('audit R-62/W-13: compatible protocol metadata cannot make a Descriptor-only DB executable', () => {
  const descriptor = { ...structuredClone(ACME_PLUGIN), id: 'example/compatible-db', protocols: ['postgresql'], features: ['transactions'] };
  const config = add(registerPlugin(base(), descriptor), 'declared-db', descriptor.id);
  const events = runScenario(config, 'S-05', { providerId: 'declared-db' });
  assert.equal(events.at(-1).result, 'unsupported');
  const request = runScenario({ ...config, bindings: { ...config.bindings, 'svc-a': 'declared-db' } }, 'S-02');
  assert.equal(request.at(-1).result, 'unsupported');
  assert.equal(reduceEvents(request).requestAvailable, false);
});

test('audit S-05/S-07: local unchanged bindings do not claim external resources or migration; failed requests are unavailable', () => {
  const local = runScenario(base(), 'S-05', { providerId: 'local-postgres' });
  assert(!local.some(e => e.kind === 'provider.referenced'));
  assert.equal(reduceEvents(local).migration, 'not-required');
  const external = { ...base(), hybrid: true, bindings: { 'svc-a': 'external-postgres', 'svc-b': 'local-postgres' } };
  const returning = runScenario(external, 'S-05', { providerId: 'local-postgres' });
  for (const event of returning) {
    const m = modelAtStep(external, returning, event.sequence);
    for (const id of event.resourceIds) assert(m.components.some(c => c.id === id), `${event.id}/${id}`);
  }
  const broken = runScenario({ ...base(), disabledConnections: ['svc-a-dp-to-database-dp'] }, 'S-07');
  assert.equal(reduceEvents(broken).requestAvailable, false);
  assert(!broken.some(e => e.kind === 'request.independent'));
});

test('audit W-05/W-22: endpoint inspection and Mermaid preserve one resource across multiple network memberships', () => {
  const m = resolveConfiguration();
  assert.equal(inspectElement(m, 'kuma-cp.xds').component.id, 'kuma-cp');
  const network = mermaidExport(base(), 'networks');
  assert.equal(network.split('\n').filter(line => /^\s*svc_a_dp\[/.test(line)).length, 1);
  assert.match(network, /svc_a_dp ---\|"소속"\| net_svc_a/);
  assert.match(network, /svc_a_dp ---\|"소속"\| net_mesh_control/);
  const requests = mermaidExport(base(), 'requests');
  assert(!requests.includes('kuma_cp['));
});

test('audit D-01..13: every positive event has valid resource/endpoint/connection and source/assumption references', async () => {
  const source = await readFile(new URL('../../handoff/docs/PRODUCT_SPEC.md', import.meta.url), 'utf8');
  const requirementIds = new Set(source.match(/R-\d+/g));
  const limitationIds = new Set(LIMITATIONS.map(l => l.id));
  for (const topology of ['tiered', 'single-host']) for (const hostTelemetry of [false, true]) for (const hybrid of [false, true]) {
    const config = { ...base(), topology, hostTelemetry, hybrid, bindings: { 'svc-a': hybrid ? 'external-postgres' : 'local-postgres', 'svc-b': 'local-postgres' } };
    const initial = resolveConfiguration(config);
    for (const item of [...initial.components, ...initial.connections, ...initial.routes]) {
      for (const ref of item.requirementRefs) assert(requirementIds.has(ref), `${item.id}/${ref}`);
      for (const ref of item.diagramRefs) assert(/^D-(0[1-9]|1[0-3])$/.test(ref), `${item.id}/${ref}`);
    }
    for (const scenario of SCENARIOS) {
      const events = runScenario(config, scenario.id);
      for (const event of events) {
        const model = modelAtStep(config, events, event.sequence);
        assert.deepEqual(validateModel(model), []);
        for (const ref of event.assumptionRefs) assert(limitationIds.has(ref), `${event.id}/${ref}`);
        if (event.result !== 'simulated-success') continue;
        for (const id of event.resourceIds) assert([...model.components, ...model.hosts].some(c => c.id === id), `${event.id}/${id}`);
        if (event.connectionId) assert.equal(checkConnection(model, event.connectionId), null, event.id);
      }
    }
  }
  // Every built-in product addition has a valid management path, except the prohibited second CP.
  for (const plugin of BUILTIN_PLUGINS.filter(p => !p.features.includes('mesh-control'))) {
    const model = resolveConfiguration(add(base(), `audit-${plugin.engine}`, plugin.id));
    for (const c of model.connections) assert.equal(checkConnection(model, c.id), null, `${plugin.id}/${c.id}`);
  }
});

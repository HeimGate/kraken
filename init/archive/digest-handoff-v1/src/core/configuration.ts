import { bindingOptions, cloneConfiguration, DEFAULT_CONFIGURATION, resolveConfiguration } from './model.ts';
import type { Configuration, DiffEntry, JsonSchema, Model, PluginDescriptor } from './types.ts';

export function validateFields(schema: JsonSchema, value: unknown, path = 'config'): string[] {
  const errors: string[] = [];
  if (schema.type === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return [`${path}: 객체가 필요합니다.`];
    const record = value as Record<string, unknown>;
    for (const key of schema.required ?? []) if (record[key] === undefined || record[key] === '') errors.push(`${path}.${key}: 필수 값입니다.`);
    for (const [key, val] of Object.entries(record)) {
      if (/password|token|privatekey|^secret$/i.test(key) && !/ref$/i.test(key)) errors.push(`${path}.${key}: Secret 원문 대신 참조를 사용하세요.`);
      if (['__proto__', 'constructor', 'prototype'].includes(key)) errors.push(`${path}.${key}: 허용되지 않는 키입니다.`);
      const property = schema.properties?.[key];
      if (property) errors.push(...validateFields(property, val, `${path}.${key}`));
      else if (schema.additionalProperties === false) errors.push(`${path}.${key}: 정의되지 않은 값입니다.`);
    }
  } else if (schema.type === 'array') {
    if (!Array.isArray(value)) return [`${path}: 배열이 필요합니다.`];
    if (schema.items) for (const [index, item] of value.entries()) errors.push(...validateFields(schema.items, item, `${path}[${index}]`));
  } else if (typeof value !== schema.type || (schema.type === 'number' && !Number.isFinite(value))) errors.push(`${path}: ${schema.type} 값이 필요합니다.`);
  if (schema.enum && !schema.enum.includes(value as string)) errors.push(`${path}: ${schema.enum.join(', ')} 중 선택하세요.`);
  if (schema.minLength && typeof value === 'string' && value.length < schema.minLength) errors.push(`${path}: 비어 있을 수 없습니다.`);
  if (schema.minimum !== undefined && typeof value === 'number' && value < schema.minimum) errors.push(`${path}: 최소 ${schema.minimum}입니다.`);
  return errors;
}

export function validatePlugin(value: unknown): string[] {
  if (!value || typeof value !== 'object') return ['Descriptor 객체가 필요합니다.'];
  const p = value as PluginDescriptor;
  const errors: string[] = [];
  const keys = ['id', 'version', 'pluginApiVersion', 'name', 'engine', 'protocols', 'features', 'implementationStatus', 'license', 'capabilities', 'configSchema', 'management'];
  for (const key of Object.keys(p)) if (!keys.includes(key)) errors.push(`${key}: Descriptor 계약에 없는 값입니다.`);
  for (const key of ['id', 'version', 'pluginApiVersion', 'name', 'engine', 'license']) if (typeof p[key as keyof PluginDescriptor] !== 'string' || !p[key as keyof PluginDescriptor]) errors.push(`${key}: 문자열이 필요합니다.`);
  if (p.pluginApiVersion !== '1.0') errors.push('pluginApiVersion: 1.0만 지원합니다.');
  if (!/^[a-z][a-z0-9-]*\/[a-z][a-z0-9-]*$/.test(p.id ?? '')) errors.push('id: vendor/plugin 형식을 사용하세요.');
  if (!/^\d+\.\d+\.\d+$/.test(p.version ?? '')) errors.push('version: major.minor.patch 형식을 사용하세요.');
  for (const key of ['protocols', 'features'] as const) if (!Array.isArray(p[key]) || p[key].some(v => typeof v !== 'string')) errors.push(`${key}: 문자열 배열이 필요합니다.`);
  for (const key of ['provision', 'reference', 'management', 'backup', 'restore'] as const) if (typeof p.capabilities?.[key] !== 'boolean') errors.push(`capabilities.${key}: boolean이 필요합니다.`);
  if (!p.configSchema || p.configSchema.type !== 'object' || !p.configSchema.properties) errors.push('configSchema: properties가 있는 object Schema가 필요합니다.');
  else for (const [key, field] of Object.entries(p.configSchema.properties)) {
    if (!['string', 'number', 'boolean'].includes(field.type)) errors.push(`configSchema.${key}: 초기 버전은 string/number/boolean과 enum만 지원합니다.`);
    if (/password|token|privatekey|^secret$/i.test(key) && !/ref$/i.test(key)) errors.push(`configSchema.${key}: Secret 원문 필드는 허용하지 않습니다.`);
  }
  const m = p.management;
  if (!m || !['embedded', 'companion', 'external-link', 'none'].includes(m.type)) errors.push('management.type: 지원되지 않는 관리 방식입니다.');
  if (m) {
    if (!['per-resource', 'multi-target'].includes(m.sharing)) errors.push('management.sharing: 지원되지 않는 공유 방식입니다.');
    if (!['net-database', 'net-agg', 'net-auth-secret'].includes(m.networkId)) errors.push('management.networkId: 지원 영역을 선택하세요.');
    const pairs: Record<string, string> = { 'net-database': 'database-dp', 'net-agg': 'agg-dp', 'net-auth-secret': 'auth-dp' };
    if (m.dpId !== pairs[m.networkId]) errors.push('management.dpId: 영역의 공유 DP를 사용하세요.');
    if (typeof m.adapter !== 'string' || typeof m.name !== 'string' || typeof m.uiApi !== 'boolean' || !['unverified', 'unsupported'].includes(m.websocket)) errors.push('management: adapter/name/uiApi/websocket 계약을 확인하세요.');
  }
  return errors;
}

export function registerPlugin(config: Configuration, descriptor: unknown): Configuration {
  const errors = validatePlugin(descriptor);
  if (errors.length) throw new Error(errors.join('\n'));
  const p = structuredClone(descriptor) as PluginDescriptor;
  if (p.id.startsWith('builtin/') || config.plugins.some(x => x.id === p.id)) throw new Error('이미 등록된 플러그인 ID입니다.');
  // Imported metadata never installs or activates executable provider code.
  p.implementationStatus = 'descriptor-only';
  return { ...cloneConfiguration(config), plugins: [...config.plugins, p] };
}

export function addResource(config: Configuration, addition: Configuration['additions'][number]): Configuration {
  for (const key of Object.keys(addition)) if (!['id', 'pluginId', 'config'].includes(key)) throw new Error(`${key}: 자원 계약에 없는 값입니다.`);
  if (!/^[a-z][a-z0-9-]{1,50}$/.test(addition.id)) throw new Error('자원 ID는 소문자·숫자·하이픈으로 2~51자여야 합니다.');
  const model = resolveConfiguration(config);
  if ([...model.components, ...model.hosts, ...model.networks, ...model.connections, ...model.routes].some(c => c.id === addition.id)) throw new Error('이미 존재하는 자원 ID입니다.');
  const p = model.providers.find(p => p.id === addition.pluginId);
  if (!p) throw new Error('플러그인을 먼저 등록하세요.');
  if (p.features.includes('mesh-control') && model.components.some(c => c.role === 'control-plane')) throw new Error('Kuma CP는 단일 인스턴스입니다. 기존 kuma-cp를 사용하세요.');
  const errors = validateFields(p.configSchema, addition.config);
  if (errors.length) throw new Error(errors.join('\n'));
  return { ...cloneConfiguration(config), additions: [...config.additions, structuredClone(addition)] };
}

// Keep the simulated source volumes on their previous hosts when only desired placement changes.
export function planConfigurationChange(before: Model, requested: Configuration): Configuration {
  const next = cloneConfiguration(requested);
  const desired = resolveConfiguration(next);
  next.dataOrigins = {};
  for (const p of desired.persistence) {
    const prior = before.persistence.find(x => x.componentId === p.componentId);
    const targetHost = desired.components.find(c => c.id === p.componentId)?.hostId;
    if (prior && prior.hostId !== targetHost) next.dataOrigins[p.componentId] = prior.hostId;
  }
  return next;
}

export function diffModels(before: Model, after: Model): DiffEntry[] {
  const result: DiffEntry[] = [];
  for (const c of after.components) {
    const prior = before.components.find(x => x.id === c.id);
    if (!prior) result.push({ kind: 'added', id: c.id, before: null, after: c, message: `${c.name} 추가 (${c.runtime})` });
    else if (prior.hostId !== c.hostId) {
      result.push({ kind: 'moved', id: c.id, before: prior.hostId, after: c.hostId, message: `${c.name}: ${prior.hostId} → ${c.hostId}` });
      if (c.stateful) result.push({ kind: 'migration-required', id: c.id, before: before.persistence.find(p => p.componentId === c.id), after: after.persistence.find(p => p.componentId === c.id), message: `${c.name}: 원본 데이터 보존 · 별도 이관 필요` });
    }
  }
  for (const c of before.components) if (!after.components.some(x => x.id === c.id)) result.push({ kind: 'removed', id: c.id, before: c, after: null, message: `${c.name} 모델 등록 해제 · 영구 데이터와 외부 원본 보존` });
  for (const connection of after.connections) {
    const prior = before.connections.find(x => x.id === connection.id);
    if (!prior) result.push({ kind: 'connection', id: connection.id, before: null, after: connection, message: `${connection.id} 연결 추가` });
    else if (['sourceEndpointId', 'targetEndpointId', 'networkId', 'protocol', 'transport'].some(key => prior[key as keyof typeof prior] !== connection[key as keyof typeof connection])) result.push({ kind: 'connection', id: connection.id, before: prior, after: connection, message: `${connection.id} 연결 대상·프로토콜·네트워크 변경` });
  }
  for (const route of before.connections) if (!after.connections.some(x => x.id === route.id)) result.push({ kind: 'connection', id: route.id, before: route, after: null, message: `${route.id} 연결 제거` });
  for (const binding of after.bindings) {
    const prior = before.bindings.find(x => x.serviceId === binding.serviceId);
    if (prior?.instanceId !== binding.instanceId) {
      result.push({ kind: 'binding', id: binding.serviceId, before: prior, after: binding, message: `${binding.serviceId}: ${prior?.instanceId} → ${binding.instanceId}` });
      result.push({ kind: 'migration-required', id: binding.logicalResourceId, before: prior?.instanceId, after: binding.instanceId, message: 'Binding 변경은 데이터 변환·이관이 아닙니다. 원본 DB를 보존합니다.' });
    }
  }
  for (const m of before.management) if (!after.management.some(x => x.id === m.id)) result.push({ kind: 'management', id: m.id, before: m, after: null, message: `${m.targetId} 관리 해제 · 원본 보존` });
  for (const m of after.management) if (!before.management.some(x => x.id === m.id)) result.push({ kind: 'management', id: m.id, before: null, after: m, message: `${m.targetId} ${m.type} 관리 추가` });
  return result;
}

export function validateConfiguration(value: unknown): Configuration {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('configuration 객체가 필요합니다.');
  const v = value as Configuration;
  if (!['tiered', 'single-host'].includes(v.topology) || typeof v.hybrid !== 'boolean') throw new Error('지원되지 않는 topology 또는 hybrid 값입니다.');
  if (typeof v.externalObjectStorage !== 'boolean' || typeof v.externalWebRuntime !== 'boolean') throw new Error('외부 Storage/Runtime 선택은 boolean이어야 합니다.');
  if (v.hostTelemetry !== undefined && typeof v.hostTelemetry !== 'boolean') throw new Error('hostTelemetry는 boolean이어야 합니다.');
  for (const key of Object.keys(v)) if (!Object.hasOwn(DEFAULT_CONFIGURATION, key)) throw new Error(`알 수 없는 설정: ${key}`);
  if (!v.bindings || Array.isArray(v.bindings) || Object.keys(v.bindings).some(k => !['svc-a', 'svc-b'].includes(k)) || ['svc-a', 'svc-b'].some(k => typeof v.bindings[k] !== 'string')) throw new Error('지원되지 않는 DB Binding입니다.');
  if (!v.hybrid && Object.values(v.bindings).includes('external-postgres')) throw new Error('외부 DB Binding에는 Hybrid가 필요합니다.');
  if (!v.hybrid && (v.externalObjectStorage || v.externalWebRuntime)) throw new Error('외부 Storage/Runtime에는 Hybrid가 필요합니다.');
  for (const key of ['managementDisabled', 'disabledConnections', 'detachedMemberships'] as const) if (!Array.isArray(v[key]) || v[key].some(x => typeof x !== 'string' || x.length > 180)) throw new Error(`${key}: 문자열 배열이 필요합니다.`);
  if (!Array.isArray(v.plugins) || !Array.isArray(v.additions) || v.plugins.length > 50 || v.additions.length > 100) throw new Error('plugins/additions 배열과 크기를 확인하세요.');
  let base = { ...cloneConfiguration(), topology: v.topology, hybrid: v.hybrid, hostTelemetry: v.hostTelemetry ?? false, externalObjectStorage: v.externalObjectStorage, externalWebRuntime: v.externalWebRuntime };
  for (const p of v.plugins) base = registerPlugin(base, p);
  for (const a of v.additions) base = addResource(base, a);
  const model = resolveConfiguration(base);
  if (Object.values(v.bindings).some(id => !bindingOptions(model).some(option => option.id === id))) throw new Error('등록된 업무용 DB 자원 또는 외부 reference를 선택하세요. 전용 CP/Keycloak DB는 재사용하지 않습니다.');
  if (!v.placements || typeof v.placements !== 'object' || Array.isArray(v.placements) || Object.entries(v.placements).some(([id, host]) => !model.components.some(c => c.id === id && c.runtime !== 'external' && c.role !== 'host-collector') || !model.hosts.some(h => h.id === host))) throw new Error('placements의 자원·호스트를 확인하세요.');
  for (const [id, host] of Object.entries(v.placements)) {
    const component = model.components.find(c => c.id === id)!;
    if (['infra-server', 'swarm-manager'].includes(id) || component.role === 'companion') {
      if (host !== model.groups.find(g => g.id === 'ops')!.hostIds[0]) throw new Error(`${id}: ops 머신에 배치해야 합니다.`);
    }
  }
  const dataOrigins = v.dataOrigins ?? {};
  if (typeof dataOrigins !== 'object' || Array.isArray(dataOrigins) || !dataOrigins || Object.entries(dataOrigins).some(([id, host]) => !model.persistence.some(p => p.componentId === id) || !['machine-a', 'machine-b', 'machine-c'].includes(host))) throw new Error('dataOrigins의 자원·원본 호스트를 확인하세요.');
  return { ...base, dataOrigins: { ...dataOrigins }, bindings: structuredClone(v.bindings), managementDisabled: [...v.managementDisabled], disabledConnections: [...v.disabledConnections], detachedMemberships: [...v.detachedMemberships], placements: { ...v.placements } };
}

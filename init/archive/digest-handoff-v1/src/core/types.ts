export type Topology = 'single-host' | 'tiered';
export type View = 'hosts' | 'networks' | 'requests';
export type Runtime = 'host-service' | 'swarm-service' | 'external';
export type Purpose = 'application-request' | 'database' | 'management' | 'xds' | 'control' | 'telemetry' | 'replay' | 'backup';
export type ManagementType = 'embedded' | 'companion' | 'external-link' | 'none';
export type JsonSchema = {
  type: string; title?: string; description?: string; enum?: string[]; required?: string[];
  properties?: Record<string, JsonSchema>; additionalProperties?: boolean; minLength?: number;
  minimum?: number; default?: string | number | boolean; items?: JsonSchema;
};
export interface PluginDescriptor {
  id: string; version: string; pluginApiVersion: string; name: string; engine: string;
  protocols: string[]; features: string[]; implementationStatus: 'simulation-only' | 'descriptor-only';
  license: string; capabilities: Record<'provision' | 'reference' | 'management' | 'backup' | 'restore', boolean>;
  configSchema: JsonSchema;
  management: { type: ManagementType; adapter: string; name: string; sharing: 'per-resource' | 'multi-target'; networkId: string; dpId: string; uiApi: boolean; websocket: 'unverified' | 'unsupported' };
}
export interface Addition { id: string; pluginId: string; config: Record<string, unknown> }
export interface Configuration {
  topology: Topology; hybrid: boolean; bindings: Record<string, string>;
  externalObjectStorage: boolean; externalWebRuntime: boolean;
  hostTelemetry: boolean; dataOrigins: Record<string, string>;
  managementDisabled: string[]; additions: Addition[]; plugins: PluginDescriptor[];
  placements: Record<string, string>; disabledConnections: string[]; detachedMemberships: string[];
}
export interface Host { id: string; name: string; roles: string[]; swarmRole: 'manager' | 'worker'; availability: 'active'; bootstrapAccess: string[] }
export interface Component {
  id: string; name: string; description: string; role: string; runtime: Runtime;
  group: string; zone: string; hostId: string | null; networkIds: string[];
  replicas: number; stateful: boolean; engine?: string; pluginId?: string;
  implementationStatus: string; supportStatus: string; requirementRefs: string[]; diagramRefs: string[];
  modules?: string[]; internalStorage?: string; storageMode?: string; logicalResourceId?: string;
  providerId?: string; lifecycle?: 'managed' | 'reference' | 'conceptual';
  definitionStatus?: 'specified' | 'example' | 'assumption'; assumptionRefs?: string[];
}
export interface Endpoint {
  id: string; componentId: string; purpose: Purpose; protocol: string; port: number | null;
  kind: 'listener' | 'outbound' | 'api' | 'internal' | 'external'; address: string; verification: string;
}
export interface Connection {
  id: string; sourceEndpointId: string; targetEndpointId: string; purpose: Purpose;
  protocol: string; networkId: string | null; transport: string;
  preconditions: string[]; assumptionRefs: string[]; requirementRefs: string[]; diagramRefs: string[];
}
export interface Route { id: string; title: string; connectionIds: string[]; requirementRefs: string[]; diagramRefs: string[] }
export interface Management {
  id: string; targetId: string; type: ManagementType; adapterId: string; appId: string | null;
  routeId: string; path: string; status: string; sharing: string; uiApi: boolean; websocket: string;
  requirementRefs: string[];
}
export interface Model {
  metadata: { schemaVersion: string; modelVersion: string; sources: string[]; verificationScope: string; simulationOnly: true; jobContract: Record<string, unknown>; retainedDataHosts?: Host[] };
  configuration: Configuration; hosts: Host[]; groups: { id: string; hostIds: string[] }[];
  networks: { id: string; name: string; type: 'overlay'; memberIds: string[]; description: string }[];
  components: Component[]; endpoints: Endpoint[]; connections: Connection[];
  dependencies: { sourceId: string; targetId: string; type: string }[];
  persistence: { id: string; componentId: string; hostId: string; path: string; mode: string; migrationCondition: string; desiredHostId?: string; migrationStatus?: string }[];
  providers: PluginDescriptor[]; management: Management[]; routes: Route[];
  bindings: { serviceId: string; logicalResourceId: string; providerId: string; instanceId: string; protocol: string; compatible: boolean; supported: boolean; lifecycle: 'managed' | 'reference' }[];
  scenarios: Scenario[]; requirementRefs: { id: string; elementIds: string[] }[];
}
export interface Scenario {
  id: string; version: string; title: string; shortTitle: string; learningGoal: string;
  modelVersionRange: string; routeIds: string[]; resourceIds: string[]; preconditions: string[];
  assumptions: string[]; verificationScope: string; parametersSchema: JsonSchema;
  defaultParameters: Record<string, unknown>; commands: string[]; expectedAssertions: string[];
  failureCases: string[]; requirementRefs: string[]; diagramRefs: string[];
}
export interface SimEvent {
  schemaVersion: string; id: string; scenarioId: string; sequence: number; virtualTimeMs: number;
  kind: string; correlationId: string; sourceEndpointId: string | null; targetEndpointId: string | null;
  connectionId: string | null; resourceIds: string[]; purpose: Purpose; result: 'simulated-success' | 'failed' | 'unsupported';
  messageKey: string; messageArgs: Record<string, unknown>; title: string; message: string;
  requirementRefs: string[]; assumptionRefs: string[]; simulationOnly: true;
  direction: 'forward' | 'response' | 'none'; patch: Record<string, unknown>; error?: { code: string; precondition: string; resourceIds: string[]; nextAction: string };
}
export interface DiffEntry { kind: 'added' | 'removed' | 'moved' | 'connection' | 'binding' | 'management' | 'migration-required'; id: string; before: unknown; after: unknown; message: string }
export interface SimulationState {
  step: number; activeResourceIds: string[]; activeConnectionId: string | null; currentEvent: SimEvent | null;
  simulatedStatus: string; controlAvailable: boolean; requestAvailable: boolean;
  migration: string; backupExport: string; backupUpload: string; restoreVerification: string;
  completedEventIds: string[]; facts: Record<string, unknown>;
}
export interface Snapshot {
  schemaVersion: string; modelVersion: string; scenarioVersion: string; configuration: Configuration;
  scenarioId: string; parameters: Record<string, unknown>; step: number; selectedId: string; view: View;
  expandedZones: string[]; events: SimEvent[]; state: SimulationState; diff: DiffEntry[];
  assumptions: string[]; limitations: unknown[];
}

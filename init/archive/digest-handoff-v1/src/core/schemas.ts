const refString = { type: 'string', minLength: 1 };
const strings = { type: 'array', items: { type: 'string' } };
const record = (required: string[], properties: Record<string, unknown>) => ({ type: 'object', required, properties, additionalProperties: true });
export const architectureSchema = {
  $schema: 'http://json-schema.org/draft-07/schema#', $id: 'architecture.schema.json', title: 'Kraken Architecture Model 1.0',
  type: 'object', additionalProperties: false,
  required: ['metadata', 'configuration', 'hosts', 'groups', 'networks', 'components', 'endpoints', 'connections', 'dependencies', 'persistence', 'providers', 'management', 'routes', 'bindings', 'scenarios', 'requirementRefs'],
  properties: {
    metadata: record(['schemaVersion', 'modelVersion', 'simulationOnly', 'sources', 'verificationScope'], { schemaVersion: { const: '1.0' }, modelVersion: refString, simulationOnly: { const: true }, sources: strings, verificationScope: refString }),
    configuration: record(['topology', 'hybrid', 'bindings', 'externalObjectStorage', 'externalWebRuntime', 'additions', 'plugins', 'placements', 'managementDisabled', 'disabledConnections', 'detachedMemberships'], { topology: { enum: ['single-host', 'tiered'] }, hybrid: { type: 'boolean' }, hostTelemetry: { type: 'boolean' }, dataOrigins: { type: 'object', additionalProperties: { type: 'string' } }, externalObjectStorage: { type: 'boolean' }, externalWebRuntime: { type: 'boolean' }, bindings: { type: 'object', additionalProperties: { type: 'string' } }, additions: { type: 'array', items: { type: 'object' } }, plugins: { type: 'array', items: { type: 'object' } }, placements: { type: 'object' }, managementDisabled: strings, disabledConnections: strings, detachedMemberships: strings }),
    hosts: { type: 'array', minItems: 1, items: record(['id', 'name', 'roles', 'swarmRole', 'availability'], { id: refString, name: refString, roles: strings, swarmRole: { enum: ['manager', 'worker'] }, availability: { const: 'active' } }) },
    groups: { type: 'array', items: record(['id', 'hostIds'], { id: refString, hostIds: strings }) },
    networks: { type: 'array', items: record(['id', 'name', 'type', 'memberIds', 'description'], { id: refString, name: refString, type: { const: 'overlay' }, memberIds: strings, description: refString }) },
    components: { type: 'array', items: record(['id', 'name', 'runtime', 'role', 'group', 'zone', 'hostId', 'networkIds', 'replicas', 'stateful', 'description', 'implementationStatus', 'supportStatus', 'requirementRefs', 'diagramRefs'], {
      id: refString, name: refString, runtime: { enum: ['host-service', 'swarm-service', 'external'] }, role: refString, group: refString, zone: refString, hostId: { type: ['string', 'null'] }, networkIds: strings, replicas: { const: 1 }, stateful: { type: 'boolean' }, description: refString, implementationStatus: refString, supportStatus: refString, definitionStatus: { enum: ['specified', 'example', 'assumption'] }, assumptionRefs: strings, requirementRefs: strings, diagramRefs: strings,
    }) },
    endpoints: { type: 'array', items: record(['id', 'componentId', 'purpose', 'protocol', 'port', 'kind', 'address', 'verification'], { id: refString, componentId: refString, purpose: refString, protocol: refString, port: { type: ['integer', 'null'], minimum: 1, maximum: 65535 }, kind: { enum: ['listener', 'outbound', 'api', 'internal', 'external'] }, address: refString, verification: refString }) },
    connections: { type: 'array', items: record(['id', 'sourceEndpointId', 'targetEndpointId', 'purpose', 'protocol', 'networkId', 'transport', 'preconditions', 'assumptionRefs', 'requirementRefs', 'diagramRefs'], { id: refString, sourceEndpointId: refString, targetEndpointId: refString, purpose: refString, protocol: refString, networkId: { type: ['string', 'null'] }, transport: refString, preconditions: strings, assumptionRefs: strings, requirementRefs: strings, diagramRefs: strings }) },
    dependencies: { type: 'array', items: record(['sourceId', 'targetId', 'type'], { sourceId: refString, targetId: refString, type: refString }) },
    persistence: { type: 'array', items: record(['id', 'componentId', 'hostId', 'path', 'mode', 'migrationCondition'], { id: refString, componentId: refString, hostId: refString, path: refString, mode: refString, migrationCondition: refString }) },
    providers: { type: 'array', items: { type: 'object', required: ['id', 'version', 'engine', 'protocols', 'capabilities', 'configSchema', 'management', 'implementationStatus'] } },
    management: { type: 'array', items: record(['id', 'targetId', 'type', 'adapterId', 'appId', 'routeId', 'path', 'status', 'sharing', 'uiApi', 'websocket'], { id: refString, targetId: refString, type: { enum: ['embedded', 'companion', 'external-link', 'none'] }, adapterId: refString, appId: { type: ['string', 'null'] }, routeId: refString, path: refString, status: refString, sharing: refString, uiApi: { type: 'boolean' }, websocket: refString }) },
    routes: { type: 'array', items: record(['id', 'title', 'connectionIds', 'requirementRefs', 'diagramRefs'], { id: refString, title: refString, connectionIds: strings, requirementRefs: strings, diagramRefs: strings }) },
    bindings: { type: 'array', items: record(['serviceId', 'logicalResourceId', 'providerId', 'instanceId', 'protocol', 'compatible', 'lifecycle'], { serviceId: refString, logicalResourceId: refString, providerId: refString, instanceId: refString, protocol: refString, compatible: { type: 'boolean' }, lifecycle: { enum: ['managed', 'reference'] } }) },
    scenarios: { type: 'array', items: { type: 'object', required: ['id', 'version', 'learningGoal', 'preconditions', 'commands'] } },
    requirementRefs: { type: 'array', items: record(['id', 'elementIds'], { id: refString, elementIds: strings }) },
  },
};
export const scenarioSchema = {
  $schema: 'http://json-schema.org/draft-07/schema#', $id: 'scenario.schema.json', title: 'Kraken Scenario 1.0',
  type: 'object', additionalProperties: false,
  required: ['id', 'version', 'title', 'shortTitle', 'learningGoal', 'modelVersionRange', 'routeIds', 'resourceIds', 'preconditions', 'assumptions', 'verificationScope', 'parametersSchema', 'defaultParameters', 'commands', 'expectedAssertions', 'failureCases', 'requirementRefs', 'diagramRefs'],
  properties: { id: { type: 'string', pattern: '^S-0[1-8]$' }, version: refString, title: refString, shortTitle: refString, learningGoal: refString, modelVersionRange: refString, routeIds: strings, resourceIds: strings, preconditions: strings, assumptions: strings, verificationScope: refString, parametersSchema: { type: 'object', required: ['type', 'properties'] }, defaultParameters: { type: 'object' }, commands: strings, expectedAssertions: strings, failureCases: strings, requirementRefs: strings, diagramRefs: strings },
};
export const eventSchema = {
  $schema: 'http://json-schema.org/draft-07/schema#', $id: 'event.schema.json', title: 'Kraken Simulation Event 1.0',
  type: 'object', additionalProperties: false,
  required: ['schemaVersion', 'id', 'scenarioId', 'sequence', 'virtualTimeMs', 'kind', 'correlationId', 'sourceEndpointId', 'targetEndpointId', 'connectionId', 'resourceIds', 'purpose', 'result', 'messageKey', 'messageArgs', 'title', 'message', 'requirementRefs', 'assumptionRefs', 'simulationOnly', 'direction', 'patch'],
  properties: { schemaVersion: { const: '1.0' }, id: refString, scenarioId: refString, sequence: { type: 'integer', minimum: 1 }, virtualTimeMs: { type: 'integer', minimum: 0 }, kind: refString, correlationId: refString,
    sourceEndpointId: { type: ['string', 'null'] }, targetEndpointId: { type: ['string', 'null'] }, connectionId: { type: ['string', 'null'] }, resourceIds: strings,
    purpose: { enum: ['application-request', 'database', 'management', 'xds', 'control', 'telemetry', 'replay', 'backup'] }, result: { enum: ['simulated-success', 'failed', 'unsupported'] }, messageKey: refString, messageArgs: { type: 'object' }, title: refString, message: refString, requirementRefs: strings, assumptionRefs: strings, simulationOnly: { const: true }, direction: { enum: ['forward', 'response', 'none'] }, patch: { type: 'object' }, error: record(['code', 'precondition', 'resourceIds', 'nextAction'], { code: refString, precondition: refString, resourceIds: strings, nextAction: refString }) },
};

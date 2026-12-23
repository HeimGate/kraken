import { mkdir, writeFile, cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolveConfiguration, DEFAULT_CONFIGURATION, MODEL_VERSION } from '../src/core/model.ts';
import { SCENARIOS, LIMITATIONS, ACME_PLUGIN } from '../src/core/catalog.ts';
import { architectureSchema, scenarioSchema, eventSchema } from '../src/core/schemas.ts';
import { runScenario } from '../src/core/simulation.ts';
import { createSnapshot } from '../src/core/export.ts';
import { generateDocumentPages } from './render-documents.mjs';

const root = fileURLToPath(new URL('../public/agent/', import.meta.url));
const save = async (path, value) => { const file = `${root}${path}`; await mkdir(file.slice(0, file.lastIndexOf('/')), { recursive: true }); await writeFile(file, JSON.stringify(value, null, 2) + '\n'); };
await save('architecture.json', resolveConfiguration());
await save('schemas/architecture.schema.json', architectureSchema);
await save('schemas/scenario.schema.json', scenarioSchema);
await save('schemas/event.schema.json', eventSchema);
await save('limitations.json', LIMITATIONS);
await save('plugin-example.json', ACME_PLUGIN);
await save('scenarios/index.json', SCENARIOS.map(s => ({ id: s.id, title: s.title, version: s.version, url: `/agent/scenarios/${s.id}.json`, eventsUrl: `/agent/scenarios/${s.id}.events.json` })));
for (const scenario of SCENARIOS) {
  await save(`scenarios/${scenario.id}.json`, scenario);
  await save(`scenarios/${scenario.id}.events.json`, runScenario(DEFAULT_CONFIGURATION, scenario.id));
}
await save('snapshot-example.json', createSnapshot({ configuration: DEFAULT_CONFIGURATION, scenarioId: 'S-02', parameters: {}, step: 5, selectedId: 'svc-a-dp', view: 'hosts', expandedZones: ['edge', 'svc-a'] }));
await save('manifest.json', { schemaVersion: '1.0', modelVersion: MODEL_VERSION, simulationOnly: true,
  description: 'Architecture Explorer의 정적 데이터 계약. 실제 Infra Server /v1 API가 아닙니다.',
  architecture: '/agent/architecture.json', schemas: { architecture: '/agent/schemas/architecture.schema.json', scenario: '/agent/schemas/scenario.schema.json', event: '/agent/schemas/event.schema.json' },
  scenarioIndex: '/agent/scenarios/index.json', limitations: '/agent/limitations.json', pluginExample: '/agent/plugin-example.json', snapshotExample: '/agent/snapshot-example.json', sourceDiagrams: '/docs/DIAGRAMS.md', developerGuide: '/docs/DEVELOPMENT.md', acceptanceReport: '/docs/REQUIREMENTS_STATUS.md', diagramCrosscheck: '/docs/ARCHITECTURE_CROSSCHECK.md', dependencies: '/docs/DEPENDENCIES.md', documentationIndex: '/docs/index.html', architectureAudit: '/docs/ARCHITECTURE_AUDIT.html' });
for (const file of ['PRODUCT_SPEC.md', 'DIAGRAMS.md', 'EXPLORER_WEBSITE_SPEC.md', 'EXPLORER_DATA_CONTRACT.md', 'EXPLORER_ACCEPTANCE.md']) await cp(new URL(`../../handoff/docs/${file}`, import.meta.url), new URL(`../public/docs/${file}`, import.meta.url));
await cp(new URL('../../handoff/diagrams', import.meta.url), new URL('../public/diagrams', import.meta.url), { recursive: true });
for (const name of ['DEVELOPMENT.md', 'ARCHITECTURE_CROSSCHECK.md', 'ARCHITECTURE_AUDIT.md', 'DEPENDENCIES.md']) await cp(new URL(`../docs/${name}`, import.meta.url), new URL(`../public/docs/${name}`, import.meta.url));
await cp(new URL('../REQUIREMENTS_STATUS.md', import.meta.url), new URL('../public/docs/REQUIREMENTS_STATUS.md', import.meta.url));
const documentCount = await generateDocumentPages(fileURLToPath(new URL('../public/', import.meta.url)));
console.log(`Generated model ${MODEL_VERSION}, ${SCENARIOS.length} scenarios, JSON Schemas and ${documentCount} readable documents.`);

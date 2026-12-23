import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { documentMiddleware } from '../scripts/document-server.mjs';
import { documentHref, renderMarkdown } from '../scripts/render-documents.mjs';

test('W-05/17/20: document renderer keeps Korean text, tables and requirement/diagram anchors', () => {
  const result = renderMarkdown('# 제품 요구사항\n\n## D-08. Kuma 관리 요청\n\n- R-41: 영역별 공유 DP를 유지한다.\n\n| 영역 | 역할 |\n| --- | --- |\n| .mgmt | 관리 접속 |\n\n```mermaid\nflowchart LR\nA[관리자] --> B[공유 DP]\n```');
  assert.match(result.html, /제품 요구사항/);
  assert.match(result.html, /id="D-08"/);
  assert.match(result.html, /id="R-41"/);
  assert.match(result.html, /<table>/);
  assert.match(result.html, /관리 접속/);
  assert.match(result.html, /Mermaid 원본/);
  assert(!result.html.includes('\ufffd'));
});

test('document renderer preserves external URLs and renders raw HTML as text', () => {
  assert.equal(documentHref('../diagrams/08-kuma-cp-dp.mmd'), '../diagrams/08-kuma-cp-dp.html');
  assert.equal(documentHref('PRODUCT_SPEC.md#R-41'), 'PRODUCT_SPEC.html#R-41');
  assert.equal(documentHref('https://example.invalid/README.md'), 'https://example.invalid/README.md');
  assert.equal(documentHref('javascript:alert(1)'), null);
  const { html } = renderMarkdown('# 설명\n\n<script>alert("원문")</script>\n\n[본문](javascript:alert(1))');
  assert(!html.includes('<script>'));
  assert(!html.includes('href="javascript:'));
  assert.match(html, /&lt;script&gt;/);
});

test('W-17: document HTTP responses preserve UTF-8 source bytes and negotiate browser HTML separately', async () => {
  const directory = fileURLToPath(new URL('../public/', import.meta.url));
  const middleware = documentMiddleware(directory);
  const server = createServer((request, response) => middleware(request, response, () => { response.statusCode = 404; response.end(); }));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const raw = await fetch(`${base}/docs/PRODUCT_SPEC.md`);
    assert.match(raw.headers.get('content-type'), /^text\/markdown; charset=utf-8$/i);
    assert.deepEqual(Buffer.from(await raw.arrayBuffer()), await readFile(new URL('../public/docs/PRODUCT_SPEC.md', import.meta.url)));
    const navigation = await fetch(`${base}/docs/PRODUCT_SPEC.md`, { headers: { Accept: 'text/html' }, redirect: 'manual' });
    assert.equal(navigation.status, 302); assert.equal(navigation.headers.get('location'), '/docs/PRODUCT_SPEC.html');
    const download = await fetch(`${base}/docs/PRODUCT_SPEC.md?raw=1`, { headers: { Accept: 'text/html' }, redirect: 'manual' });
    assert.equal(download.status, 200); assert.match(await download.text(), /제품 요구사항/);
    const diagram = await fetch(`${base}/diagrams/08-kuma-cp-dp.mmd`);
    assert.match(diagram.headers.get('content-type'), /charset=utf-8/); assert.match(await diagram.text(), /하나의 서버/);
    const absent = await fetch(`${base}/docs/MISSING.md`); assert.equal(absent.status, 404);
  } finally { await new Promise(resolve => server.close(resolve)); }
});

test('W-17: generated product document includes UTF-8 metadata and original requirement text', async () => {
  const html = await readFile(new URL('../public/docs/PRODUCT_SPEC.html', import.meta.url), 'utf8');
  assert.match(html, /<html lang="ko">/); assert.match(html, /<meta charset="UTF-8"/);
  assert.match(html, /개인 홈 인프라의 설치·설정·운영/); assert.match(html, /id="R-41"/);
  assert.match(html, /PRODUCT_SPEC.md\?raw=1/); assert(!html.includes('\ufffd'));
  const index = await readFile(new URL('../public/docs/index.html', import.meta.url), 'utf8');
  assert.match(index, /PRODUCT_SPEC.html/); assert.match(index, /DIAGRAMS.html/);
});

import { copyFile, readFile, readdir, writeFile } from 'node:fs/promises';
import { join, basename } from 'node:path';
import { Marked, Renderer } from 'marked';

export const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);

export function documentHref(value) {
  try {
    const resolved = new URL(value, 'https://kraken.invalid/docs/');
    if (!['http:', 'https:', 'mailto:'].includes(resolved.protocol)) return null;
    if (/^(?:https?:|mailto:|\/\/)/i.test(value)) return value;
    return value.replace(/\.m?md(?=[?#]|$)/i, '.html');
  } catch { return null; }
}

export function renderMarkdown(source) {
  const headings = [];
  const usedIds = new Set();
  const uniqueId = base => {
    let id = base; let index = 2;
    while (usedIds.has(id)) id = `${base}-${index++}`;
    usedIds.add(id); return id;
  };
  const renderer = new Marked({
    gfm: true,
    renderer: {
      html({ text }) { return escapeHtml(text); },
      heading(token) {
        const plain = token.text.replace(/[*_`]/g, '');
        const diagramId = plain.match(/^D-\d{2}\b/)?.[0];
        const id = uniqueId(diagramId ?? `section-${headings.length + 1}`);
        headings.push({ id, depth: token.depth, text: plain });
        return `<h${token.depth} id="${id}">${this.parser.parseInline(token.tokens)}</h${token.depth}>\n`;
      },
      listitem(token) {
        const html = Renderer.prototype.listitem.call(this, token);
        const requirementId = token.text.match(/^(R-\d{2})\s*:/)?.[1];
        return requirementId ? html.replace('<li>', `<li id="${uniqueId(requirementId)}">`) : html;
      },
      code(token) {
        const html = Renderer.prototype.code.call(this, token);
        return token.lang === 'mermaid' ? `<figure class="diagram-source"><figcaption>Mermaid 원본</figcaption>${html}</figure>` : html;
      },
      table(token) { return `<div class="document-table" tabindex="0" role="region" aria-label="문서 표">${Renderer.prototype.table.call(this, token)}</div>`; },
      link(token) {
        const href = documentHref(token.href);
        const label = this.parser.parseInline(token.tokens);
        if (!href) return label;
        return `<a href="${escapeHtml(href)}"${/^https?:/i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`;
      },
      image(token) {
        const href = documentHref(token.href);
        return href ? `<a href="${escapeHtml(href)}">그림: ${escapeHtml(token.text)}</a>` : escapeHtml(token.text);
      },
    },
  });
  return { html: renderer.parse(source), headings };
}

function pageTemplate({ title, body, headings = [], sourcePath = null }) {
  const toc = headings.filter(h => h.depth === 2 || h.depth === 3).map(h => `<a class="toc-depth-${h.depth}" href="#${escapeHtml(h.id)}">${escapeHtml(h.text)}</a>`).join('\n');
  return `<!doctype html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="theme-color" content="#f5f8fc" />
  <title>${escapeHtml(title)} · Kraken 문서</title>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <link rel="stylesheet" href="/docs/document.css" />
</head>
<body>
  <a class="skip-link" href="#document-content">본문으로 건너뛰기</a>
  <header class="document-header">
    <a class="document-brand" href="/">kraken <span>문서</span></a>
    <nav aria-label="문서 이동">
      <a href="/">탐색기로 돌아가기</a>
      <a href="/docs/index.html">문서 목록</a>
      ${sourcePath ? `<a class="download-source" href="${escapeHtml(sourcePath)}?raw=1" download="${escapeHtml(basename(sourcePath))}">원문 내려받기</a>` : ''}
    </nav>
  </header>
  <main class="document-layout${toc ? '' : ' without-toc'}">
    ${toc ? `<aside class="document-toc"><strong>이 문서의 내용</strong><nav aria-label="문서 목차">${toc}</nav></aside>` : ''}
    <article id="document-content">
      <div class="document-location"><a href="/docs/index.html">문서</a>${sourcePath ? ` / ${escapeHtml(basename(sourcePath))}` : ''}</div>
      ${toc ? `<details class="mobile-toc"><summary>목차 보기</summary><nav aria-label="모바일 문서 목차">${toc}</nav></details>` : ''}
      <div class="document-prose">${body}</div>
    </article>
  </main>
  <footer class="document-footer">Kraken Architecture Explorer · 문서와 모델 기반 설명</footer>
</body>
</html>\n`;
}

export async function generateDocumentPages(publicDirectory) {
  const docsDirectory = join(publicDirectory, 'docs');
  const entries = [];
  for (const filename of (await readdir(docsDirectory)).filter(name => /^[A-Za-z0-9_-]+\.md$/.test(name)).sort()) {
    const source = await readFile(join(docsDirectory, filename), 'utf8');
    const result = renderMarkdown(source);
    const title = result.headings.find(h => h.depth === 1)?.text ?? filename;
    const output = filename.replace(/\.md$/, '.html');
    await writeFile(join(docsDirectory, output), pageTemplate({ title, body: result.html, headings: result.headings, sourcePath: `/docs/${filename}` }), 'utf8');
    entries.push({ title, filename, output });
  }
  const diagramDirectory = join(publicDirectory, 'diagrams');
  for (const filename of (await readdir(diagramDirectory)).filter(name => /^[A-Za-z0-9_-]+\.mmd$/.test(name)).sort()) {
    const source = await readFile(join(diagramDirectory, filename), 'utf8');
    const title = filename.replace(/\.mmd$/, '');
    const body = `<h1>${escapeHtml(title)}</h1><p>Mermaid 다이어그램 원본입니다. <a href="/docs/DIAGRAMS.html">다이어그램 설명</a>과 함께 읽으세요.</p><figure class="diagram-source"><figcaption>Mermaid 원본</figcaption><pre><code>${escapeHtml(source)}</code></pre></figure>`;
    await writeFile(join(diagramDirectory, filename.replace(/\.mmd$/, '.html')), pageTemplate({ title, body, sourcePath: `/diagrams/${filename}` }), 'utf8');
  }
  const cards = entries.map(entry => `<a class="document-card" href="${escapeHtml(entry.output)}"><strong>${escapeHtml(entry.title)}</strong><span>${escapeHtml(entry.filename)}</span><span class="document-card-action">문서 읽기</span></a>`).join('\n');
  await writeFile(join(docsDirectory, 'index.html'), pageTemplate({ title: '문서 목록', body: `<h1>구조와 동작을 읽는 문서</h1><p>제품 요구사항, 아키텍처 다이어그램, 개발 안내와 검수 결과를 확인하세요.</p><div class="document-cards">${cards}</div>` }), 'utf8');
  await copyFile(new URL('../src/document-reader.css', import.meta.url), join(docsDirectory, 'document.css'));
  return entries.length;
}

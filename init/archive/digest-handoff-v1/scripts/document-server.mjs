import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

export function documentMiddleware(directory) {
  return async (request, response, next) => {
    if (!['GET', 'HEAD'].includes(request.method)) return next();
    const url = new URL(request.url ?? '/', 'http://localhost');
    let pathname;
    try { pathname = decodeURIComponent(url.pathname); } catch { return next(); }
    if (!/^\/(?:docs\/[A-Za-z0-9_-]+\.md|diagrams\/[A-Za-z0-9_-]+\.mmd)$/.test(pathname)) return next();
    try {
      const source = await readFile(join(directory, pathname.slice(1)));
      response.setHeader('Vary', 'Accept');
      response.setHeader('Cache-Control', 'no-cache');
      if ((request.headers.accept ?? '').includes('text/html') && !url.searchParams.has('raw')) {
        response.statusCode = 302;
        response.setHeader('Location', `${pathname.replace(/\.m?md$/, '.html')}${url.search}`);
        return response.end();
      }
      response.setHeader('Content-Type', `${pathname.endsWith('.mmd') ? 'text/plain' : 'text/markdown'}; charset=utf-8`);
      response.setHeader('Content-Length', source.length);
      return response.end(request.method === 'HEAD' ? undefined : source);
    } catch (error) {
      response.statusCode = error.code === 'ENOENT' ? 404 : 500;
      response.setHeader('Content-Type', 'text/plain; charset=utf-8');
      return response.end(request.method === 'HEAD' ? undefined : '문서를 불러올 수 없습니다.');
    }
  };
}

export function utf8DocumentsPlugin() {
  return {
    name: 'kraken-utf8-documents',
    configureServer(server) {
      server.middlewares.use(documentMiddleware(server.config.publicDir));
    },
    configurePreviewServer(server) {
      server.middlewares.use(documentMiddleware(resolve(server.config.root, server.config.build.outDir)));
    },
  };
}

import { createServer } from 'node:http';
import { mkdirSync, readFileSync, realpathSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SkillSwapStore } from './store.mjs';
import { AppError, categories, ListingSearch, SkillSwapService } from './service.mjs';
import { TimedListingSearch } from './timed-listing-search.mjs';

const assets = new Map(Object.entries({
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/dashboard-sessions.js': ['dashboard-sessions.js', 'text/javascript; charset=utf-8'],
  '/SkillSwapController.js': ['SkillSwapController.js', 'text/javascript; charset=utf-8'],
  '/SkillSwapView.js': ['SkillSwapView.js', 'text/javascript; charset=utf-8'],
  '/styles.css': ['styles.css', 'text/css; charset=utf-8'],
}).map(([path, [filename, type]]) => [path, {
  body: readFileSync(new URL(`./public/${filename}`, import.meta.url)), type,
}]));

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

async function readForm(req) {
  if (req.headers['content-type']?.split(';', 1)[0] !== 'application/json') {
    throw new AppError(415, 'Send the form as JSON.');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 16_384) throw new AppError(413, 'The form is too large.');
    chunks.push(chunk);
  }
  try {
    const form = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (form && typeof form === 'object' && !Array.isArray(form)) return form;
  } catch { /* Give invalid JSON and non-object bodies the same form error. */ }
  throw new AppError(400, 'The form is invalid.');
}

export function createSkillSwapServer({ filename = ':memory:', now = Date.now, onSearchTimed } = {}) {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true });
  const store = new SkillSwapStore(filename);
  const service = new SkillSwapService(store, now);
  const listingSearch = new ListingSearch(store);
  const search = onSearchTimed ? new TimedListingSearch(listingSearch, onSearchTimed) : listingSearch;

  async function handleRequest(req, res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
    try {
      const url = new URL(req.url, `http://${req.headers.host}`);
      const path = url.pathname;
      if (req.method === 'GET' && assets.has(path)) {
        const asset = assets.get(path);
        res.writeHead(200, { 'Content-Type': asset.type, 'Cache-Control': 'no-cache' });
        return res.end(asset.body);
      }
      if (req.method === 'GET' && path === '/favicon.ico') return res.writeHead(204).end();
      if (!path.startsWith('/api/')) throw new AppError(404, 'Page not found.');
      if (req.headers.origin && req.headers.origin !== url.origin) throw new AppError(403, 'Origin not allowed.');
      if (req.method === 'GET' && path === '/api/demo') {
        return json(res, 200, { students: store.students(), categories });
      }

      // For a local classroom demo. The selected identity is not an authenticated account.
      const actorId = Number(req.headers['x-demo-student']);
      service.student(actorId);
      if (req.method === 'GET' && path === '/api/listings') {
        return json(res, 200, search.search(url.searchParams.get('q'), url.searchParams.get('category')));
      }
      if (req.method === 'GET' && path === '/api/dashboard') return json(res, 200, service.dashboard(actorId));
      if (req.method === 'PUT' && path === '/api/profile') {
        return json(res, 200, service.updateProfile(actorId, await readForm(req)));
      }
      if (req.method === 'POST' && path === '/api/listings') {
        return json(res, 201, service.saveListing(actorId, await readForm(req)));
      }
      const listing = /^\/api\/listings\/(\d+)(\/archive)?$/.exec(path);
      if (listing && req.method === 'PUT' && !listing[2]) {
        return json(res, 200, service.saveListing(actorId, await readForm(req), Number(listing[1])));
      }
      if (listing?.[2] && req.method === 'POST') return json(res, 200, service.archiveListing(actorId, Number(listing[1])));
      if (req.method === 'POST' && path === '/api/requests') {
        return json(res, 201, service.requestSession(actorId, await readForm(req)));
      }
      const action = /^\/api\/requests\/(\d+)\/(accept|decline|cancel|complete)$/.exec(path);
      if (action && req.method === 'POST') {
        return json(res, 200, service.actOnRequest(actorId, Number(action[1]), action[2]));
      }
      throw new AppError(404, 'Action not found.');
    } catch (error) {
      if (error instanceof AppError) return json(res, error.status, { error: error.message });
      if (error.errcode === 5) return json(res, 503, { error: 'The database is busy. Please try again.' });
      console.error(error);
      return json(res, 500, { error: 'Something went wrong. Please try again.' });
    }
  }
  const server = createServer(handleRequest);
  server.on('close', () => store.close());
  return server;
}

const isMain = import.meta.main ?? (process.argv[1] &&
  realpathSync.native(process.argv[1]) === realpathSync.native(fileURLToPath(import.meta.url)));
if (isMain) {
  const filename = process.env.SKILLSWAP_DB || fileURLToPath(new URL('./data/skillswap.db', import.meta.url));
  const port = Number(process.env.PORT || 3000);
  const onSearchTimed = process.env.SKILLSWAP_TIMING === '0' ? undefined
    : milliseconds => console.info(`Listing search: ${milliseconds.toFixed(2)} ms`);
  const server = createSkillSwapServer({ filename, onSearchTimed });
  server.once('error', error => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${port} is already in use. If this is another SkillSwap server, open http://127.0.0.1:${port}. Otherwise set $env:PORT = '3001' and try again.`);
      process.exitCode = 1;
    } else throw error;
  });
  server.listen(port, '127.0.0.1', () => console.log(`SkillSwap: http://127.0.0.1:${server.address().port}`));
}

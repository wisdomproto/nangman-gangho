// Local, dependency-free server for the standalone game and its skill viewer.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const port = Number(process.argv[2] || process.env.PORT || 8879);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.webmanifest': 'application/manifest+json',
  '.mp3': 'audio/mpeg',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8'
};
const routes = new Map();
for (const url of ['/', '/murim', '/murim/', '/murim/index.html']) {
  routes.set(url, 'index.html');
}
for (const url of ['/murim/inspection/masters/', '/murim/inspection/masters/index.html']) {
  routes.set(url, 'inspection/masters/index.html');
}
for (const url of ['/murim/inspection/duels/', '/murim/inspection/duels/index.html']) {
  routes.set(url, 'inspection/duels/index.html');
}
for (const name of fs.readdirSync(__dirname)) {
  if (/^[\w-]+\.(js|css|mp3|ttf)$/.test(name) || name === 'OFL.txt' || name === 'game.webmanifest') {
    routes.set('/murim/' + name, name);
  }
}

http.createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, {Allow: 'GET, HEAD'}).end();
    return;
  }
  const url = request.url.split('?')[0];
  // Newly generated WebP sheets can appear while the local server is running.
  const file = /^\/murim\/art\/[\w-]+\.webp$/.test(url) ? url.slice('/murim/'.length) : routes.get(url);
  if (!file) return response.writeHead(404).end();
  const full = path.join(__dirname, file);
  fs.stat(full, (error, info) => {
    if (error || !info.isFile()) return response.writeHead(404).end();
    // Revalidate unversioned local files without resending unchanged sheets.
    const etag = 'W/"' + info.size.toString(16) + '-' + Math.trunc(info.mtimeMs * 1000).toString(16) + '"';
    const cache = {'Cache-Control': 'no-cache', 'ETag': etag};
    const tags = request.headers['if-none-match']?.split(/,\s*/);
    if (tags?.includes(etag) || tags?.includes('*')) return response.writeHead(304, cache).end();
    response.writeHead(200, {
      ...cache,
      'Content-Type': types[path.extname(file)],
      'Content-Length': info.size
    });
    if (request.method === 'HEAD') return response.end();
    const stream = fs.createReadStream(full);
    stream.on('error', () => response.destroy());
    stream.pipe(response);
  });
}).listen(port, '127.0.0.1', () => {
  console.log('낭만강호  http://127.0.0.1:' + port + '/murim/?portrait=1');
});

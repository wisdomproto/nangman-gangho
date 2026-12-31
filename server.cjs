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
  '.mp4': 'video/mp4',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8'
};
const routes = new Map([['/murim/media/cloud-stable.mp4','media/cloud-stable.mp4']]);
for (const url of ['/', '/murim', '/murim/', '/murim/index.html']) {
  routes.set(url, 'index.html');
}
for (const name of ['masters','duels','foes']) {
  const page = 'inspection/' + name + '/';
  for (const url of [page,page+'index.html']) routes.set('/murim/'+url,page+'index.html');
}
for (const name of fs.readdirSync(__dirname)) {
  if (/^[\w-]+\.ttf$/.test(name) || name === 'OFL.txt' || name === 'game.webmanifest') {
    routes.set('/murim/' + name, name);
  }
}

const inbox=path.join(require('node:os').homedir(),'.nangman-gangho','feedback');
const localInbox={
  async put(key,body){
    await fs.promises.mkdir(inbox,{recursive:true});
    const file=path.join(inbox,path.basename(key));
    try{await fs.promises.writeFile(file,body,{flag:'wx'});return true}
    catch(error){if(error.code==='EEXIST')return null;throw error}
  }
};
http.createServer(async (request, response) => {
  if(request.url.split('?')[0]==='/murim/api/feedback'){
    try{
      const worker=(await import('./tools/pages-worker.mjs')).default;
      const req=new Request('http://'+request.headers.host+request.url,{
        method:request.method,headers:request.headers,
        ...(request.method==='POST'?{body:request,duplex:'half'}:{})
      });
      const result=await worker.fetch(req,{GAME_ART:localInbox});
      return response.writeHead(result.status,Object.fromEntries(result.headers)).end();
    }catch{return response.writeHead(500).end()}
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, {Allow: 'GET, HEAD'}).end();
    return;
  }
  const url = request.url.split('?')[0];
  // New scripts, stylesheets, sound banks and WebP sheets can appear while the local server is running.
  const file = /^\/murim\/(?:art\/[\w-]+\.webp|[\w-]+\.(?:js|css|mp3))$/.test(url) ? url.slice('/murim/'.length) : routes.get(url);
  if (!file) return response.writeHead(404).end();
  const full = path.join(__dirname, file);
  fs.stat(full, (error, info) => {
    if (error || !info.isFile()) return response.writeHead(404).end();
    // Revalidate unversioned local files without resending unchanged sheets.
    const etag = 'W/"' + info.size.toString(16) + '-' + Math.trunc(info.mtimeMs * 1000).toString(16) + '"';
    const cache = {'Cache-Control': 'no-cache', 'ETag': etag};
    const tags = request.headers['if-none-match']?.split(/,\s*/);
    if (tags?.includes(etag) || tags?.includes('*')) return response.writeHead(304, cache).end();
    if(file.endsWith('.mp4')){
      cache['Accept-Ranges']='bytes';
      const range=/^bytes=(\d+)-(\d*)$/.exec(request.headers.range||'');
      if(range){
        const start=Number(range[1]),end=range[2]?Math.min(+range[2],info.size-1):info.size-1;
        if(start>end)return response.writeHead(416,{'Content-Range':'bytes */'+info.size}).end();
        response.writeHead(206,{...cache,'Content-Type':'video/mp4','Content-Length':end-start+1,
          'Content-Range':'bytes '+start+'-'+end+'/'+info.size});
        if(request.method==='HEAD')return response.end();
        fs.createReadStream(full,{start,end}).on('error',()=>response.destroy()).pipe(response);
        return;
      }
    }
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

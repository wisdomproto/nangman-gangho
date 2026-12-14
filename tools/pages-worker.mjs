// The build supplies the current manifest (art) and public verification keys (artKeys).
const objectKey = hash => 'sha256/' + hash + '.webp';
const reply = (status, headers={}) => new Response(null, {status, headers:{'Cache-Control':'no-store', ...headers}});

async function authorized(request, hash) {
  const time = request.headers.get('X-Art-Time');
  const raw = request.headers.get('X-Art-Signature');
  if (!/^\d{10}$/.test(time) || Math.abs(Date.now()/1000 - Number(time)) > 300 ||
      !/^[A-Za-z0-9+/]{86}==$/.test(raw)) return false;
  const signature = Uint8Array.from(atob(raw), c => c.charCodeAt(0));
  const message = new TextEncoder().encode('nangman-gangho/art-v1\n' + time + '\n' + hash);
  for (const jwk of artKeys) {
    const key = await crypto.subtle.importKey('jwk', jwk, {name:'ECDSA',namedCurve:'P-256'}, false, ['verify']);
    if (await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'}, key, signature, message)) return true;
  }
  return false;
}

// No arbitrary paths, reads, deletions or overwrites. Activation happens on Pages deploy.
async function stage(request, bucket, hash) {
  const key = objectKey(hash);
  if (request.method === 'HEAD') {
    const file = await bucket.head(key);
    if (!file) return reply(404);
    return reply(200, {'X-Art-Bytes':String(file.size), 'X-Art-SHA256':file.customMetadata?.sha256 || ''});
  }
  if (request.method !== 'PUT') return reply(405, {Allow:'HEAD, PUT'});
  if (!await authorized(request, hash)) return reply(403);
  if (request.headers.get('Content-Type') !== 'image/webp') return reply(415);
  const size = Number(request.headers.get('Content-Length'));
  if (!Number.isInteger(size) || size < 20 || size > 16*1024*1024) return reply(413);
  const body = await request.arrayBuffer();
  const header = String.fromCharCode(...new Uint8Array(body, 0, Math.min(16, body.byteLength)));
  if (body.byteLength !== size || header.slice(0,4) !== 'RIFF' ||
      new DataView(body).getUint32(4, true) + 8 !== size ||
      !/^WEBPVP8[ LX]$/.test(header.slice(8))) return reply(415);
  const digest = await crypto.subtle.digest('SHA-256', body);
  const hex = Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2,'0')).join('');
  if (hex !== hash) return reply(422);
  const file = await bucket.put(key, body, {
    onlyIf:new Headers({'If-None-Match':'*'}), sha256:digest,
    httpMetadata:{contentType:'image/webp'}, customMetadata:{sha256:hash}
  });
  return reply(file ? 201 : 204);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const prefix = '/murim/art/';
    if (!url.pathname.startsWith(prefix)) return env.ASSETS.fetch(request);
    const name = url.pathname.slice(prefix.length);
    const hash = /^_objects\/([0-9a-f]{64})\.webp$/.exec(name)?.[1];
    if (hash) return stage(request, env.GAME_ART, hash);
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, {status:405, headers:{Allow:'GET, HEAD'}});
    }
    if (!Object.hasOwn(art, name)) return new Response(null, {status:404});
    const item = art[name];
    const key = item.versioned ? objectKey(item.sha256) : name;
    const head = request.method === 'HEAD';
    const file = head ? await env.GAME_ART.head(key) : await env.GAME_ART.get(key);
    if (!file) return new Response(null, {status:404});
    const versioned = url.searchParams.get('v') === item.sha256.slice(0,12);
    const headers = new Headers({
      'Content-Type':'image/webp',
      'X-Content-Type-Options':'nosniff',
      'ETag':file.httpEtag,
      'Cache-Control':versioned ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate',
    });
    if (request.headers.get('If-None-Match') === file.httpEtag) {
      if (!head) await file.body.cancel();
      return new Response(null, {status:304, headers});
    }
    headers.set('Content-Length', String(file.size));
    return new Response(head ? null : file.body, {headers});
  }
};

// tools/build.mjs prepends the WebP allowlist (artVersions) to this module.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const prefix = '/murim/art/';
    if (!url.pathname.startsWith(prefix)) return env.ASSETS.fetch(request);
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, {status:405, headers:{Allow:'GET, HEAD'}});
    }
    const name = url.pathname.slice(prefix.length);
    const key = /^([\w-]+)\.webp$/.exec(name)?.[1];
    if (!key || !Object.hasOwn(artVersions, key)) return new Response(null, {status:404});
    const head = request.method === 'HEAD';
    const file = head ? await env.GAME_ART.head(name) : await env.GAME_ART.get(name);
    if (!file) return new Response(null, {status:404});
    const versioned = url.searchParams.get('v') === artVersions[key];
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

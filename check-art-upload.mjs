import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {changedObjects, digest, parseManifest, scan, site} from './tools/art-files.mjs';
import {syncObjects} from './tools/art-upload.mjs';

const original = Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA','base64');
const newer = Buffer.from('UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==','base64');
const detail = data => ({bytes:data.length, sha256:digest(data)});
const old = {'hero.webp':detail(original), 'backdrop.webp':detail(original)};
async function temp(t) {
  const dir = await mkdtemp(join(tmpdir(), 'ng-art-'));
  t.after(()=>rm(dir, {recursive:true, force:true}));
  return pathToFileURL(dir + '/');
}

test('WebP inventory keeps absent and unchanged assets, skips stale checkouts and detects reversions', async t=>{
  const dir = await temp(t);
  const file = new URL('hero.webp', dir);
  await writeFile(file, original);
  const local = {};
  assert.deepEqual(await scan(dir, old, local), old);
  await writeFile(file, newer);
  const after = await scan(dir, old, local);
  assert.deepEqual(changedObjects(old, after), [['hero.webp',{...detail(newer),versioned:true}]]);
  assert.deepEqual(changedObjects(after, await scan(dir, after, local)), []);
  assert.deepEqual(await scan(dir, old, {...local}), old);
  await writeFile(file, original);
  assert.equal(changedObjects(after, await scan(dir, after, local)).length, 1);
  await writeFile(new URL('bad.webp', dir), 'not WebP');
  await assert.rejects(scan(dir, old), /Invalid/);
  assert.throws(()=>parseManifest(JSON.stringify({'../test.webp':detail(original)})));
});

test('signed uploads, retry, activation, access checks and missing objects', async t=>{
  const dir = await temp(t);
  await writeFile(new URL('hero.webp',dir), newer);
  await writeFile(new URL('copy.webp',dir), newer);
  const after = await scan(dir, old);
  const delta = changedObjects(old, after);
  assert.equal(delta.length, 2);
  const pair = generateKeyPairSync('ec', {namedCurve:'prime256v1'});
  const publicKey = pair.publicKey.export({format:'jwk'});
  const code = await readFile(new URL('./tools/pages-worker.mjs',import.meta.url),'utf8');
  async function workerFor(art) {
    const src = 'const art = ' + JSON.stringify(art) + ', artKeys = ' + JSON.stringify([publicKey]) + ';\n' + code;
    return (await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'))).default;
  }
  let worker = await workerFor(old);
  const objects = new Map([['hero.webp',{body:original,size:original.length,httpEtag:'"original"'}]]);
  const bucket = {
    head:key=>objects.get(key), get:key=>objects.get(key),
    put(key,body,options) {
      assert.equal(options.onlyIf.get('If-None-Match'), '*');
      assert.equal(Buffer.from(options.sha256).toString('hex'), digest(Buffer.from(body)));
      if (objects.has(key)) return null;
      const file = {body, size:body.byteLength, customMetadata:options.customMetadata, httpEtag:'"new"'};
      objects.set(key,file);
      return file;
    }
  };
  let signed, puts = 0;
  const send = (url,init={})=>{
    const headers = new Headers(init.headers);
    if (init.body) headers.set('Content-Length', String(init.body.length));
    if (init.method === 'PUT') { puts++; signed = {url,init}; }
    return worker.fetch(new Request(url,{...init,headers}), {GAME_ART:bucket});
  };
  const options = {dir, send, getKey:()=>pair.privateKey};
  const check = {send, checkOnly:true};
  await assert.rejects(syncObjects(delta, check), /Missing R2/);
  assert.deepEqual(await syncObjects(delta, options), {uploaded:1,reused:0});
  assert.deepEqual(await syncObjects(delta, options), {uploaded:0,reused:1});
  await syncObjects(delta, check);
  assert.equal(puts, 1);
  const url = site + '/murim/art/hero.webp?v=' + digest(newer).slice(0,12);
  assert.deepEqual(Buffer.from(await (await send(url)).arrayBuffer()), original);
  worker = await workerFor(after);
  const active = await send(url);
  assert.match(active.headers.get('cache-control'), /immutable/);
  assert.deepEqual(Buffer.from(await active.arrayBuffer()), newer);
  assert.equal((await send(site + '/murim/art/unlisted.webp')).status, 404);
  const {url:uploadUrl,init} = signed;
  assert.equal((await send(uploadUrl)).status, 405);
  assert.equal((await send(uploadUrl,{method:'DELETE'})).status, 405);
  assert.equal((await send(uploadUrl,{method:'PUT'})).status, 403);
  assert.equal((await send(uploadUrl.replace(digest(newer),digest(original)), init)).status, 403);
  assert.equal((await send(uploadUrl,{...init,body:original})).status, 422);
  assert.equal((await send(uploadUrl,init)).status, 204);
  assert.equal(objects.size, 2);
});

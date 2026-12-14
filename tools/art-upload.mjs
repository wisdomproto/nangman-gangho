import {createPublicKey, generateKeyPairSync, sign} from 'node:crypto';
import {lstat, mkdir, readFile, writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {artDir, matches, site} from './art-files.mjs';

const keyDir = join(process.env.LOCALAPPDATA || join(homedir(), '.config'), 'NangmanGangho');
const privatePath = join(keyDir, 'art-upload-v1.pem');
const publicPath = new URL('art-keys.json', import.meta.url);
const localKey = () => readFile(privatePath, 'utf8');

// Only the public half is included in the repository and the Pages worker.
export async function registerKey() {
  await mkdir(keyDir, {recursive:true, mode:0o700});
  const pem = await localKey().catch(async error => {
    if (error.code !== 'ENOENT') throw error;
    const {privateKey} = generateKeyPairSync('ec', {namedCurve:'prime256v1'});
    const key = privateKey.export({type:'pkcs8', format:'pem'});
    await writeFile(privatePath, key, {flag:'wx', mode:0o600});
    return key;
  });
  const publicKey = createPublicKey(pem).export({format:'jwk'});
  const keys = JSON.parse(await readFile(publicPath, 'utf8'));
  if (!keys.some(k=>k.x === publicKey.x && k.y === publicKey.y)) {
    await writeFile(publicPath, JSON.stringify([...keys, publicKey], null, 2) + '\n');
    console.log('Deploy tools/art-keys.json on main once before pushing new artwork from this machine.');
  }
}

// Also used by CI in check-only mode. It never reads the private key or local files.
export async function syncObjects(entries, {checkOnly=false, dir=artDir, send=fetch, getKey=localKey}={}) {
  const queue = [...new Map(entries.map(entry=>[entry[1].sha256, entry])).values()];
  let uploaded = 0, reused = 0;
  async function next() {
    while (queue.length) {
      const [name, file] = queue.shift();
      const url = site + '/murim/art/_objects/' + file.sha256 + '.webp';
      const request = init => send(url, {redirect:'error', signal:AbortSignal.timeout(60000), ...init});
      async function exists() {
        const res = await request({method:'HEAD'});
        if (res.status === 404) return false;
        if (res.status !== 200) throw new Error('R2 check ' + name + ' HTTP ' + res.status);
        if (res.headers.get('X-Art-SHA256') !== file.sha256 ||
            Number(res.headers.get('X-Art-Bytes')) !== file.bytes) {
          throw new Error('R2 integrity check failed for ' + name);
        }
        return true;
      }
      if (await exists()) { reused++; continue; }
      if (checkOnly) throw new Error('Missing R2 image: ' + name + '. Run node tools/art-push.mjs repair on the artwork PC.');
      const path = new URL(name, dir);
      if (!(await lstat(path)).isFile()) throw new Error('Not a regular WebP: ' + name);
      const body = await readFile(path);
      if (!matches(body, file)) throw new Error(name + ' has changed since commit. Commit the new artwork first.');
      const time = String(Math.floor(Date.now()/1000));
      const message = Buffer.from('nangman-gangho/art-v1\n' + time + '\n' + file.sha256);
      const signature = sign('sha256', message, {key:await getKey(), dsaEncoding:'ieee-p1363'});
      const res = await request({method:'PUT', body, headers:{
        'Content-Type':'image/webp', 'X-Art-Time':time, 'X-Art-Signature':signature.toString('base64')
      }});
      if (![201,204].includes(res.status)) throw new Error('R2 upload ' + name + ' HTTP ' + res.status +
        (res.status === 403 ? '. Check the deployed public key and system clock.' : ''));
      if (!await exists()) throw new Error('R2 did not confirm ' + name);
      if (res.status === 201) uploaded++;
      else reused++;
      console.log('R2 verified:', name, file.sha256.slice(0,12));
    }
  }
  await Promise.all(Array.from({length:3}, next));
  return {uploaded, reused};
}

import {createHash} from 'node:crypto';
import {readFile, readdir, rename, rm, writeFile} from 'node:fs/promises';

const dir = new URL('../art/', import.meta.url);
const manifest = new URL('manifest.json', dir);
const pattern = /^[\w-]+\.webp$/;
const digest = data => createHash('sha256').update(data).digest('hex');
const matches = (data, file) => data.length === file.bytes && digest(data) === file.sha256;

async function build() {
  const files = {};
  for (const name of (await readdir(dir)).filter(name => pattern.test(name)).sort()) {
    const data = await readFile(new URL(name, dir));
    if (data.toString('ascii', 8, 12) !== 'WEBP') throw new Error('Invalid WebP: ' + name);
    files[name] = {bytes: data.length, sha256: digest(data)};
  }
  if (!Object.keys(files).length) throw new Error('No local WebP images found.');
  await writeFile(manifest, JSON.stringify(files, null, 2) + '\n');
  console.log('Manifest updated:', Object.keys(files).length);
}

async function sync() {
  const files = Object.entries(JSON.parse(await readFile(manifest, 'utf8')));
  const base = (process.env.ASSET_BASE_URL || 'https://nangman-gangho.pages.dev/murim/art').replace(/\/+$/, '');
  const queue = [];
  for (const [name, file] of files) {
    if (!pattern.test(name)) throw new Error('Invalid asset name');
    const data = await readFile(new URL(name, dir)).catch(error => {
      if (error.code !== 'ENOENT') throw error;
    });
    if (!data || !matches(data, file)) queue.push([name, file]);
  }
  if (queue.length && !base?.startsWith('https://')) {
    throw new Error(queue.length + ' images need syncing. Set ASSET_BASE_URL to the HTTPS folder containing the WebP files.');
  }
  async function worker() {
    while (queue.length) {
      const [name, file] = queue.shift();
      const res = await fetch(base + '/' + name + '?v=' + file.sha256.slice(0,12), {signal: AbortSignal.timeout(60000)});
      if (!res.ok) throw new Error(name + ' HTTP ' + res.status);
      const data = Buffer.from(await res.arrayBuffer());
      if (!matches(data, file)) throw new Error('Checksum mismatch: ' + name);
      const tmp = new URL(name + '.' + process.pid + '.part', dir);
      try {
        await writeFile(tmp, data);
        await rename(tmp, new URL(name, dir));
      } finally {
        await rm(tmp, {force:true});
      }
    }
  }
  await Promise.all(Array.from({length: 4}, worker));
  console.log('Verified:', files.length, 'WebP images.');
}
if (process.argv.includes('--manifest')) await build();
else await sync();

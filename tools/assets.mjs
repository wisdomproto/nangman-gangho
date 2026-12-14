import {readFile, rename, rm, writeFile} from 'node:fs/promises';
import {artDir as dir, manifest, matches, parseManifest, updateManifest, digest, baseline, remember, site} from './art-files.mjs';

async function sync() {
  const art = parseManifest(await readFile(manifest, 'utf8'));
  const files = Object.entries(art);
  const previous = await baseline();
  const base = (process.env.ASSET_BASE_URL || site + '/murim/art').replace(/\/+$/, '');
  const queue = [];
  for (const [name, file] of files) {
    const data = await readFile(new URL(name, dir)).catch(error => {
      if (error.code !== 'ENOENT') throw error;
    });
    if (data && matches(data, file)) continue;
    if (data && previous[name] !== digest(data) && !process.argv.includes('--restore')) {
      throw new Error('Local edit preserved: ' + name + '. Commit it first or pass --restore to discard local edits.');
    }
    queue.push([name, file]);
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
  await remember(Object.fromEntries(files.map(([name,item])=>[name,item.sha256])));
  console.log('Verified:', files.length, 'WebP images.');
}
if (process.argv.includes('--manifest')) await updateManifest();
else await sync();

import {createHash} from 'node:crypto';
import {readFile, readdir, writeFile} from 'node:fs/promises';

export const artDir = new URL('../art/', import.meta.url);
export const manifest = new URL('manifest.json', artDir);
export const site = 'https://nangman-gangho.pages.dev';
export const digest = data => createHash('sha256').update(data).digest('hex');
export const matches = (data, file) => data.length === file.bytes && digest(data) === file.sha256;
const namePattern = /^[\w-]+\.webp$/;
const maxBytes = 16 * 1024 * 1024;

export function parseManifest(source) {
  const art = JSON.parse(source);
  if (!art || !Object.keys(art).length || Array.isArray(art)) throw new Error('Empty WebP manifest');
  for (const [name, item] of Object.entries(art)) {
    if (!namePattern.test(name) || !Number.isSafeInteger(item.bytes) || item.bytes < 20 ||
        item.bytes > maxBytes || !/^[0-9a-f]{64}$/.test(item.sha256) ||
        (item.versioned !== undefined && item.versioned !== true)) {
      throw new Error('Invalid WebP manifest entry: ' + name);
    }
  }
  return art;
}

export function changedObjects(before, after) {
  return Object.entries(after).filter(([name, item]) =>
    item.versioned && (!before[name]?.versioned || item.sha256 !== before[name].sha256));
}

// Missing files are common in code-only clones. Never infer deletion from absence.
export async function scan(dir, existing, baseline={}) {
  const files = {...existing};
  const entries = await readdir(dir, {withFileTypes:true});
  for (const entry of entries) {
    const name = entry.name;
    if (!/\.webp$/i.test(name)) continue;
    if (!entry.isFile() || !namePattern.test(name)) throw new Error('Invalid WebP path: ' + name);
    const data = await readFile(new URL(name, dir));
    if (data.length < 20 || data.length > maxBytes || data.toString('ascii',0,4) !== 'RIFF' ||
        data.readUInt32LE(4) + 8 !== data.length || data.toString('ascii',8,12) !== 'WEBP' ||
        !['VP8 ', 'VP8L', 'VP8X'].includes(data.toString('ascii',12,16))) {
      throw new Error('Invalid or oversized WebP: ' + name);
    }
    const sha256 = digest(data);
    if (existing[name]?.sha256 === sha256) {
      baseline[name] = sha256;
      continue;
    }
    if (baseline[name] === sha256) {
      // A checkout changed the manifest, while the ignored WebP is still the old copy.
      console.warn('Old local copy skipped: ' + name + ' (run node tools/assets.mjs)');
      continue;
    }
    files[name] = {bytes:data.length, sha256, versioned:true};
    baseline[name] = sha256;
  }
  return Object.fromEntries(Object.keys(files).sort().map(name=>[name,files[name]]));
}

const state = new URL('.local-hashes.json', artDir);
export async function baseline() {
  try { return JSON.parse(await readFile(state, 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return {}; throw e; }
}
export async function remember(hashes) {
  await writeFile(state, JSON.stringify(hashes) + '\n');
}
export async function updateManifest() {
  const before = parseManifest(await readFile(manifest, 'utf8'));
  const previous = await baseline();
  const after = await scan(artDir, before, previous);
  const changes = changedObjects(before, after);
  if (changes.length) {
    await writeFile(manifest, JSON.stringify(after, null, 2) + '\n');
    console.log('Updated WebP manifest:', changes.map(([name])=>name).join(', '));
  }
  await remember(previous);
  return changes.length;
}

import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {changedObjects, manifest, matches, parseManifest, site} from './art-files.mjs';

const art = parseManifest(await readFile(manifest, 'utf8'));
const revision = process.env.GITHUB_SHA;
const previous = process.env.BEFORE_SHA;
let before = {};
if (/^[0-9a-f]{40}$/.test(previous)) {
  try {
    before = parseManifest(execFileSync('git', ['show',previous + ':art/manifest.json'], {stdio:['ignore','pipe','ignore']}));
  } catch {
    // Several commits in one push may put the previous revision beyond the shallow checkout.
    console.log('Checking all versioned artwork.');
  }
}
const names = new Set(['title.webp','scene.webp','young.webp', ...changedObjects(before, art).map(([name])=>name)]);
async function load(path) {
  const response = await fetch(site + path, {signal:AbortSignal.timeout(15000)});
  if (!response.ok) throw new Error(path + ' HTTP ' + response.status);
  return response;
}

// The Pages production alias may take a few seconds to serve the new build.
for (let attempt=1; ; attempt++) {
  try {
    const html = await (await load('/')).text();
    if (!html.includes('/murim/main.js') || (revision && !html.includes('name="revision" content="' + revision + '"'))) {
      throw new Error('The production URL is not serving the expected build yet.');
    }
    const queue = [...names];
    async function checkImage() {
      while (queue.length) {
        const name = queue.shift();
        const res = await load('/murim/art/' + name + '?v=' + art[name].sha256.slice(0,12));
        if (!matches(Buffer.from(await res.arrayBuffer()), art[name])) throw new Error('Check R2 artwork: ' + name);
      }
    }
    await Promise.all(Array.from({length:4}, checkImage));
    console.log('Verified the game and', names.size, 'images at', site);
    break;
  } catch (error) {
    if (attempt >= 12) throw error;
    console.log(error.message);
    await delay(5000);
  }
}

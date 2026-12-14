import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';

const site = 'https://nangman-gangho.pages.dev';
const art = JSON.parse(await readFile(new URL('../art/manifest.json', import.meta.url), 'utf8'));
const revision = process.env.GITHUB_SHA;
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
    for (const name of ['title.webp', 'scene.webp', 'young.webp']) {
      const {sha256} = art[name];
      const res = await load('/murim/art/' + name + '?v=' + sha256.slice(0,12));
      const digest = createHash('sha256').update(new Uint8Array(await res.arrayBuffer())).digest('hex');
      if (digest !== sha256) throw new Error('Check R2 artwork: ' + name);
    }
    console.log('Verified the game, title, background and hero at', site);
    break;
  } catch (error) {
    if (attempt >= 12) throw error;
    console.log(error.message);
    await delay(5000);
  }
}

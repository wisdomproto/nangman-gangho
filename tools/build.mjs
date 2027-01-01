// Build a static deployment from game files only. Art lives in a dedicated R2 bucket.
import {copyFile, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {parseManifest, manifest} from './art-files.mjs';

const root = new URL('../', import.meta.url);
const dist = new URL('dist/', root);
const revision = process.env.GITHUB_SHA;
const art = parseManifest(await readFile(manifest, 'utf8'));
const artKeys = JSON.parse(await readFile(new URL('art-keys.json', import.meta.url), 'utf8'));
for (const key of artKeys) {
  if (key.kty !== 'EC' || key.crv !== 'P-256' || 'd' in key ||
      ![key.x,key.y].every(x => /^[A-Za-z0-9_-]{43}$/.test(x))) {
    throw new Error('Expected a public P-256 key in tools/art-keys.json');
  }
}
const base = '/murim/art/';

const js = new Set();
const queue = ['main.js', 'practice.js', 'foe-preview.js', 'hd-worker.js', 'training-worker.js', 'boss-worker.js'];
const files = new Map();
// Follow static imports instead of publishing development scripts beside the game.
while (queue.length) {
  const name = queue.shift();
  if (js.has(name)) continue;
  js.add(name);
  const source = await readFile(new URL(name, root), 'utf8');
  for (const dep of source.matchAll(/\b(?:from|import)\s*['"]\.\/([\w-]+\.js)['"]/g)) queue.push(dep[1]);
  files.set(name, source);
}
const previews=['masters','duels','foes'].map(name=>'inspection/'+name+'/');
for (const name of ['index.html',...previews.map(path=>path+'index.html'),'game.webmanifest','style.css','menus.css','activity.css','challenge.css','journey.css','interface.css']) {
  files.set(name, await readFile(new URL(name, root), 'utf8'));
}
const versions = Object.fromEntries(Object.entries(art).map(([name,x])=>[name.slice(0,-5), x.sha256.slice(0,12)]));
const artPath = /\/murim\/art\/([\w-]+)\.webp(?:\?v=[\w-]+)?/g;
// Do not carry over old files or locally copied art into a direct upload.
await rm(dist, {force:true, recursive:true});
for (const page of previews) await mkdir(new URL('murim/'+page,dist), {recursive:true});
for (const [name,text] of files) {
  let out = text.replace(artPath, (_, key) => {
    if (!Object.hasOwn(versions, key)) throw new Error('Unknown image: ' + key);
    return base + key + '.webp?v=' + versions[key];
  });
  if (name === 'actors.js') {
    const src = "'/murim/art/'+key+'.webp'";
    if (!out.includes(src)) throw new Error('Check the image loader in actors.js');
    out = 'const artVersions=' + JSON.stringify(versions) + ';\n' +
      out.replace(src, "'/murim/art/'+key+'.webp?v='+artVersions[key]");
  }
  if (name === 'index.html') {
    if (/^[a-f0-9]{40}$/.test(revision)) {
      out = out.replace('</head>', '  <meta name="revision" content="' + revision + '">\n</head>');
    }
    await writeFile(new URL(name, dist), out);
  }
  await writeFile(new URL('murim/' + name, dist), out);
}
await mkdir(new URL('murim/media/',dist),{recursive:true});
const ambience=Array.from({length:10},(_,i)=>'air-'+i+'.mp3');
const reversals=Array.from({length:10},(_,i)=>'turn-'+(i+1)+'.mp3');
for (const name of ['media/cloud-stable.mp4','Jua-Regular.ttf','OFL.txt','Brush.ttf','OFL-EastSeaDokdo.txt','Seal.ttf','OFL-Iansui.txt',
  'skills.mp3','combat-cues.mp3','gift.mp3','bamboo.mp3','summit.mp3','fury.mp3','pass.mp3','trance.mp3','riding.mp3','rise.mp3','debut.mp3',...ambience,...reversals]) {
  await copyFile(new URL(name, root), new URL('murim/' + name, dist));
}
const worker = await readFile(new URL('pages-worker.mjs', import.meta.url), 'utf8');
const config = 'const art = ' + JSON.stringify(art) + ', artKeys = ' + JSON.stringify(artKeys) + ';\n';
await writeFile(new URL('_worker.js', dist), config + worker);
await writeFile(new URL('_routes.json', dist), JSON.stringify({version:1, include:[base + '*','/murim/api/feedback'], exclude:[]}));
console.log('Built', js.size, 'game modules with', Object.keys(versions).length, 'R2 images.');

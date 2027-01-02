import {readFile} from 'node:fs/promises';

// Pages uses a single _worker.js. Keep its validator identical to the browser's.
export async function workerSource(art,artKeys){
  const source=await readFile(new URL('./pages-worker.mjs',import.meta.url),'utf8');
  const schema=await readFile(new URL('../error-protocol.js',import.meta.url),'utf8');
  const marker="import {validReport} from '../error-protocol.js';";
  if(!source.includes(marker))throw new Error('Missing error report schema import');
  const config='const art = '+JSON.stringify(art)+', artKeys = '+JSON.stringify(artKeys)+';\n';
  return config+source.replace(marker,()=>schema.replace(/^export /gm,''));
}

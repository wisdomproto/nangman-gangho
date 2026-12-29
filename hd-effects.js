import {atlas,loadArt,artUrl} from './actors.js';

const packs={
  0:['sweep','frost'],1:['ink0','ink1','ink2','ink3'],3:['sunwheel','sunflare'],4:['dragonwave'],
  19:['glint','palm'],21:['petals'],26:['glint'],28:['glint','curve'],32:['sleet','glint'],
  34:['jade','glint'],36:['sleet','glint'],39:['jade'],40:['jade','curve','sweep'],46:['curve','shock'],
  48:['glint'],50:['glint','wildfire','crater','vent','slag'],
  5:['tide'],6:['shock'],
  12:['arc'],13:['leaves','jade'],15:['petals'],17:['gold','fire'],
  29:['gold'],31:['drain'],37:['fire','gold','blaze'],
  41:['palm','gold','sweep'],42:['blitz','bolt','sleet'],
  43:['ridge','frost','icebreak'],44:['wildfire','glint','crater'],45:['lotus','petals','fire'],
  47:['fault','jade','gold'],49:['fire','gold'],
  51:['azure','claw','shatter','glint'],52:['dash','spark'],
  53:['bolt','nova','dash'],54:['dance','cross']
};
const encounters={
  endless:['curve','sunflare','sunwheel','blaze','sweep','cross','vent','spark'],
  journey:['glint','bolt','icebreak','crater'],
  bounty:['glint','bolt','icebreak','crater'],
  xp:['sleet','icebreak','plum','petals','curve','pinion'],
  mine:['sleet','blitz','wildfire','glint'],
  exam1:['crane','sleet','icebreak','silk'],
  exam2:['wyrm','tiger','wildfire','meteor'],
  exam3:['raven','blitz','bolt']
};
let equipped=[],preview,scene;
const requested=new Map();
export function sheetColumns(name,count){
  if(name==='arc')return 5;
  if(name==='tide')return 4;
  return count%6===0?6:4;
}
const counts={crane:6,raven:6,wyrm:6,tiger:6,curve:6,sunflare:16,tide:12,drain:12,arc:18,leaves:18,petals:18,blaze:20,lotus:12,ridge:36,dance:16};
let worker,serial=0,disabled=false;
const jobs=new Map(),layouts=new WeakMap();
function stopWorker(){
  worker?.terminate();
  worker=null;
  disabled=true;
  for(const finish of jobs.values())finish(null);
  jobs.clear();
}
function prepare(name,key){
  if(disabled||typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined'||
     typeof createImageBitmap==='undefined'||!globalThis.AbortSignal?.timeout)return;
  if(!worker){
    worker=new Worker(new URL('./hd-worker.js',import.meta.url));
    worker.onerror=worker.onmessageerror=stopWorker;
    worker.onmessage=({data:{id,image,cells}})=>{
      if(cells)layouts.set(image,cells);
      jobs.get(id)?.(image);
      jobs.delete(id);
    };
  }
  const count=counts[name]||8,id=++serial;
  // Tinted strokes and articulated spirits are sampled by separate renderers.
  const trim=!['curve','crane','raven','tiger','wyrm'].includes(name);
  worker.postMessage({id,url:artUrl(key),cols:sheetColumns(name,count),count,trim});
  return new Promise(resolve=>jobs.set(id,resolve));
}
async function loadSheet(name,token){
  const key='hd-'+name;
  let image;
  try{image=await prepare(name,key)}catch{stopWorker()}
  if(requested.get(name)!==token){image?.close();return}
  if(image){atlas[key]=image;return}
  // Older WebViews still use the regular full sheet.
  try{
    await loadArt([key]);
    if(!requested.has(name))delete atlas[key];
  }catch{
    if(requested.get(name)===token)requested.delete(name);
  }
}
function refresh(){
  if(typeof Image==='undefined')return;
  const wanted=new Set([...equipped,preview].flatMap(id=>packs[id]||[]).concat(encounters[scene]||[]));
  for(const name of requested.keys())if(!wanted.has(name)){
    requested.delete(name);
    atlas['hd-'+name]?.close?.();
    delete atlas['hd-'+name];
  }
  for(const name of wanted){
    if(requested.has(name))continue;
    const token={};
    requested.set(name,token);
    token.ready=loadSheet(name,token);
  }
  return Promise.all(Array.from(requested.values(),token=>token.ready));
}
export function encounterHD(trial){
  const key=trial?.kind==='career'?'exam'+trial.path:trial?.kind;
  if(key===scene)return;
  scene=key;
  return refresh();
}
export function equipHD(ids){equipped=ids;return refresh()}
export function previewHD(id){preview=id;return refresh()}

// Return false only for a cold or unavailable sheet. Keep the old art while decoding.
export function hd(c,name,t,x,y,w,h=w,alpha=1){
  const sheet=atlas['hd-'+name];
  if(!sheet)return false;
  const loop=name==='dance'||name==='tide'||name==='drain';
  const count=counts[name]||8,cols=sheetColumns(name,count);
  if(t<0||(!loop&&t>=1)||alpha<=0||w<=0||h<=0)return true;
  const cells=layouts.get(sheet);
  const cw=sheet.width/cols,ch=sheet.height/Math.ceil(count/cols);
  const frame=t*count,first=Math.floor(frame),mix=frame-first,base=c.globalAlpha;
  for(let i=0;i<2;i++){
    const n=first+i;
    if(n>=count&&!loop)break;
    const opacity=base*alpha*(i?mix:1-mix);
    if(opacity<.004)continue;
    c.globalAlpha=opacity;
    if(cells){
      const cell=cells[n%count];
      if(cell)c.drawImage(sheet,cell.sx,cell.sy,cell.w,cell.h,
        x-w/2+w*cell.ox,y-h/2+h*cell.oy,w*cell.rw,h*cell.rh);
      continue;
    }
    c.drawImage(sheet,n%cols*cw+1,Math.floor(n%count/cols)*ch+1,cw-2,ch-2,x-w/2,y-h/2,w,h);
  }
  c.globalAlpha=base;
  return true;
}

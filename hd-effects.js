import {prepareSlam} from './quake-parts.js';
import {atlas,loadArt,releaseArt,artUrl} from './actors.js';

const packs={
  pair12:['leaves','curve'],pair14:['petals','plum'],pair16:['sweep','curve'],pair17:['crater','vent'],
  pair22:['talons'],pair24:['dash','bolt','jets'],pair27:['icebreak','sleet'],pair30:['sleet','icebreak'],
  pair31:['shock'],pair36:['meteor','sunflare'],pair26:['sleet'],pair4:['sunwheel','sunflare'],
  pair44:['vent'],pair2:['bolt','jets'],
  finish0:['sweep'],finish1:['ink0','sweep'],
  finish2:['crater','embers'],finish3:['bolt','blitz','nova'],
  ally1:['party-stream','curve','jade'],ally4:['party-stream','curve','petals','lotus'],
  ally5:['party-stream'],ally6:['party-lance','icebreak','sleet'],
  // Large set finishers and lessons use the same sheets in the menu and in battle.
  set1:['silk','jade'],set2:['tide','splinters'],set3:['drain','shock'],set5:['fire'],set7:['tide','jade'],set8:['frost','icebreak'],
  set10:['sunflare','embers','sunwheel','lord3'],set11:['lotus','embers'],set14:['petals','frost','icebreak'],set15:['petals','plum','lotus'],
  set16:['sunflare','embers'],set17:['embers'],set21:['sweep','shock'],set23:['fire'],set25:['tide','jade'],
  set26:['jets','talons'],set27:['volts1'],set28:['volts0'],set29:['embers','volts1'],
  set30:['petals','plum','lotus'],set31:['petals','jade','lotus'],set32:['petals','frost','icebreak'],
  set33:['petals','plum','lotus'],set34:['gold','fire'],set35:['meteor','fire','crater','vent'],
  set36:['embers','crater'],set37:['drain','flurry'],set38:['silk','shock'],set39:['jade','tide'],
  set40:['embers','talons','crater','vent'],set41:['party-lance','sleet','icebreak'],
  rival0:['petals','plum'],rival2:['inferno','bolt','splinters','icebreak','jets'],rival3:['flurry'],
  rival5:['bolt','splinters'],rival6:['meteor','embers','splinters'],
  rival8:['bolt'],rival9:['petals','bolt','plum'],rival10:['bolt'],rival11:['jade','icebreak'],
  rival12:['inferno','meteor','embers','jets'],rival15:['bolt'],rival16:['bolt','raven','splinters','petals','flurry','duet'],
  rival17:['inferno','splinters','raven','bolt','duet','jets'],rival18:['crane','frost','icebreak','meteor','fire'],
  rival19:['inferno','embers','tiger','jets'],
  rival20:['bolt','raven','shock','gold'],rival21:['crane','frost','icebreak','petals','plum'],
  rival22:['inferno','tiger','wyrm','meteor','embers','jets'],rival23:['inferno','tiger','wyrm','meteor','embers','jets'],
  rival24:['raven','splinters','bolt','petals','flurry'],
  rival25:['crane','silk','frost','jade','icebreak'],rival26:['bolt','raven','embers','splinters','duet'],
  rival27:['crane','silk','frost','icebreak'],
  rival28:['bolt','raven','splinters','flurry','duet'],rival29:['bolt','shock','meteor','raven','fire'],
  0:['sweep','frost'],1:['ink0','ink1','ink2','ink3'],2:['jets'],3:['sunwheel','sunflare'],4:['dragonwave'],
  19:['glint','palm'],21:['petals'],26:['glint','silk'],28:['glint','curve'],32:['sleet','glint'],
  34:['jade','glint'],36:['sleet','glint'],38:['roar','talons','spark'],39:['butterfly','splinters','jade'],40:['jade','curve','sweep'],46:['curve','shock'],
  ascent48:['tide'],ascent50:['drain'],
  48:['glint'],50:['glint','wildfire','crater','vent','slag'],
  5:['tide'],6:['shock'],
  12:['arc'],13:['leaves','jade'],15:['petals'],17:['gold','fire'],
  29:['gold'],31:['drain','splinters'],37:['fire','gold','blaze'],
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
  gold:['embers'],xp:['sleet','icebreak','plum','petals','curve','pinion','volts0'],
  mine:['sleet','blitz','wildfire','glint'],
  region0:['field0','flurry'],region1:['field1','flurry'],
  region2:['field2','embers'],region3:['field3','embers'],
  region4:['field4','splinters'],region5:['field5','splinters'],
  region6:['field6','flurry'],region7:['field7','splinters'],
  region8:['field8','splinters'],region9:['field9','embers'],
  keeper0:['flurry','curve'],keeper1:['flurry'],keeper2:['embers','lord1'],keeper3:['embers','curve'],keeper4:['splinters','raven','lord1'],
  keeper5:['splinters','lord2'],keeper6:['flurry'],keeper7:['splinters'],keeper8:['splinters','bolt','lord2'],keeper9:['embers','lord3','curve'],
  chief0:['curve','crater'],chief1:['duet','tide'],chief2:['crater','fault'],chief3:['petals','flurry'],chief4:['shock','crater'],chief5:['bolt','frost'],chief6:['bolt','jade','lotus'],chief7:['frost','silk','icebreak'],
  chief8:['bolt','splinters','curve','omen'],chief9:['inferno','bolt','embers','meteor','jets','omen'],
  exam1:['crane','sleet','icebreak','silk','bolt'],
  exam2:['inferno','wyrm','tiger','wildfire','meteor','jets'],
  exam3:['raven','blitz','bolt']
};
// Only fetch additional painted frames for the pairs in this expedition.
const journeyPacks={thunder:['shock'],sun:['sunflare','fire'],frost:['silk'],lotus:['lotus','petals'],earth:['gold'],wind:['sweep'],meteor:['meteor','fire'],shadow:['shock'],jade:['jade'],stars:['silk','gold']};
let tripFX='';
let equipped=[],preview=[],scene,region,companion,outfit,signature,opponent,finisher;
const requested=new Map();
export function sheetColumns(name,count){
  if(name==='roar'||name==='butterfly')return 3;
  if(name==='party-lance'||name==='party-stream'||name==='inferno'||name==='jets')return 2;
  if(name==='arc')return 5;
  if(name==='tide')return 4;
  return count%6===0?6:4;
}
const counts={
  roar:6,butterfly:6,
  talons:12,embers:12,splinters:12,flurry:12,duet:12,omen:12,volts0:12,volts1:12,lord1:12,lord2:12,lord3:12,
  crane:6,raven:6,wyrm:6,tiger:6,curve:6,sunflare:16,tide:12,drain:12,arc:18,leaves:18,petals:18,blaze:20,lotus:12,ridge:36,dance:16
};
export const sheetCount=name=>name.startsWith('field')?12:counts[name]||8;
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
    globalThis.ganghoErrors?.watchWorker(worker,'hd-worker.js');
    worker.onerror=worker.onmessageerror=stopWorker;
    worker.onmessage=({data:{id,image,cells}})=>{
      if(cells)layouts.set(image,cells);
      jobs.get(id)?.(image);
      jobs.delete(id);
    };
  }
  const count=sheetCount(name),id=++serial;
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
    if(!requested.has(name))releaseArt([key]);
  }catch{
    if(requested.get(name)===token)requested.delete(name);
  }
}
function refresh(){
  if(typeof Image==='undefined')return;
  const ids=[...equipped,...preview,companion,outfit,signature,opponent,finisher];
  const wanted=new Set(ids.flatMap(id=>packs[id]||[]).concat(encounters[scene]||[],encounters[region]||[]));
  if(tripFX)for(const key of tripFX.split(','))for(const name of journeyPacks[key]||[])wanted.add(name);
  for(const name of requested.keys())if(!wanted.has(name)){
    requested.delete(name);
    releaseArt(['hd-'+name]);
  }
  for(const name of wanted){
    if(requested.has(name))continue;
    const token={};
    requested.set(name,token);
    token.ready=loadSheet(name,token);
  }
  return Promise.all(Array.from(requested.values(),token=>token.ready));
}
// Clearing the request tokens also closes any late worker replies.
export function releaseHD(){
  equipped=[];preview=[];tripFX='';
  scene=region=companion=outfit=signature=opponent=finisher=null;
  refresh();
}
export function encounterHD(trial,g){
  const friend=g?.pet?'ally'+g.pet.id:null;
  const gear=g?.outfit?'set'+g.outfit.art.id:null;
  const secret=g?.p?.signature!=null?'rival'+g.p.signature:null;
  const foe=trial?.rival!=null?'rival'+trial.rival:null;
  let key=trial?.kind==='career'?'exam'+trial.path:trial?.kind;
  if(!trial&&g?.lane&&g.info.stage%5===0)key=(g.info.stage===10?'chief':'keeper')+g.info.map;
  // Journey raids reuse field enemies. Journey chiefs and bounties reuse
  // chapter attacks as well as their own encounter effects.
  let area=!trial&&g?.info?'region'+g.info.map:null;
  if(trial?.kind==='journey'&&trial.encounter==='raid')area='region'+trial.map;
  if(g?.relay||trial?.kind==='bounty'||(trial?.kind==='journey'&&trial.encounter==='chief'))area='chief'+trial.map;
  const last=(g?.relay||(!trial&&g?.lane?.stats&&g.info.stage%5===0))?'finish'+(g.p.path||0):null;
  const fx=key==='journey'?Object.keys(g?.travel?.evolved||{}).join(','):'';
  if(fx===tripFX&&key===scene&&area===region&&friend===companion&&gear===outfit&&secret===signature&&foe===opponent&&last===finisher)return;
  tripFX=fx;finisher=last;
  companion=friend;outfit=gear;signature=secret;opponent=foe;
  scene=key;region=area;
  return refresh();
}
// The slam always faces the ground. Keep only the frontal sheet for this pair.
function preparePairHD(slam){
  const packs=refresh();
  if(!slam||typeof Image==='undefined')return packs;
  const key='transcendent-lord';
  if(atlas[key]){prepareSlam(atlas[key]);return packs}
  return Promise.all([packs,loadArt([key]).then(()=>prepareSlam(atlas[key])).catch(()=>{})]);
}
export function equipHD(ids,ascended=[],links=[]){
  equipped=ids.concat(ids.filter(id=>ascended.includes(id)).map(id=>'ascent'+id),links.map(q=>'pair'+q.id));
  return preparePairHD(links.some(q=>q.id===44));
}
export function previewHD(id,ascended=false,pair=null){
  preview=ascended?[id,'ascent'+id]:[id];
  if(pair)preview.push('pair'+pair.id);
  return preparePairHD(pair?.id===44);
}

// Return false only for a cold or unavailable sheet. Keep the old art while decoding.
export function hd(c,name,t,x,y,w,h=w,alpha=1,wrap=false){
  const sheet=atlas['hd-'+name];
  if(!sheet)return false;
  const loop=wrap||name==='dance'||name==='tide'||name==='drain';
  const count=sheetCount(name),cols=sheetColumns(name,count);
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

// Two four-frame sequences run DOWN separate columns. Interpolate only
// within the chosen column, including when the worker has trimmed its cells.
export function hdStream(c,name,column,u,x,y,w,h,alpha){
  const phase=Math.max(0,Math.min(1,u))*3,row=Math.floor(phase),mix=phase-row;
  const t=(row*2+Number(column))/8;
  if(!hd(c,name,t,x,y,w,h,alpha*(1-mix)))return false;
  if(mix>0)hd(c,name,t+.25,x,y,w,h,alpha*mix);
  return true;
}

// Two independent six-pose actions. End poses must never fade into the
// next action, even when a held attack goes past the final keyframe.
export function hdRow(c,name,row,frame,x,y,w,h,alpha){
  const pose=Math.max(0,Math.min(5,frame));
  return hd(c,name,(row*6+pose)/12,x,y,w,h,alpha);
}

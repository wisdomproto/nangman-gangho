import {atlas,loadArt} from './actors.js';

const packs={
  0:['sweep','frost'],5:['tide'],6:['shock'],
  12:['arc'],13:['leaves','jade'],15:['petals'],17:['gold','fire'],
  29:['gold'],31:['drain'],37:['fire','gold','blaze'],
  41:['palm','gold','sweep'],42:['shock','bolt','frost'],
  43:['ridge','frost'],44:['fire','gold'],45:['lotus','petals','fire'],
  47:['fault','jade','gold'],49:['fire','gold'],
  51:['azure','claw','shatter'],52:['dash','spark'],
  53:['bolt','nova','dash'],54:['dance','cross']
};
let equipped=[],preview;
const requested=new Map();
export function sheetColumns(name,count){
  if(name==='arc')return 5;
  if(name==='tide')return 4;
  return count%6===0?6:4;
}
const counts={tide:12,drain:12,arc:18,leaves:18,petals:18,blaze:20,lotus:12,ridge:36,dance:16};
function refresh(){
  if(typeof Image==='undefined')return;
  const wanted=new Set([...equipped,preview].flatMap(id=>packs[id]||[]));
  for(const name of requested.keys())if(!wanted.has(name)){
    requested.delete(name);
    delete atlas['hd-'+name];
  }
  for(const name of wanted){
    if(requested.has(name))continue;
    const key='hd-'+name;
    const ready=loadArt([key]).then(()=>{
      if(!requested.has(name))delete atlas[key];
    }).catch(()=>requested.delete(name)); // Local fallback stays playable offline.
    requested.set(name,ready);
  }
  return Promise.all(requested.values());
}
export function equipHD(ids){equipped=ids;refresh()}
export function previewHD(id){preview=id;return refresh()}

// Return false only for a cold or unavailable sheet. Keep the old art while decoding.
export function hd(c,name,t,x,y,w,h=w,alpha=1){
  const sheet=atlas['hd-'+name];
  if(!sheet)return false;
  const loop=name==='dance'||name==='tide'||name==='drain';
  const count=counts[name]||8,cols=sheetColumns(name,count);
  if(t<0||(!loop&&t>=1)||alpha<=0||w<=0||h<=0)return true;
  const cw=sheet.width/cols,ch=sheet.height/Math.ceil(count/cols);
  const frame=t*count,first=Math.floor(frame),mix=frame-first,base=c.globalAlpha;
  for(let i=0;i<2;i++){
    const n=first+i;
    if(n>=count&&!loop)break;
    const opacity=base*alpha*(i?mix:1-mix);
    if(opacity<.004)continue;
    c.globalAlpha=opacity;
    c.drawImage(sheet,n%cols*cw+1,Math.floor(n%count/cols)*ch+1,cw-2,ch-2,x-w/2,y-h/2,w,h);
  }
  c.globalAlpha=base;
  return true;
}

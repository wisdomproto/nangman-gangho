import {hd,hdRow,sheetCount} from './hd-effects.js';
import {atlas} from './actors.js';

// The six columns keep the contact point fixed. Only the painted silhouette
// changes from the spark to the open centre and the falling fragments.
export const impactArt=['storm-strokes','impact-bloom','impact-wisp','hand-forms','qi-currents','bloom-fall','edge-flow','relic-break'];
const unit=v=>Math.min(1,Math.max(0,v));
// Match the original contact, opening and decay phases. Small sparks keep
// the light six-column sheet even when a large strike has been loaded.
const detail={
  'impact-bloom':['pinion','fire','plum','frost'],
  'impact-wisp':['gold','shock','jade','curve'],
  'qi-currents':['tide','drain'],
  'hand-forms':[null,null,'palm'],
  'edge-flow':['sweep',null,null,'silk'],
  'storm-strokes':[null,'bolt'],
  'bloom-fall':['lotus','icebreak','meteor','petals']
};
// Open centres keep area attacks readable as the remaining shards drift out.
const debris={fire:['embers',0],gold:['embers',1],frost:['splinters',0],shock:['splinters',1],plum:['flurry',0],jade:['flurry',1]};
const fragments={gold:'glint',shock:'blitz',fire:'wildfire',frost:'sleet'};
export function frames(c,key,row,frame,x,y,w,h,opacity,loop=false){
  if(typeof key==='string'&&(Math.min(w,h)>=144||Math.max(w,h)>205)&&frame>=0){
    const base=detail[key]?.[row],alt=fragments[base];
    const spray=debris[base];
    // A large radial skill can share an element with the current map.
    // Keep its own full-size texture when it exceeds one 384px debris tile.
    if(spray&&!loop&&frame<=5&&(Math.max(w,h)<=384||!atlas['hd-'+base])&&
       hdRow(c,spray[0],spray[1],frame,x,y,w,h,opacity))return;
    const name=alt&&atlas['hd-'+alt]?alt:base;
    if(name){
      const count=sheetCount(name);
      const phase=loop?frame/12:frame*(count-1)/(count*5);
      if(hd(c,name,phase,x,y,w,h,opacity,loop))return;
    }
  }
  const image=typeof key==='string'?atlas[key]:key;
  if(!image||opacity<.004||frame<0||!(w>0&&h>0))return;
  const step=image.width/6,first=Math.floor(frame),mix=frame-first;
  const alpha=c.globalAlpha;
  for(let i=0;i<2;i++){
    const a=(i?mix:1-mix)*opacity;
    if(a<.004||(!loop&&first+i>5))continue;
    c.globalAlpha=unit(alpha*a);
    c.drawImage(image,((first+i)%6)*step+1,row*step+1,step-2,step-2,x-w*.5,y-h*.5,w,h);
  }
  c.globalAlpha=alpha;
}
const palette={feather:0,fire:1,plum:2,ice:3,gold:4,violet:5,jade:6,slash:7};
export function burstArt(c,kind,x,y,w,u,opacity=1){
  if(u<0||u>=1)return;
  const n=palette[kind];
  // Very short white core. Most of the lifetime belongs to the debris.
  const f=u<.10?10*u:u<.33?1+(u-.10)/.23*2:3+(u-.33)/.67*2;
  frames(c,impactArt[1+(n>>2)],n%4,f,x,y,w,w,opacity*unit((1-u)*5));
}
// Secondary layers omit the central flash so dozens of contacts can
// overlap without whiting out the targets.
export function scatter(c,kind,size,u,strength=.88){
  if(u<=0||u>=1)return;
  const n=palette[kind];
  const f=2.04+2.96*(1-(1-u)**1.45);
  frames(c,impactArt[1+(n>>2)],n%4,f,0,-size*.06*u,size,size,strength*unit(u*9)*unit((1-u)*3));
}
const tints=new Map();
function slashRow(color,straight=false,large=false){
  const key=straight?'edge-flow':large&&atlas['hd-curve']?'hd-curve':impactArt[2],cacheKey=key+color;
  if(!color||!atlas[key]||typeof document==='undefined')return;
  if(tints.has(cacheKey))return tints.get(cacheKey);
  // Retain the highlights and alpha of each drawn blade. Only recolour
  // the gold in the trailing edge. Cache a single small row per element.
  // Keep the native frame size. Large finishers magnify this cached row.
  const img=atlas[key],s=img.width/6;
  const row=document.createElement('canvas');row.width=img.width;row.height=s;
  // Read the tint source on the CPU. A GPU readback here can stall the
  // first slash until every queued battle frame finishes rasterizing.
  const ctx=row.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(img,0,(straight?1:key==='hd-curve'?0:3)*s,img.width,s,0,0,row.width,row.height);
  const pixels=ctx.getImageData(0,0,row.width,row.height),p=pixels.data;
  const rgb=parseInt(color.slice(1),16);
  const r=(rgb>>16)/255,g=((rgb>>8)&255)/255,b=(rgb&255)/255;
  for(let i=0;i<p.length;i+=4){
    const white=p[i+2],gold=p[i]-white;
    if(gold<=0)continue;
    p[i]=white+r*gold;p[i+1]=white+g*gold;p[i+2]=white+b*gold;
  }
  ctx.putImageData(pixels,0,0);if(tints.size>=5)tints.delete(tints.keys().next().value);
  tints.set(cacheKey,row);
  return row;
}
export function rakingCut(c,size,u,color){
  if(u<0||u>=1)return;
  const row=slashRow(color,true);
  frames(c,row||'edge-flow',row?0:1,5*u,0,0,size,size,unit((1-u)*5));
}
export function slashArt(c,size,u,color){
  const row=slashRow(color,false,size>=144);
  frames(c,row||impactArt[2],row?0:3,5*unit(u),0,0,size,size,unit((1-u)*5));
}
// Rows 0/1 are vertical, registered at the bottom tip. Rows 2/3 are
// horizontal, with both tips registered to the attack's endpoints.
export function storm(c,row,x,y,length,breadth,u,opacity=1){
  if(u<0||u>=1)return;
  const f=u<.36?u*5.55:2+3*unit((u-.36)/.64);
  const alpha=opacity*unit((1-u)*6);
  if(row<2)frames(c,impactArt[0],row,f,x,y-length*.45,breadth,length,alpha);
  else frames(c,impactArt[0],row,f,x,y,length*1.07,breadth,alpha);
}

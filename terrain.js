import {atlas,loadArt} from './actors.js';
import {acts} from './codex.js';

export const W=1920,H=2304;
export const bounds={x:137,y:306,r:W-137,b:H-266};
export const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
export function limit(p){
  p.x=clamp(p.x,bounds.x,bounds.r);p.y=clamp(p.y,bounds.y,bounds.b);
}
function canvas(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
// Blend the overlapping edges in source space once, never per animation frame.
function feather(c,x0,y0,x1,y1){
  const g=c.createLinearGradient(x0,y0,x1,y1);
  g.addColorStop(0,'#0000');g.addColorStop(1,'#000');
  c.globalCompositeOperation='destination-in';
  c.fillStyle=g;c.fillRect(0,0,c.canvas.width,c.canvas.height);
  c.globalCompositeOperation='source-over';
}
// Each arena is described by independent image layers. Rasterise the 4×5
// sections intersecting the camera at 1× or 2×, with a gutter for bilinear filtering.
// Field and skill preview are drawn back to back at different pixel scales.
// Keep a bounded tile pool per scale so they never invalidate one another.
const edge=480,sections=[new Map(),new Map()];
const warmTiles=12,fullMap=Math.ceil(W/edge)*Math.ceil(H/edge);
// Same spare budget as the two old pools of twelve tiles. A 2× tile costs
// four 1× tiles. Both the menu preview and the live field can be in view.
const tileBudget=warmTiles*(1+4);
const windows=[null,null];
let current=-1,layers=[],source;
const lastUse=[0,0],loading=new Set();
function layout(i){
  const act=acts[i],quarter=act.tile!==undefined;
  // The campaign normally preloads the next chapter. A cold transition can
  // still draw the base terrain while the matching backdrop arrives.
  const sheet=atlas[act.map]||atlas.groundA;
  const sw=sheet.width/(quarter?2:1),sh=sheet.height/(quarter?2:1);
  const sx=quarter?act.tile%2*sw:0,sy=quarter?Math.floor(act.tile/2)*sh:0;
  const ground=atlas[['groundA','groundB','groundC'][Math.floor(i/4)]];
  const tileIndex=i>=8?i-6:i%4;
  const half=ground.width/2,dim=half-12;
  const regular=[2,3,5].includes(i);
  const step=regular?300:274,pad=regular?6:56,side=step+pad;
  function place(image,x,y,w,h,fx=1,fy=1,alpha=1,blend='source-over'){
    layers.push({image,x,y,w,h,fx,fy,alpha,blend});
  }
  // The repeating underlay is drawn from a 615 px source, at about 2 pixels per unit.
  // Cover its interior with independent gate, path, inset stonework and prop artwork.
  const stone=canvas(dim,dim),s=stone.getContext('2d');
  s.drawImage(ground,tileIndex%2*half+6,(tileIndex>>1)*half+6,dim,dim,0,0,dim,dim);
  // Each source gets its own blend mask so opaque lower layers show through at joins.
  const variants=[];
  for(let n=0;n<4;n++){
    const tile=canvas(dim,dim),t=tile.getContext('2d');
    t.translate(n&1?dim:0,n&2?dim:0);t.scale(n&1?-1:1,n&2?-1:1);t.drawImage(stone,0,0);
    t.resetTransform();
    feather(t,0,0,pad*dim/side,0);feather(t,0,0,0,pad*dim/side);
    variants.push(tile);
  }
  for(let y=0;y<(regular?8:9);y++){
    const shift=regular?40:62+(y*97+i*39)%175;
    for(let x=0;x<(regular?7:8);x++){
      const variant=regular?(x%2)+(y%2)*2:(y*19+x*2+Math.floor(y/2))%4;
      place(variants[variant],x*step-shift,y*step-(regular?45:70),side,side);
    }
  }
  // Use the actual centre of the separate environment illustration for the courtyard
  // seal, pier boards, worn paths and other local details. Only its edges are faded.
  function inset(u,v,a,b,x,y,width,opacity){
    const patch=canvas(Math.round(a*sw),Math.round(b*sh)),d=patch.getContext('2d');
    const pw=patch.width,ph=patch.height;
    d.drawImage(sheet,sx+(u-a/2)*sw,sy+(v-b/2)*sh,a*sw,b*sh,0,0,pw,ph);
    d.save();d.scale(pw/2,ph/2);
    const mask=d.createRadialGradient(1,1,.31,1,1,1);
    mask.addColorStop(0,'black');mask.addColorStop(1,'#0000');
    d.globalCompositeOperation='destination-in';d.fillStyle=mask;d.fillRect(0,0,2,2);d.restore();
    const height=width*ph/pw;
    place(patch,x-width/2,y-height/2,width,height,1,1,opacity,'luminosity');
  }
  if(!quarter)inset(.5,.5,.67,.55,W/2,H/2,620,1);
  if(!regular&&i!==6){
    inset(.267,.407,.36,.45,421,554,348,.77);
    inset(.737,.59,.36,.51,W-397,H-580,378,.82);
    inset(.725,.36,.35,.37,W-564,616,425,.69);
    inset(.25,.57,.34,.51,652,H-655,390,.76);
  }
  // Gates, corners, walls and vegetation are independent of the traversable ground.
  for(const bottom of [false,true]){
    const height=bottom?238:332;
    const rail=canvas(W,height),d=rail.getContext('2d');
    const cut=bottom?.24:.33;
    const off=bottom?sy+sh*(1-cut)-2:sy+2;
    const middle=quarter?750:1190;
    d.drawImage(sheet,sx+sw*.24,off,sw*.52,sh*cut,(W-middle)/2,0,middle,height);
    for(const end of [0,1]){
      const ew=(W-middle)/2;
      d.drawImage(sheet,sx+(end?.76*sw:2),off,sw*.24-2,sh*cut,end?W-ew:0,0,ew,height);
    }
    if(bottom)feather(d,0,0,0,120);else feather(d,0,height,0,174);
    place(rail,0,bottom?H-height:0,W,height);
  }
  for(let end=0;end<2;end++){
    const rail=canvas(140,540),d=rail.getContext('2d');
    d.drawImage(sheet,sx+sw*(end?.882:.002),sy+sh*.24,sw*.116,sh*.532,0,0,140,540);
    feather(d,end?0:140,0,end?96:44,0);feather(d,0,0,0,80);feather(d,0,540,0,440);
    for(let n=0;n<5;n++)place(rail,end?W-140:0,134+n*403,140,540);
  }
  const objects=atlas.objects, size=objects.width/4;
  const props=new Map();
  function prop(type,x,y,h,flip=1){
    if(!props.has(type)){
      const pic=canvas(300,300),c=pic.getContext('2d');
      c.fillStyle='#36152932';c.beginPath();c.ellipse(150,270,102,25,0,0,Math.PI*2);c.fill();
      c.drawImage(objects,(type%4)*size+4,(type>>2)*size+3,size-8,size-6,0,0,300,300);
      props.set(type,pic);
    }
    place(props.get(type),x-h*.5,y-h,h,h,flip);
  }
  // Leave the interior flat. Clusters mark the break between safe ground and scenery.
  for(const side of [-1,1])for(let n=0;n<14;n++){
    const id=act.prop[(n+(side>0?1:0))%3];
    prop(id,side<0?53:W-53,316+n*137+side*36,115+29*Math.sin(n*3.3+side),side);
  }
  for(let j=0;j<12;j++)prop(act.prop[(j+2)%3],90+158*j,H-22,121+Math.cos(j*8)*22);
  for(let j=0;j<9;j++){
    const x=115+211*j;
    prop(act.prop[j%3],x,H-80,88+(j%4)*18);
    if(j<3||j>5)prop(act.prop[(j+1)%3],x,217,76+(j%3)*22);
  }
}
function paintLayers(c,x,y,w,h){
  for(const p of layers){
    if(p.x>=x+w||p.y>=y+h||p.x+p.w<x||p.y+p.h<y)continue;
    c.save();
    c.globalAlpha=p.alpha;c.globalCompositeOperation=p.blend;
    c.translate(p.x+(p.fx<0?p.w:0),p.y+(p.fy<0?p.h:0));c.scale(p.fx,p.fy);
    c.drawImage(p.image,0,0,p.w,p.h);c.restore();
  }
}
function freeSections(cache,keep=0){
  for(const [id,buffer] of cache){
    if(cache.size<=keep)break;
    cache.delete(id);
    buffer.width=buffer.height=1;
  }
}
export function trimTerrain(now){
  for(let i=0;i<sections.length;i++)if(now-lastUse[i]>5000){
    freeSections(sections[i]);
    windows[i]=null;
  }
}
export function clearTerrain(){
  for(const cache of sections)freeSections(cache);
  windows.fill(null);
  for(const image of new Set(layers.map(l=>l.image)))image.width=image.height=1;
  current=-1;source=null;layers=[];
}
function ensureLayout(i){
  const key=acts[i].map;
  if(!atlas[key]&&!loading.has(key)){
    loading.add(key);
    loadArt([key]).then(()=>loading.delete(key),()=>setTimeout(()=>loading.delete(key),10000));
  }
  if(current!==i||source!==atlas[key]){
    clearTerrain();
    current=i;source=atlas[key];layout(i);
  }
}
export function overview(c,i){
  ensureLayout(i);
  c.save();c.scale(c.canvas.width/W,c.canvas.height/H);
  paintLayers(c,0,0,W,H);c.restore();
}
// A late raid on a tall phone can expose 3 × 5 tiles. With a fixed 12-tile LRU,
// the first miss then evicts the next visible tile, every frame. Move all hits
// to the back BEFORE painting any misses, even when panning up or to the left.
function reserveView(density,left,top,right,bottom){
  const i=density-1,cache=sections[i],previous=windows[i];
  if(previous&&previous.left===left&&previous.top===top&&previous.right===right&&previous.bottom===bottom)return previous.limit;
  let count=0;
  for(let y=top;y<bottom;y+=edge)for(let x=left;x<right;x+=edge){
    const id=x+y*W,buffer=cache.get(id);
    if(buffer){cache.delete(id);cache.set(id,buffer)}
    count++;
  }
  // Borrow space from the other scale's unused tiles before allocating more.
  // Keep both visible sets even if they alone exceed the spare budget.
  const other=sections[1-i],area=density*density,otherArea=i?1:4;
  const keep=Math.max(windows[1-i]?.count??0,Math.floor((tileBudget-count*area)/otherArea));
  if(other.size>keep)freeSections(other,keep);
  const room=Math.floor((tileBudget-other.size*otherArea)/area);
  const limit=Math.min(fullMap,Math.max(count,Math.min(warmTiles,room)));
  if(cache.size>limit)freeSections(cache,limit);
  windows[i]={left,top,right,bottom,count,limit};
  return limit;
}
function section(x,y,density,limit){
  const cache=sections[density-1],id=x+y*W;
  let buffer=cache.get(id);
  if(buffer)return buffer;
  if(cache.size>=limit){
    const oldest=cache.keys().next().value;
    buffer=cache.get(oldest);cache.delete(oldest);
  }else buffer=canvas((edge+2)*density,(edge+2)*density);
  const c=buffer.getContext('2d');
  c.setTransform(density,0,0,density,(1-x)*density,(1-y)*density);
  c.fillStyle='#ffbc80';c.fillRect(x-1,y-1,edge+2,edge+2);
  paintLayers(c,x-1,y-1,edge+2,edge+2);
  cache.set(id,buffer);return buffer;
}
export function terrain(c,i,x,y,vw,vh){
  const d=c.canvas.width/vw>1.1?2:1;
  lastUse[d-1]=performance.now();
  ensureLayout(i);
  // Snap both sides of every section to the same physical pixel, including at
  // fractional viewport scales. A narrow gap between adjacent images would flicker.
  const sx=c.canvas.width/vw,sy=c.canvas.height/vh;
  const left=Math.floor(x/edge)*edge,top=Math.floor(y/edge)*edge;
  const right=Math.ceil(Math.min(W,x+vw)/edge)*edge,bottom=Math.ceil(Math.min(H,y+vh)/edge)*edge;
  const limit=reserveView(d,left,top,right,bottom);
  c.save();c.resetTransform();
  for(let v=top;v<bottom;v+=edge){
    for(let u=left;u<right;u+=edge){
      const l=Math.round((u-x)*sx),r=Math.round((u+edge-x)*sx);
      const t=Math.round((v-y)*sy),b=Math.round((v+edge-y)*sy);
      c.drawImage(section(u,v,d,limit),d,d,d*edge,d*edge,l,t,r-l,b-t);
    }
  }
  c.restore();
}

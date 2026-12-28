// One looping, transparent fire strip shared by every linked pair. Only the
// small rim is shaded. Bake frames incrementally, never per skill or per tick.
const frames=[],mounted=new Set(),W=308,H=156;
const cycle=32,noise=new Float32Array(128*128);
let rim,last=-1;
function prepare(){
  let seed=370;
  for(let i=0;i<noise.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    noise[i]=seed/4294967296;
  }
  rim=[];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const u=Math.abs(x-154)-112,v=Math.abs(y-87)-31;
    const d=Math.hypot(Math.max(0,u),Math.max(0,v))+Math.min(0,Math.max(u,v))-22;
    const height=y<56?31:y>118?13:16;
    if(d>=-5&&d<=height)rim.push({x,y,d,fall:Math.max(0,d)/height,offset:(x+y*W)*4});
  }
}
function sample(x,y){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
  const a=(j&127)*128,b=((j+1)&127)*128,l=i&127,r=(i+1)&127;
  return (noise[a+l]*(1-u)+noise[a+r]*u)*(1-v)+(noise[b+l]*(1-u)+noise[b+r]*u)*v;
}
function sheet(frame){
  if(frames[frame])return frames[frame];
  if(!rim)prepare();
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
  const c=canvas.getContext('2d'),im=c.createImageData(W,H),pixels=im.data;
  const t=frame*Math.PI*2/cycle,drift=3*Math.sin(t),rise=3*Math.cos(t);
  for(const {x,y,d,fall,offset:i} of rim){
    const warp=sample(x*.049+drift,y*.051+rise);
    const u=x+fall*26*(warp-.5);
    const hot=sample(u*.081+Math.cos(t),y*.074+rise);
    const detail=sample(u*.19+drift,y*.13+Math.sin(t*3));
    const flame=hot*.62+detail*.29+warp*.32;
    const heat=d<0?1+d*.24:Math.max(1.12-d*.18,.24+flame*1.08-fall*1.32);
    const core=Math.max(0,Math.min(1,heat));
    pixels[i]=255;pixels[i+1]=Math.max(12,core*351-82);pixels[i+2]=Math.max(0,core*660-501);
    pixels[i+3]=Math.min(1,Math.max(0,heat*1.75-.23)+.25*(1-fall))*255;
  }
  c.putImageData(im,0,0);
  for(let n=0;n<28;n++){
    const f=(frame/cycle*2+noise[n])%1;
    c.fillStyle='rgba(255,231,141,'+(1-f)+')';
    c.fillRect(23+noise[n+42]*260+6*Math.sin(t*2+n),31-f*30,2,2+2*f);
  }
  frames[frame]=canvas;
  return canvas;
}
export function mountFlames(root){
  for(const node of root.querySelectorAll('.pairFlame')){
    if(mounted.has(node))continue;
    node.width=W;node.height=H;
    node.getContext('2d').drawImage(sheet(0),0,0);
    mounted.add(node);
  }
}
export function paintFlames(now,reduced){
  if(!mounted.size)return;
  const frame=reduced?0:Math.floor(now*.024)%cycle;
  if(frame===last&&!reduced)return;
  last=frame;
  for(const node of mounted){
    if(!node.isConnected){mounted.delete(node);continue}
    if(reduced||node.closest('#skills')&&node.closest('.menuOpen'))continue;
    const c=node.getContext('2d');
    c.clearRect(0,0,W,H);c.drawImage(sheet(frame),0,0);
  }
}

// Fly the two actual glyphs out of the preview and into their new slots.
// Other arts slide from their previous locations without a second copy.
export function joinAnimation(root,before,after,pair,enable,starts){
  const cells=[...root.querySelectorAll('.formation .slotWrap')];
  if(!cells.length||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const scale=root.getBoundingClientRect().width/root.offsetWidth;
  const boxes=cells.map(el=>el.querySelector('.deckCell').getBoundingClientRect());
  for(const [i,id] of after.entries()){
    if(id===null)continue;
    const cell=cells[i],side=id===pair.id?0:id===pair.partner?1:-1;
    const delta=side===0?-1:1;
    if(side>=0&&!enable){
      cell.animate([{translate:'0'},{translate:delta*10+'px 0',filter:'brightness(1.5)'},{translate:'0'}],330);
      continue;
    }
    const from=side>=0?starts[side]:boxes[before.indexOf(id)],to=boxes[i];
    if(!from||side<0&&id===before[i])continue;
    const x=(from.x+from.width/2-to.x-to.width/2)/scale,y=(from.y+from.height/2-to.y-to.height/2)/scale;
    if(side<0){
      cell.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'none'}],{duration:420,easing:'ease-out'});
      continue;
    }
    const icon=cell.querySelector('.rankIcon');
    icon.animate([
      {transform:'translate('+x+'px,'+y+'px) scale(.83)'},
      {transform:'translate('+(x*.52+delta*26)+'px,'+(y*.4-40)+'px) scale(1.28) rotate('+delta*11+'deg)',offset:.42},
      {transform:'translate('+(-delta*8)+'px,0) scale(.9)',filter:'brightness(1.9)',offset:.72},
      {transform:'scale(1.12)',offset:.86},{transform:'none',filter:'brightness(1)'}
    ],{duration:790,easing:'ease-in-out'});
    for(const tag of cell.querySelectorAll('.slotStep,.bondKey,.firstArt,.pairFlame')){
      tag.animate([{opacity:0,scale:'.8'},{opacity:1,scale:'1.1',filter:'brightness(1.9)'},{opacity:1,scale:'1'}],
        {delay:460,duration:430,fill:'backwards'});
    }
  }
}

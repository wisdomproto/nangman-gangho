import {appearance,greatRealm} from './attire.js';
import {temperedCel} from './temper.js';
import {dressCel,punches} from './attire-art.js';
import {drawForm,formSheets} from './forms.js';
import {frames} from './frames.js';
import {skins,heroHeight} from './codex.js';

export const atlas={};
// Only release decoded surfaces. The browser's HTTP cache is still usable on return.
export function releaseArt(keys){
  for(const key of keys){
    const image=atlas[key];
    if(!image)continue;
    delete atlas[key];
    image.close?.();
    if(image.getContext)image.width=image.height=1;
  }
}
export async function loadForms(skin){
  await loadArt(formSheets(skin).filter(key=>!atlas[key]));
}
export const artUrl=key=>'/murim/art/'+key+'.webp';
const pending=new Map();
// The first frame that uses a sprite can otherwise decode the entire WebP
// synchronously, even after HTMLImageElement.decode(). Keep this list to
// the hot paths for clothing, hit feedback, pose changes and field waves.
const hotSheets=new Set(['temper-steel','temper-wave','chain-storm','chain-cinder','young','lord','jade','gauntlets','dragon-palm','vestments','mantles','silk-flame',
  'badges','edge-flow','hand-forms','omens','raid-waves','fall-bursts','wind-kick','impact-bloom','impact-wisp']);
async function readSprite(key){
  if((hotSheets.has(key)||/^(trance|field|rare|pose|slam|point|stomp|foes|foe-arts|rise|debut|fury|wrath|glare|ruin|wreck|breach|squall|turn)-/.test(key))&&
     typeof createImageBitmap==='function'&&globalThis.AbortSignal?.timeout){
    try{
      const res=await fetch(artUrl(key),{signal:AbortSignal.timeout(15000)});
      if(res.ok)return await createImageBitmap(await res.blob());
    }catch{/* fall through to the WebView image decoder */}
  }
  const pic=new Image();
  pic.src=artUrl(key);
  const timer=setTimeout(()=>pic.removeAttribute('src'),40000);
  try{await pic.decode();return pic}finally{clearTimeout(timer)}
}
function loadImage(key){
  if(atlas[key])return Promise.resolve();
  if(pending.has(key))return pending.get(key);
  const job=readSprite(key).then(pic=>{atlas[key]=pic},error=>{
    globalThis.ganghoErrors?.capture('resource',error,{file:key+'.webp',reason:'decode'});
    throw error;
  }).finally(()=>pending.delete(key));
  pending.set(key,job);
  return job;
}
export async function loadArt(keys,onProgress){
  const unique=[...new Set(keys)];
  let done=0;
  const results=await Promise.allSettled(unique.map(async key=>{
    await loadImage(key);
    onProgress?.(++done,unique.length);
  }));
  const failed=results.find(r=>r.status==='rejected');
  if(failed)throw failed.reason;
}
export function cell(c,key,row,col,x,y,size,flip=1,tilt=0,paint=null){
  const [sx,sy,sw,sh,pivot]=frames[key][row][col];
  const scale=size/frames[key][row][0][3];
  c.save();
  c.translate(x,y);
  c.scale(flip,1);
  c.rotate(tilt);
  if(paint)paint(row*6+col,atlas[key],sx,sy,sw,sh,-pivot*scale,-sh*scale,sw*scale,sh*scale);
  else c.drawImage(atlas[key],sx,sy,sw,sh,-pivot*scale,-sh*scale,sw*scale,sh*scale);
  c.restore();
}
// Nonuniform bounds keep the neighbouring tail out of each frame.
const sookX=[0,444,889,1331,1774];
export function spiritSprite(c,t,x,y,width,dir=1){
  if(!atlas.sook)return;
  const index=Math.floor(t*10)%8,col=index%4,row=index<4?0:1;
  const sx=sookX[col],sw=sookX[col+1]-sx;
  c.save();c.translate(x,y);c.scale(width/444*dir,width/444);
  c.drawImage(atlas.sook,sx,row*444,sw,443,-sw/2,-221,sw,443);
  c.restore();
}
export function shadow(c,x,y,w){
  c.save();
  c.fillStyle='#51212845';
  c.beginPath();c.ellipse(x,y,w,w*.29,0,0,2*Math.PI);c.fill();
  c.restore();
}
const facing=[0,1,2,1,0,3,4,3];
const height=[38,46,49,51];
// Only the unarmed part of the movement bank differs. Sword stances use
// columns 4–5 of the original sheet, even with the gauntlet outfit.
const stepSheet=(look,frame=0)=>look.path===2&&frame<4&&atlas.gauntlets?'gauntlets':skins[look.skin].id;
export function rider(c,who,ride,time,angle,stride=0,moving=false,motion=null,quiet=false){
  const look=appearance(who),skin=look.skin;
  const floating=greatRealm(look)&&ride===4&&!motion&&!quiet;
  const direction=(Math.round(angle*4/Math.PI)%8+8)%8;
  const sign=direction>=3&&direction<=5?-1:1;
  const row=facing[direction];
  const cycle=stride-Math.floor(stride),phase=cycle*Math.PI*2;
  const bounce=moving?4*Math.sin(phase*2):1.2*Math.sin(time*4.6);
  let base=1,x=0;
  if(ride!==4){
    const step=moving?Math.floor(cycle*4):0;
    const dy=ride===0?-10+Math.sin(time*4.8)*3:0;
    const h=height[ride];
    const hFrame=h*frames.mounts[ride][step][3]/frames.mounts[ride][0][3];
    cell(c,'mounts',ride,step,0,dy-Math.max(0,bounce*.67),h,sign);
    x=sign*[0,-8,-8,-10][ride];
    base=dy-hFrame*[.81,.59,.57,.55][ride]-Math.max(0,bounce*.7);
  }else base-=floating?6+2.4*Math.sin(time*3.4):Math.abs(bounce);
  let frame=ride===4&&moving?[1,2,3,2][Math.floor(cycle*4)]:0;
  const tilt=motion?.tilt??(moving ? .05*Math.sin(phase*2) : .018*Math.sin(time*4));
  const size=ride===4?heroHeight:56;
  const cloth=dressCel(c,atlas,look,quiet?0:Math.max(time,0),quiet?0:cycle,moving&&!quiet,motion,direction,size);
  const paint=temperedCel(c,atlas,who,skin,cloth,punches,Math.max(0,time),size,quiet);
  if(motion?.sheet){
    const scale=size/heroHeight;
    c.save();c.translate(x+(motion.x||0)*scale,base+(motion.y||0)*scale);
    if(motion.tilt)c.rotate(motion.tilt);
    // During a costume change there may be a frame before the new
    // sheet decodes. Use the matching empty-hand stance in the meantime.
    const painted=drawForm(c,atlas,skin,0,0,size,direction,sign,motion,paint)||
      drawForm(c,atlas,skin,0,0,size,direction,sign,{sheet:'palm',frame:0,planted:true,up:0,after:0},paint);
    c.restore();
    if(painted)return;
  }else if(motion)frame=motion.frame;
  cell(c,stepSheet(look,frame),row,frame,x+(motion?.x||0),base+(motion?.y||0)-bounce*.24,size,sign,tilt,paint);
}
export function avatar(canvas,who,ride,time=0,kind='full',direction=Math.PI/4,aura=null){
  const look=appearance(who);
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  c.clearRect(0,0,w,h);c.save();
  c.imageSmoothingQuality='high';
  c.translate(w*.5,h*.5);
  if(kind==='full'){
    const k=Math.min(w/128,h/130);
    c.scale(k,k);c.translate(0,ride===4?35:48);shadow(c,0,2,32);
    if(aura)aura(c,false);
    rider(c,who,ride,time,direction);
    if(aura)aura(c,true);
  }else{
    const k=Math.min(w,h)/100;c.scale(k,k);
    if(kind==='mount'&&ride<4)cell(c,'mounts',ride,0,0,34,ride===0?59:71);
    else if(kind==='face'){
      const size=look.rank>=3?106:118;
      cell(c,stepSheet(look),2,0,0,size-43,size,1,0,dressCel(c,atlas,look,0,0,false,null,2,size,true));
    }else{
      c.translate(0,39);c.scale(1.03,1.03);
      rider(c,who,4,time,Math.PI/4);
    }
  }
  c.restore();
}

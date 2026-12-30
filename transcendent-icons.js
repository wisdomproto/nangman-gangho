import {atlas} from './actors.js';
import {decal} from './render.js';
import {prepareAscent,crest,sword} from './transcendent-art.js';
import {burstArt,frames} from './impact-art.js';

const mounted=new Set(),sprites=new Map(),size=144;
const tau=2*Math.PI;
const shades={2:'#341379',3:'#c52c07',4:'#b95312',48:'#027385',50:'#631080'};
export const motionIcon=id=>`<canvas width="${size}" height="${size}" data-ascent="${id}" aria-hidden="true"></canvas>`;

// A single 144px painting per visible art per frame, even when a loadout,
// skill book and the combat bar all contain the same skill.
export function paintEmblem(c,id,t){
  c.save();c.scale(c.canvas.width/size,c.canvas.height/size);
  const glow=c.createRadialGradient(72,72,0,72,72,98);
  glow.addColorStop(0,shades[id]);glow.addColorStop(1,'#07071f');
  c.fillStyle=glow;c.fillRect(0,0,size,size);c.translate(72,72);
  const beat=t%1,pulse=.5-.5*Math.cos(3.76*t);
  if(id===4){
    decal(c,0,0,160,156,'dragon-burst',4,0,1.5+1.4*Math.sin(4*t),.86);
    for(let j=0;j<3;j++){
      c.save();c.rotate(t*.92+j*tau/3);
      c.translate(0,-55+6*Math.sin(4*t+j));
      c.rotate(.49+.15*Math.sin(6*t+j));
      decal(c,0,0,76,72,'dragon-hunt',4,0,1.49+1.46*Math.sin(t*6+j),.78);
      c.restore();
    }
    crest(c,4,Math.PI/2,.6+2.7*pulse,0,1,131,1);
    burstArt(c,'gold',0,35,72,beat);
  }else if(id===48){
    c.save();c.rotate(.30);c.globalAlpha=.54;
    frames(c,'qi-currents',0,t*11,0,-43,220,85,.95,true);
    for(let j=-2;j<=2;j++){
      if(!j)continue;
      const u=(t*.92+Math.abs(j)*.43+1)%1;
      sword(c,j*34,u*242-121,Math.PI/2,94,t+j*.1,.48);
    }
    c.restore();
    crest(c,48,0,1.91+1.17*pulse,0,-3,160,1);
    burstArt(c,'gold',0,42,92,beat,.98);
  }else if(id===3){
    decal(c,0,0,155,155,'nine-suns',4,2,1.5+1.48*Math.cos(t*3),1);
    for(let i=0;i<9;i++){
      const a=t*1.43+i*tau/9,r=52+7*Math.sin(4*t);
      decal(c,Math.cos(a)*r,Math.sin(a)*r,38,38,'nine-suns',4,0,1.5+1.48*Math.sin(t*6+i));
    }
    crest(c,3,0,.53+2.69*pulse,0,0,120,1);
  }else if(id===2){
    for(let i=0;i<6;i++){
      c.save();c.rotate(t*.56+i*tau/6);
      const x=19+44*((i/6-t*.84+40)%1);
      decal(c,48,0,103,55,'prism',4,i,3*beat);
      decal(c,x,0,58,44,'prism',4,i+6,3*beat);
      c.restore();
    }
    c.save();c.rotate(.56*t+Math.PI/2);
    crest(c,2,0,1.3+2.63*pulse,0,0,127,1);
    c.restore();
  }else{
    const k=t%1.94;
    const phase=k<.53?2*k/.53:k<.93?2:k<1.26?2+(k-.93)*2/.33:4+Math.min(1,(k-1.26)*6);
    frames(c,'qi-currents',1,t*9,0,4,204,204,1,true);
    const fade=Math.min(1,k*8,(1.94-k)*3);
    crest(c,50,Math.PI/2,phase,0,8+4*Math.cos(t*5),155,fade);
    if(k>1.26)burstArt(c,'violet',0,53,158,(k-1.26)*1.65,.88);
  }
  // The star runs along the inner rim, keeping the grade border intact.
  const p=t*2.6,reach=65/Math.max(Math.abs(Math.sin(p)),Math.abs(Math.cos(p)),.81);
  burstArt(c,'gold',Math.cos(p)*reach,Math.sin(p)*reach,54,.14+.08*Math.sin(7*t));
  c.restore();
}
export function mountIcons(root){
  for(const node of root.querySelectorAll('canvas[data-ascent]')){
    if(mounted.has(node))continue;
    const id=+node.dataset.ascent;
    prepareAscent(id,!!node.closest('#skills'));
    mounted.add(node);
  }
}
export function paintIcons(now,reduced=false){
  if(!mounted.size)return;
  const step=reduced?18:Math.floor(now*.024);
  for(const node of mounted){
    if(!node.isConnected){mounted.delete(node);continue}
    const id=+node.dataset.ascent;
    if(id===50&&!atlas['transcendent-lord'])continue;
    if(node.ascentFrame===step)continue;
    let sprite=sprites.get(id);
    if(!sprite){
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=size;
      sprite={canvas,ctx:canvas.getContext('2d')};
      sprites.set(id,sprite);
    }
    if(sprite.step!==step){
      paintEmblem(sprite.ctx,id,step/24);
      sprite.step=step;
    }
    node.getContext('2d').drawImage(sprite.canvas,0,0);
    node.ascentFrame=step;
  }
}

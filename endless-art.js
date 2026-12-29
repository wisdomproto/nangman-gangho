import {atlas,rider,cell,shadow} from './actors.js';
import {drawFoe,foeSheet} from './foes.js';
import {hd} from './hd-effects.js';
import {burstArt} from './impact-art.js';
import {waveRadius,foeSizes} from './endless.js';
import {W,H,clamp} from './terrain.js';
import {intruders} from './endless-powers.js';

const tau=2*Math.PI;
export function endlessView(g,w,h,shake){
  const vw=Math.max(810,970*w/h),vh=h/w*vw;
  return {x:W/2-vw*.5+shake*Math.sin(g.time*172),y:H/2-vh*.5+shake*Math.cos(g.time*148),vw,vh};
}
export function moonCourt(c,x,y,vw,vh){
  // Pin the star, the gates and the fighters to the same world coordinates.
  const w=Math.max(1320,vw+20),h=Math.max(995,vh+20);
  c.drawImage(atlas.night,(W-w)*.5-x,(H-h)*.5-y,w,h);
  c.fillStyle='#100c4336';c.fillRect(0,0,vw,vh);
}

export function drawTempest(c,age,reduced,decal){
  const r=waveRadius(age),u=age/.68,alpha=Math.min(1,(1-u)*3);
  c.globalCompositeOperation='lighter';
  if(!hd(c,'sunwheel',u,0,0,r*2.65,r*2.65,alpha))
    decal(c,0,0,r*2.3,r*2.3,'forces',4,3,u*3,alpha);
  hd(c,'sunflare',u,0,0,230+u*200,230+u*200,.91);
  if(reduced)return;
  // Two staggered fans of painted fire slash through the actual damage front.
  for(let i=0;i<12;i++){
    c.save();
    const v=u-(i%2)*.085;
    c.rotate(i*tau/12+.5*u);
    c.translate(r*(i%2?.88:1),0);
    c.rotate(-.7+u);
    hd(c,'curve',v*1.16,0,0,192,250,alpha*.98);
    c.restore();
  }
}

export function drawStand(canvas,p,map,time){
  const c=canvas.getContext('2d');
  c.setTransform(2,0,0,2,0,0);
  const sheet=atlas[foeSheet(map)];
  c.drawImage(atlas.night,0,-15,450,310);
  c.fillStyle='#13113b4a';c.fillRect(0,0,450,256);
  for(let i=0;i<21;i++){
    const side=i%2===0?-1:1,row=Math.floor(i/2),kind=[0,1,0,2,0][row%5];
    const x=225+side*(83+(row%3)*58+Math.sin(2*time+i)*5);
    const y=67+Math.floor(row/3)*48+(row%3)*7;
    const e={region:map,kind,size:kind===2?68:51,angle:side>0?Math.PI:0,stride:time*1.48+i*.36,moving:true};
    c.save();c.translate(x,y);
    shadow(c,0,0,21);
    if(sheet)drawFoe(c,sheet,e,time);
    else cell(c,'foes',kind,1,0,0,e.size,-side);
    c.restore();
  }
  c.save();c.translate(225,157);
  shadow(c,0,0,48);
  c.scale(p.ride===4?1.67:1.2,p.ride===4?1.67:1.2);
  rider(c,p.skin,p.ride,time,Math.PI/4,time,true);
  c.restore();
}

// All grunts share three sizes. Bake each facing, matching movement frame
// and ground shadow once per loaded chapter, at twice the world resolution.
// Casting, stagger, knockback and freeze still use the full pose renderer.
const marches=new WeakMap();
const cellSize=184;
function marchingFrames(img,region){
  const sheet=document.createElement('canvas');
  sheet.width=cellSize*5;sheet.height=cellSize*6;
  const c=sheet.getContext('2d');
  c.imageSmoothingQuality='high';
  for(let row=0;row<6;row++){
    const kind=row%3,side=row>=3?-1:1,size=foeSizes[kind];
    for(let frame=0;frame<5;frame++){
      const stride=frame?(frame-1)/4:0;
      c.setTransform(2,0,0,2,frame*cellSize+92,row*cellSize+157);
      shadow(c,0,0,size*.37);
      if(region!=null){
        drawFoe(c,img,{region,kind,size,angle:side>0?0:Math.PI,stride,moving:frame!==0},0);
      }else{
        const bob=kind===1?8:0;
        cell(c,'foes',kind,[0,1,2,3,2][frame],0,-bob-(frame%2?0:3),size,side,frame?.048*Math.sin(stride*tau):0);
      }
    }
  }
  marches.set(img,sheet);
  return sheet;
}
export function drawMarcher(c,e,t){
  if(e.cast||e.hurt>t||e.frozen>t||(e.recoil&&e.recoil.at+e.recoil.span>t)||(e.hp<e.max&&e.kind===2))return false;
  const img=e.region!=null?atlas[foeSheet(e.region)]:atlas.foes;
  if(!img)return false;
  const sprites=marches.get(img)||marchingFrames(img,e.region);
  const row=e.kind+(Math.cos(e.angle)<0?3:0),frame=e.moving?1+Math.floor(e.stride*4)%4:0;
  if(t-e.arrived<.3)c.globalAlpha=Math.max(0,(t-e.arrived)/.3);
  c.drawImage(sprites,frame*cellSize,row*cellSize,cellSize,cellSize,e.x-46,e.y-78.5,92,92);
  c.globalAlpha=1;
  return true;
}

// The blades sweep in from opposite sides. Frame three of the cross sheet
// meets the target at the damage event (0.17 s after release).
export function drawPower(c,f,u,reduced,decal){
  const cut=f.type==='starCut',cold=f.type==='ascend';
  c.globalCompositeOperation='lighter';
  c.globalAlpha=reduced ? .58 : 1;
  if(cut){
    c.rotate(f.dir);
    const reach=clamp(1-u*3.17,0,1);
    if(!hd(c,'cross',u,0,0,416,416))decal(c,0,0,345,328,'forces',4,0,u*3);
    hd(c,'spark',(u-.3)*1.45,0,0,326,326,.96);
    if(!reduced)for(const side of [-1,1]){
      c.save();
      c.scale(side,side);
      c.translate(-reach*129,0);c.rotate(-1.75+.95*u);
      hd(c,'sweep',u*1.15,0,0,366,315,.77);
      c.restore();
    }
    return;
  }
  if(!hd(c,cold?'spark':'sunflare',u,0,-29,352,352))
    decal(c,0,-20,302,302,'forces',4,cold?0:3,u*3);
  if(!reduced)for(let i=0;i<5;i++){
    c.rotate(tau/5);
    hd(c,cold?'sweep':'curve',u*1.25-i*.06,125*u,-25,217,250,.95);
  }
}

// Separate loops keep the fire and the twin sword trails readable together.
// All three can finish independently of a hero's attack or leap.
export function powerAura(c,g,decal){
  const t=g.time,{raging,ascended}=g.endless;
  if(t>=raging&&t>=ascended)return;
  const h=g.hero,still=g.reducedMotion;
  c.save();c.translate(h.x,h.y);
  c.globalCompositeOperation='lighter';
  if(t<raging){
    c.globalAlpha=Math.min(1,(raging-t)*4)*(still ? .6 : 1);
    for(const side of [-1,1]){
      const v=(t*1.12+(side+1)*.25)%1;
      const x=side*(24+(still?0:Math.sin(v*tau)*7));
      if(!hd(c,'blaze',v,x,-56,118,164,.97))
        decal(c,x,-20,116,135,'forces',4,3,v*3,.82);
    }
  }
  if(t<ascended){
    c.globalAlpha=Math.min(1,(ascended-t)*4)*(still ? .6 : 1);
    const v=t*(still?.44:1.03);
    for(const side of [-1,1]){
      const a=tau*v+side*Math.PI*.5;
      c.save();
      c.translate(Math.cos(a)*73,-31+Math.sin(a)*46);c.rotate(a+1.2);
      if(!hd(c,'sweep',.4+.21*Math.sin(v*tau*2),0,0,135,192))
        decal(c,0,0,104,167,'forces',4,0,v%1*3);
      c.restore();
    }
  }
  c.restore();
}

function intruderSkill(c,id,z,t,reduced,warning,decal){
  if(t<z.at)return;
  const u=(t-z.impact)/.46;
  if(u>=1)return;
  c.save();c.translate(z.x,z.y);
  if(id===0){
    const span=Math.hypot(z.ex-z.x,z.ey-z.y);
    c.rotate(Math.atan2(z.ey-z.y,z.ex-z.x));
    if(u<0)warning(c,{...z,x:0,y:0,ex:span,dir:1,id:0},t,reduced);
    else{
      const d=span*(z.progress??0);
      c.globalCompositeOperation='lighter';
      decal(c,d*.5,0,d+132,138,'forces',4,1,u*3);
      burstArt(c,'violet',d,0,222,u,.94);
      if(!reduced)hd(c,'cross',u,d,0,199,209);
    }
  }else if(u<0){
    warning(c,{...z,x:0,y:0,ex:0,id:id+1},t,reduced);
  }else{
    const r=z.r;
    c.globalCompositeOperation='lighter';
    if(id===1){
      hd(c,'spark',u,0,-20,r*3.6,r*3.6);
      c.rotate(-.78);
      decal(c,0,0,r*3.9,r*1.55,'forces',4,2,u*3);
      if(!reduced)hd(c,'sweep',u,0,0,r*3.3,r*3.3);
    }else if(!hd(c,'vent',u,0,-r*.87,r*2.92,r*3.1)){
      decal(c,0,-r*.67,r*3,r*2.68,'forces',4,3,u*3);
    }
  }
  c.restore();
}
export function drawAfterglow(c,f,t,reduced,decal){
  for(const zone of f.zones)intruderSkill(c,f.id,zone,t,reduced,null,decal);
}

export function drawIntruder(c,e,t,reduced,warning,lettering,line,decal){
  const {id,pattern}=e.intruder,{name,color}=intruders[id];
  const lead=pattern?pattern.zones[0].impact-t:0;
  if(pattern)for(const z of pattern.zones)intruderSkill(c,id,z,t,reduced,warning,decal);
  c.save();c.translate(e.x,e.y);
  const side=Math.cos(e.angle)<0?-1:1;
  const v=pattern?clamp((t-pattern.at)/.77,0,1):0;
  const frame=pattern?(lead>.04?4:5):e.moving?[1,2,3,2][Math.floor(e.stride*4)%4]:0;
  const lift=reduced?0:pattern?Math.sin(Math.PI*v)*23:Math.abs(Math.sin(e.stride*tau))*4;
  const tilt=pattern&&!reduced?(lead>0?-.14*v:.21*clamp(1+lead*4,0,1)):0;
  shadow(c,0,0,e.size*.45);
  c.save();c.globalCompositeOperation='lighter';
  const glow=(t-e.arrived)/.95;
  const flare=(age,x,y,w)=>id===0?burstArt(c,'violet',x,y,w,age):hd(c,id===1?'spark':'sunflare',age,x,y,w,w,.9);
  flare(glow,0,-34,228);
  if(lead>0)flare(v*.45,side*39,-54-lift,107);
  c.restore();
  cell(c,e.sheet,e.type,frame,0,-lift,e.size,side,tilt);
  line(c,0,-e.size-9-lift,94,8,e.hp/e.max,'#ff5145');
  lettering(c,name,0,-e.size-17-lift,25,color,'#321233');
  if(lead>0)lettering(c,intruders[id].art,0,25,21,'#fff8d1','#851028');
  c.restore();
}

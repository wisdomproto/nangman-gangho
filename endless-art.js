import {atlas,rider,cell,shadow} from './actors.js';
import {drawFoe,foeSheet} from './foes.js';
import {hd} from './hd-effects.js';
import {waveRadius,foeSizes} from './endless.js';
import {W,H} from './terrain.js';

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

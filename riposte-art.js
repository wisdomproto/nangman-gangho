import {rider} from './actors.js';
import {burstArt,frames,storm} from './impact-art.js';
import {riposteMotion} from './choreography.js';
import {footwork} from './riposte.js';

const unit=x=>Math.min(1,Math.max(0,x));
const trail=['jade','jade','fire','violet'];
function image(c,g,a,t,p,opacity){
  if(opacity<=0)return;
  const m=riposteMotion(a,t);
  c.save();c.translate(p.x,p.y);
  c.globalAlpha=opacity;
  rider(c,g.p.skin,g.p.ride,t,m.facing,0,false,m);
  c.restore();
}
function illusion(c,g,a,t){
  const age=t-a.at,o=a.origin,b=a.boss;
  // The decoy holds the dodge point as the real caster retreats.
  const fade=unit((.42-age)/.135);
  frames(c,'qi-currents',1,age*11,o.x,o.y-31,121,114,.59*fade);
  const k=unit((age-.07)/.216);
  for(const side of [-1,1]){
    const start=side<0?o:a.end;
    const x=start.x+(b.x-start.x)*k,y=start.y+(b.y-start.y)*k-42+side*67*Math.sin(k*Math.PI);
    const opacity=.97*Math.sin(Math.PI*k);
    burstArt(c,side<0?'ice':'violet',x,y,122,.12+.29*k,opacity);
    if(!g.reducedMotion)burstArt(c,'gold',x,y,65,.18,opacity);
  }
  // Keep the echo in front of its aura, even with a tall mounted sprite.
  const echo={x:o.x,y:o.y-13*Math.sin(Math.PI*unit(age/.42))};
  image(c,g,a,t,echo,.84*fade);
  if(!g.reducedMotion)burstArt(c,'ice',o.x,o.y-38,109,(age-.29)/.14,.74);
}
export function drawRiposte(c,g,a){
  const t=g.time,u=t-a.at;
  if(u<0)return;
  const p=a.origin;
  if(!g.reducedMotion){
    const wash=unit(1-u/.26);
    if(a.path!==3)image(c,g,a,a.at,p,wash*.58);
    burstArt(c,'gold',p.x,p.y-35,166,u/.3,.83);
    for(let j=4;j>=1;j--){
      const age=u-.027*j;
      if(age<0||age>a.span)continue;
      const q=footwork(a,age);
      const fade=unit((a.span-age)/.065);
      image(c,g,a,a.at+age,q,(.52-j*.09)*fade);
      burstArt(c,trail[a.path],q.x,q.y-33,84,.2+.14*j,.68*fade);
    }
  }
  if(a.path===3)illusion(c,g,a,t);
  if(a.path===1&&u<.34){
    const q=footwork(a,u),dx=q.x-p.x,dy=q.y-p.y;
    c.save();c.translate(p.x,p.y-39);c.rotate(Math.atan2(dy,dx));
    const d=Math.hypot(dx,dy);
    const n=Math.ceil(d/144);
    for(let j=0;j<n;j++){
      const phase=unit((u-j*.018)/.32);
      frames(c,'edge-flow',3,5*phase,(j+.5)*d/n,0,d/n+30,77,unit((1-phase)*3));
    }
    c.restore();
  }
}
export function drawRiposteHit(c,f,u,quiet,decal){
  c.translate(0,-f.lift);c.rotate(f.face);
  if(f.path<2){
    const grand=f.path===1;
    c.rotate(grand?-.58:.25);
    const span=grand?292:192;
    decal(c,0,0,span,92,'sword-aura',4,3,u*3,unit((1-u)*3));
    frames(c,'edge-flow',0,5*u,5,0,180,161,.97);
    if(grand&&!quiet){
      c.rotate(1.15);
      decal(c,3,0,247,85,'sword-aura',4,0,u*3,.85*unit((1-u)*3));
    }
    burstArt(c,'jade',0,0,151,u);
  }else if(f.path===2){
    c.rotate([.12,-.47,.36][f.index]);
    const d=f.last?166:113,k=unit(u*3.1);
    frames(c,'hand-forms',1,5*u,-42+38*k,0,d,d,.96);
    burstArt(c,'fire',4,0,d,u);
    if(f.last&&!quiet)storm(c,2,39,0,146,91,u);
  }else{
    c.rotate(-f.face);
    if(!quiet){
      for(const side of [-1,1])storm(c,1,side*25,19,187,91,u);
      frames(c,'qi-currents',1,5*u,0,0,185,171,.97);
    }
    burstArt(c,'violet',0,0,190,u);
    burstArt(c,'ice',0,0,139,u,.91);
  }
  burstArt(c,'gold',0,0,f.last?142:92,u*1.43,.85);
}
export function drawOpening(c,e,t){
  if(!e||e.hp<=0||e.seal>t||!(e.openUntil>t))return;
  const f=unit((e.openUntil-t)*5);
  for(let i=0;i<3;i++){
    const a=(t-e.openUntil)*7+i*2*Math.PI/3;
    burstArt(c,'gold',e.x+42*Math.cos(a),e.y-e.size-14+10*Math.sin(a),53,.12+.05*Math.sin(a),f);
  }
}

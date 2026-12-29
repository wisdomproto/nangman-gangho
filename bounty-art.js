import {burstArt,frames,scatter} from './impact-art.js';
import {trail} from './opening-arts.js';
import {heatGoal,armorHits,windowReady,counterTime,dodgeTime} from './bounty-combat.js';

const tau=Math.PI*2;
const tones=['gold','jade','violet','fire','plum','ice'];

// The same world-space effects are drawn around the actual skin in the wardrobe.
export function mantle(c,id,x,y,time,still){
  const t=still?.45:time;
  c.save();c.translate(x,y);
  if(id===0){
    for(let j=0;j<7;j++){
      const u=(j/7+t*.95)%1,d=(j-3)*13;
      burstArt(c,j%2?'fire':'gold',d*(.87+u*.28),-12-40*u*(.5+Math.abs(d)/38),40+Math.abs(d)*.8,.15+.77*u,Math.min(1,u*9)*.91);
    }
    for(const side of [-1,1]){
      c.save();c.scale(side,1);c.rotate(-1.06);
      trail(c,'sunEdge',.47+Math.sin(t*4)*.18,59,16,99,65,.82);
      c.restore();
    }
  }else if(id===1){
    for(const side of [-1,1]){
      c.save();c.scale(side,1);c.translate(12,-28);
      for(let j=0;j<4;j++){
        const k=t*3.3+j*.4;
        c.save();c.rotate(-.88+j*.34+Math.sin(k)*.13);
        const reach=85-j*12;
        frames(c,'edge-flow',3,1.7+Math.cos(k)*.77,reach*.29,0,reach*1.42,reach*.84,.94);
        c.restore();
      }
      burstArt(c,'ice',34,-13,77,.39+Math.cos(t*4)*.18,.92);
      c.restore();
    }
  }else{
    for(let j=0;j<2;j++){
      const a=t*2.7+j*Math.PI,side=Math.cos(a);
      c.save();c.translate(38*side,-39+Math.sin(a)*24);c.rotate(-.62+Math.sin(a)*.42);
      trail(c,'nightEdge',.46+.2*side,0,0,111,93,.88);
      burstArt(c,'violet',42*side,-9,60,.34+Math.sin(a)*.16);
      c.restore();
    }
    frames(c,'bloom-fall',3,(t*6)%6,0,-38,129,102,.62,true);
  }
  c.restore();
}

// Match the cue on the controls to the opening on the enemy. Drawn after
// player attacks so the time to dodge is still legible behind a large skill.
export function vulnerabilityFx(c,g){
  const s=g.bounty,b=g.boss,t=g.time,w=s.window;
  if(!b||b.hp<=0||(!w&&s.exposed<=t))return;
  const {id}=s,still=g.reducedMotion;
  const y=b.y-b.size*.46;
  c.save();c.translate(b.x,y);
  if(w&&!w.miss){
    const ready=windowReady(s,t),u=(t-w.at)/(w.until-w.at);
    if((id===0||id===2)&&ready){
      const flash=1-(w.until-t)/(id===0?counterTime:dodgeTime);
      const edge=id===0?'sunEdge':'nightEdge';
      trail(c,edge,still?.4:.14+.68*flash,0,0,226,89,.96);
      burstArt(c,tones[id],0,0,145,still?.32:flash);
    }else if(id===3){
      const v=w.hits/armorHits;
      frames(c,'edge-flow',1,1+v*3.6,0,0,139,112,.45+.39*v);
      if(ready)scatter(c,'gold',154,still?.36:(t*2)%1);
    }else if(id===5){
      const h=g.hero;
      c.save();c.translate(h.x-b.x,h.y-y-30);
      const energy=w.heat/heatGoal;
      for(const sign of [-1,1]){
        const spin=still?.37:u*2;
        burstArt(c,'fire',Math.cos(tau*spin)*sign*32,24*sign*Math.sin(spin*tau),100*energy,.25+.12*Math.sin(tau*spin),.8);
      }
      c.restore();
    }
  }
  if(t<s.exposed){
    const u=(t-s.brokenAt)/.62;
    if(u<1){
      burstArt(c,tones[id],0,0,184,u,still?.5:.91);
      if(!still){
        scatter(c,'gold',275,u);
        for(const side of [-1,1]){
          c.save();c.rotate(.73*side);
          trail(c,'sunEdge',u,(1-(1-u)**3)*77-35,0,237,117,.94);
          c.restore();
        }
      }
    }
    for(let i=0;i<3;i++){
      const a=tau*(i/3+(still?0:t*.62));
      burstArt(c,'gold',Math.cos(a)*31,Math.sin(a)*8-b.size*.58,31,.28+Math.sin(a)*.09);
    }
  }
  c.restore();
}

import {hd} from './hd-effects.js';
import {shadow} from './actors.js';
import {partnerCell,loadPartner} from './companion-sprites.js';
import {partners} from './companions.js';
import {frames,burstArt,slashArt,rakingCut,storm} from './impact-art.js';
import {cel} from './spirit-flight.js';
import {duetReady,ease,lerp,point} from './companion-combat.js';

const pi=Math.PI,sin=Math.sin;
const unit=x=>Math.min(1,Math.max(x,0));
const arc=u=>sin(pi*unit(u));
const beats=(t,times)=>6+times.filter(v=>v<=t).length;
const runs=[0,1,2,3,4,5],scamper=[1,2,3,2];
const flying=id=>id===2||id===5;
function run(id,phase){
  const cycle=id===1||id===3?scamper:runs;
  return cycle[Math.floor(phase*cycle.length)%cycle.length];
}
// Attack and return have different foot cycles. In particular, both of
// Soha's sword cuts actually take her through the target before she turns.
export function pose(p,time){
  const id=p.id,air=flying(id),a=p.play,t=time-(a?.at||0);
  const beat=air?time*(id===2?2.35:1.8):p.stride;
  let at=p,face=p.dir,frame=air||p.moving?run(id,beat):0;
  let up=air?17+sin(beat*2*pi)*3:p.moving?Math.abs(sin(beat*2*pi))*2:0;
  let tilt=p.moving?.046:sin(time*4)*.018;
  if(!a&&p.moving&&p.dash&&(id===1||id===3))frame=4+Math.floor(beat*4)%2;
  if(a){
    const {from,side,aim,span,strikes,duet}=a;
    const home=ease((t-span+.42)/.35);
    const life=1-ease((t-span+.57)/.38);
    at=from;face=side;tilt=0;
    if(id===1){
      const hit=strikes.at(-1).time,u=(t-hit+.205)/.21;
      at=lerp(from,point(aim,a.dir,-21),ease(u));
      up=arc(u)*30+arc(t/.29)*7;
      frame=t<hit-.205?beats(t,[.07,.17,.24]):t<hit-.07?9:t<hit+.08?10:11;
      tilt=sin(unit(u)*pi*2)*.16;
    }else if(id===2){
      frame=t<.38?beats(t,[.085,.16,.245,.32]):t<(duet?.79:.57)?[10,11,9][Math.floor(t*17)%3]:run(id,beat);
      up+=23*ease(t/.22)*life;
      at=point(from,a.dir,-10*arc((t-.25)/.49));
    }else if(id===3){
      const u=(t-.2)/.27;
      at=lerp(from,a.crash,ease(u));
      frame=beats(t,[.09,.21,.39,.548,.62]);
      up=arc((t-.3)/.29)*37+arc((t-.59)/.12)*5;
      tilt=-arc((t-.26)/.28)*.19;
    }else if(id===4){
      const again=t>.38,i=again?1:0,z=strikes[i],u=(t-z.time+.136)/.18;
      at=lerp(z.start,z.end,ease(u));face=again?-side:side;
      up=arc(u)*(again?17:29);
      frame=beats(t,[.065,.125,.214,.29,.36]);
      if(again)frame=beats(t-.38,[.035,.066,.1,.167,.24]);
      if(t>.78){frame=0;face=side}
    }else if(id===5){
      at=point(from,a.beam,-8*arc((t-.32)/.61));
      frame=t<.34?beats(t,[.085,.17,.24,.305]):t<(duet?.99:.78)?[9,10,10][Math.floor(t*18)%3]:11;
      up+=10*arc(t/.33);tilt=unit(t/.3)*a.side*Math.sin(a.beam)*.36*life;
    }else{
      const jab=(t-.29)/.095;
      frame=t<.29?beats(t,[.067,.14,.21]):jab<strikes.length-1?9+Math.floor((jab%1)*3):11;
      at=point(from,a.dir,(24+6*Math.cos(2*pi*jab))*ease((t-.16)/.105)*life);
      up=arc((t-.1)/.21)*10;
    }
    if(home>0){
      const dist=Math.hypot(p.x-at.x,p.y-at.y);
      if(dist>31){
        face=home<.935?(p.x<at.x?-1:1):p.dir;
        frame=run(id,home*1.48);up+=arc(home)*12;
      }else if(home>.33)frame=air?run(id,beat):0;
      at=lerp(at,p,home);
    }
  }
  return {x:at.x,y:at.y,up,face,frame,tilt};
}

function slash(c,p,angle,size,color,u,straight=false){
  if(u<0||u>=1)return;
  c.save();c.translate(p.x,p.y-27);c.rotate(angle);
  if(straight)rakingCut(c,size,u,color);
  else slashArt(c,size,u,color);
  c.restore();
}
// Two parallel four-frame strips. Interpolate down one column, never across
// the seam between the jade current and the petal trail.
function stream(c,pink,u,x,w,h,alpha){
  const phase=unit(u)*3,row=Math.floor(phase),mix=phase-row;
  const t=(row*2+Number(pink))/8;
  if(!hd(c,'party-stream',t,x,0,w,h,alpha*(1-mix)))return false;
  if(mix>0)hd(c,'party-stream',t+.25,x,0,w,h,alpha*mix);
  return true;
}
function ribbon(c,z,u,pink=false,opacity=.85){
  if(u<0||u>=1)return;
  const l=Math.hypot(z.end.x-z.start.x,z.end.y-z.start.y);
  c.save();c.translate(z.start.x,z.start.y-26);c.rotate(z.dir);
  const alpha=opacity*unit(5-5*u);
  if(!stream(c,pink,u,l*.5,l*1.08,100,alpha))frames(c,'edge-flow',pink?2:3,5*u,l*.48,0,l*1.25,134,alpha);
  c.restore();
}
function afterimage(c,id,pos,face,frame,alpha,elevation=0){
  if(alpha<=.01)return;
  c.save();c.globalAlpha*=alpha;
  partnerCell(c,id,frame,pos.x,pos.y-elevation,partners[id].size,face);
  c.restore();
}
function strikeFX(c,a,z,t,quiet){
  const s=t-z.time;
  if(s<-.55||s>.72)return;
  const {x,y}=z.end,duet=a.duet,color=partners[a.id].color;
  if(z.type==='shadow'){
    const u=(s+.105)/.18;
    if(u>=0&&u<1.27){
      const face=Math.cos(z.dir)<0?-1:1;
      const frame=u<.28?8:u<.58?9:u<.8?10:11;
      const echo=unit((1.27-u)*3)*unit(u*5);
      if(!quiet)afterimage(c,1,lerp(z.start,z.end,ease(u-.17)),face,9,.36*echo,20*arc(u-.17));
      afterimage(c,1,lerp(z.start,z.end,ease(u)),face,frame,.91*echo,20*arc(u));
    }
    ribbon(c,z,(s+.095)/.36);
    slash(c,a.aim,z.dir+.8,147,color,(s+.044)/.26,true);
  }else if(z.type==='sickle'){
    const u=(s+.1)/.56,size=duet?296:187;
    if(duet)ribbon(c,z,(s+.18)/.48);
    // Keep the painted vortex tight. The larger outer cut sweeps in from behind.
    const core=duet?185:size;
    frames(c,'party-effects',0,u*5,x,y-27,core,core,unit((1-u)*4));
    if(duet&&!quiet)slash(c,z.end,z.dir+pi-.4,size*.85,color,(s-.04)/.36);
    slash(c,z.end,z.dir-.4,size*.92,color,(s+.065)/.33);
    burstArt(c,'jade',x,y-26,size*.68,s/.46);
  }else if(z.type==='feather'){
    const u=1+s/z.flight;
    if(s<0&&u>=0){
      const w=duet?108:94;
      c.save();c.translate(z.pos.x,z.pos.y);c.rotate(z.dir);
      frames(c,'party-effects',1,5*u,-w*.34,0,w,w,1);
      if(!quiet)frames(c,'impact-wisp',0,1.4,0,0,27,27,.85);
      c.restore();
    }
    burstArt(c,z.i%2?'violet':'gold',x,y-31,duet?113:90,s/.36);
    if(duet&&z.i===9)burstArt(c,'feather',x,y-31,179,s/.46);
  }else if(z.type==='charge'){
    if(s<0||s>.43)return;
    slash(c,lerp(z.start,z.end,ease(s/.27)),z.dir+.7,125,'#ffb42e',s/.43,true);
    if(!quiet)for(let i=0;i<4;i++){
      const u=(s-.06*i)/.28,loc=lerp(z.start,z.end,ease(i/4));
      burstArt(c,'fire',loc.x,loc.y-8,79,u,.72);
    }
  }else if(z.type==='hammer'||z.type==='fault'){
    const main=z.type==='hammer',u=(s+(main?.149:.09))/.57;
    if(!main)slash(c,lerp(a.crash,z.end,.5),z.dir+.8,137,'#ff902c',(s+.15)/.34,true);
    const size=main?218:195;
    frames(c,'party-effects',2,5*u,x,y-34,size,size,unit((1-u)*4));
    burstArt(c,main?'gold':'fire',x,y-13,size*.77,s/.47);
  }else if(z.type==='petal'||z.type==='twin'){
    const twin=z.type==='twin',u=(s+.136)/.18;
    if(!quiet&&!twin&&u>0&&u<1.3){
      for(let i=1;i<=2;i++){
        const k=u-i*.18;
        if(k>0)afterimage(c,4,lerp(z.start,z.end,ease(k)),z.reverse?-a.side:a.side,k<.62?9:10,(.57-.155*i)*unit((1.3-u)*3),arc(k)*20);
      }
    }
    ribbon(c,z,(s+.13)/.42,true);
    slash(c,a.aim,z.dir+(z.reverse?.86:-.68),twin?237:174,twin?'#ffdd74':color,(s+.076)/.35);
    burstArt(c,'plum',a.aim.x,a.aim.y-27,127,s/.29,.73);
  }else if(z.type==='bloom'){
    const u=(s+.12)/.68;
    frames(c,'bloom-fall',0,5*u,x,y-41,265,238,unit((1-u)*6));
    if(!quiet)frames(c,'bloom-fall',3,5*u,x,y-48,334,249,unit((1-u)*3));
    burstArt(c,'gold',x,y-30,147,s/.46);
  }else if(z.type==='breath'){
    const u=(s+.078)/.335;
    if(u<0||u>=1)return;
    const l=Math.hypot(z.start.x-x,z.start.y-y);
    c.save();c.translate(z.start.x,z.start.y);c.rotate(z.dir);
    const w=l*(.64+.36*ease(u/.26));
    if(z.i%2)c.scale(1,-1);
    if(!stream(c,false,u,w*.5,w*1.07,duet?139:122,unit(3-3*u))){
      frames(c,'edge-flow',3,u*5,w*.5,0,w*1.16,duet?188:143,unit(4-4*u));
      if(duet||!quiet)storm(c,3,w*.5,0,w,102,u,.65);
    }
    c.restore();
    if(z===a.strikes.at(-1))burstArt(c,'jade',a.aim.x,a.aim.y-31,153,s/.39,.76);
  }else if(z.type==='lance'){
    const l=Math.hypot(z.start.x-x,z.start.y-y),u=(s+.13)/.31;
    if(u<0||u>=1)return;
    c.save();c.translate(z.start.x,z.start.y-26);c.rotate(z.dir);
    // The point passes through the enemy on the damage beat. Only the
    // scattered crystals linger as the next tine crosses its path.
    const aim=l-132,tip=s<0?aim*ease(u*.31/.13):aim+132*ease(s/.08);
    const w=Math.min(375,tip*1.08),alpha=unit(9*u)*unit(4-4*u);
    if(!hd(c,'party-lance',u,tip-.413*w,0,w,98,alpha))
      frames(c,'party-effects',3,u*5,tip-.4*w,0,w,74,alpha);
    c.restore();
  }else if(z.type==='glacier'){
    const u=(s+.077)/.62;
    const fall=ease((s+.22)/.21);
    if(s<.15&&s>=-.22){
      const phase=unit((s+.22)/.37);
      c.save();c.translate(x,y-134-165*(1-fall));c.rotate(pi/2);
      if(!hd(c,'party-lance',.22+.78*phase,0,0,290,244,unit(1-s/.15)))
        frames(c,'party-effects',3,1+4*phase,0,0,217,165,unit(1-s/.15));
      c.restore();
    }
    frames(c,'bloom-fall',1,5*u,x,y-57,305,242,unit(5-5*u));
    burstArt(c,'ice',x,y-30,226,s/.46,.76);
  }
}

function spirit(c,a,t){
  const u=(t-.274)/.91;
  if(u<0||u>=1)return;
  const step=point(a.mouth,a.beam,355*u),w=123+67*arc(u);
  cel(c,'twin-spirits',0,Math.floor(u*12)%6,step.x,step.y-24*sin(u*pi*3),
    w,a.side,Math.sin(a.beam)*a.side*.75-.29*Math.cos(u*pi*3),unit(7*u)*unit(6-6*u));
}
// Draw the long stream behind the caster, on top of the enemy formation.
export function drawBreath(c,g){
  const a=g.pet.play,t=g.time-a.at;
  for(const z of a.strikes)strikeFX(c,a,z,t,g.reducedMotion);
  if(a.duet)spirit(c,a,t);
}
export function drawCompanion(c,g,label){
  const p=g.pet,id=p.id,art=partners[id],a=p.play;
  const q=pose(p,g.time),t=g.time-(a?.at||0),size=art.size;
  loadPartner(id);
  c.save();c.imageSmoothingQuality='medium';
  shadow(c,q.x,q.y+1,size*(flying(id)?.32:.39));
  if(a){
    if(a.duet){
      burstArt(c,'gold',a.h.x,a.h.y-31,118,t/.41,.75);
      const u=t/.6;
      if(u>=0&&u<1)frames(c,'impact-wisp',0,u*5,a.from.x,a.from.y-33,147,147,unit(4-4*u));
    }
    if(id!==5)for(const z of a.strikes)strikeFX(c,a,z,t,g.reducedMotion);
  }
  partnerCell(c,id,q.frame,q.x,q.y-q.up,size,q.face,q.tilt);
  const top=q.y-q.up-size;
  const fade=a?unit((t-a.span+.36)*4):1;
  if(fade>0){
    c.globalAlpha=fade;
    if(!g.partnerPreview&&duetReady(g.p,p,g.time))label(c,'✦',q.x,top-4,16,'#ffea78','#74330d');
    else label(c,'◆',q.x,top-5,10,'#84ffdf','#155241');
  }
  if(a?.duet&&!g.partnerPreview&&t<1.22){
    c.globalAlpha=unit(t*10)*unit((1.22-t)*4);
    label(c,'합격 · '+art.team,a.h.x,a.h.y-104-ease(t/.24)*10,17,'#fff39a','#622311');
  }
  c.restore();
}

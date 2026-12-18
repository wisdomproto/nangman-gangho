import {drawSuns,gatherSuns} from './nine-suns.js';
import {prepareDragon,drawDragon,gatherDragon,dragonContact,dragonBurst,dragonWave} from './dragon.js';
import {preparePrism,prismCharge,prismHit} from './prism.js';
import {drawWind} from './whirlwind.js';
import {fingertip,drawRay} from './rays.js';
import {handForm} from './forms.js';
import {electric} from './elements.js';
import {sheets,spiritSheet,tint,flightLift,drawSpirit,orbit,wake,cutMotion} from './technique-effects.js';
import {burstArt,scatter,storm} from './impact-art.js';
import {azureRig,drawPair,twinImpact} from './twin-flight.js';
import {inkDraw,nineBlades,inkContact,thunderCage} from './finishing-arts.js';
import {atlas,cell,shadow,rider} from './actors.js';
import {cel} from './spirit-flight.js';
import {drawFoe,drawFallen,foeSheet} from './foes.js';
import {raidContact,raidStrike,vaultWind} from './raid-effects.js';
import {foeArt} from './keepers.js';
import {foeWindup,foeStrike,keeperStrike,heroVisibility} from './foe-effects.js';
import {masterBody,masterPose,duelStrike,duelContact,windMaster,chiefSheets} from './duel-art.js';
import {arenaView,court,treasure,arenaFlare,arenaMotes} from './arena-art.js';
import {recoilPose,strikeAge} from './reactions.js';
import {refract,prepareRefraction} from './shockwave.js';
import {lamps,illuminate,figure,lightPool} from './lighting.js';
import {blinkId,seekerId,sunStats} from './codex.js';
import {strikeHeight} from './combat.js';
import {W,H,terrain,clamp,overview} from './terrain.js';

const tau=Math.PI*2;
const gateScale=4/3;
const unit=t=>clamp(t,0,1);
const ease=t=>1-(1-unit(t))**3;
const lit={};
function prepareSheet(img,n){
  const count=n,rows=img==='dragon-hunt'?3:img==='swords'?2:img==='qi'||sheets.includes(img)?6:['ultimates','meridians','impacts','resonance'].includes(img)?5:4;

  const soften=img===spiritSheet||rows>=5||['blink','seeker','glacier','thunder','swords','fissure','sword-aura','whirlwind','wind-core','meridian-rays','dragon-burst','dragon-hunt','nine-suns','solar-burst','arena-arts'].includes(img);
  const emblem=img.startsWith('chief-fx-');
  const src=atlas[img],el=document.createElement('canvas');
  el.width=src.width;el.height=src.height;
  const dc=el.getContext('2d');dc.drawImage(src,0,0);
  const pixels=dc.getImageData(0,0,el.width,el.height),p=pixels.data;
  // Premultiply the black-backed luminous sheets against the actual floor.
  for(let i=0;i<p.length;i+=4){
    const max=Math.max(p[i],p[i+1],p[i+2]);
    if(max<11){p[i+3]=0;continue}
    if(emblem){
      // Uneven sprite bounds are applied by the emblem renderer.
      p[i+3]=Math.min(255,(max-9)*3.15);continue;
    }
    let feather=1;
    if(soften){
      const u=(i/4%src.width)*count/src.width%1,v=Math.floor(i/4/src.width)*rows/src.height%1;
      feather=unit(Math.min(u,v,1-u,1-v)*16);
    }
    // Preserve the dark red mane, scales and teeth in the painted dragon.
    if(img===spiritSheet){
      // Keep internal ink, soften the black matte on the feather tips.
      p[i+3]=Math.min(255,(max-12)*2.05)*Math.min(1,feather*1.55);
      for(let j=0;j<3;j++)p[i+j]*=1+.67*(255-max)/max;
      continue;
    }
    if(img==='dragon-hunt'){
      p[i+3]=Math.min(255,(max-8)*2.96)*Math.min(1,feather*1.5);
      p[i]+=Math.max(0,92-max)*.67;
      continue;
    }
    // Use a warm falloff for the soft corona on pale terrain. The
    // brightest pixels stay opaque so each small core remains visible.
    if(img==='nine-suns'||img==='solar-burst'){
      p[i+3]=Math.min(255,(max-9)*2.42)*feather;
      p[i]+=(255-max)*.61;
      p[i+1]=1.11*p[i+1]+(255-max)*.046;
      continue;
    }
    // Retain the shadows of the vortex on pale snow. The darkest edges
    // have enough opacity to keep adjacent strands distinct in motion.
    if(img==='wind-core'){
      p[i+3]=Math.min(240,(max-9)*3.6)*feather;continue;
    }
    p[i+3]=Math.min(255,(max-9)*1.45)*feather;
    for(let j=0;j<3;j++)p[i+j]=255*(p[i+j]-6)/(max-6);
  }
  dc.putImageData(pixels,0,0);
  if(img==='solar-burst')return lit[img]=prepareSunBurst(el);
  // Tiny, rotating sprites otherwise skip most of the source pixels and
  // scintillate. Filter the two dense layers once instead of per sword.
  if(img==='swords'||img==='sword-aura'){
    const small=document.createElement('canvas');
    small.width=128*count;small.height=128*rows;
    const ctx=small.getContext('2d');ctx.imageSmoothingQuality='high';
    ctx.drawImage(el,0,0,small.width,small.height);
    if(img==='swords')return lit[img]={sheet:small,rows,count};
    lit['sword-fire']={sheet:small,rows,count};
  }
  return lit[img]={sheet:el,rows,count};
}
// Blend premultiplied colours into a transparent sheet. Blending two
// translucent frames on the floor would dim all nine white cores at once.
// Each blast now costs a single draw, even between painted frames.
function prepareSunBurst(source){
  const rate=3,tile=168,cols=4,rows=12;
  const sheet=document.createElement('canvas');
  sheet.width=cols*tile;sheet.height=rows*tile;
  const c=sheet.getContext('2d'),w=source.width/4,h=source.height/4;
  c.imageSmoothingQuality='high';c.globalCompositeOperation='lighter';
  for(let i=0;i<=15*rate;i++){
    const a=i/rate;
    for(let n=Math.floor(a);n<=Math.ceil(a);n++){
      c.globalAlpha=1-Math.abs(a-n);
      c.drawImage(source,n%4*w,Math.floor(n/4)*h,w,h,i%cols*tile,Math.floor(i/cols)*tile,tile,tile);
    }
  }
  // Bake a separate warm halo behind each detonation, without taking
  // nine slots from the scene lighting budget.
  const glow=lightPool('#ff781a');
  c.globalCompositeOperation='destination-over';
  for(let i=0;i<10*rate;i++){
    c.globalAlpha=.87*Math.sin(Math.PI*i/(10*rate));
    c.drawImage(glow,i%cols*tile,Math.floor(i/cols)*tile,tile,tile);
  }
  return {sheet,count:cols,rows,rate};
}
// Do the one-time pixel conversion during loading, before the first impact.
export async function prepareEffects(onProgress){
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)prepareRefraction();
  const special={'gold-dragon':prepareDragon,prism:preparePrism};
  const release=['glacier','thunder','swords','fissure','sword-aura','whirlwind','wind-core','meridian-rays','dragon-burst','dragon-hunt','nine-suns','solar-burst',spiritSheet,...sheets];
  if(atlas['arena-arts'])release.push('arena-arts');
  const steps=['particles',...Object.keys(special),'forces','ultimates','meridians','impacts','resonance','qi','blink','seeker',...release];
  let frame=performance.now();
  for(const [i,name] of steps.entries()){
    if(name==='particles')makeParticles();
    else if(!lit[name]){
      if(special[name])lit[name]=special[name](atlas[name]);
      else prepareSheet(name,name==='swords'?2:name==='ultimates'?5:4);
    }
    if(name==='dragon-hunt')azureRig(lit['gold-dragon'],lit[name].sheet);
    if(special[name]||release.includes(name))delete atlas[name];
    onProgress?.(i+1,steps.length);
    // Let the browser present progress between CPU-heavy sprite conversions.
    if(performance.now()-frame>10){
      await new Promise(requestAnimationFrame);
      frame=performance.now();
    }
  }
}
export function decal(c,x,y,w,h,img,n,row,f,alpha=1,anchor=.5){
  const {sheet:src,count,rows,rate}=lit[img]||prepareSheet(img,n);
  const fr=rate?Math.round(clamp(f,0,15)*rate):img==='wind-core'?f:clamp(f,0,count-1);
  const ix=Math.floor(fr),blend=fr-ix;
  const cw=src.width/n,ch=src.height/rows;
  c.save();
  for(let i=0;i<=1;i++){
    const a=(i?blend:1-blend)*alpha;
    if(a<=.002)continue;
    const col=(ix+i)%n,r=(row+Math.floor((ix+i)/n))%rows;
    c.globalAlpha=unit(a);
    c.drawImage(src,col*cw+2,r*ch+2,cw-4,ch-4,x-w*anchor,y-h/2,w,h);
  }
  c.restore();
}
export function prepareSpirits(){
  for(const name of ['duel-spirits',...chiefSheets.map(s=>s[1])]){
    if(!lit[name]&&atlas[name])prepareSheet(name,4);
  }
}
// Bake small, independently timed particle flipbooks once, off the combat clock.
// Every cell samples the same moving embers and curled strands at a different age.
function makeParticles(){
  if(lit.embers)return;
  function bake(name,count,paint){
    const sheet=document.createElement('canvas');
    sheet.width=4*112;sheet.height=count/4*112;
    const c=sheet.getContext('2d');
    for(let i=0;i<count;i++){
      c.save();c.translate((i%4+.5)*112,(Math.floor(i/4)+.5)*112);
      c.beginPath();c.rect(-54,-54,108,108);c.clip();
      paint(c,(i+.45)/count);c.restore();
    }
    lit[name]={sheet,count,rows:count/4};
  }
  function glow(c,x,y,r,first,last){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,first);g.addColorStop(.54,last);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  for(const [name,cold] of [['mist',true],['aura',false]])bake(name,16,(c,t)=>{
    c.globalAlpha=.68*(1-t)**1.32;
    for(let i=0;i<5;i++){
      const a=i*2.4+1.98*t;
      const x=10-20*t+Math.cos(a)*(4+14*t),y=Math.sin(a)*(3+17*t);
      glow(c,x,y,12+15*t,cold?'#faffff':'#fffad8',cold?'#34bffab3':'#ffab22b8');
    }
    for(let i=0;i<4;i++){
      const s=i%2?1:-1,d=5+t*9;
      c.globalAlpha=(1-t)*.9;
      c.fillStyle=i<2?'#fff':cold?'#71faff':'#fff57a';
      const x=(i-1)*10-23*t,y=s*d*(.5+Math.sin(5*t+i));
      c.beginPath();c.moveTo(x+7,y);c.quadraticCurveTo(x-5,y+4*s,x-17,y+s*d*.8);
      c.quadraticCurveTo(x-3,y+7*s,x+7,y);c.fill();
    }
  });
  bake('embers',20,(c,t)=>{
    c.globalAlpha=unit(t*10)*unit((1-t)*2.2);
    const rise=24*t,base=30-rise;
    glow(c,0,base-13,36*(1-.48*t),'#fff982','#ff510080');
    for(let i=0;i<9;i++){
      const k=unit((t-(i%3)*.038)*1.14);
      if(!k||k>=1)continue;
      const a=i*2.4,u=Math.sin(k*9+a),v=Math.cos(k*13-a);
      const x=Math.sin(a)*(.4+k)*21+5*u;
      const len=(25+28*(.5+.5*Math.cos(a)))*Math.sin(Math.PI*Math.sqrt(k));
      const r=(5+5*(.5+.5*Math.sin(a)))*(1-k**2);
      c.save();c.translate(x,base-6*i%13);
      for(const [scale,color] of [[1.12,'#ff3816'],[.84,'#ff9616'],[.5,'#fff268'],[.28,'#fffde1']]){
        const w=r*scale,h=len*scale;
        c.fillStyle=color;c.beginPath();c.moveTo(0,0);
        c.bezierCurveTo(-w*1.9,-h*.16,u*w,-h*.53,v*11,-h);
        c.bezierCurveTo(v*7+w,-h*.48,w*2.2,-h*.27,0,0);c.fill();
      }
      c.restore();
    }
    for(let i=0;i<12;i++){
      const x=Math.cos(2.4*i)*(8+38*t),y=25-(40+29*Math.sin(4.85*i))*t;
      c.fillStyle=i%2?'#ff7422':'#fff780';c.fillRect(x,y,2,5);
    }
  });
}
function particle(c,name,size,u,alpha){
  // Four columns per sheet. Adjacent cells share sub-frame weights, even at row boundaries.
  decal(c,0,0,size,size,name,4,0,u*(lit[name].count-1),alpha);
}
// The short cutting flash points along the final blow. The heavier flecks
// leave the flash at different speeds and fall back through the sparks.
function finishingBlow(c,f,u){
  c.save();c.translate(f.x,f.y);
  if(u<.42){
    c.save();c.rotate(f.dir);
    const k=u/.42;
    decal(c,0,0,174+204*ease(k),91-50*k,'sword-aura',4,3,3*k,1-k*k);
    c.restore();
  }
  c.rotate(f.dir);
  burstArt(c,'gold',0,0,449,u,.91);
  c.restore();
}
function lettering(c,msg,x,y,size,color,outline='#462013'){
  c.font=size+'px Jua, sans-serif';c.lineJoin='round';c.lineWidth=Math.max(2.3,size*.19);
  c.textAlign='center';c.strokeStyle=outline;c.strokeText(msg,x,y);
  c.fillStyle=color;c.fillText(msg,x,y-1);
}
function line(c,x,y,w,h,frac,tint){
  c.fillStyle='#402527';c.beginPath();c.roundRect(x-w*.5-1.5,y-1.5,w+3,h+3,2);c.fill();
  c.fillStyle=tint;c.fillRect(x-w*.5,y,w*frac,h);
  c.fillStyle='#fff6';c.fillRect(x-w*.5,y,w*frac,h*.38);
}
// Hold the outstretched frame through the last visible pulse, then ease
// the torso back into place before the feet are allowed to move.
function releasePose(act,age){
  const after=age-act.wind,k=unit(age/act.wind);
  const gather=Math.sin(k*Math.PI*.75);
  const thrust=ease((after+.075)/.11),settle=ease((after-act.hold+.13)/.14);
  const brace=thrust*(1-settle);
  const burst=after<0?0:Math.exp(-after*13);
  const pulse=act.id===6&&after>=0&&after<.32?Math.sin(after*Math.PI/.14)**2:0;
  const reach=-3*gather*(1-thrust)+(9+5*burst+4*pulse)*brace;
  return {frame:thrust>.12?5:4,x:Math.cos(act.a)*reach,y:Math.sin(act.a)*reach+2.6*gather*(1-thrust)-1.5*brace,
    tilt:-.13*gather*(1-thrust)+(.092+.075*burst+.048*pulse)*brace};
}
function hero(c,g,lights,visibility=0){
  const t=g.time,h=g.hero,act=h.state;
  const counter=t-(g.arena?.counterAt??-1);
  let m,face=h.angle;
  if(counter<.26){
    face=Math.atan2(g.boss.y-h.y,g.boss.x-h.x);
    const reach=Math.sin(Math.PI*ease(counter/.26));
    m={frame:counter<.043?4:5,x:Math.cos(face)*reach*17,y:Math.sin(face)*reach*12-4*reach,tilt:.2*reach};
  }else if(act&&[2,3,4,26,40,44,48,50].includes(act.id))m=handForm(act,t);
  else if(act?.id===blinkId){
    const hit=t-act.at-act.wind,reach=ease((hit+.036)/.068)*(1-ease((hit-.045)/.132));
    const rise=hit<0?Math.sin(Math.PI*(t-act.at)/act.wind):0;
    m={frame:hit<-.016?4:5,x:Math.cos(act.a)*reach*11,y:Math.sin(act.a)*reach*9-rise*7,tilt:.17*reach-.08*rise};
  }else if(h.dash?.kick){
    const u=unit((t-h.dash.at)/.177);
    m={frame:5,x:Math.cos(h.dash.a)*9,y:-Math.sin(u*Math.PI)*24,tilt:.35*Math.sin(u*Math.PI)};
  }else if(act?.hold)m=releasePose(act,t-act.at);
  else if(act){
    const age=t-act.at,after=act.strikeAt===undefined?age-act.wind:strikeAge(t-act.strikeAt);
    const k=ease(age/act.wind),force=ease((after+.056)/.102)*(1-ease((after-.032)/.21));
    const push=force*14-k*3*(1-unit(after/.2));
    m={frame:after<-.026?4:after<.122?5:0,x:Math.cos(act.a)*push,y:Math.sin(act.a)*push-3*k+3*force,tilt:(-.07*k+.17*force)};
  }
  const pose=recoilPose(h,t);
  const flash=unit((h.hurt-t)/.12)*((g.boss?.chief||g.boss?.master)?.51:1);
  const draw=ctx=>{
    ctx.translate(pose.dx,0);ctx.rotate(pose.tilt);ctx.scale(1+pose.squeeze,1-pose.squeeze);
    rider(ctx,g.p.skin,g.p.ride,t,face,h.stride,h.moving,m);
  };
  if(visibility){
    c.save();c.translate(h.x,h.y-pose.up);c.globalAlpha*=visibility;draw(c);c.restore();
  }else figure(c,lights,h.x,h.y,112,32,pose.up,flash,draw);
  line(c,h.x,h.y-(g.p.ride===4?84:115),53,5,h.hp/g.status.max,'#5bea7a');
  if(g.ally&&!visibility){
    const e=g.boss;
    const dx=g.lane?e.x+94:clamp(e.x+94,70,W-70),dy=e.y-56;
    const k=(t-e.seal+2.05)%1;
    shadow(c,dx,dy,23);
    cell(c,'cast',0,k>.49?5:4,dx,dy-4*Math.sin(k*Math.PI),68,-1);
    if(k>.4)decal(c,dx-56,dy-26,153,108,'forces',4,1,(k-.4)*5);
  }
}
// Enemy-only sheet. The orb's bright core and the bases of the ground attacks
// stay fixed as the surrounding flames and debris change from frame to frame.
function hostile(c,row,frame,x,y,w,h,opacity=1,dir=0){
  const pic=atlas.hostile,cw=pic.width/4,ch=pic.height/4;
  const f=clamp(frame,0,3),first=Math.floor(f),mix=f-first;
  c.save();c.translate(x,y);c.rotate(dir);
  for(let n=first;n<=Math.min(first+1,3);n++){
    const alpha=(n===first?1-mix:mix)*opacity;
    if(alpha<.004)continue;
    const ax=row===1?[.61,.70,.74,.71][n]:.5,ay=[.52,.5,.77,.68][row];
    c.globalAlpha=unit(alpha);
    c.drawImage(pic,n*cw+3,row*ch+4,cw-6,ch-8,-ax*w,-ay*h,w,h);
  }
  c.restore();
}
function enemyWindup(c,e,t,reduced){
  const a=e.cast;
  if(!a||a.done||a.signature!==undefined)return;
  if(e.raider)return vaultWind(c,e,t,reduced);
  if(e.region!=null&&foeWindup(c,e,t,reduced))return;
  const k=unit((t-a.at)/(a.impact-a.at));
  if(e.kind===1){
    // The destination is recorded at the start of the cast. Moving evades the shot.
    const x=e.x+Math.cos(e.angle)*17,y=e.y-e.size*.52-8;
    const dx=a.x-x,dy=a.y-28-y,f=unit((k-.30)/.70);
    const size=(.44+.56*ease(k/.35))*66;
    hostile(c,1,k*2.3,x+dx*f,y+dy*f-18*Math.sin(Math.PI*f),size,size,k*5,Math.atan2(dy,dx));
  }else if(e.kind===0){
    const v=unit((k-.63)/.37);
    if(v)hostile(c,0,v*.94,e.x+(a.x-e.x)*v,e.y-22+(a.y-e.y)*v,87,70,v*.87,e.angle);
  }else if(e.boss){
    const size=e.size*(.38+.54*k);
    hostile(c,3,.1+k*.74,e.x+Math.cos(e.angle)*28,e.y-31+Math.sin(e.angle)*23,size,size,k*.96);
  }
}
function regionalBody(c,e,pose,img,t){
  c.translate(pose.dx,0);c.rotate(pose.tilt);c.scale(1+pose.squeeze,1-pose.squeeze);
  drawFoe(c,img,e,t);
}
function foe(c,e,t,lights){
  const hit=e.recoil;
  let x=e.x,base=e.y;
  if(hit?.anchor&&t-hit.at<.1&&!((e.master||e.chief||e.cast?.legs?.length)&&e.cast)){
    const age=strikeAge(t-hit.at);
    t=hit.at+age;
    // The collision body keeps moving. Catch up visually as the blade releases.
    const blend=(1-age/.1)**2;
    x+=(hit.anchor.x-x)*blend;base+=(hit.anchor.y-base)*blend;
  }
  const a=e.cast,k=a?unit((t-a.at)/(a.impact-a.at)):0;
  const impact=a?unit((t-a.impact+.07)/.15):0;
  const action=a?(impact>.52?5:4):e.moving?[1,2,3,2][Math.floor(e.stride*4)%4]:0;
  const pose=recoilPose(e,t);
  const push=-6*k+20*impact,side=Math.cos(e.angle)<0?-1:1;
  const regional=e.raider?atlas[e.raider.sheet]:e.region!=null&&atlas[foeSheet(e.region)];
  const bob=regional||e.frozen>t?0:(e.moving?Math.abs(Math.sin(e.stride*tau))*5:Math.sin(t*3+e.stride)*1.3)
    +(e.kind===1?8+3*Math.sin(t*4+e.stride):0);
  const special=(e.master||e.chief)&&a?masterPose(a,t):null;
  const air=pose.up+(special?.air||a?.air||0),y=base-bob-air;
  c.save();
  if(e.arrived)c.globalAlpha*=unit((t-e.arrived)*3.2);
  figure(c,lights,x,base,e.size,e.size*.37,air,unit((e.hurt-t)/.088),ctx=>{
    if(e.master||e.chief){
      ctx.save();ctx.translate(pose.dx,-bob);ctx.rotate(pose.tilt);
      const painted=masterBody(ctx,e,side,special);
      ctx.restore();
      if(painted)return;
    }
    if(regional)return regionalBody(ctx,e,pose,regional,t);
    ctx.translate(Math.cos(e.angle)*push+pose.dx,Math.sin(e.angle)*push-6*k*(1-impact)-bob);
    ctx.rotate(pose.tilt);ctx.scale(1+pose.squeeze,1-pose.squeeze);
    cell(ctx,e.sheet,e.type,action,0,0,e.size,side,-.08*k+.26*impact+Math.sin(e.stride*tau)*.048);
  });
  c.restore();
  if(!e.ore&&!e.guardCaptain&&e.hp<e.max&&e.hp>0)line(c,x,y-e.size-6,e.size*.68,3,e.hp/e.max,'#ff4d44');
  if(a&&!a.done){
    const top=y-e.size-(e.guardCaptain?54:e.hp<e.max?15:7);
    const charge=a.signature==='throw'?unit((t-a.at)/(a.release-a.at)):k;
    line(c,x,top,e.boss?72:38,e.boss?7:5,charge,charge>.82?'#ff4763':'#ffc331');
    if(e.boss)lettering(c,'!',x,top-7,28,'#ffdf57');
  }
}
// The bright crest occupies the right third of the four blue frames. Keep that
// crest on the target's torso, including when the hero is riding above the ground.
function swordArc(c,origin,ride,dir,tx,ty,age,basic=false){
  const pre=age<0,reach=pre?unit(1+age/.11):1;
  if(reach<=0)return;
  const u=unit(age/(basic?.225:.285)),fade=1-unit((u-.43)/.57);
  const dy=ride===4?(basic?20:26):ride===0?60:49;
  // Basic contact starts on the extended blade, after the wind-up.
  const x=origin.x+Math.cos(dir)*(basic?32:16),y=origin.y-dy+Math.sin(dir)*(basic?21:13);
  const len=Math.hypot(tx-x,ty-y),face=len>.01?Math.atan2(ty-y,tx-x):dir;
  const span=basic?clamp(len*.67+55,69,127):clamp(len*.8+65,83,195);
  const a=pre?reach*reach:1;
  const frame=pre?1.16*a:1.16+1.84*ease(u*.86);
  c.save();c.translate(x,y);c.rotate(face);
  const travel=len*a;
  if(travel>24&&u<.55){
    const width=travel+9;
    c.save();c.globalCompositeOperation='screen';
    decal(c,0,0,width,25+16*a,'forces',4,2,1.05+u*2,.93*reach*(1-u/.55),0);
    c.restore();
  }
  c.translate(travel,0);
  c.rotate((len<24?dir-face:0)+(pre?-.64*(1-reach):.48*ease(u)));
  const w=span*(.56+.44*reach+.12*u),h=(.74*span+31)*(.48+.52*reach);
  decal(c,-.33*w,0,w,h,'forces',4,0,frame,fade*reach);
  c.restore();
}
// The charge and the projectile share the same emitter for every facing
// and mount. When aiming upwards, take the glow past the head silhouette.
const handHeight=[49,40,43,43,18];
const reachAt=dir=>46+17*Math.max(0,-Math.sin(dir));
const gatherRows=[-1,4,0,1,1,5,3,2];
const sizes=[0,53,72,113,67,57,50,61];
function gathering(c,f,t,g){
  const {action,id}=f,dir=action.a,age=t-f.at,after=age-action.wind;
  const k=unit(age/action.wind),u=unit(after/action.hold);
  const rise=ease((after+.10)/.145),front=reachAt(dir);
  const strength=unit(k*4)*(1-unit((u-.44)/.35));
  if(id===2||id===26){
    const tip=fingertip(dir,g.p.ride),dy=t-(action.releaseAt??action.at+action.wind);
    if(id===2)return prismCharge(c,tip,k,dy,decal,g.reducedMotion);
    const charge=unit((k-.59)/.41);
    const energy=charge*(1-unit((dy-.09)/.124));
    const w=79*(.52+.53*charge);
    if(energy>0)decal(c,tip.x,tip.y,w,w,'meridian-rays',4,1,
      dy<0?.1+.85*charge:1.47+.38*Math.cos(33*dy),energy);
    return;
  }
  if(id===3)return gatherSuns(c,action,t,sunStats(g.status.points[id]).radius,decal,g.reducedMotion);
  if(id===4)return gatherDragon(c,action,t,g.p.ride,decal,g.reducedMotion);
  if(id===40){
    const s=unit((age-.046)/.31);
    c.translate(23*Math.cos(dir),-(g.p.ride===4?21:43)+12*Math.sin(dir));
    c.rotate(dir+1.91-3.72*s);
    decal(c,0,0,137,113,'whirlwind',4,1,s*3,Math.sin(Math.PI*s));return;
  }
  if(!strength)return;
  if(id===48||id===44||id===50){
    const form=handForm(action,t),mounted=g.p.ride!==4;
    if(id===50){
      decal(c,Math.cos(dir)<0?-14:14,0,89,47,'fissure',4,0,.64*k,strength*.79);return;
    }
    if(id===48){
      if(form.frame!==2)return;
      const y=mounted?-91:-71;
      decal(c,Math.cos(dir)<-.39?-14:14,y,33,33,'swords',2,1,1,.78+.19*Math.sin(26*age));return;
    }
    const lift=[31,50,62,53,33,7,74][form.frame];
    for(const sign of [-1,1]){
      c.save();c.translate(sign*20,-lift-(mounted?23:0));
      particle(c,'embers',42,(age*2.5+.27)%1,strength*.78);c.restore();
    }
    return;
  }
  c.save();c.translate(0,-handHeight[g.p.ride]);c.rotate(dir);
  const emitter=front*(.66+.22*k+.12*rise);
  c.translate(emitter,0);
  if(id===1){
    inkDraw(c,k,after,strength);c.restore();return;
  }
  if(id>=18){
    const w=(id>=48?104:75)*(.35+.65*k);
    c.rotate(-dir+age*.62);
    if(id===53)decal(c,0,0,w,w,'thunder',4,3,k*2,strength);
    else if(id===43||id===27)decal(c,0,0,w,w,'glacier',4,2,k,strength*.88);
    else if([23,28,34,38,39,46,47,49,51].includes(id)){
      const intensity=strength*(1-unit(after/.075));
      emblem(c,id,w,w,3,intensity);
      decal(c,0,0,w*.69,w*.69,'meridian-rays',4,id===38?3:1,.35+k,intensity*.78);
    }
    else emblem(c,id,w,w,.27+k*.87,strength*.88);
    c.restore();return;
  }
  if(id===seekerId){
    c.rotate(-age*3);
    const size=68+33*k;
    decal(c,0,0,size,size,'seeker',4,0,after<0?1.8*k:1.8+1.2*u,strength);
    c.restore();return;
  }
  const size=sizes[id]*(.53+.47*k+.15*rise-.25*ease(u*3));
  const frame=after<0?2*unit(k*1.12):2+ease((u-.38)/.43);
  c.rotate(-age*3.3);
  decal(c,0,0,size,size,'qi',4,gatherRows[id],frame,strength);
  c.rotate(1.5+age*7);
  decal(c,0,0,size*1.31,size*1.31,'qi',4,gatherRows[id],k*.87,strength*.58);
  c.restore();
}
function emblem(c,id,w,h,phase,alpha){
  decal(c,0,0,w,h,sheets[Math.floor((id-18)/6)],4,(id-18)%6,phase,alpha);
}
// Each pulse is a different part of the fire front. Keep the middle
// clear between pulses so targets and their recoil stay visible.
function fireFront(c,f,u,age,reduced){
  const {size,sequence:j}=f;
  const side=j%2?-1:1;
  const strength=unit(age/.057)*unit((1-u)*2.2);
  const travel=ease(u),r=size*.46;
  c.save();c.scale(side,1);
  decal(c,0,20,size*1.12,size*.39,'fissure',4,0,1+2*u,.69*strength);
  if(!reduced){
    orbit(c,37,size,age,u,.86*strength);
    particle(c,'embers',size*.89,u,.8);
  }
  for(let i=0;i<3;i++){
    const s=unit(u*1.3-i*.14),lift=Math.sin(s*Math.PI);
    const x=r*(-.71+i*.21+travel*(1.22-i*.19));
    const h=r*(.39+.68*lift)*(i===1?1.18:.94);
    if(s<=0||s>=1)continue;
    decal(c,x,29-h*.34+(i-1)*26,r*1.07,h,'master4',4,1,
      3*ease(s*.72),strength*(i===1?.87:.58)*unit(s*9));
  }
  c.restore();
}
// A rod emerges through the floor. A lightning sword enters from above.
// Both arrive on the attack's actual collision tick.
function verticalHit(c,f,age,u,reduced){
  const sword=f.id===42,size=f.size,d=f.sequence%2?-1:1;
  const peak=sword?.082:.106,k=unit(age/peak),out=unit((age-peak)/(f.duration-peak));
  const w=size*(sword?.85:.76),h=size*.89;
  const angle=sword?d*(.22+.34*(1-k)):(f.sequence-1)*.07;
  const alpha=unit(k*5)*unit((1-out)*1.7);
  c.save();c.translate(0,29);
  if(!sword){
    c.beginPath();c.rect(-w,-h*1.34,w*2,h*1.38);c.clip();
  }
  c.rotate(angle);c.translate(0,-h*.42+(sword?-h*.75*(1-k*k):h*.83*(1-ease(k))));
  emblem(c,f.id,w,h,2*k+ease(out*.84),alpha);
  if(sword&&!reduced){
    storm(c,1,0,h*.39,h*1.26,w*.87,u);
  }
  c.restore();
  if(out<=0)return;
  decal(c,0,21,w*(.56+.7*ease(out)),h*.46,sword?'thunder':'impacts',4,sword?3:4,1+2*out,alpha*.84);
  if(!reduced)scatter(c,sword?'violet':'gold',size,out);
}
function starBlade(c,f,age,u,reduced){
  const k=unit(age/.093),out=unit((age-.093)/(f.duration-.093));
  const alpha=unit(k*6)*unit((1-out)*2);
  c.save();c.rotate(Math.PI*.5+Math.sin(f.turn)*.52);
  // The cyan sword is painted diagonally, with its point at the top right.
  const w=f.size*.98;
  c.translate(-w*(.32+.66*(1-k*k)),0);c.rotate(Math.PI*.25);
  decal(c,0,0,w,w,'master3',4,0,1+k+ease(out),alpha);
  c.restore();
  if(out>0){
    decal(c,0,0,w,w*.69,'master4',4,0,2+ease(out),alpha*.61);
    if(!reduced)scatter(c,'ice',w,out);
  }
}
// The guard, afterimage, kick and finishing horn all have different
// footwork. Keep them separate from the flash and debris at contact.
function bodyArt(c,f,u,reduced){
  const {id,size,dir}=f,side=Math.cos(dir)<0?-1:1;
  const fade=unit((1-u)*3.5);
  const strike=unit(u/.26),follow=unit((u-.26)/.74);
  if(id===23){
    cel(c,'body-arts',0,u<.11?4:5,-side*size*.13,13-38*ease(strike),size*.83,side,0,unit(1-u*1.55));
    if(!reduced)cutMotion(c,-Math.PI/2,size,u,tint(id),side>0);
  }else if(id===47){
    const frame=Math.min(5,Math.floor(4*strike+2*follow));
    const floor=[.704,.716,.727,.79,.719,.7][frame];
    cel(c,'body-arts',1,frame,0,34,size*.92,side,0,.77*fade*unit(u*18)*unit((f.period-u*f.duration)/.11),.5,floor);
    if(!reduced)orbit(c,id,size*1.3,f.duration*u,u,fade);
  }else{
    const kick=id===34,sign=f.mirror?-side:side;
    const frame=Math.min(5,Math.floor(4*strike+2*follow));
    const x=sign*((kick?-81:-118)*(1-ease(strike))-41+ease(follow)*41);
    const y=-16-(kick?34:21)*Math.sin(Math.PI*u)-24*Math.sin(Math.PI*strike);
    if(!reduced&&u>.095){
      cutMotion(c,sign===1?0:Math.PI,size*1.14,unit((u-.095)/.9),tint(id),sign<0);
    }
    cel(c,'body-arts',kick?3:2,frame,x,y,kick?143:156,sign,0,.88*fade*unit(u*15));
  }
  if(u>.17){
    const v=unit((u-.17)/.83);
    emblem(c,id,size,size,3,fade*.83);
    if(!reduced)scatter(c,id===46?'violet':id===23?'gold':'jade',size,v);
  }
}
function rite(c,f,age,u,reduced){
  if(f.done)return;
  const {id,size,dir}=f,k=f.phase||0;
  if(f.pair)return drawPair(c,f,lit['gold-dragon'],lit['dragon-hunt'].sheet,reduced);
  if(f.accent&&id===53){c.translate(0,-28);scatter(c,'gold',size,u,.63);return}
  const lift=f.aim?flightLift(id,k):f.rise?(id===41?121*(1-ease(age/.22))+46:57*ease(age/.12)):25;
  c.translate(0,-lift);
  if(f.aim){
    if(!reduced&&id!==51)wake(c,f,age,lift);
    if(drawSpirit(c,f,age,k,decal,reduced))return;
    const angle=id===30||id===33?dir+Math.PI/4:id===44?dir-3*Math.PI/4:id===18?dir:0;
    c.rotate(angle);
    if(id===19&&!reduced)orbit(c,id,size,age,k,.85);
    const w=size*(.67+.33*ease(age/.085));
    if(id===18&&!reduced)cutMotion(c,0,w,age*1.85,tint(id));
    if(id===19)c.rotate((Math.cos(k*Math.PI)-.22)*.35);
    if(id===44&&!reduced){
      for(let j=0;j<5;j++){
        const phase=k*6+j*1.26,trail=(.28+k*.37)*size;
        const r=size*(.36+.11*Math.sin(phase*2));
        decal(c,-Math.cos(phase)*r-Math.SQRT1_2*trail,Math.sin(phase)*r+Math.SQRT1_2*trail,
          r*.47,r*.47,'master6',4,4,1.2+Math.sin(phase),.78);
      }
    }
    // Reveal the forming edge, sustain through the flight, then release
    // the tip fragments as the contact effect takes over.
    const form=1.62*ease(age/.14)+.45*ease(k)+.65*ease((k-.84)/.16);
    emblem(c,id,w,w,form,.99);
    if(!reduced&&[18,19,23,30,33,44].includes(id)){
      const pulse=(age*3.2)%1;
      const width=w*(.14+.19*Math.sin(pulse*Math.PI));
      decal(c,(id===23?-1:1)*w*(pulse-.44),0,width,width,'master6',4,4,1.3+pulse,.86*Math.sin(pulse*Math.PI));
    }
    return;
  }
  if(id===28){drawSpirit(c,f,age,u,decal,reduced);return}
  if(id===35||id===42)return verticalHit(c,f,age,u,reduced);
  if(id===36&&f.burst)return starBlade(c,f,age,u,reduced);
  if(id===37&&f.burst){
    if(!f.impact)return fireFront(c,f,u,age,reduced);
    // The meteor shares the fire element but has a single explosive landing.
    decal(c,0,21,size,size*.58,'fissure',4,0,1+u*2,unit((1-u)*2));
    burstArt(c,'fire',0,-26,size*.91,u);
    if(!reduced)particle(c,'embers',size*.52,u,.87);
    return;
  }
  if(f.follow)c.translate(0,-12);
  if(id===23||id===34||id===46||id===47)return bodyArt(c,f,u,reduced);
  if(f.mirror)c.scale(-1,1);
  if(f.rotate)c.rotate(dir);
  c.rotate((f.turn||0)+(reduced?0:(f.spin||0)*u));
  const peak=id===41?.212:Math.min(.125,.29*f.duration);
  const ramp=unit(age/peak),out=unit((age-peak)/(f.duration-peak));
  const phase=age<peak?2*ease(ramp*.89):2+out*out*(3-2*out);
  const w=size*(.54+.46*ease(ramp)+.21*ease(out));
  // Ease into the impact, then clear the centre quickly enough for the next pulse.
  const opacity=f.accent?.55:f.burst?(id===31?.68:.83):.96;
  const alpha=ease(ramp*2.8)*unit(1-out**2)*opacity;
  if(id===29&&!reduced){
    // Hinge at the crown. The bronze rim swings past the stationary wave.
    orbit(c,id,size,age,u,alpha);
    c.translate(0,-w*.31);c.rotate(.26*Math.sin(21*age)*Math.exp(-age*4.5));c.translate(0,w*.31);
  }
  if(id===41&&!reduced){
    c.rotate(-.29*(1-ramp));
    orbit(c,id,size*.84,age,u,alpha);
    if(out>0)decal(c,0,37,size*1.23,size*.6,'impacts',4,4,1+2*ease(out),unit(1-2*out));
  }
  const spirit=id===38||id===39||id===49;
  if(f.burst&&!reduced){
    // The short core, expanding shell and lingering debris have separate clocks.
    const edge=w*(1.13+.24*ease(out));
    c.save();c.rotate(-.12+out*.48);
    emblem(c,id,edge,edge,spirit?3:2.25+.75*ease(out),.22*ramp*(1-out));c.restore();
    const flash=w*(.25+.34*ramp);
    if(out<.52)emblem(c,52,flash,flash,1.17+1.82*ease(out*2),.75*ramp*(1-out*1.9));
  }
  if(!reduced&&!f.accent){
    if([25,31,45].includes(id))orbit(c,id,size,age,u,alpha);
    if([20,22,24].includes(id))cutMotion(c,f.turn||0,size,u,tint(id),!!f.mirror);
    if(id===21||id===45)scatter(c,'plum',size,u);
    if(id===27||id===38)scatter(c,'ice',size,u);
    if(id===39)scatter(c,'jade',size,u);
    if(id===41||id===49)scatter(c,'gold',size,u);
    if(id===32&&f.bolt)storm(c,2,0,0,size-40,Math.min(size*.62,112),u);
  }
  if(spirit){
    // End on the landing / downstroke pose. The original final cell only
    // contains flying wisps, so it can disperse without a second body.
    const pose=id===38?3:id===49?Math.min(3,1.9+u*4):3-2.8*ease(u);
    const side=size*(id===38?.70:id===49?.67:.58);
    const dissolve=unit(1-(age-.07)/(id===49?.09:id===38?.19:.15));
    if(id===38&&f.impact){
      // The second hit is a roar from the landing point.
      decal(c,0,0,w,w*.81,'meridians',4,0,phase,alpha*.82);
    }else if(dissolve)decal(c,0,0,side,side,spiritSheet,4,id===38?0:id===49?1:2,pose,alpha*dissolve);
    emblem(c,id,w,w,3,alpha);
  }else emblem(c,id,w,f.bolt?w*.43:w,phase,alpha);
  if(f.impact&&!reduced&&age<.34)scatter(c,'gold',size*1.12,age/.34);
}
// Position and tangent come from the simulation, including during retargets.
// Keep the tiny gold blades crisp on the phone without redrawing the full atlas.
// Bend the texture along the last eight flight samples. Use a single pass
// per segment even when all 36 blades are visible. The tail drains on impact.
function ribbon(c,s,t,alpha){
  const {sheet}=lit['sword-fire'],w=sheet.width/4,h=sheet.height/4;
  const phase=(s.phase+Math.floor(t*9))%4;
  let p=s;
  const n=s.trail.length;
  for(let i=0;i<n;i+=2){
    const end=Math.min(n,i+2),q=s.trail[end-1],dx=p.x-q.x,dy=p.y-q.y;
    const length=Math.hypot(dx,dy);
    if(length>1){
      const frac=(end-i)/n,height=(49-10*i/n)*alpha;
      c.save();
      c.translate(q.x-s.x,q.y-s.y);c.rotate(Math.atan2(dy,dx));
      c.globalAlpha=alpha*(.87-.44*i/n);
      c.drawImage(sheet,(phase+1-end/n)*w,2*h,w*frac,h,-1,-height*.5,length+2,height);
      c.restore();
    }
    p=q;
  }
}
function swords(c,f,t,reduced,mounted){
  if(f.done)return;
  const age=t-f.at,flying=!!f.launched,after=t-(f.launched??t);
  const wing=unit((age-.067)*2.63),vanish=unit(after/.235);
  if(wing>0&&vanish<1){
    // Fan opens and flashes just above the pointing hand, behind the steel.
    const height=(178+113*ease(wing))*(1+.16*vanish);
    const width=447+51*wing+80*vanish;
    const base=mounted?-123:-95;
    const alpha=unit(wing*3)*(1-vanish*vanish);
    decal(c,0,base-height*.43,width,height,'sword-aura',4,0,2*wing+vanish,.96*alpha);
    decal(c,0,base,105+68*wing,69,'swords',2,1,1,alpha*.8);
  }
  if(flying&&!reduced){
    c.save();c.translate(-f.x,-f.y);
    for(const s of f.blades)if(!s.done&&s.trail.length){
      c.save();c.translate(s.x,s.y);ribbon(c,s,t,1);c.restore();
    }
    c.restore();
  }
  for(const s of f.blades){
    if(s.done||!s.opacity)continue;
    const x=s.x-f.x,y=s.y-f.y;
    c.save();c.translate(x,y);c.rotate(s.dir);
    const w=s.width*(.48+.52*s.opacity);
    const fire=1.5+1.47*Math.sin(t*18+s.phase);
    const blaze=flying?1:unit((age-s.birth-.09)*3.1);
    if(blaze>0)decal(c,-w*.18,0,w*1.72,w*(flying?1.26:.9),'sword-fire',4,1,fire,blaze*(flying?.99:.54));
    decal(c,0,0,w,w*1.16,'swords',2,0,flying?1:0,s.opacity);
    if(!reduced&&!flying){
      const shine=unit(1-Math.abs(age-s.birth-.196)*10);
      if(shine)decal(c,.45*w,0,54,43,'swords',2,1,1,shine);
    }
    c.restore();
  }
}
function status(c,e,t){
  const r=e.size,x=e.x,y=e.y-recoilPose(e,t).up;
  if(e.frozen>t){
    const phase=unit((t-e.frostAt)/.11)+unit(1-(e.frozen-t)/.21);
    decal(c,x,y-r*.49,r*1.46,r*1.46,'glacier',4,1,phase,.91);
  }
  if(e.burn){
    c.save();c.translate(x,y-r*.27);
    const phase=(t*2.1+e.stride)%1;
    for(const k of [phase,(phase+.5)%1])particle(c,'embers',r*1.53,k,.97*Math.sin(k*Math.PI));
    c.restore();
  }
  if(e.shocked>t){
    const phase=1.47+Math.sin(36*t+e.x)*.91;
    decal(c,x,y-r*.45,r*1.59,r*1.55,'thunder',4,3,phase,unit((e.shocked-t)*5));
  }
}

function drawFx(c,f,t,g){
  const a=f.tap?strikeAge(t-f.at):t-f.at,u=unit(a/f.duration),fade=1-unit((u-.58)/.42);
  if(f.type==='charge'&&f.action){
    const v=f.action.target;
    if(v)swordArc(c,g.hero,g.p.ride,f.action.a,v.x,v.y-strikeHeight(v),a-f.duration);
    return;
  }
  if(f.type==='cut'&&f.endX!==undefined){
    swordArc(c,f,f.ride,f.dir,f.endX,f.endY-f.lift,a,!f.power);return;
  }
  const stamp=(row,w,h,frame,x=0,y=0,alpha=fade)=>decal(c,x,y,w,h,'forces',4,row,frame,alpha);
  c.save();c.translate(f.x,f.y);
  switch(f.type){
    case 'volley':swords(c,f,t,g.reducedMotion,g.p.ride!==4);break;
    case 'afterglow':
      if(!g.reducedMotion)ribbon(c,f,t,1-u);
      break;
    case 'swordHit':{
      const k=ease(a/(f.final?.142:.082));
      const w=f.size*(.65+.35*k),height=w*(.59+.41*k);
      const phase=u<.28?2*u/.28:2+unit((u-.28)/.63);
      decal(c,0,-height*.308,w,height,'sword-aura',4,3,phase,fade*(f.final?1:.85));
      if(!f.final){
        // A brief line of light follows the actual angle of entry.
        c.translate(0,-25);c.rotate(f.dir);
        decal(c,0,0,w*1.4,w*.58,'swords',2,1,0,(1-u)**2);
      }else if(!g.reducedMotion){
        c.translate(0,-42);
        scatter(c,'gold',f.size*1.07,u,.85*fade);
      }
      break;
    }
    case 'seam':
      c.rotate(f.dir);
      decal(c,0,0,f.len*1.46+8,70,'fissure',4,3,Math.min(3,.88+u*2.27),fade);
      break;
    case 'eruption':{
      const w=f.size,h=w*(.44+.56*ease(a/.135));
      const phase=u<.19?.62+u*5.7:1.7+(u-.19)*1.61;
      decal(c,0,0,w*1.10,w*.61,'fissure',4,0,phase,fade*.9);
      decal(c,0,-h*.34,w*.92,h,'fissure',4,1,phase,fade);
      if(!g.reducedMotion)decal(c,0,-h*.27,w*1.21,h*1.17,'fissure',4,2,3*u,fade*.88);
      break;
    }
    case 'icePillar':case 'frost':{
      const w=f.size,h=w*(.32+.68*ease(a/.145));
      const phase=u<.24?u*6:1.44+1.56*(u-.24)/.76;
      decal(c,0,0,w*1.26,w*.74,'glacier',4,3,phase,fade);
      if(f.type==='icePillar')decal(c,0,-h*.35,w,h,'glacier',4,0,phase,fade);
      break;
    }
    case 'shatter':{
      const w=f.size*(f.defeated?3.28:2.06)*(.64+.36*ease(u*2));
      decal(c,0,-f.size*.48,f.size*1.46,f.size*1.46,'glacier',4,1,2+ease(u*2),1-u);
      decal(c,0,-f.size*.48,w,w,'glacier',4,2,ease(u*.72)*3,fade);
      break;
    }
    case 'current':
      if(f.len>0){
        c.translate(0,-24);c.rotate(f.dir);
        if(f.row===2)storm(c,3,0,0,f.len,107,u,fade);
        else decal(c,0,0,f.len*1.13+8,163,'thunder',4,f.row,ease(u*.85)*3,fade);
      }
      break;
    case 'spark':
      decal(c,0,-f.size*.25,f.size,f.size,'thunder',4,3,u*3,fade);break;
    case 'bolt':
      storm(c,1,0,-6,f.size,f.size*.72,u*1.38,fade);
      burstArt(c,'violet',0,-23,f.size*.63,u);break;
    case 'mist':
      c.translate(0,-f.lift-14*u);c.rotate(f.dir);
      particle(c,f.warm?'aura':'mist',f.size*(.69+.75*u),u,.85);
      break;
    case 'embers':{
      const e=f.follow;
      if(e.hp>0)c.translate(e.x-f.x,e.y-f.y-recoilPose(e,t).up);
      c.translate(0,-f.lift);particle(c,'embers',f.size,u,.88);break;
    }
    case 'rite':rite(c,f,a,u,g.reducedMotion);break;
    case 'gather':gathering(c,f,t,g);break;
    case 'blink':{
      if(!g.reducedMotion){
        c.save();c.globalAlpha=.44*(1-u)**2;
        rider(c,f.skin,f.ride,f.at,f.dir,0,false,{frame:4,tilt:.12});
        c.restore();
      }
      c.translate(0,-handHeight[f.ride]);
      decal(c,0,0,102,129,'blink',4,0,3*u,fade);
      c.rotate(f.dir);
      decal(c,f.len*.5,0,f.len*1.22+28,125,'blink',4,1,3*u,fade);
      break;
    }
    case 'blinkCut':{
      c.translate(0,-f.lift);c.rotate(f.dir);
      if(f.flip)c.scale(1,-1);
      const size=(f.last?211:162)*(.76+.24*ease(u*3));
      decal(c,0,0,size,size,'blink',4,2,.35+2.65*ease(u*.83),fade);
      break;
    }
    case 'seeker':{
      if(f.done)break;
      const k=unit(a/.18),lift=handHeight[f.ride]*(1-k)+strikeHeight(f.target)*k;
      c.translate(0,-lift);c.rotate(f.dir);
      const size=88*(.45+.55*ease(a/.088)),frame=1.5-1.5*Math.cos(a*25);
      decal(c,-size*.68,0,132,105,'seeker',4,2,.6+.48*frame,fade*unit(a/.135)*.9);
      decal(c,0,0,size,size,'seeker',4,1,frame,fade,.76);
      break;
    }
    case 'charge':
      c.translate(0,-49);c.rotate(f.a);
      stamp(f.id===4||f.id===3?3:0,30+u*42,30+u*42,1,27,0,u*.6);break;
    case 'cut':
      c.translate(0,-39);c.rotate(f.dir+(ease(u*1.5)-.5)*1.94);
      stamp(0,127,121,u*3,31,0);break;
    case 'sweep':
      c.translate(0,-32);
      if(!g.reducedMotion)cutMotion(c,f.dir,f.size*2.3,u,'#55e7ff');
      c.rotate(f.dir+(ease(u*1.6)-.5)*2.24);
      stamp(0,f.size*1.45,f.size*1.78,u*3,f.size*.46);break;
    case 'palm':
      c.translate(0,-32);c.rotate(f.dir);c.translate(Math.min(f.length,a*1180),0);
      if(!g.reducedMotion)orbit(c,25,152,a,u,fade);
      decal(c,0,0,121,96,'meridians',4,1,u*3,fade);break;
    case 'crush':
      c.translate(0,-23);
      if(!g.reducedMotion&&u>.12)scatter(c,'gold',f.size,(u-.12)/.88);
      decal(c,0,-67*(1-ease(u*5)),f.size*.6,f.size*.6,'meridians',4,1,3*u,fade);
      c.rotate(f.dir);
      decal(c,0,0,f.size,f.size,'impacts',4,4,3*u,fade);break;
    case 'plum':{
      c.translate(0,-26);c.rotate(f.dir);
      const k=ease(u*2.6);
      c.translate(f.size*.18*(k-.6),0);
      stamp(1,f.size*(.55+.57*k),f.size*.76,3*u);
      if(!g.reducedMotion)scatter(c,'plum',f.size*1.22,u);
      break;
    }
    case 'taiji':{
      c.translate(0,-24);c.rotate(f.dir+u*3);
      const size=f.size*(.43+.57*ease(u*2.7));
      stamp(0,size,size,u*3,0,0,fade*.81);
      c.rotate(Math.PI);stamp(0,size,size,u*3,0,0,fade*.77);break;
    }
    case 'inkCut':nineBlades(c,f,u,g.reducedMotion);break;
    case 'thunderCage':thunderCage(c,f,a,g.reducedMotion);break;
    case 'twinHit':twinImpact(c,f,u,g.reducedMotion);break;
    case 'beam':drawRay(c,f,a,decal,g.reducedMotion);break;
    case 'sun':drawSuns(c,f,t,decal,g.reducedMotion);break;
    case 'dragonBurst':dragonBurst(c,f,u,decal);break;
    case 'dragonWave':dragonWave(c,f,u,decal,g.reducedMotion);break;
    case 'dragon':drawDragon(c,f,t,decal,lit['gold-dragon'],lit['dragon-hunt'].sheet,g.reducedMotion);break;
    case 'inner':{
    const shield=f.row===3;
    if(f.follow)c.translate(g.hero.x-f.x,g.hero.y-f.y);
    c.translate(0,[-18,-39,-32,g.p.ride===4?-34:-51,-58][f.row]);
    if(f.row===2){c.rotate(f.dir);c.translate(Math.min(a*1000,561),0)}
    if(f.row===0)c.rotate(u*1.25);
    c.scale(f.face,1);
    if(!g.reducedMotion&&f.row===0)orbit(c,25,f.size,a,u,fade);
    if(!g.reducedMotion&&f.row===1){
      c.translate(-28*(1-ease(u*3))+10*u,10*(1-ease(u*3)));
      cutMotion(c,0,f.size*1.16,u,'#cc8aff',f.face<0);
    }
    if(!g.reducedMotion&&f.row===2){
      for(const side of [-1,1]){
        c.save();c.translate(-f.size*.17,side*22*Math.sin(14*u));
        cutMotion(c,side*.58,f.size*.72,u,'#a8fd8c',side<0);
        c.restore();
      }
    }
    if(!g.reducedMotion&&shield)orbit(c,47,f.size*1.11,a,(a*1.86)%1,fade*.73);
    if(!g.reducedMotion&&f.row===4)scatter(c,'gold',f.size*1.17,u);
    const size=f.size*(.72+.28*ease(u*4)+.042*Math.sin(u*16));
    const frame=shield?Math.min(1.57,u*12)+1.43*unit((u-.87)/.13):u*3;
    decal(c,0,0,size,size*(f.row===2?.8:1),'meridians',4,f.row,frame,shield?.77*(1-unit((u-.91)/.09)):fade);
    break;
    }
    case 'wind':
      c.translate(0,-22);c.rotate(f.dir);
      if(!g.reducedMotion)cutMotion(c,0,211,u,'#a1edff',true);
      stamp(2,194,122,u*3,92,0,.68*fade);break;
    case 'sunder':
      c.translate(0,-30);c.rotate(-u);
      stamp(3,235,235,1+2*u);stamp(1,245,245,1+2*u);break;
    case 'danger':{
      if(f.raider){raidContact(c,f,u,g.reducedMotion);break}
      if(f.region!=null&&foeStrike(c,f,u,g.reducedMotion))break;
      const side=f.size*2.14;
      const row=[0,3,2,3][f.kind];
      const ground=f.kind>=2;
      const phase=f.kind===0?1+2*ease(u*.85):.42+2.58*ease(u*.86);
      hostile(c,row,phase,0,ground?4:-25,side,ground?side*.85:side*.88,fade,f.kind===0?f.dir:0);
      break;
    }
    case 'contact':{
      if(f.kind===1){c.translate(0,-f.lift);inkContact(c,f.size,u);break}
      if(f.kind===51){burstArt(c,'gold',0,-f.lift,f.size*1.22,u,.94);break}
      if(f.kind===4){dragonContact(c,f,u,decal);break}
      if(f.kind===2){prismHit(c,f,u,decal,g.reducedMotion);break}
      if(f.kind===26){
        const w=f.size*1.56;
        decal(c,0,-f.lift,w,w,'meridian-rays',4,1,.81+u*2.25,fade);break;
      }
      if(f.kind===40){
        c.translate(0,-f.lift);c.rotate(f.dir-u*3);
        decal(c,0,0,f.size*1.51,f.size,'whirlwind',4,1,u*3,fade*.85);break;
      }
      if(f.kind===44||f.kind===37||f.kind===45||f.kind===49){
        c.translate(0,-f.lift);
        burstArt(c,f.kind===45?'plum':'gold',0,0,1.47*f.size,u,.83*fade);
        break;
      }
      if(f.kind===48){
        c.translate(0,-f.lift);c.rotate(f.dir);
        decal(c,0,0,f.size*1.12,f.size*1.12,'swords',2,1,1,fade*.89);break;
      }
      if(f.kind===38){
        c.translate(0,-f.lift);
        // One pouncing tiger, then three staggered claw cuts on every enemy.
        for(let j=0;j<3;j++){
          const t=unit(1.24*u-j*.10);
          if(!t||t===1)continue;
          c.save();c.translate((j-1)*f.size*.11,0);c.rotate(1.99+.065*j);
          const reach=f.size*.89*ease(t*2);
          decal(c,-f.size*.41,0,reach,f.size*.62,'meridian-rays',4,2,t*3,1-t*t,0);
          c.restore();
        }
        break;
      }
      if(f.kind===28||f.kind===39||f.kind===29){
        c.translate(0,-f.lift);
        emblem(c,f.kind,f.size*1.14,f.size*1.14,3,fade);
        if(!g.reducedMotion)scatter(c,f.kind===39?'jade':'gold',f.size,u);
        break;
      }
      if(electric.has(f.kind)||f.kind===27||f.kind===43||f.kind===50){
        const spark=electric.has(f.kind);
        const sheet=spark?'thunder':f.kind===50?'fissure':'glacier';
        decal(c,0,-f.lift,f.size*1.32,f.size*1.32,sheet,4,spark?3:2,3*u,fade);
        break;
      }
      if(f.kind>=18){
        c.translate(0,-f.lift);c.rotate(f.dir);
        const w=f.size*(.68+.51*ease(u*2)+.12*u);
        emblem(c,f.kind,w,w,1+ease(u)*2,fade*.89);
        break;
      }
      const art=f.kind===blinkId?'blink':f.kind===seekerId?'seeker':null;
      const map=[0,5,6,1,7,4],id=map[f.kind-12]??f.kind;
      const sheet=art||(id>=5?'resonance':'impacts'),row=art?3:Math.max(0,id%5);
      const frame=u<.22?u/.22:1+2*unit((u-.22)/.71);
      const size=f.size*(.83+.23*ease(u*4)+.17*u);
      c.translate(0,-f.lift);
      if(f.kind<=2||f.kind===7||f.kind===8)c.rotate(f.dir);
      if(f.kind===8)c.scale(-1,1);
      decal(c,0,0,size,size,sheet,4,row,frame,fade);
      break;
    }
    case 'fade':{
      const travel=f.travel*(1-(1-u)**2);
      c.globalAlpha=1-u*u;
      c.translate(Math.cos(f.dir)*travel,Math.sin(f.dir)*travel-4*f.lift*u*(1-u));
      c.rotate(f.side*(.16+1.23*u));c.scale(1+u*.12,1-u*.12);
      const size=f.actor.size*(1-.59*u);
      const img=f.actor.raider?atlas[f.actor.raider.sheet]:f.actor.region!=null&&atlas[foeSheet(f.actor.region)];
      if(img)drawFallen(c,img,f.actor,size,-f.side);
      else if(!f.actor.chief||!masterBody(c,f.actor,-f.side,null,size))
        cell(c,f.actor.sheet,f.actor.type,0,0,0,size,-f.side);
      break;
    }
    case 'coin':
      c.globalAlpha=fade;c.translate(f.dir*20*u,-12-35*Math.sin(Math.PI*u));c.scale(Math.abs(Math.cos(u*8))*.76+.24,1);
      c.beginPath();c.arc(0,0,8,0,tau);c.clip();
      c.drawImage(atlas.badges,314,942,309,309,-8,-8,16,16);break;
    case 'text':{
      const multi=f.suns>1,special=multi||f.style!=='normal';c.globalAlpha=fade;
      c.translate(f.dx*ease(u),-ease(u)*35-15*u);
      const label=multi?f.txt+' ('+f.suns+'타)':f.txt;
      lettering(c,label,0,0,(g.lane?.stats?gateScale:1)*(special?23:18)*(1+.29*Math.sin(unit(u*3)*Math.PI)),
        multi?'#ffdc72':({bad:'#ff8276',heal:'#83ff8f',crit:'#ffd035',burn:'#ff9046',shock:'#84faff',normal:'#fffde8'})[f.style]);break;
    }
    case 'name':
      c.translate(g.hero.x-f.x,g.hero.y-f.y);
      c.globalAlpha=fade;
      const y=(f.action.id===48?-383:-148)-ease(u)*9;
      if(f.action.id===0&&Math.sin(f.action.a)<-.70)c.translate(Math.cos(f.action.a)>.1?-102:102,0);
      c.translate(0,y);
      if(g.lane?.stats)c.scale(gateScale,gateScale);
      c.font='17px Jua';
      const w=c.measureText(f.txt).width+24;
      c.fillStyle='#40202be6';c.beginPath();c.roundRect(-w/2,0,w,27,9);c.fill();
      lettering(c,f.txt,0,20,17,'#ffdc74');break;
  }
  c.restore();
}
// The mountain vista, lane and nearest branches scroll at different rates.
// Reflect adjacent tiles at their common edge so the road has no hard jumps.
function strip(c,pic,sx,sy,sw,sh,width,height,offset,top,vw){
  const first=Math.floor(offset/width);
  for(let n=first;n*width-offset<vw;n++){
    const back=n%2!==0;
    c.save();c.translate(n*width-offset+(back?width:0),top);c.scale(back?-1:1,1);
    c.drawImage(pic,sx,sy,sw,sh,-.6,0,width+1.2,height);c.restore();
  }
}
const laneTiles=[];
function roadTile(part){
  if(laneTiles[part])return laneTiles[part];
  const road=atlas.highways,rows=[0,253,502,751,1003,road.height];
  const tile=document.createElement('canvas'),ctx=tile.getContext('2d');
  tile.width=road.width-8;tile.height=rows[part+1]-rows[part]-8;
  ctx.drawImage(road,4,rows[part]+4,tile.width,tile.height,0,0,tile.width,tile.height);
  // Let the skyline show through the rear rail and edge of the greenery.
  const mask=ctx.createLinearGradient(0,0,0,[18,28,10,19,8][part]);
  mask.addColorStop(0,'#0000');mask.addColorStop(1,'#000');
  ctx.globalCompositeOperation='destination-in';ctx.fillStyle=mask;ctx.fillRect(0,0,tile.width,tile.height);
  return laneTiles[part]=tile;
}
export function laneScenery(c,g,x,y,vw,vh){
  const id=g.info.map,sky=atlas.horizons;
  // Each strip has a different amount of railing and foreground rock.
  // Anchor the walkable floor to the fighters' feet, including at both edges.
  const part=[0,1,2,0,2,2,1,3,4,4][id],gate=!!g.lane.stats;
  const ground=g.lane.midY-y;
  const top=ground-(g.showcase?vh*.41:gate?[444,406,352,344,306][part]:211);
  const base=ground+(g.showcase?vh*.48:gate?[272,310,286,280,264][part]:159);
  const sw=sky.width/2,sh=sky.height/5,ox=sw*(id%2)+3,oy=sh*(id>>1)+3;
  const skyline=top+(g.showcase?vh*.11:gate?90:55);
  const hillH=Math.max(g.showcase?vh*.6:260,skyline+2),hillW=Math.max(vw*.98,2*hillH);
  strip(c,sky,ox,oy,sw-6,sh-6,hillW,hillH,x*.125+(hillW-vw)*.42,skyline-hillH,vw);
  if(base<vh){
    const height=Math.max(420,vh-base+7);
    const floor=atlas[['groundA','groundA','groundB','groundA','groundB','groundB','groundB','groundB','groundC','groundC'][id]];
    const slot=[1,1,1,3,0,1,2,3,2,3][id],n=floor.width/2;
    strip(c,floor,slot%2*n+5,(slot>>1)*n+5,n-10,n-10,height*1.3,height,x*1.1,base-4,vw);
    const shade=c.createLinearGradient(0,base,0,base+height);
    shade.addColorStop(0,'#130d21bf');shade.addColorStop(.09,'#15142b6a');shade.addColorStop(1,'#1e1229e6');
    c.fillStyle=shade;c.fillRect(0,base-5,vw,height);
  }
  const tile=roadTile(part);
  strip(c,tile,0,0,tile.width,tile.height,gate?(base-top)*4.15:1550,base-top,x,top,vw);
  const props=[[0,3,0,2],[1,2,1,3],[4,5,4,7],[5,4,7,3],[14,12,15,5],
    [1,5,2,4],[8,9,8,3],[10,11,10,3],[14,12,15,13],[13,14,12,14]][id];
  const sheet=atlas.objects,cell=sheet.width/4;
  function prop(i,dx,bottom,size){
    shadow(c,dx,bottom-size*.06,size*.36);
    c.drawImage(sheet,(i%4)*cell+4,(i>>2)*cell+4,cell-8,cell-8,dx-size*.5,bottom-size,size,size);
  }
  for(let layer=0;layer<2;layer++){
    const spacing=layer?272:214,offset=x*(layer?1.24:1.1)+(layer?106:0);
    for(let n=Math.floor(offset/spacing)-1;n*spacing-offset<vw+200;n++){
      const i=props[((n+layer)%4+4)%4],large=[0,1,8,10].includes(i);
      const size=(large?274:154)*(layer?1.34:1)*(.95+.09*Math.cos(n*4.45));
      const dx=n*spacing-offset,dy=base+(layer?442:136)+Math.sin(n*4.69)*19;
      prop(i,dx,Math.max(base+size-58,dy),size);
    }
  }
  const dusk=c.createLinearGradient(0,Math.max(0,base-28),0,Math.max(base+200,vh));
  dusk.addColorStop(0,'#140d2200');dusk.addColorStop(.32,'#20132d7d');dusk.addColorStop(1,'#180e25cc');
  c.fillStyle=dusk;c.fillRect(0,base-28,vw,Math.max(0,vh-base+28));
}
function numbers(c,g,view,left,top,right,bottom){
  const labels=[],scale=g.lane?.stats?gateScale:1;
  for(const f of g.fx){
    if(f.type==='name'&&!view&&!g.peek){drawFx(c,f,g.time,g);continue}
    if(f.type!=='text'||f.x<left||f.x>right||f.y<top||f.y>bottom)continue;
    if(g.p.damageNumbers===false&&f.style!=='heal')continue;
    if(!f.recent){drawFx(c,f,g.time,g);continue}
    // Reserve a line for each visible total. Give the closest simultaneous hits
    // a short second row instead of stacking the digits over one another.
    const y=f.y-ease((g.time-f.at)/f.duration)*35;
    const w=(Math.max(30,f.txt.length*14)+(f.suns>1?66:0))*scale;
    // Leave room to see the falling enemies between simultaneous damage
    // labels. Exclusion zones stay anchored to impact positions as text rises.
    if(g.info.crowd&&!g.preview&&labels.some(a=>Math.abs(f.x-a.x)<(a.w+w)*.5+22&&Math.abs(f.y-a.base)<57))continue;
    let offset=0;
    while(offset<60*scale&&labels.some(a=>Math.abs(f.x-a.x)<(a.w+w)*.5&&Math.abs(y-offset-a.y)<23*scale))offset+=24*scale;
    if(offset>=60*scale)continue;
    labels.push({x:f.x,y:y-offset,w,base:f.y});
    c.save();c.translate(0,-offset);drawFx(c,f,g.time,g);c.restore();
  }
}
// Cropped ink, lightning, fire and directional marks on the 1254 px sheet.
// Use the same locked endpoints as damageZone, even after the caster moves.
const omenArt=[[636,764,618,309],[3,0,619,615],[635,0,619,621],[0,626,620,628]];
function warning(c,z,t,reduced){
  if(t<z.at||z.hit||t>=z.impact)return;
  const k=unit((t-z.at)/(z.impact-z.at)),r=z.r,across=z.id===0||z.id===4;
  const [sx,sy,sw,sh]=omenArt[across?0:z.id],half=Math.abs(z.ex-z.x)*.5+r;
  const flare=ease((k-.72)/.28),motion=reduced?0:1,light=z.id===2;
  const opacity=.76+.18*flare+.06*unit(k*4);
  c.save();
  c.translate((z.x+z.ex)*.5,z.y);
  // A feathered stain remains under the actor. The outer mark stays fixed in size.
  if(across)c.scale(z.dir,1);
  c.save();
  c.scale(half,r);
  const ink=c.createRadialGradient(0,0,0,0,0,1);
  ink.addColorStop(0,light?'#641569':'#8a1123');
  ink.addColorStop(.65,light?'#771868be':'#b01930ba');
  ink.addColorStop(.88,light?'#9f129464':'#db173473');
  ink.addColorStop(1,'#9b162100');
  c.globalAlpha=.42+.34*k;
  c.fillStyle=ink;c.fillRect(-1,-1,2,2);
  c.restore();
  c.imageSmoothingQuality='medium';
  if(!across){
    const spin=z.id===1?.09:z.id===2?-.67:1.13;
    c.rotate(z.x*.043+z.y*.077+motion*spin*k);
  }
  const stroke=(x,w,h,alpha)=>{
    c.globalAlpha=alpha;
    c.drawImage(atlas.omens,sx,sy,sw,sh,x-w,-h,w*2,h*2);
  };
  stroke(0,half,r,opacity);
  // Sweep along the attack or draw an inner wisp into its point of impact.
  c.globalCompositeOperation='lighter';
  if(!reduced){
    if(across){
      const tip=half*(2*k-1),width=(tip+half)*.5;
      stroke(tip-width,width,r*(.66+.23*k),.28+.38*k);
    }else{
      c.save();
      c.rotate((1-k)*(z.id===1?.33:-.95));
      const s=r*(.96-.67*k);
      stroke(0,s,s,.28*Math.sin(k*Math.PI));
      c.restore();
    }
  }
  if(flare)stroke(0,half,r,flare*(reduced?.22:.52));
  c.restore();
}
function signature(c,z,t){
  if(t<z.at)return;
  const k=unit((t-z.at)/(z.impact-z.at)),u=unit((t-z.impact)/z.duration);
  const width=2*z.r,after=z.hit,fade=1-unit((u-.64)/.36);
  const frame=after?2+2*unit((u-.075)/.89):k*1.07;
  const glow=after?fade:unit(k*3.4)*.86;
  c.save();c.translate(z.x,z.y);
  const draw=(x,y,w,h,f=frame,a=glow)=>decal(c,x,y,w,h,'ultimates',5,z.id,f,a);
  if(z.id===0||z.id===4){
    const dragon=z.id===4,d=Math.abs(z.ex-z.x);
    c.scale(-z.dir,1);
    const charge=(dragon?235:173)*(.43+.57*k);
    if(!after){
      const aim=unit((k-.74)/.26);
      draw(-18-24*aim,-67+14*aim,charge,charge*.93,frame+.6*aim*aim);
    }else if(dragon){
      // Place the open jaws at the recorded point of contact before they sweep outwards.
      const contact=Math.min(d,Math.abs(z.focus-z.x));
      const length=340+154*ease(u);
      const span=contact+(d-contact)*ease((u-.05)/.84);
      draw(-d*.5,-45,d+50,105,3.1,.68*(1-unit(u*3)));
      draw(-span+length*.26,-58-21*Math.sin(u*Math.PI),length,270+32*u);
    }else{
      const length=Math.max(215,d+width);
      draw(-d*.44-28*ease(u),-48,length*(1+.09*u),198);
    }
  }else if(z.id===1){
    const height=after?173+u*13:38+30*k+80*unit((k-.91)/.09);
    draw(0,-height*.29,width*1.68,height,frame,after?glow:glow*(.32+.68*ease((k-.75)/.25)));
  }else if(z.id===2){
    const h=after?345:136+90*k;
    draw(0,-h*(after?.358:.327),width*1.92,h,frame,glow);
  }else if(z.id===3){
    if(after)draw(0,-width*.32,width*1.97,width*1.94);
    else{
      const v=k*k,side=width*(.75+.72*v);
      draw((1-v)*185+side*.24,-(1-v)*370-side*.30,side,side,Math.min(1,k*1.34));
    }
  }
  c.restore();
}
export function viewRect(g,w,h){
  const t=g.time,shake=g.reducedMotion||g.p.screenShake===false?0:g.shake;
  if(g.arena)return arenaView(g,w,h,shake);
  if(g.lane){
    const portrait=h>w,run=ease((t-g.lane.opened)/(g.lane.entry-g.lane.opened));
    const gate=!!g.lane.stats;
    const scale=gate?gateScale:1;
    const vw=scale*(portrait?453+(177+g.info.crowd*6)*run:Math.max(940,w/h*496)),vh=h/w*vw;
    // A blink or a knockback can outrun camera smoothing for several frames.
    const cx=gate?clamp(g.camera.x,g.hero.x-vw*.38,g.hero.x+vw*.38):g.camera.x;
    const x=cx-vw*.5+shake*Math.sin(t*172);
    const y=g.lane.midY-vh*(portrait?(gate?.505:.477):.56)+shake*Math.cos(t*148);
    return {x,y,vw,vh};
  }
  const reach=1+(g.hunt?.extra||0)/160;
  const zoom=Math.max(w/W,h/H,Math.min(w/530,h/615)/reach);
  const vw=w/zoom,vh=h/zoom;
  const horizontal=g.dock?(w-g.dock)/zoom:vw;
  const x=clamp(g.camera.x-horizontal/2+shake*Math.sin(t*172),0,W-horizontal);
  const visible=g.peek?Math.min(vh,Math.max(160,g.peek)/zoom):vh;
  const middle=g.peek?Math.min(visible*.76,visible*.52+72):vh/2;
  const y=clamp(g.camera.y-middle+shake*Math.cos(t*148),0,H-visible);
  // Match the backing store used for the exposed part of a portrait field.
  return {x,y,vw,vh:g.peek?Math.min(vh,(g.peek+28)/zoom):vh};
}
export function paint(canvas,map,g,w,h,view=null){
  const c=canvas.getContext('2d'),t=g.time;
  // The floor tiles and luminous layers are close to display resolution.
  // Use bilinear sampling there, retaining mip filtering on scaled-down actors.
  c.imageSmoothingQuality='low';
  const {x,y,vw,vh}=view||viewRect(g,w,h);
  c.setTransform(canvas.width/vw,0,0,canvas.height/vh,0,0);
  if(g.arena)court(c,g,x,y,vw,vh);
  else if(g.lane)laneScenery(c,g,x,y,vw,vh);
  else terrain(c,g.info.map,x,y,vw,vh);
  c.translate(-x,-y);
  const lights=lamps(g);illuminate(c,lights);
  for(const f of g.fx){
    if(f.under)drawFx(c,f,t,g);
    if(f.type==='whirlwind')drawWind(c,f,t,false,g.reducedMotion,decal,lit.whirlwind.sheet);
  }
  refract(c,g,x,y,vw,vh);
  // Attack indicators must stay aligned with collision geometry.
  if((g.boss?.master||g.boss?.chief)&&g.boss.hp>0){
    const a=g.boss.cast;
    if(a?.grand&&!g.reducedMotion){
      c.save();c.globalAlpha=.26*unit((t-a.at)*4)*unit((a.until-t)*3);
      c.fillStyle='#1d1142';c.fillRect(x,y,vw,vh);c.restore();
    }
    windMaster(c,g.boss,t,g.reducedMotion,decal);
  }
  if(g.lane)for(const z of g.lane.hazards)warning(c,z,t,g.reducedMotion);
  const rock=g.arena?.rock;
  if(rock&&!rock.done)warning(c,{...rock,ex:rock.x,id:3},t,g.reducedMotion);
  if(g.lane)for(const z of g.lane.hazards)if(z.duel){
    const sheet=z.duel.map==null?'duel-spirits':chiefSheets[z.duel.map<5?0:1][1];
    duelStrike(c,z,t,g.reducedMotion,decal,lit[sheet]?.sheet);
  }
  const canSee=e=>e.x>x-150&&e.y>y-105&&e.x<x+vw+150&&e.y<y+vh+160;
  const inPack=e=>e.x>x-64&&e.x<x+vw+64&&e.y>y-48&&e.y<y+vh+96;
  const queue=g.mobs.filter(e=>e.home&&!e.camp.awake?inPack(e):canSee(e));
  // Ranged casts can land inside the viewport even when their owner is outside.
  for(const e of g.mobs){
    const a=e.cast;
    if(!a||a.done||a.signature!==undefined||e.raider)continue;
    const k=unit((t-a.at)/(a.impact-a.at));
    if(e.kind>=2){
      if(e.region!=null&&atlas[foeArt(e.region)]){
        warning(c,{...a,r:a.radius,id:1,ex:a.x},t,g.reducedMotion);
        continue;
      }
      const size=a.radius*2.24;
      hostile(c,e.kind===2?2:3,0,a.x,a.y+3,size,size*(.15+.14*k),.24+.74*k);
    }
  }
  const behindHero=f=>f.id===2||f.id===3||f.id===4||f.id!==48&&Math.sin(f.action.a)<-.48;
  for(const f of g.fx)if(f.type==='blink'||f.type==='gather'&&behindHero(f))drawFx(c,f,t,g);
  c.imageSmoothingQuality='medium';
  // The tail sweeps behind the caster, above the enemy sprites.
  const dragons=g.fx.filter(f=>f.type==='dragon'&&!f.done);
  if(!dragons.length)queue.push(g.hero);
  const vault=g.arena?.vault;
  if(vault)queue.push(vault);
  queue.sort((a,b)=>a.y-b.y);
  for(const e of queue){
    if(e===g.hero)hero(c,g,lights);
    else if(e===vault)treasure(c,g);
    else foe(c,e,t,lights);
  }
  if(dragons.length){
    c.imageSmoothingQuality='low';
    for(const dragon of dragons)drawFx(c,dragon,t,g);
    c.imageSmoothingQuality='medium';
    hero(c,g,lights);
  }
  c.imageSmoothingQuality='low';
  for(const f of g.fx)if((f.type==='fade'||f.type==='mist')&&canSee(f))drawFx(c,f,t,g);
  for(const f of g.fx){
    if((f.type==='coin'||f.type==='shatter')&&!canSee(f))continue;
    if(f.type==='whirlwind')drawWind(c,f,t,true,g.reducedMotion,decal,lit.whirlwind.sheet);
    else if(f.type!=='dragon'&&!f.under&&!['name','text','danger','fade','contact','gather','blink','mist','finisher'].includes(f.type))drawFx(c,f,t,g);
  }
  for(const f of g.fx)if(f.type==='gather'&&!behindHero(f))drawFx(c,f,t,g);
  for(const f of g.fx)if(f.type==='contact'&&canSee(f))drawFx(c,f,t,g);
  for(const f of g.fx)if(f.type==='finisher')finishingBlow(c,f,unit((t-f.at)/f.duration));
  for(const e of queue)if(e!==g.hero&&(e.frozen>t||e.burn||e.shocked>t))status(c,e,t);
  // Keep incoming attacks readable even during the player's area attacks.
  for(const e of queue)if(e!==g.hero&&e.cast)enemyWindup(c,e,t,g.reducedMotion);
  // Draw after bright spell layers so a surviving elite is easy to find.
  if(g.lane?.stats?.guard)for(const e of queue)if(e.guardCaptain&&e.hp>0){
    const top=e.y-e.size-recoilPose(e,t).up;
    line(c,e.x,top-9,89,6,e.hp/e.max,'#ff9637');
    lettering(c,'정예',e.x,top-20,24,'#ffe28b','#632514');
  }
  for(const f of g.fx)if(f.type==='danger')drawFx(c,f,t,g);
  if(g.lane)for(const z of g.lane.hazards){
    if(z.raider)raidStrike(c,z,t,g.reducedMotion);
    else if(z.duel)duelContact(c,z,t,g.reducedMotion,decal);
    else if(z.keeper&&atlas[foeArt(z.keeper.map)])keeperStrike(c,z,t,g.reducedMotion);
    else signature(c,z,t);
  }
  // Keep the diving keeper visible through the ice / feather burst at landing.
  const boss=g.boss,dive=boss?.cast;
  if(boss?.hp>0&&dive?.signature==='keeper'&&dive.legs[0]?.height){
    const img=atlas[foeSheet(boss.region)],age=t-dive.impact;
    const alpha=.75*unit((age+.14)/.14)*unit((dive.until-t)/.2);
    if(img&&alpha>.01){
      const pose=recoilPose(boss,t);
      c.save();c.translate(boss.x,boss.y-pose.up-dive.air);c.globalAlpha*=alpha;
      regionalBody(c,boss,pose,img,t);c.restore();
    }
  }
  const visibility=heroVisibility(g);
  if(visibility>.01)hero(c,g,lights,visibility);
  if(g.arena)arenaFlare(c,g,decal,line,lettering);
  numbers(c,g,view,x-100,y-70,x+vw+100,y+vh+155);
  if(g.arena)arenaMotes(c,g,x,y,vw,vh);
  else for(let i=0;i<19;i++){
    const px=(i*233.49+t*(13+i%6)*2)%vw,py=(i*84.43+t*(31+3*i%8))%vh;
    c.save();c.translate(x+px,y+py);c.rotate(i*6+t*2);c.fillStyle=['#ff7898bf','#5ba529bd','#fff9c2cd','#fa8257a1','#66d7ffb1','#fffbcad4','#cd6bdfd2','#ffffffcf','#d2a1ffbb','#ffb834cf'][g.info.map];
    c.beginPath();c.ellipse(0,0,2,5,0,0,tau);c.fill();c.restore();
  }
  if(map&&!g.lane)paintMap(map,g,w,h,false);
}
export function paintMap(map,g,w,h,large=true){
  const m=map.getContext('2d');
  m.clearRect(0,0,map.width,map.height);
  const {x,y,vw,vh}=viewRect(g,w,h);
  const sx=map.width/W,sy=map.height/H;
  if(large){
    overview(m,g.info.map);
    m.beginPath();m.rect(0,0,map.width,map.height);m.rect(x*sx,y*sy,vw*sx,vh*sy);
    m.fillStyle='#34152644';m.fill('evenodd');
    m.strokeStyle='#50281cd9';m.lineWidth=9;m.strokeRect(x*sx,y*sy,vw*sx,vh*sy);
  }
  m.strokeStyle=large?'#fffad9':'#ffeab087';m.lineWidth=large?5:2;
  m.strokeRect(x*sx,y*sy,vw*sx,vh*sy);
  const hero=g.hero;
  for(const o of g.mobs){
    m.beginPath();m.arc(o.x*sx,o.y*sy,large?(o.boss?18:7):(o.boss?9:3.5),0,tau);
    m.fillStyle=o.boss?'#ffe041':g.p.auto&&o.camp===g.hunt?.focus?'#ffad48':'#ff514b';m.fill();
    if(large){m.lineWidth=o.boss?6:2;m.strokeStyle='#51211a';m.stroke()}
  }
  m.save();m.translate(hero.x*sx,hero.y*sy);
  const f=g.hunt;
  m.rotate(f&&Math.hypot(f.vx,f.vy)>.18&&g.p.auto&&!g.input.x&&!g.input.y?Math.atan2(f.vy,f.vx):hero.angle);
  const a=large?26:12;
  m.fillStyle='#56ffcb';m.strokeStyle='#17353c';m.lineJoin='round';m.lineWidth=large?6:3;
  m.beginPath();m.moveTo(a,0);m.lineTo(-a*.82,-a*.72);m.lineTo(-a*.47,0);
  m.lineTo(-a*.82,a*.72);m.closePath();m.fill();m.stroke();m.restore();
}

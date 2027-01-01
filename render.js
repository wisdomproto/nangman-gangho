import {drawChain,forgedArc} from './chain-art.js';
import {weaponTier} from './temper.js';
import {detailLevel,limits,simplifyEffects,skipped} from './field-performance.js';
import {flight} from './falls.js';
import {rareWarning,rareFx} from './rare-art.js';
import {raidScale,drawWave,drawGuest,guestSprite,drawRemains,fieldImpact,fieldBanner} from './field-art.js';
import {trancePose,tranceLight,drawTrance,tranceTitle,titlePosition,tranceView} from './trance-art.js';
import {appearance} from './attire.js';
import {captains} from './invasion.js';
import {relayTitle} from './relay.js';
import {honors} from './endless-season.js';
import {endlessView,moonCourt,drawTempest,drawMarcher,drawIntruder,drawPower,powerAura,drawAfterglow} from './endless-art.js';
import {drawSetShot,drawSetBurst,setAura} from './set-art.js';
import {duelPosition} from './duel.js';
import {rivalSprite,rivalPose} from './rival-art.js';
import {drawLink} from './link-art.js';
import {windBlades} from './sword-gale.js';
import {chargeLink,pairRite,drawPairForm} from './link-forms.js';
import {blossomPunch} from './link-blossoms.js';
import {shadowPass} from './link-shadows.js';
import {hd} from './hd-effects.js';
import {drawSuns,gatherSuns} from './nine-suns.js';
import {mantle,vulnerabilityFx} from './bounty-art.js';
import {targets as remnants} from './bounty.js';
import {regalia,drawJourney} from './journey-art.js';
import {prepareDragon,drawTwinMantle,drawDragon,gatherDragon,dragonContact,dragonBurst,dragonWave} from './dragon.js';
import {preparePrism,prismCharge,prismHit,paintShaft} from './prism.js';
import {drawWind} from './whirlwind.js';
import {fingertip,drawRay} from './rays.js';
import {chargeRays} from './link-rays.js';
import {handForm} from './forms.js';
import {castMotion,riposteMotion} from './choreography.js';
import {kneel} from './stances.js';
import {drawCounter} from './counter-art.js';
import {defeatView,drawDefeat} from './defeat-art.js';
import {drawFinish,finishView,brokenArt,stoop} from './guard-art.js';
import {drawRiposte,drawRiposteHit,drawOpening} from './riposte-art.js';
import {drawReversal,turnShade} from './reversal-art.js';
import {electric} from './elements.js';
import {drawTranscend,drawVisage} from './transcendent-art.js';
import {sheets,spiritSheet,flightLift,whiteTiger,drawSpirit,wake,cutMotion} from './technique-effects.js';
import {burstArt,scatter,storm,frames} from './impact-art.js';
import {drawDamage,prepareDigits} from './damage-art.js';
import {dancingCuts,craneWings,frostBreak,tidalPalm,goldenReprisal,swordWheel,hammerFist,innerArt,groundedArt,flyingArt,iceSpire,comet} from './flow-art.js';
import {azureRig,drawPair,twinImpact} from './twin-flight.js';
import {inkDraw,nineBlades,inkContact,thunderCage} from './finishing-arts.js';
import {atlas,releaseArt,cell,shadow,rider} from './actors.js';
import {partners} from './companions.js';
import {drawCompanion,drawBreath} from './companion-art.js';
import {prepareRidge,ridge} from './ice-ridge.js';
import {cel} from './spirit-flight.js';
import {drawFoe,drawFallen,drawPatrol,foeSheet} from './foes.js';
import {raidContact,raidStrike,vaultWind} from './raid-effects.js';
import {foeArt} from './keepers.js';
import {foeWindup,foeStrike,keeperStrike,heroVisibility} from './foe-effects.js';
import {masterBody,masterPose,duelStrike,duelContact,windMaster,chiefSheets,chiefSprite} from './duel-art.js';
import {chiefView,drawFury} from './fury-art.js';
import {arenaView,court,treasure,arenaFlare,arenaMotes,timingBand} from './arena-art.js';
import {recoilPose,strikeAge} from './reactions.js';
import {refract,prepareRefraction} from './shockwave.js';
import {lamps,illuminate,figure,lightPool} from './lighting.js';
import {blinkId,seekerId,sunStats} from './codex.js';
import {strikeHeight} from './combat.js';
import {W,H,terrain,clamp,overview} from './terrain.js';
import {returnAura} from './power-rise.js';
import {weatherLevel,fieldLight,fieldAir} from './atmosphere.js';
import {drawRuin,drawFaults} from './ruin-art.js';

const tau=Math.PI*2;
// Scale the camera lead and world-space labels with the gate view. The road,
// attack distances and other game modes keep their own dimensions.
const gateZoom=1.2;
const gateScale=(4/3)/gateZoom;
const unit=t=>clamp(t,0,1);
const ease=t=>1-(1-unit(t))**3;
const lit={},noLights=[];
function prepareSheet(img,n){
  const count=n,rows=img==='dragon-hunt'?3:img==='qi'||sheets.includes(img)?6:['ultimates','meridians','impacts','resonance'].includes(img)?5:4;

  const painted=['frost-wing','silk-bell','sword-dance'].includes(img);
  const soften=painted||img===spiritSheet||rows>=5||['blink','seeker','glacier','thunder','fissure','sword-aura','whirlwind','wind-core','meridian-rays','dragon-burst','dragon-hunt','nine-suns','solar-burst','arena-arts'].includes(img);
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
    if(painted){
      p[i+3]=Math.min(255,(max-12)*2.05)*feather;
      const gain=1+.45*(1-max/255);
      for(let j=0;j<3;j++)p[i+j]*=gain;
      continue;
    }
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
  if(img==='sword-aura'){
    const small=document.createElement('canvas');
    small.width=208*count;small.height=208*rows;
    const ctx=small.getContext('2d');ctx.imageSmoothingQuality='high';
    ctx.drawImage(el,0,0,small.width,small.height);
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
import {openingFx,prepareOpening,trail} from './opening-arts.js';
let coin;
function prepareCoin(){
  if(coin)return coin;
  // Loot can land on dozens of enemies at once. Crop, filter and mask the
  // icon once, leaving just the spin transform and a small blit per coin.
  const stamp=document.createElement('canvas');
  stamp.width=stamp.height=64;
  const c=stamp.getContext('2d');
  c.imageSmoothingQuality='high';
  c.beginPath();c.arc(32,32,32,0,tau);c.clip();
  c.drawImage(atlas.badges,314,942,309,309,0,0,64,64);
  return coin=stamp;
}
export async function prepareEffects(onProgress){
  prepareOpening();prepareRidge();
  prepareDigits();prepareCoin();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)prepareRefraction();
  const special={'gold-dragon':prepareDragon,prism:preparePrism};
  const steps=['particles',...Object.keys(special),'forces','ultimates','meridians','impacts','resonance','qi','blink','seeker',
    'frost-wing','silk-bell','sword-dance','glacier','thunder','fissure','sword-aura','whirlwind','wind-core','meridian-rays','dragon-burst','dragon-hunt','nine-suns','solar-burst',spiritSheet,...sheets];
  if(atlas['arena-arts'])steps.push('arena-arts');
  let frame=performance.now();
  for(const [i,name] of steps.entries()){
    if(name==='particles')makeParticles();
    else if(!lit[name]){
      if(special[name])lit[name]=special[name](atlas[name]);
      else prepareSheet(name,name==='ultimates'?5:4);
    }
    if(name==='fissure'&&!lit['jade-fault']){
      // Retain the painted fissure's alpha and burnt edges. Only the
      // brightest seams turn white, leaving room for the gold finisher.
      const sheet=document.createElement('canvas');
      sheet.width=sheet.height=768;
      const ctx=sheet.getContext('2d');
      ctx.drawImage(lit.fissure.sheet,0,0,768,768);
      const pixels=ctx.getImageData(0,0,768,768),rgba=pixels.data;
      for(let i=0;i<rgba.length;i+=4){
        const hot=rgba[i+1]/255,base=rgba[i]/255;
        rgba[i]=9+hot*hot*233;
        rgba[i+1]=32+base*100+hot*145;
        rgba[i+2]=36+base*96+hot*104;
      }
      ctx.putImageData(pixels,0,0);
      lit['jade-fault']={sheet,rows:4,count:4};
    }
    if(name==='dragon-hunt')azureRig(lit['gold-dragon'],lit[name].sheet);
    // The premultiplied effect is now self-contained. Don't keep the source WebP decoded too.
    if(lit[name]&&name!=='particles')releaseArt([name]);
    onProgress?.(i+1,steps.length);
    // Let the browser present progress between CPU-heavy sprite conversions.
    if(performance.now()-frame>10){
      await new Promise(requestAnimationFrame);
      frame=performance.now();
    }
  }
}
export function twinMantle(c,x,y,t,still){
  drawTwinMantle(c,x,y,t,still,decal,lit['gold-dragon'],lit['dragon-hunt']?.sheet);
}
export function decal(c,x,y,w,h,img,n,row,f,alpha=1,anchor=.5){
  if(img==='solar-burst'&&hd(c,'sunflare',clamp(f,0,15)/16,x,y,w,h,alpha))return;
  if(img==='master5'||img==='dragon-burst'||img==='nine-suns'||(img==='fissure'&&Math.max(w,h)>170)){
    const detail=img==='nine-suns'&&row===2?'sunwheel':
      img==='dragon-burst'&&row===3?'dragonwave':
      img==='master5'&&row===0?'bolt':
      img==='fissure'?['crater','vent','slag'][row]:null;
    if(detail&&hd(c,detail,clamp(f,0,3)*7/24,x+w*(.5-anchor),y,w,h,alpha))return;
  }
  let texture=lit[img]||prepareSheet(img,n);
  const extend=texture.rays&&row<texture.rays.rows&&w>254;
  if(texture.rays){
    if(row<texture.rays.rows)texture=texture.rays;
    else row-=texture.rays.rows;
  }
  const {sheet:src,count,rows,rate}=texture;
  const fr=rate?Math.round(clamp(f,0,15)*rate):img==='wind-core'||img==='sword-dance'||img==='silk-bell'||img==='frost-wing'?f:clamp(f,0,count-1);
  const ix=Math.floor(fr),blend=fr-ix;
  const cw=src.width/n,ch=src.height/rows;
  c.save();
  for(let i=0;i<=1;i++){
    const a=(i?blend:1-blend)*alpha;
    if(a<=.002)continue;
    const col=(ix+i)%n,r=(row+Math.floor((ix+i)/n))%rows;
    c.globalAlpha=unit(a);
    if(extend)paintShaft(c,src,col*cw+2,r*ch+2,cw-4,ch-4,x-w*anchor,y-h/2,w,h);
    else c.drawImage(src,col*cw+2,r*ch+2,cw-4,ch-4,x-w*anchor,y-h/2,w,h);
  }
  c.restore();
}
export function prepareSpirits(){
  for(const name of ['duel-spirits',...chiefSheets.map(s=>s[1])]){
    if(!lit[name]&&atlas[name])prepareSheet(name,4);
  }
}
// The standalone inspector does not run the game's full loading sequence.
// Don't force synchronous GPU readback in the middle of the first dash.
export async function prepareDuelEffects(){
  for(const name of ['impacts','forces','ultimates','glacier','fissure','thunder','qi']){
    if(lit[name]||!atlas[name])continue;
    await new Promise(resolve=>requestAnimationFrame(resolve));
    prepareSheet(name,name==='ultimates'?5:4);
    releaseArt([name]);
  }
}
// Bake small, independently timed particle flipbooks once, off the combat clock.
// Every cell samples the same moving embers and curled strands at a different age.
function makeParticles(){
  if(lit.embers)return;
  function bake(name,count,paint){
    const sheet=document.createElement('canvas');
    const step=name==='mist'?192:112;
    sheet.width=4*step;sheet.height=count/4*step;
    const c=sheet.getContext('2d');
    for(let i=0;i<count;i++){
      c.save();c.translate((i%4+.5)*step,(Math.floor(i/4)+.5)*step);
      c.scale(step/112,step/112);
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
  if(name==='embers'&&size>140&&hd(c,'blaze',u*.95,0,0,size,size,alpha))return;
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
function hero(c,g,lights,visibility=0,solo=false){
  const t=g.time,h=g.hero,act=h.state;
  const counter=t-(g.arena?.counterAt??-1);
  let m=castMotion(h,t),face=m?.facing??h.angle;
  if(g.lane?.riposte){
    m=riposteMotion(g.lane.riposte,t);face=m.facing;
  }else if(counter<.26){
    face=Math.atan2(g.boss.y-h.y,g.boss.x-h.x);
    const reach=Math.sin(Math.PI*ease(counter/.26));
    m={frame:counter<.043?4:5,x:Math.cos(face)*reach*17,y:Math.sin(face)*reach*12-4*reach,tilt:.2*reach};
  }else if(!m&&act?.id===-1){
    const age=t-act.at,after=act.strikeAt===undefined?age-act.wind:strikeAge(t-act.strikeAt);
    const k=ease(age/act.wind),force=ease((after+.056)/.102)*(1-ease((after-.032)/.21));
    const push=force*14-k*3*(1-unit(after/.2));
    const path=g.p.path;
    const gesture=path===2?{sheet:'pose',frame:after<-.026?0:after<.122?1:0}:
      path===3?{sheet:'pose',frame:after<-.026?10:after<.122?3:2}:{frame:after<-.026?4:after<.122?5:0};
    m={...gesture,x:Math.cos(act.a)*push,y:Math.sin(act.a)*push-3*k+3*force,tilt:(-.07*k+.17*force)};
  }
  if(!m||act?.id===-1&&!g.lane?.riposte){
    const stance=trancePose(g);
    if(stance){m=stance;face=stance.facing}
  }
  const pose=recoilPose(h,t);
  const flash=unit((h.hurt-t)/.12)*((g.boss?.chief||g.boss?.master)?.51:1);
  const draw=ctx=>{
    ctx.translate(pose.dx,0);ctx.rotate(pose.tilt);ctx.scale(1+pose.squeeze,1-pose.squeeze);
    rider(ctx,g.demoLook??g.loadout??g.p,g.p.ride,t,face,h.stride,h.moving,m,g.reducedMotion);
  };
  const air=pose.up+(m?.air||0);
  if(!solo&&!visibility&&g.growthAt!==undefined)returnAura(c,g,false);
  if(visibility){
    c.save();c.translate(h.x,h.y-air);c.globalAlpha*=visibility;draw(c);c.restore();
  }else figure(c,lights,h.x,h.y,112,32,air,flash,draw);
  if(solo)return;
  if(!visibility&&g.growthAt!==undefined)returnAura(c,g,true);
  const realm=appearance(g.demoLook??g.p).rank;
  const lift=Math.max(0,-(m?.y||0)-4)+(m?.air||0)+(realm===6?15:realm===5?7:0);
  line(c,h.x,h.y-(g.p.ride===4?84:115)-lift,53,5,h.hp/g.status.max,'#5bea7a');
  if((!g.lane||g.endless)&&!g.preview&&!visibility){
    const title=honors[g.p.endlessSeason?.title],name=g.p.relay?.title?relayTitle:title?.name??remnants[g.p.bounty?.title]?.title;
    if(name)lettering(c,name,h.x,h.y-(g.p.ride===4?93:124)-lift,21,title?.color??'#fff2a5','#40213d');
  }
  if(g.ally&&g.pet?.id!==4&&!visibility){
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
function miasma(c,e,x,y,t){
  const w=e.size,awake=e.hp<e.max*.54;
  const time=t*(awake?1.36:.86),pulse=(time%1);
  c.save();c.translate(x,y-.52*w);
  // A dark, torn halo behind the actual moving silhouette. The two plumes
  // travel at different phases, so neither the feet nor the face disappear.
  frames(c,'qi-currents',1,time*6%6,0,-.06*w,w*1.61,w*1.48,.84,true);
  if(e.chief)frames(c,'relic-break',3,1.55+.4*Math.sin(t*4),0,-.1*w,w*1.78,w*1.71,.76);
  for(const s of [-1,1]){
    const k=(pulse+(s===1?.5:0))%1;
    const dx=s*w*(.31+k*.26),dy=w*(.32-k*.91);
    burstArt(c,awake?'fire':'violet',dx,dy,w*.98,.11+k*.76,.87*Math.sin(k*Math.PI));
  }
  c.restore();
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
  if(e.invaded)miasma(c,e,x,y,t);
  else if(e.eliteKind!=null){
    const phase=(t*.83+e.stride*.12)%1;
    frames(c,'qi-currents',[2,0,1][e.eliteKind],phase*6,x,y-e.size*.42,e.size*1.48,e.size*1.4,.85,true);
  }
  figure(c,lights,x,base,e.size,e.size*.37,air,unit((e.hurt-t)/.088),ctx=>{
    if(e.brokenUntil>t){
      const tilt=stoop(e,t);
      ctx.rotate(.147*tilt*side);
      ctx.scale(1,1-.12*tilt);
      if(tilt>.36&&kneel(ctx,atlas,e,side))return;
    }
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
  },e.invaded?.94:0);
  c.restore();
  if(!e.ore&&!e.guardCaptain&&e.hp<e.max&&e.hp>0)line(c,x,y-e.size-6,e.size*.68,3,e.hp/e.max,'#ff4d44');
  if(e.eliteKind!=null&&e.hp>0)
    lettering(c,captains[e.eliteKind],x,y-e.size-(a?31:13),17,['#7bffca','#81eaff','#ff8acd'][e.eliteKind],'#371225');
  if(a&&!a.done){
    const top=y-e.size-(e.guardCaptain?54:e.hp<e.max?15:7);
    const charge=a.signature==='throw'?unit((t-a.at)/(a.release-a.at)):k;
    line(c,x,top,e.boss?72:38,e.boss?7:5,charge,charge>.82?'#ff4763':'#ffc331');
    if(e.boss)lettering(c,'!',x,top-7,28,'#ffdf57');
  }
}
// The bright crest occupies the right third of the four blue frames. Keep that
// crest on the target's torso, including when the hero is riding above the ground.
function swordArc(c,origin,ride,dir,tx,ty,age,basic=false,tier=0,quiet=false){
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
  if(tier&&atlas[tier===4?'chain-cinder':'temper-wave'])forgedArc(c,tier,w,h,pre?.19*a:.19+u*.81,quiet,reach);
  else decal(c,-.33*w,0,w,h,'forces',4,0,frame,fade*reach);
  c.restore();
}
// The charge and the projectile share the same emitter for every facing
// and mount. When aiming upwards, take the glow past the head silhouette.
const linkedSpark={22:'violet',24:'violet',36:'fire'};
const handHeight=[49,40,43,43,18];
const reachAt=dir=>46+17*Math.max(0,-Math.sin(dir));
const gatherRows=[-1,4,0,1,1,5,3,2];
const sizes=[0,53,72,113,67,57,50,61];
function gathering(c,f,t,g){
  const {action,id}=f,dir=action.a,age=t-f.at,after=age-action.wind;
  const k=unit(age/action.wind),u=unit(after/action.hold);
  const rise=ease((after+.10)/.145),front=reachAt(dir);
  const strength=unit(k*4)*(id===44?(action.landedAt?0:1):1-unit((u-.44)/.35));
  if(id===2||id===26){
    const tip=fingertip(dir,g.p.ride),dy=t-(action.releaseAt??action.at+action.wind);
    if(action.link)return chargeRays(c,id,tip,k,dy,dir,decal,g.reducedMotion||g.visualLevel>=2);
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
      burstArt(c,'gold',Math.cos(dir)<-.39?-14:14,y,51,(age*3.8)%1,.94);return;
    }
    c.translate(g.hero.x-f.x,g.hero.y-f.y);
    if(!g.reducedMotion&&age>.1&&age<.34){
      burstArt(c,'gold',f.x-g.hero.x,f.y-g.hero.y,99,(age-.1)/.24,.72);
    }
    const heights=[31,50,62,53,33,7,74];
    if(!g.reducedMotion&&form.fall>0&&form.air>0&&action.leap){
      const {start,end,span}=action.leap;
      // Trace the actual leap curve rather than a fixed horizontal offset.
      for(let i=5;i>0;i--){
        const past=t-i*.019,prior=handForm(action,past);
        const k=unit((past-action.releaseAt)/span),v=k*(1.3-.3*k);
        const dx=start.x+(end.x-start.x)*v-g.hero.x;
        const dy=start.y+(end.y-start.y)*v-g.hero.y;
        const y=dy-prior.air-heights[prior.frame]-(mounted?23:0);
        burstArt(c,'fire',dx,y,93+7*i,.11+i*.106,form.fall*.87);
      }
    }
    c.translate(0,-form.air);
    const lift=heights[form.frame];
    for(const sign of [-1,1]){
      c.save();c.translate(sign*20,-lift-(mounted?23:0));
      particle(c,'embers',52,(age*2.5+.27)%1,strength*.78);
      if(form.air>0)burstArt(c,'gold',0,0,60+29*form.fall,.12+.23*Math.sin(age*15)**2,.86);
      c.restore();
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
    c.rotate(-dir);
    // Projectiles and large summons form only once, on release. At the
    // hand a short animated spark takes on the element of the coming hit.
    const element=[21,33,45].includes(id)?'plum':[20,23,37,49].includes(id)?'fire':
      [18,24,25,27,30,36,38,43].includes(id)?'ice':[22,34,39,47].includes(id)?'jade':
      [31,42,46,53].includes(id)?'violet':'gold';
    burstArt(c,(action.link&&linkedSpark[id])||element,0,0,w*1.16,.32*(1-k)+.055+.89*unit(after/.13),strength);
    c.restore();return;
  }
  if(id===seekerId){
    c.rotate(-dir);
    const size=68+33*k;
    decal(c,0,0,size,size,'seeker',4,0,after<0?1.8*k:1.8+1.2*u,strength);
    c.restore();return;
  }
  const size=sizes[id]*(.53+.47*k+.15*rise-.25*ease(u*3));
  const frame=after<0?2*unit(k*1.12):2+ease((u-.38)/.43);
  c.rotate(-dir);
  decal(c,0,0,size,size,'qi',4,gatherRows[id],frame,strength);
  if(!g.reducedMotion)burstArt(c,id===6?'violet':id===7?'jade':'ice',0,0,size*1.3,.52*(1-k)+.07+.87*u,strength*.78);
  c.restore();
}
function emblem(c,id,w,h,phase,alpha){
  decal(c,0,0,w,h,sheets[Math.floor((id-18)/6)],4,(id-18)%6,phase,alpha);
}
function fireFront(c,f,u,age,reduced){
  const {size:w,period}=f;
  if(f.palm){
    const k=unit(age/.18);
    c.rotate(f.dir);
    const x=-f.travel*(1-k*k);
    if(!reduced)trail(c,'sunEdge',u,x-59,0,156,142);
    frames(c,'hand-forms',2,5*u,x,0,w*.66,w*.66,unit(6*u)*unit(4*(1-u)));
    if(k===1)burstArt(c,'fire',0,0,w,(age-.18)/.2);
    return;
  }
  // A single low bed of embers. Each wave rises on a different edge.
  const t=age-.18;
  if(t<0)return;
  const fade=unit(t*16)*unit((period*5+.18-t)*5);
  const beat=t/period,j=Math.floor(beat),v=beat-j;
  c.translate(0,22);
  decal(c,0,0,w,w*.59,'fissure',4,0,1+1.7*v,fade*.75);
  if(j>=5)return;
  for(let i=0;i<(reduced?3:6);i++){
    const local=beat-i*.113,cycle=Math.floor(local);
    if(cycle<0)continue;
    const a=i*2.4+cycle*.96,q=local-cycle;
    const d=w*(.21+.18*Math.sin(i*19+cycle)*.7+.10*q);
    const h=w*(.22+.12*q);
    decal(c,d*Math.cos(a),d*Math.sin(a)*.72-h*.24,h*1.22,h*.79,'master4',4,1,
      3*q,fade*.92*unit(q*7)*unit((1-q)*5));
  }
  if(!reduced)particle(c,'embers',w*.81,v,.73*fade);
}
function earthStaff(c,f,age,u,reduced){
  const last=f.sequence===2,w=f.size,k=unit(age/.106),out=unit((age-.106)/.36);
  const h=w*.72;
  c.translate(0,25);
  c.save();c.rotate(f.dir);
  decal(c,-49,0,142,66,'fissure',4,3,k*2+out,unit((1-u)*4));
  c.restore();
  c.save();c.beginPath();c.rect(-w*.5,-h,w,h+5);c.clip();
  c.rotate(.11*Math.cos(f.dir));
  c.translate(0,-h*.46+h*.81*(1-ease(k)));
  emblem(c,35,w*.81,h,2*k+out,unit((1-u)*2));
  c.restore();
  if(age<.106)return;
  burstArt(c,'gold',0,-7,w*.66,out);
  if(!reduced)for(let i=0;i<(last?10:6);i++){
    const v=unit((out-i*.018)*1.23),a=i*2.4,d=w*(.07+.36*ease(v));
    const y=Math.sin(a)*d*.46-w*(.14+.07*(i%4))*4*v*(1-v);
    decal(c,d*Math.cos(a),y,w*.22,w*.22,'fissure',4,2,3*v,unit((1-v)*4));
  }
}
function thunderSword(c,f,age,reduced){
  const {sequence:j,size:w,last,delay}=f;
  const k=unit(age/delay),out=unit((age-delay)/(f.duration-delay));
  const lean=last?0:(j%2?-1:1)*(.64-.12*j);
  const alpha=unit(k*5)*unit((1-out)*2);
  // Lightning converges on the same tip even as the target moves.
  c.save();c.translate(0,16);c.rotate(lean);
  if(last&&!reduced)for(const side of [-1,1]){
    c.save();c.rotate(side*(.36+.54*(1-k)));
    if(!hd(c,'bolt',.26*k+.74*out,0,-65*(1-k)-w*.44,w*.56,w,alpha))
      storm(c,1,0,-65*(1-k),w,w*.56,.26*k+.74*out,alpha);
    c.restore();
  }
  c.save();c.translate(0,-w*(.43+.62*(1-k*k)));
  emblem(c,42,w*.85,w*.89,2*k+ease(out),alpha);
  c.restore();
  if(!hd(c,'bolt',.3*k+.7*out,0,-w*.528,w*.85,w*1.2,alpha))storm(c,1,0,0,w*1.2,w*.85,.3*k+.7*out,alpha);
  c.restore();
  if(!out)return;
  burstArt(c,'violet',0,0,w*.78,out);
  if(last){
    burstArt(c,'ice',0,0,w*.58,2*out);
    if(!reduced)for(let i=0;i<6;i++){
      const t=unit((out-i*.017)*1.18);
      c.save();c.scale(1,.62);c.rotate(i*Math.PI/3+.29);
      const d=w*.52*ease(t*2);
      storm(c,3,d*.5,0,d,106,t);c.restore();
    }
  }
  if(!reduced)scatter(c,'violet',w,out);
}
function starBlade(c,f,age,u,reduced){
  const k=unit(age/.093),out=unit((age-.093)/(f.duration-.093));
  const alpha=unit(k*6)*unit((1-out)*2);
  c.save();c.rotate(Math.PI*.5+Math.sin(f.turn)*.52);
  const w=f.size*.92;
  const tip=-.66*w*(1-k*k);
  trail(c,'spiritBlade',u,tip-w*.46,0,w,w,alpha*unit(1-out*2.6));
  if(!reduced)trail(c,f.last?'sunEdge':'nightEdge',u,tip-w*.54,0,w*1.31,w*.76,alpha);
  c.restore();
  if(out>0){
    burstArt(c,f.last?'gold':'ice',0,0,w*.81,out);
    if(!reduced&&f.last){
      trail(c,'sunEdge',out,0,0,w*1.59,w*.85);
      scatter(c,'ice',w*1.1,out);
    }
  }
}
// The guard, afterimage, kick and finishing horn all have different
// footwork. Keep them separate from the flash and debris at contact.
// Three converging rock fronts followed by a vertical blow at the same origin.
function earthRend(c,f,age,u,reduced){
  const {size:w,sequence:j,delay,last}=f;
  const hit=unit((age-delay)/(f.duration-delay));
  const k=unit(age/delay),fade=unit((1-u)*4);
  c.translate(0,25);
  if(last){
    if(!hd(c,'fault',u,0,0,w*1.12,w*.78,fade))decal(c,0,0,w*1.12,w*.78,'jade-fault',4,0,3*u,fade);
    if(age<delay){
      for(let i=0;i<6;i++){
        const a=i*tau/6,d=w*.3*(1-k*k);
        burstArt(c,'jade',d*Math.cos(a),d*Math.sin(a)*.67,124,.12+.32*k,k);
      }
      return;
    }
    burstArt(c,'gold',0,-22,w*.99,hit);
    burstArt(c,'jade',0,-31,w*1.06,unit(hit*1.54));
    if(!reduced)for(let i=0;i<11;i++){
      const v=unit((hit-.013*i)*1.25);
      if(v<=0||v>=1)continue;
      const a=i*2.4,d=w*(.24+.08*(i%4))*ease(v*1.3);
      const x=d*Math.cos(a),y=d*.66*Math.sin(a);
      const h=w*(.12+.048*(i%5))*4*v*(1-v);
      decal(c,x,y-h,w*.26,w*.26,'jade-fault',4,2,3*v,unit((1-v)*4));
    }
  }
  const n=last?6:7-j;
  for(let i=0;i<n;i++){
    const a=f.dir+j*.83+i*tau/n;
    const v=unit((hit-.025*(i%3))*1.1);
    const d=last?w*(.05+.21*ease(v*2)):w*(.51-.09*k-.2*ease(v));
    const x=Math.cos(a)*d,y=Math.sin(a)*d*.78;
    const s=last?w*.51:147+16*j;
    c.save();c.translate(x,y);c.rotate(a);
    decal(c,0,0,s*1.16,71,'jade-fault',4,3,3*u,fade);
    c.restore();
    if(k<1&&!last)continue;
    const h=s*(.68+.19*Math.sin(i*4+j))*4*v*(1-v);
    c.save();c.translate(x,y);c.rotate(Math.cos(a)*(last?.64:-.48));
    decal(c,0,-h*.45,s*.75,h+32,'jade-fault',4,1,3*v,fade*.89);
    if(!reduced){
      if(last)burstArt(c,'gold',0,-h*.84,s*.43,v,.8);
      decal(c,0,-h*.72,s*.83,s*.92,'jade-fault',4,2,3*v,fade);
    }
    c.restore();
    burstArt(c,last?'gold':'jade',x,y-9,s*.66,v,fade);
  }
}
function fireSeed(c,f,age,k,reduced){
  const points=f.trail||[],w=f.size;
  const lift=flightLift(49,k);
  let dx=Math.cos(f.dir),dy=Math.sin(f.dir);
  for(let i=points.length-1;i>=0;i--){
    const p=points[i],x=p.x-f.x,y=p.y-f.y+lift-flightLift(49,p.phase);
    if(i===0){dx=-x;dy=-y}
    if(!reduced)burstArt(c,'fire',x,y,w*(.74-.064*i),.16+.102*i,.73);
  }
  c.save();c.rotate(Math.atan2(dy,dx)+Math.PI*.25);
  frames(c,'bloom-fall',2,age*22,0,0,w,w,1,true);
  c.restore();
  burstArt(c,'gold',0,0,w*.71,.13+.08*Math.sin(age*25));
}
function bodyArt(c,f,u,reduced){
  const {size,dir}=f,side=Math.cos(dir)<0?-1:1;
  const fade=unit((1-u)*3.5);
  const age=u*f.duration,inward=unit(age/f.delay),out=unit((age-f.delay)/.238);
  const frame=Math.min(5,Math.floor(4*inward+1.6*out));
  for(let i=0;i<(f.last?2:1);i++){
    const sign=i?-side:side;
    const tilt=i?-dir:dir;
    const x=sign*(-154+106*inward*inward+176*ease(out));
    const y=x*Math.tan(tilt)-6-28*Math.sin(Math.PI*inward);
    if(!reduced){
      cel(c,'body-arts',2,Math.max(0,frame-1),x-sign*33,y-7,133,sign,0,.3*fade*inward);
      if(age>f.delay-.021){
        const v=unit((age-f.delay+.021)/.25);
        c.save();c.rotate(tilt);
        trail(c,'nightEdge',v,-48+103*ease(v),0,size*1.45,123);
        c.restore();
        cutMotion(c,tilt,size*.99,v,i?'#7befff':'#bc68ff',sign<0);
      }
    }
    cel(c,'body-arts',2,frame,x,y,145,sign,0,fade*unit(inward*4));
  }
  if(out)burstArt(c,f.last?'slash':'violet',0,0,size*.53,out);
  if(u>.17&&!reduced)scatter(c,'violet',size,unit((u-.17)/.83),.48);
}
function rite(c,f,age,u,g){
  const reduced=g.reducedMotion;
  if(f.done)return;
  if(f.paired&&pairRite(c,f,age,u,decal,reduced||g.visualLevel>=2))return;
  const {id,size,dir}=f,k=f.phase||0;
  if(id===44&&f.impact){
    // A brief white core precedes the radial fractures and rising debris.
    if(!reduced&&age<.092){
      const flash=age/.092;
      c.save();c.globalCompositeOperation='lighter';
      decal(c,0,-14,size*.73,size*.39,'impacts',4,4,.42+1.49*flash,1-flash*flash);
      burstArt(c,'gold',0,-11,size*.58,flash*.49);
      c.restore();
    }
    burstArt(c,'fire',0,-14,size*.7,u,.78);
    if(!reduced){
      const front=unit(age/.126);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4+dir,v=unit((age-.018*(i%3))/.39);
        const d=size*(.15+.33*front);
        const x=d*Math.cos(a),y=d*Math.sin(a);
        burstArt(c,'fire',x,y-27*Math.sin(Math.PI*v),size*.25,v,.68);
      }
    }
    if(!reduced)for(let i=0;i<7;i++){
      const p=unit((u-.065-(i%3)*.043)*1.18);
      if(!p||p>=1)continue;
      const a=i*2.4,d=size*(.085+.37*ease(p)),x=d*Math.cos(a),y=d*.58*Math.sin(a);
      const h=size*(.12+.041*(i%4))*4*p*(1-p);
      if(i%2===0&&p<.64)decal(c,x*.73,y*.74-h*.5,size*.23,size*.35,'fissure',4,1,3*p/.64,unit((.64-p)*6));
      decal(c,x,y-h,size*.27,size*.25,'fissure',4,2,3*p,unit((1-p)*4));
    }
    return;
  }
  if(id===44&&f.ground){
    decal(c,0,0,size*1.12,size*.83,'fissure',4,0,3*ease(u*.84),unit((1-u)*3));
    if(!reduced)for(let i=0;i<5;i++){
      const t=(u-i*.018)*1.12;
      if(t<=0||t>=1)continue;
      c.save();c.scale(1,.73);c.rotate(i*2.4+.17);
      const d=size*.5*(.37+.63*unit(age/.126));
      decal(c,d/2,0,d,72,'fissure',4,3,3*t,unit((1-t)*2));
      c.restore();
    }
    return;
  }
  if(f.pair)return drawPair(c,f,lit['gold-dragon'],lit['dragon-hunt'].sheet,reduced);
  if(f.accent&&id===53){c.translate(0,-28);scatter(c,'gold',size,u,.63);return}
  const lift=f.aim?flightLift(id,k):f.rise?(id===41?0:57*ease(age/.12)):25;
  c.translate(0,-lift);
  if(f.aim){
    if(id===49)return fireSeed(c,f,age,k,reduced);
    if(!reduced&&id!==51&&id!==21&&id!==19&&id!==30&&id!==33)wake(c,f,age,lift);
    if(drawSpirit(c,f,age,k,decal,reduced))return;
    flyingArt(c,f,age,k,reduced);
    return;
  }
  if(f.flashStep){
    const k=unit(age/f.span),front=size*(f.echo?k:1-(1-k)**2);
    if(!reduced&&!f.echo)for(const step of [.12,.42,.69]){
      const lag=age-f.span*(1-Math.sqrt(1-step));
      if(lag<0||lag>.15)continue;
      const d=size*step;
      c.save();c.translate(Math.cos(dir)*d,25+Math.sin(dir)*d);
      c.globalAlpha=.46*(1-lag/.15);
      rider(c,g.p,f.ride,f.at+lag,dir,0,false,{frame:4,tilt:.12});
      c.restore();
    }
    c.rotate(dir);
    const tail=size*unit((age-f.span)/.18);
    if(front>tail&&!hd(c,'dash',u,(front+tail)/2,0,front-tail,123))storm(c,f.echo?3:2,(front+tail)/2,0,front-tail,119,u,.96);
    if(!hd(c,'spark',u,front,0,148))burstArt(c,f.echo?'ice':'violet',front,0,148,u,.94);
    if(!reduced&&k<1)frames(c,'edge-flow',0,1+3*k,front,0,87,141,.85);
    return;
  }
  if(id===54)return dancingCuts(c,f,age,u,reduced,decal);
  if(id===28)return craneWings(c,f,age,u,reduced,decal);
  if(id===27)return frostBreak(c,f,age,u,reduced,decal);
  if(id===25)return tidalPalm(c,f,age,u,reduced,decal);
  if(id===29)return goldenReprisal(c,f,age,reduced);
  if(id===35)return earthStaff(c,f,age,u,reduced);
  if(id===42)return thunderSword(c,f,age,reduced);
  if(id===36&&f.burst)return starBlade(c,f,age,u,reduced);
  if(id===37){
    if(!f.impact)return fireFront(c,f,u,age,reduced);
    if(!reduced){
      if(u<.28)burstArt(c,'gold',0,-12,size*.73,u/.28);
      for(let i=0;i<7;i++){
        const t=unit((u-.022*i)*1.25);
        if(!t||t===1)continue;
        const a=2.4*i,d=size*(.09+.37*ease(t));
        const height=(.15+.04*(i%4))*size*4*t*(1-t);
        decal(c,Math.cos(a)*d,Math.sin(a)*d*.47-height,size*.25,size*.25,'fissure',4,2,3*t,unit((1-t)*4));
      }
    }
    burstArt(c,'fire',0,-26,size*.91,u);
    if(!reduced)particle(c,'embers',size*.52,u,.87);
    return;
  }
  if(f.follow&&id!==33&&id!==32)c.translate(0,-12);
  if(id===22&&f.pass){
    if(reduced||size<5)return;
    const d=size*(1-(1-unit(age/.108))**2);
    if(age<.108||u<.8)for(const fraction of [.12,.44,.72]){
      if(d<size*fraction)continue;
      const dt=age-.108*(1-Math.sqrt(1-fraction));
      c.save();c.translate(Math.cos(dir)*size*fraction,25+Math.sin(dir)*size*fraction);
      c.globalAlpha=.46*unit(1-dt/.142);
      rider(c,g.p,f.ride,f.at+dt,dir,0,false,castMotion({state:f.action},f.at+.108*fraction));
      c.restore();
    }
    c.rotate(dir);
    if(f.paired)shadowPass(c,size,age,u);
    else trail(c,'slip',u,size*.5,0,size*1.14,156);
    return;
  }
  if(id===23){
    if(f.rush){
      c.rotate(dir);
      if(!reduced){
        trail(c,'pressure',u,23,0,123,151);
        for(const side of [-1,1]){
          c.save();c.scale(1,side);
          trail(c,'sunEdge',.10+u*.43,-45,22,128,72);
          c.restore();
        }
      }
      burstArt(c,'gold',28,0,84,.05+u*.56);
    }else{
      burstArt(c,'fire',0,0,201,u);
      if(!reduced)for(let i=0;i<7;i++){
        const v=unit((u-.028*i)*1.22),a=dir+.41*(i-3),dist=(46+i%3*31)*ease(v);
        decal(c,Math.cos(a)*dist,Math.sin(a)*dist+20-52*Math.sin(Math.PI*v),48,48,'fissure',4,2,3*v,unit((1-v)*4));
      }
    }
    return;
  }
  if(id===46)return bodyArt(c,f,u,reduced);
  if(id===47)return earthRend(c,f,age,u,reduced);
  if(groundedArt(c,f,age,u,reduced))return;
  if(f.mirror)c.scale(-1,1);
  if(id===38){
    if(!f.impact){
      const face=f.mirror?-1:1;
      c.save();c.translate(0,9);
      if(!reduced)scatter(c,'gold',size*1.04,unit(age/.38));
      if(atlas['tiger-leap'])whiteTiger(c,9+Math.min(6,Math.floor(age/.073)),size,face,unit((1-u)*3));
      else emblem(c,38,size,size,3,unit((1-u)*3));
      c.restore();
    }else{
      burstArt(c,'gold',0,0,size*.58,u);
      if(!reduced)for(let i=0;i<5;i++){
        const v=unit((u-.034*i)*1.24),d=size*(.04+.39*ease(v));
        c.save();c.rotate(i*Math.PI*.4+dir);
        trail(c,'moon',v,d,0,size*.37,size*.65,unit((1-v)*3));
        c.restore();
      }
    }
  }else if(id===39){
    if(f.venom){
      if(f.follow.hp<=0)return;
      for(let i=0;i<3;i++){
        const a=i*2.094+age*10,r=26*(1-u*u);
        decal(c,r*Math.cos(a),r*.52*Math.sin(a)-14*u,39,39,spiritSheet,4,2,
          1.5+1.49*Math.sin(26*age+i),unit(u*8));
      }
    }else if(f.hatch){
      burstArt(c,'jade',0,-12,size*1.3,u);
      if(!reduced)scatter(c,'violet',size*1.22,u);
    }else{
      c.translate(0,15);
      burstArt(c,'jade',0,0,size,u);
      if(!reduced){
        particle(c,'mist',size*.82,u,.56);
        // A second, expanding flight emerges from the fading cloud.
        for(let j=0;j<7;j++){
          const a=f.dir+j*2.4+u*1.3,r=size*(.09+.39*ease(u));
          decal(c,r*Math.cos(a),r*.51*Math.sin(a)-44*u,36,36,spiritSheet,4,2,
            1.5+1.49*Math.sin(26*age+j),unit(9*u)*unit((1-u)*4));
        }
        for(let i=0;i<3;i++){
          const v=unit((u-i*.06)*1.16),a=f.dir+i*2.094;
          const d=size*ease(v)*.42;
          burstArt(c,'jade',d*Math.cos(a),d*.6*Math.sin(a)-v*29,74,v,.81);
        }
      }
    }
  }else if(id===49){
    c.translate(0,25);
    const hit=unit((age-.09)/(f.duration-.09));
    decal(c,0,0,size*.96,size*.46,'fissure',4,0,3*u,unit((1-u)*3));
    const high=size*(f.last?.56:.38)*ease(age/.147);
    decal(c,0,-high*.39,size*.68,high,'fissure',4,1,3*u,unit((1-u)*2));
    if(age>=.09){
      burstArt(c,'fire',0,-16,size*.73,hit);
      if(!reduced){
        scatter(c,'gold',size*.97,hit);
        const count=f.last?9:5;
        for(let i=0;i<count;i++){
          const a=i*2.4+dir,v=unit((hit-.018*(i%4))*1.23);
          if(v<=0||v>=1)continue;
          const d=size*(.19+.054*(i%4))*ease(v);
          const y=d*Math.sin(a)*.63-size*(.09+.04*(i%3))*4*v*(1-v);
          burstArt(c,i%3?'fire':'gold',d*Math.cos(a),y,size*(f.last?.29:.21),v);
        }
      }
    }
  }
}
// Position and tangent come from the simulation, including during retargets.
// Keep the tiny gold blades crisp on the phone without redrawing the full atlas.
// Bend the texture along the last eight flight samples. Use a single pass
// per segment even when all 36 blades are visible. The tail drains on impact.
function ribbon(c,s,t,alpha){
  const {sheet}=lit['sword-aura'],w=sheet.width/4,h=sheet.height/4;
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
function swords(c,f,t,reduced,mounted,level){
  if(f.done)return;
  const age=t-f.at,flying=!!f.launched,after=t-(f.launched??t);
  const wing=unit((age-.067)*2.63),vanish=unit(after/.235);
  if(!f.exalted&&wing>0&&vanish<1){
    // Fan opens and flashes just above the pointing hand, behind the steel.
    const height=(178+113*ease(wing))*(1+.16*vanish);
    const width=447+51*wing+80*vanish;
    const base=mounted?-123:-95;
    const alpha=unit(wing*3)*(1-vanish*vanish);
    decal(c,0,base-height*.43,width,height,'sword-aura',4,0,2*wing+vanish,.96*alpha);
    burstArt(c,'gold',0,base,112,wing*.64+vanish*.36,alpha*.86);
  }
  if(flying&&!reduced){
    c.save();c.translate(-f.x,-f.y);
    let index=0;
    const stride=level>=3?3:level===2?2:1;
    for(const s of f.blades)if(index++%stride===0&&!s.done&&s.trail.length){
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
    if(s.echo&&!reduced&&level<3){
      const v=unit((t-s.born)/.66);
      trail(c,'sunEdge',v,-w*.4,0,w*2.45,w*.89,s.opacity);
      burstArt(c,'gold',w*.35,0,124,v,.73);
    }
    const blaze=flying?1:unit((age-s.birth-.09)*3.1);
    if(blaze>0)decal(c,-w*.18,0,w*1.72,w*(flying?1.26:.9),'sword-fire',4,1,fire,blaze*(flying?.99:.54));
    // The six paintings register the hilt and blade. Only the tassel and
    // energy wake flutter, with different phases even within the same rank.
    const beat=age*(reduced?7:flying?21:13)+s.phase;
    const blade=1.29*w;
    frames(c,'edge-flow',3,beat,-blade*.019,blade*.058,blade,blade,s.opacity,true);
    if(!reduced&&!flying){
      const shine=(age-s.birth-.09)/.23;
      if(shine>0)burstArt(c,'gold',.45*w,0,49,shine);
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
  if(skipped(f)&&f.type!=='shatter')return;
  const a=f.tap?strikeAge(t-f.at):t-f.at,u=unit(a/f.duration),fade=1-unit((u-.58)/.42);
  if(f.type==='intruderEnd')return drawAfterglow(c,f,t,g.reducedMotion,decal);
  if(f.type==='charge'&&f.action){
    const v=f.action.target;
    if(v)swordArc(c,g.hero,g.p.ride,f.action.a,v.x,v.y-strikeHeight(v),a-f.duration,false,weaponTier(g.loadout??g.p),g.reducedMotion||g.visualLevel>=2);
    return;
  }
  if(f.type==='cut'&&f.endX!==undefined){
    if(!f.power&&(g.p.path===2||g.p.path===3)){
      const fist=g.p.path===2;
      burstArt(c,fist?'fire':'violet',f.endX,f.endY-f.lift,fist?79:88,unit(a/.225),.9);
      const n=weaponTier(g.loadout??g.p);
      if(n){
        c.save();c.translate(f.endX,f.endY-f.lift);c.rotate(f.dir);
        forgedArc(c,n,79,87,u,g.reducedMotion||g.visualLevel>=2);
        c.restore();
      }
    }else swordArc(c,f,f.ride,f.dir,f.endX,f.endY-f.lift,a,!f.power,weaponTier(g.loadout??g.p),g.reducedMotion||g.visualLevel>=2);
    return;
  }
  const stamp=(row,w,h,frame,x=0,y=0,alpha=fade)=>decal(c,x,y,w,h,'forces',4,row,frame,alpha);
  c.save();c.translate(f.x,f.y);
  switch(f.type){
    case 'chainArt':drawChain(c,f,u,g.reducedMotion||g.visualLevel>=2,lettering);break;
    case 'edgeFlare':
      c.translate(0,-f.lift);c.rotate(f.dir);c.translate(62+u*28,0);
      forgedArc(c,f.tier,117,132,u,g.reducedMotion||g.visualLevel>=2,.9);
      break;
    case 'rareStrike':case 'rareBreak':case 'rarePrize':
      rareFx(c,f,u,f.kind==='gold'&&(coin||prepareCoin()));break;
    case 'fieldImpact':fieldImpact(c,f,u);break;
    case 'crater':drawRemains(c,f,u);break;
    case 'riposteHit':drawRiposteHit(c,f,u,g.reducedMotion,decal);break;
    case 'visage':drawVisage(c,f,a,u,g,decal,fingertip);break;
    case 'transcend':drawTranscend(c,f,a,u,g,decal);break;
    case 'rage':case 'ascend':case 'starCut':drawPower(c,f,u,g.reducedMotion,decal);break;
    case 'tempest':drawTempest(c,a,g.reducedMotion,decal);break;
    case 'setBurst':drawSetBurst(c,f,a,u,decal,g.reducedMotion);break;
    case 'setShot':drawSetShot(c,f,a,u,decal,g.reducedMotion,lit['gold-dragon'],lit['dragon-hunt'].sheet);break;
    case 'itinerant':drawJourney(c,f,a,u,decal,g.reducedMotion);break;
    case 'moonBlade':{
      if(f.group!==g.lane?.group)break;
      const {victim:v}=f,dx=v.x-f.x,dy=v.y-v.size*.48-f.y;
      const k=f.turn?u:u*u,lift=f.turn?18:74;
      if(!f.turn)burstArt(c,'ice',0,-8,94,u,.82);
      c.translate(dx*k,dy*k-lift*4*k*(1-k));
      c.rotate(Math.atan2(dy-4*lift*(1-2*k),dx));
      trail(c,'nightEdge',u,-46,0,161,68,Math.min(1,u*7));
      trail(c,'spiritBlade',u,-18,0,116,89,1);
      break;
    }
    case 'moonBloom':{
      c.translate(0,-f.lift);c.rotate(f.dir);
      burstArt(c,'slash',0,0,160,u);
      burstArt(c,'ice',0,0,121,u);
      break;
    }
    case 'jadePulse':{
      c.translate(g.hero.x-f.x,g.hero.y-f.y-28);
      frames(c,'qi-currents',1,5*u,0,0,144,114,.84);
      burstArt(c,'jade',0,-28*u,125,u);
      break;
    }
    case 'pathBlade':{
      c.translate(0,-35);c.rotate(f.dir);
      const x=f.length*u;
      trail(c,f.reverse?'sunEdge':'nightEdge',u,x-51,0,181,85,fade);
      trail(c,'spiritBlade',u,x-28,0,99,91,fade);
      break;
    }
    case 'pathFist':{
      c.translate(0,-34);
      burstArt(c,f.last?'fire':'gold',0,0,f.last?f.radius*1.65:73,u);
      if(f.last){
        frames(c,'hand-forms',1,u*5.3,0,-38*(1-ease(u)),169,169,fade);
      }else{
        c.rotate(f.dir);
        frames(c,'hand-forms',0,1.1+u*4,-96+94*ease(unit(u*1.8)),0,138,128,fade);
      }
      if(f.last&&!g.reducedMotion)scatter(c,'gold',f.radius*1.5,u,fade);
      break;
    }
    case 'pathRune':{
      const w=f.radius*2;
      c.save();c.scale(1,.44);c.rotate(u*1.2);
      frames(c,'qi-currents',f.element==='ice'?0:f.element==='fire'?3:1,5*u,0,0,w,w,.78*fade);
      c.restore();
      burstArt(c,f.element,0,-32,w*.84,u,.9);
      if(f.element==='violet'&&!g.reducedMotion)storm(c,1,0,-85,174,84,u,fade);
      break;
    }
    case 'volley':swords(c,f,t,g.reducedMotion,g.p.ride!==4,g.visualLevel);break;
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
        burstArt(c,f.echo?'gold':'ice',0,0,w*.81,u,fade);
        if(f.echo&&!g.reducedMotion)trail(c,'sunEdge',u,-w*.28,0,w*1.51,w*.61);
      }else if(!g.reducedMotion){
        c.translate(0,-42);
        scatter(c,'gold',f.size*1.07,u,.85*fade);
        for(let i=0;i<5;i++){
          const v=unit((u-i*.025)*1.15);
          c.save();c.rotate(i*Math.PI*.4);
          trail(c,'sunEdge',v,f.size*.34*ease(v),0,w*.89,w*.51,fade);
          c.restore();
        }
      }
      break;
    }
    case 'seam':
      c.rotate(f.dir);
      decal(c,0,0,f.len*1.67+10,85,'fissure',4,3,Math.min(3,.88+u*2.27),fade);
      if(!g.reducedMotion&&a<.16){
        const v=a/.16;
        frames(c,'bloom-fall',2,5*v,f.len*(unit(a/(f.returning?.061:.05))-.5),0,
          f.returning?116:88,61,unit((1-v)*3)*.86);
        if(f.returning)burstArt(c,'gold',f.len*.5,0,92,v);
      }
      break;
    case 'eruption':{
      const back=f.stage>3&&f.stage<7;
      const branch=f.branchIndex??0;
      const spread=branch*2.4+f.stage*1.37;
      const w=f.size,h=w*(back?.52:1)*(.44+.56*ease(a/.135));
      if(f.stage>0&&f.stage<7){
        c.transform(1,0,.28*Math.cos(spread),.94+.17*Math.sin(spread),0,0);
        if(!g.reducedMotion){
          const v=unit((a-.016*(branch%3))/.35);
          burstArt(c,back?'gold':'fire',0,-h*.24,w*.9,v,.86);
        }
      }
      if(!g.reducedMotion){
        if(back)burstArt(c,'gold',0,-7,w*.88,u);
        if(f.stage===7){
          burstArt(c,'gold',0,0,w*.91,unit(a/.21));
          for(let i=0;i<7;i++){
            const v=unit((u-.018*i)*1.22),d=w*.51*ease(v*1.4);
            const z=w*(.21+.08*(i%3))*4*v*(1-v);
            const x=d*Math.cos(i*2.4),y=d*.71*Math.sin(i*2.4);
            burstArt(c,'fire',x,y,w*.36,v);
            decal(c,x,y-z,w*.3,w*.3,'fissure',4,2,3*v,unit((1-v)*4));
          }
        }
      }
      const phase=u<.19?.62+u*5.7:1.7+(u-.19)*1.61;
      decal(c,0,0,w*1.10,w*.61,'fissure',4,0,phase,fade*.9);
      decal(c,0,-h*.34,w*.92,h,'fissure',4,1,phase,fade);
      if(!g.reducedMotion)decal(c,0,-h*.27,w*1.08,h*1.05,'fissure',4,2,3*u,fade*.88);
      break;
    }
    case 'icePillar':case 'frost':{
      const w=f.size;
      const phase=u<.24?u*6:1.44+1.56*(u-.24)/.76;
      decal(c,0,0,w*1.26,w*.74,'glacier',4,3,phase,fade);
      if(f.type==='icePillar'){
        const hit=.106/f.duration;
        if(!g.reducedMotion){
          // The narrow leading crack reaches the next spire before it erupts.
          c.save();c.rotate(f.dir);
          decal(c,-52,0,151,76,'glacier',4,3,3*unit(a/.25),fade);
          c.restore();
          ridge(c,w*(f.last?1.27:1.11),a,f.duration,Math.cos(f.dir)<0?-1:1,fade);
          if(f.last&&a>.067){
            c.save();c.translate(-48,7);ridge(c,w*.75,a-.067,f.duration-.067,-1,fade*.8);c.restore();
          }
        }
        iceSpire(c,0,0,w*(g.reducedMotion?1:.83),u,fade,hit);
        if(u>=hit){
          const out=(u-hit)/(1-hit);
          burstArt(c,'ice',0,-15,w*.8,out);
          if(!g.reducedMotion){
            for(let i=0;i<(f.last?9:4);i++){
              const v=unit((out-.024*i)*1.45);
              if(!v||v>=1)continue;
              const x=w*Math.cos(i*2.4)*.61*ease(v);
              const y=-w*(.19+.11*(i%4))*4*v*(1-v);
              decal(c,x,y,w*.27,w*.27,'glacier',4,2,3*v,unit((1-v)*5));
            }
          }
        }
      }
      break;
    }
    case 'shatter':{
      if(f.defeated)drawRemains(c,f,u);
      if(skipped(f))break;
      const w=f.size*(f.defeated?3.28:2.06)*(.64+.36*ease(u*2));
      decal(c,0,-f.size*.48,f.size*1.46,f.size*1.46,'glacier',4,1,2+ease(u*2),1-u);
      decal(c,0,-f.size*.48,w,w,'glacier',4,2,ease(u*.72)*3,fade);
      break;
    }
    case 'current':
      if(f.len>0){
        c.translate(0,-24);c.rotate(f.dir);
        if(f.row===2){
          if(!hd(c,'dash',u,0,0,f.len,107,fade))storm(c,3,0,0,f.len,107,u,fade);
        }
        else decal(c,0,0,f.len*1.13+8,163,'thunder',4,f.row,ease(u*.85)*3,fade);
      }
      break;
    case 'spark':
      decal(c,0,-f.size*.25,f.size,f.size,'thunder',4,3,u*3,fade);break;
    case 'bolt':
      if(f.cage){
        const hit=(a-.085)/.43;
        if(!hd(c,'bolt',u*1.38,0,-6-f.size*.44,f.size*.57,f.size,fade))storm(c,1,0,-6,f.size,f.size*.72,u*1.38,fade);
        if(f.last&&!g.reducedMotion)for(const side of [-1,1]){
          c.save();c.rotate(side*.48);
          if(!hd(c,'bolt',u*1.5,0,-6-f.size*.34,f.size*.39,f.size*.77,.82))storm(c,1,0,-6,f.size*.77,f.size*.39,u*1.5,.82);
          c.restore();
        }
        if(!hd(c,'nova',hit,0,-23,f.size*.74)){
          burstArt(c,f.core?'ice':'violet',0,-23,f.size*.62,hit,.84);
          if(!g.reducedMotion)scatter(c,'violet',f.size*.82,hit,.58);
        }
      }else{
        storm(c,1,0,-6,f.size,f.size*.72,u*1.38,fade);
        burstArt(c,'violet',0,-23,f.size*.63,u);
      }
      break;
    case 'mist':
      c.translate(0,-f.lift-14*u);c.rotate(f.dir);
      particle(c,f.warm?'aura':'mist',f.size*(.69+.75*u),u,.85);
      break;
    case 'embers':{
      const e=f.follow;
      if(e.hp>0)c.translate(e.x-f.x,e.y-f.y-recoilPose(e,t).up);
      c.translate(0,-f.lift);particle(c,'embers',f.size,u,.88);break;
    }
    case 'rite':rite(c,f,a,u,g);break;
    case 'gather':gathering(c,f,t,g);break;
    case 'blink':{
      if(!g.reducedMotion){
        c.save();c.globalAlpha=.44*(1-u)**2;
        rider(c,g.p,f.ride,f.at,f.dir,0,false,{frame:4,tilt:.12});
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
      stamp(f.id===4||f.id===3?3:0,69,69,u*2.55,27,0,u*.6);break;
    case 'cut':
      c.translate(0,-39);c.rotate(f.dir+(ease(u*1.5)-.5)*1.94);
      stamp(0,127,121,u*3,31,0);break;
    case 'sweep':
      if(f.kind===12){openingFx(c,f,u,g.reducedMotion);break}
      c.translate(0,-32);
      if(!g.reducedMotion)cutMotion(c,f.dir,f.size*2.3,u,'#55e7ff');
      c.rotate(f.dir+(ease(u*1.6)-.5)*2.24);
      stamp(0,f.size*1.45,f.size*1.78,u*3,f.size*.46);break;
    case 'palm':
    case 'plum':openingFx(c,f,u,g.reducedMotion);break;
    case 'raiseFist':
      if(!f.action.cancelled){
        c.translate(f.target.x-f.x,f.target.y-f.y);
        hammerFist(c,f.size,u,0,g.reducedMotion);
      }
      break;
    case 'crush':
      hammerFist(c,f.size,1,u,g.reducedMotion);break;
    case 'taiji':{
      const n=weaponTier(g.loadout??g.p);
      if(!n||!atlas[n===4?'chain-cinder':'temper-wave']){swordWheel(c,f,u,g.reducedMotion);break}
      c.translate(0,-24);c.rotate(f.dir);
      const quiet=g.reducedMotion||g.visualLevel>=2;
      for(let j=0;j<2;j++){
        const k=unit((u-j*.083)*1.1);
        if(k>0){
          c.save();c.rotate((k-.5)*2.3+j*Math.PI);
          forgedArc(c,n,f.size*.72,f.size*.69,k,quiet);
          c.restore();
        }
      }
      break;
    }
    case 'inkCut':nineBlades(c,f,u,g.reducedMotion);break;
    case 'thunderCage':thunderCage(c,f,a,g.reducedMotion);break;
    case 'twinHit':twinImpact(c,f,u,g.reducedMotion);break;
    case 'fingerBreak':{
      c.translate(0,-f.lift);c.rotate(f.dir);
      burstArt(c,'gold',0,0,f.size,u);
      if(!g.reducedMotion){
        scatter(c,'gold',f.size*1.17,u);
        frames(c,'impact-bloom',2,u*5,0,0,f.size*.59,f.size*1.31,fade);
      }
      break;
    }
    case 'linkFocus':chargeLink(c,f,t,g,decal,g.reducedMotion||g.visualLevel>=2);break;
    case 'linkForm':
      if(f.paired)drawPairForm(c,f,u,decal,g,g.reducedMotion||g.visualLevel>=2);
      else drawLink(c,f,u,decal,g.reducedMotion||g.visualLevel>=2);
      break;
    case 'linkFan':case 'linkArc':case 'linkSun':case 'linkFault':case 'linkRift':case 'linkIce':drawLink(c,f,u,decal,g.reducedMotion||g.visualLevel>=2);break;
    case 'beam':drawRay(c,f,a,decal,g.reducedMotion||!!f.link&&g.visualLevel>=2);break;
    case 'sun':drawSuns(c,f,t,decal,g.reducedMotion);break;
    case 'dragonBurst':dragonBurst(c,f,u,decal);break;
    case 'dragonWave':dragonWave(c,f,u,decal,g.reducedMotion);break;
    case 'dragon':drawDragon(c,f,t,decal,lit['gold-dragon'],lit['dragon-hunt'].sheet,g.reducedMotion||!!f.solar&&g.visualLevel>=2);break;
    case 'inner':
      if(f.paired)blossomPunch(c,f,u,decal,g.reducedMotion||g.visualLevel>=2);
      else innerArt(c,f,a,u,g,decal);
      break;
    case 'wind':
      c.translate(0,-22);c.rotate(f.dir);
      if(!g.reducedMotion)cutMotion(c,0,211,u,'#a1edff',true);
      stamp(2,194,122,u*3,92,0,.68*fade);break;
    case 'sunder':
      c.translate(0,-30);
      if(!g.reducedMotion&&g.visualLevel<3)scatter(c,'fire',278,u);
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
      if(f.partner){
        if(f.partner===6)burstArt(c,'ice',0,-f.lift,Math.min(69,f.size),u*1.4,.7);
        else if(f.partner===5)burstArt(c,'jade',0,-f.lift,Math.min(81,f.size),u*1.3,.69);
        else burstArt(c,partners[f.partner].burst,0,-f.lift,Math.min(116,f.size*1.32),u,.88);
        break;
      }
      if(f.kind>=12&&f.kind<=15){
        burstArt(c,['jade','gold','violet','plum'][f.kind-12],0,-f.lift,f.size*(f.kind===15?.69:1.1),u);
        break;
      }
      if(f.kind===1){c.translate(0,-f.lift);inkContact(c,f.size,u);break}
      if(f.kind===51){burstArt(c,'gold',0,-f.lift,f.size*1.22,u,.94);break}
      if(f.kind===4){dragonContact(c,f,u,decal);break}
      if(f.kind===2){prismHit(c,f,u,decal,g.reducedMotion);break}
      if(f.kind===26){
        if(f.frost){burstArt(c,'ice',0,-f.lift,f.size*1.25,u);break}
        const w=f.size*1.56;
        decal(c,0,-f.lift,w,w,'meridian-rays',4,1,.81+u*2.25,fade);break;
      }
      if(f.kind===40){
        c.translate(0,-f.lift);c.rotate(f.dir-u*3);
        decal(c,0,0,f.size*1.51,f.size,'whirlwind',4,1,u*3,fade*.85);break;
      }
      if(f.kind===44||f.kind===45||f.kind===37||f.kind===49||f.kind===3){
        const w=f.size*(f.kind===44?2.15:1.72);
        c.translate(0,-f.lift);
        decal(c,0,-w*.19*u,w,w,'impacts',4,3,3*ease(u*.84),fade);
        if(!g.reducedMotion&&u<.42)burstArt(c,'gold',0,0,w*.78,u/.42);
        break;
      }
      if(f.kind===41){
        c.translate(0,-f.lift);
        burstArt(c,'gold',0,0,1.47*f.size,u,.83*fade);
        break;
      }
      if(f.kind===24&&!f.cross){
        burstArt(c,f.index?'gold':'ice',0,-f.lift,f.size,u,.78);break;
      }
      if(f.kind===24&&f.cross){
        burstArt(c,'gold',0,-f.lift,136,u);
        if(!g.reducedMotion){c.translate(0,-f.lift);scatter(c,'ice',169,u)}
        break;
      }
      if(f.kind===48){
        c.translate(0,-f.lift);c.rotate(f.dir);
        burstArt(c,'gold',0,0,f.size*1.29,u,.96);break;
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
      if(f.kind===25||f.kind===28||f.kind===29){
        c.translate(0,-f.lift);c.rotate(f.dir);
        const w=f.size*1.88;
        decal(c,w*.18*u,0,w,w*.79,'impacts',4,f.kind===29?4:0,3*ease(u*.83),fade);
        if(!g.reducedMotion)burstArt(c,f.kind===29?'gold':'ice',0,0,w*.79,u,.86);
        break;
      }
      if(f.kind===39){
        burstArt(c,'jade',0,-f.lift,f.size*1.31,u);
        break;
      }
      if(electric.has(f.kind)||f.kind===27||f.kind===43||f.kind===50){
        const spark=electric.has(f.kind);
        const sheet=spark?'thunder':f.kind===50?'fissure':'glacier';
        decal(c,0,-f.lift,f.size*1.32,f.size*1.32,sheet,4,spark?3:2,3*u,fade);
        break;
      }
      if(f.ignited){
        burstArt(c,'gold',0,-f.lift,f.size*1.12,u,.85);
        break;
      }
      if(f.kind>=18){
        const kind=([20,23].includes(f.kind)?'fire':[21,33].includes(f.kind)?'plum':
          [22,34,47].includes(f.kind)?'jade':[31,46].includes(f.kind)?'violet':
          [18,24,25,30,36].includes(f.kind)?'ice':'gold');
        burstArt(c,kind,0,-f.lift,f.size*1.39,u,.91);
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
    case 'retreat':
      c.globalAlpha*=1-u;c.translate(0,-u*48);
      guestSprite(c,f.actor,f.actor.size,t);break;
    case 'ashes':
    case 'fade':{
      const ash=f.type==='ashes',travel=ash?0:flight(f,u);
      if(ash){
        drawRemains(c,f,u);
        if(u>.42)break;
        c.globalAlpha*=1-u/.42;
        c.translate(0,-23*u);
      }else{
        c.globalAlpha*=1-u*u;
        c.translate(Math.cos(f.dir)*travel,Math.sin(f.dir)*travel-4*f.lift*u*(1-u));
        c.rotate(f.side*(.16+(f.front?4.82:1.23)*u));c.scale(1+u*.12,1-u*.12);
      }
      const size=f.actor.size*(f.front?1+.27*Math.sin(Math.PI*u)-.3*u:1-.59*u);
      if(f.actor.guest){guestSprite(c,f.actor,size,t,true);break}
      const img=f.actor.raider?atlas[f.actor.raider.sheet]:f.actor.region!=null&&atlas[foeSheet(f.actor.region)];
      if(img)drawFallen(c,img,f.actor,size,-f.side);
      else if((!f.actor.chief&&f.actor.rival==null)||!masterBody(c,f.actor,-f.side,null,size))
        cell(c,f.actor.sheet,f.actor.type,0,0,0,size,-f.side);
      break;
    }
    case 'coin':
      c.globalAlpha=fade;c.translate(f.dir*20*u,-12-35*Math.sin(Math.PI*u));c.scale(Math.abs(Math.cos(u*8))*.76+.24,1);
      c.drawImage(coin||prepareCoin(),-8,-8,16,16);break;
    case 'text':{
      // Incoming damage and healing stay in the player's HP units.
      c.globalAlpha=fade;
      c.translate(f.dx*ease(u),-ease(u)*35-15*u);
      lettering(c,f.txt,0,0,(g.lane?.stats?gateScale:1)*23*(1+.29*Math.sin(unit(u*3)*Math.PI)),
        f.style==='heal'?'#83ff8f':'#ff8276');break;
    }
    case 'name':
      c.translate(g.hero.x-f.x,g.hero.y-f.y);
      c.globalAlpha=fade;
      const y=(f.action.id===48?-383:f.action.id===44?-276:-148)-ease(u)*9;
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
export function trimEncounterEffects(keepDuel){
  for(const tile of laneTiles)if(tile)tile.width=tile.height=1;
  laneTiles.length=0;
  for(const name of ['duel-spirits',...chiefSheets.map(s=>s[1])]){
    if(keepDuel&&name==='duel-spirits')continue;
    const img=lit[name]?.sheet;
    if(img)img.width=img.height=1;
    delete lit[name];
    releaseArt([name]);
  }
}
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
function numbers(c,g,view,rect){
  const hits=[],scale=g.lane?.stats?gateScale:1;
  const {x,y,vw,vh}=rect;
  for(const f of g.fx){
    if(f.type==='name'&&!view&&!g.peek&&!f.action.debut){drawFx(c,f,g.time,g);continue}
    if(f.type!=='text'||f.x<x-24||f.x>x+vw+24||f.y<y-30||f.y>y+vh+155)continue;
    if(g.p.damageNumbers===false&&f.style!=='heal')continue;
    if(f.recent==null)drawFx(c,f,g.time,g);
    else hits.push(f);
  }
  if(hits.length)drawDamage(c,hits,g,rect,scale);
}
// Cropped ink, lightning, fire and directional marks on the 1254 px sheet.
// Use the same locked endpoints as damageZone, even after the caster moves.
const omenArt=[[636,764,618,309],[3,0,619,615],[635,0,619,621],[0,626,620,628]];
function warning(c,z,t,reduced){
  if(t<z.at||z.hit||t>=z.impact)return;
  const k=unit((t-z.at)/(z.impact-z.at)),r=z.r,across=z.id===0||z.id===4;
  const [sx,sy,sw,sh]=omenArt[across?0:z.id],half=Math.abs(z.ex-z.x)*.5+r;
  const flare=ease((k-.72)/.28),light=z.id===2;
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
  const stroke=(x,w,h,alpha)=>{
    c.globalAlpha=alpha;
    c.drawImage(atlas.omens,sx,sy,sw,sh,x-w,-h,w*2,h*2);
  };
  stroke(0,half,r,opacity);
  // Keep the damage boundary stationary. Fill the lane progressively or
  // let painted embers converge on the point of contact.
  c.globalCompositeOperation='lighter';
  if(!reduced){
    c.globalAlpha=1;
    if(across){
      c.save();
      c.beginPath();c.rect(-half,-r,2*half*k,r*2);c.clip();
      stroke(0,half,r,.23+.1*k);
      c.restore();
      burstArt(c,'fire',half*(2*k-1),0,r*.8,(k*3)%1,.67);
    }else{
      for(let i=0;i<3;i++){
        const age=(k*1.6+i/3)%1,a=i*2.094+z.at,d=r*(.76-.59*age);
        burstArt(c,light?'violet':'fire',Math.cos(a)*d,Math.sin(a)*d,r*.48,age,.72*Math.sin(age*Math.PI));
      }
    }
  }
  if(flare)stroke(0,half,r,flare*(reduced?.22:.52));
  c.restore();
}
function signature(c,z,t,reduced){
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
    if(after&&!reduced)storm(c,1,0,-14,h,width*1.3,u,.91);
  }else if(z.id===3){
    if(after)draw(0,-width*.32,width*1.97,width*1.94);
    else{
      const fall=1-k*k;
      comet(c,fall*185,-fall*370-34,width*1.65,t-z.at,Math.atan2(370,-185),glow,reduced);
    }
  }
  c.restore();
}
export function viewRect(g,w,h){
  const view=tranceView(g,baseView(g,w,h));
  if(!g.debutZoom||g.peek||g.reducedMotion||g.lane?.defeat||g.lane?.finishing||g.lane?.parry||g.lane?.fury)return view;
  // Crop towards the hero inside the original rectangle. Pointer hit testing
  // uses the same camera even during the brief push in.
  const {x,y,vw,vh}=view,k=g.debutZoom;
  return {...view,x:x+k*clamp(g.hero.x-x,0,vw),y:y+k*clamp(g.hero.y-y-30,0,vh),vw:vw*(1-k),vh:vh*(1-k)};
}
function baseView(g,w,h){
  const t=g.time,shake=g.reducedMotion||g.p.screenShake===false?0:g.shake;
  if(g.endless)return endlessView(g,w,h,shake);
  if(g.arena)return arenaView(g,w,h,shake);
  if(g.lane){
    const portrait=h>w,duration=g.lane.entry-g.lane.opened;
    const progress=duration?unit((t-g.lane.opened)/duration):1,run=ease(progress);
    const gate=!!g.lane.stats;
    const scale=gate?gateScale:1;
    const vw=g.relay&&portrait?588-48*run:scale*(portrait?453+(177+g.info.crowd*6)*run:Math.max(940,w/h*496)),vh=h/w*vw;
    // A blink or a knockback can outrun camera smoothing for several frames.
    // Pan a little ahead while running in so the approaching back row fits.
    const lead=(g.camera.x-g.hero.x)/gateZoom+vw*.31*progress*(1-progress);
    const cx=gate?g.hero.x+clamp(lead,-vw*.35,vw*.35):g.camera.x;
    const x=cx-vw*.5+shake*Math.sin(t*172);
    const y=g.lane.midY-vh*(portrait?(gate?.505:.477):.56)+shake*Math.cos(t*148);
    const rect={x,y,vw,vh};
    if(g.lane.defeat)return defeatView(g,rect);
    return g.lane.finishing?finishView(g.lane.finishing,rect):chiefView(g,rect);
  }
  const reach=(1+(g.hunt?.extra||0)/160)*raidScale(g);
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
// Keep descending effects and the mentor upright in the field. Only line
// attacks rotate with the aim, around the actual contact line at chest height.
function drawSignature(c,s,t,reduced,demo){
  const {a,ox,oy,dx,dy}=s,face=dx<0?-1:1;
  for(const z of s.zones){
    if(z.missed||t<z.at||t>=z.impact+z.duration)continue;
    c.save();
    const mark=z.mark,side=mark?(mark.x<ox?-1:1):face;
    if(z.ex!==z.x){
      if(mark){
        c.translate(mark.x,mark.y-35);c.rotate(Math.atan2(mark.y-oy,mark.x-ox));
        c.scale(1,side);c.translate(-z.focus,35);
      }else{
        c.translate(ox,oy-35);c.rotate(s.angle);c.scale(1,face);c.translate(0,35);
      }
    }else{
      c.translate(mark?.x??ox+dx*z.x,mark?.y??oy+dy*z.x);c.scale(side,1);c.translate(-z.x,0);
    }
    duelStrike(c,z,t,reduced,decal,lit['duel-spirits']?.sheet);
    if(z.hit)duelContact(c,z,t,reduced,decal);
    c.restore();
    if(mark&&z.hit&&!reduced)burstArt(c,s.form==='focus'?'gold':'jade',mark.x,mark.y-30,103,(t-z.impact)/z.duration,.84);
  }
  const pos=duelPosition(a,t),m=rivalPose(a,t),dir=face*pos.dir;
  const age=t-a.at,fade=unit(age*8)*unit((a.until-t)*4);
  if(!fade)return;
  c.save();c.translate(ox+dx*pos.x+dir*m.x,oy+dy*pos.x-m.air-20);
  if(!reduced&&age<.66)frames(c,'qi-currents',1,age*7.5,0,-40,149,151,fade*.84);
  c.globalAlpha=fade*.88;
  c.rotate(dir*m.lean);rivalSprite(c,a.rival,dir,84,m.frame);
  c.restore();
  if(!demo&&age<1){
    c.save();c.globalAlpha=fade*unit((1-age)*4);
    lettering(c,(s.form==='pursuit'?'추혼식 · ':'절기 · ')+a.art.name,ox,oy-128-(reduced?0:age*18),19,'#fff3a0','#3d174b');
    c.restore();
  }
}

// Only soften the overlapping mass. Keep champions, wind-ups and floor
// warnings at full strength so a crowded encounter still gives a fair tell.
function crowdAtHero(g,queue){
  if(g.preview)return false;
  const h=g.hero;
  let near=0;
  for(const e of queue){
    const dx=Math.abs(e.x-h.x),dy=e.y-h.y;
    if(dx>96||Math.abs(dy)>89)continue;
    if((dy>=0&&dy<45&&dx<36)||++near>=3)return true;
  }
  return false;
}
function overlap(h,p){
  const x=(p.x-h.x)/100,y=(p.y-h.y-6)/86;
  return unit(1-x*x-y*y);
}
function nearbyEffect(c,g,f,focus){
  const alpha=focus?1-.59*overlap(g.hero,f):1;
  if(alpha<1)c.globalAlpha=alpha;
  drawFx(c,f,g.time,g);
  if(alpha<1)c.globalAlpha=1;
}
export function paint(canvas,map,g,w,h,view=null){
  const c=canvas.getContext('2d'),t=g.time;
  if(view?.solo){
    // Keep the real simulation and facing, with an unobstructed view of
    // the planted foot and enough headroom for the jump kick.
    const span=view.slam?304:g.p.ride===4?126:158,scale=canvas.height/span;
    c.setTransform(scale,0,0,scale,0,0);
    terrain(c,g.info.map,980,358,canvas.width/scale,span);
    c.translate(canvas.width/scale*.5-g.hero.x,span*.81-g.hero.y);
    c.imageSmoothingQuality='high';
    hero(c,g,[],0,true);
    return;
  }
  // The floor tiles and luminous layers are close to display resolution.
  // Use bilinear sampling there, retaining mip filtering on scaled-down actors.
  c.imageSmoothingQuality='low';
  const {x,y,vw,vh}=view||viewRect(g,w,h);
  c.setTransform(canvas.width/vw,0,0,canvas.height/vh,0,0);
  const ruined=g.lane?.ruin&&drawRuin(c,g,x,y,vw,vh,strip);
  if(g.endless)moonCourt(c,x,y,vw,vh);
  else if(g.arena)court(c,g,x,y,vw,vh);
  else if(g.lane){if(!ruined)laneScenery(c,g,x,y,vw,vh)}
  else terrain(c,g.info.map,x,y,vw,vh);
  const weather=weatherLevel(g);
  if(weather>=0&&!ruined)fieldLight(c,g,x,y,vw,vh,weather);
  c.translate(-x,-y);
  if(g.lane?.defeat){
    c.imageSmoothingQuality='medium';
    drawDefeat(c,g,{x,y,vw,vh},decal,lettering,lit['gold-dragon'],lit['dragon-hunt']?.sheet);
    return;
  }
  if(g.lane?.parry){
    c.imageSmoothingQuality='medium';
    drawCounter(c,g,{x,y,vw,vh});return;
  }
  if(g.lane?.finishing){
    c.imageSmoothingQuality='medium';
    drawFinish(c,g,{x,y,vw,vh},foe,decal,lettering);
    return;
  }
  if(g.lane?.fury){
    c.imageSmoothingQuality='high';
    drawFury(c,g,{x,y,vw,vh},hero,chiefSprite);
    return;
  }
  if(g.lane?.reversal)turnShade(c,g,x,y,vw,vh);
  const trance=g.state==='fight'&&g.trance?.active;
  if(trance)tranceLight(c,g,{x,y,vw,vh});
  const canSee=e=>e.x>x-150&&e.y>y-105&&e.x<x+vw+150&&e.y<y+vh+160;
  const inPack=e=>e.x>x-64&&e.x<x+vw+64&&e.y>y-48&&e.y<y+vh+96;
  const queue=g.mobs.filter(e=>e.home&&!e.camp.awake?inPack(e):canSee(e));
  if(g.live&&!g.preview){
    if(g.detail?.scene!==g.info)g.detail={scene:g.info,level:0,until:0};
    g.visualLevel=detailLevel(g.detail,t,queue.length,g.fx.length,g.renderTier||0,g.resting);
    simplifyEffects(g.fx,g.visualLevel,canSee);
  }else g.visualLevel=0;
  if(g.scars)drawFaults(c,g,x,y,vw,vh);
  const lights=lamps(g,limits(g.visualLevel).lights);illuminate(c,lights);
  const incident=g.hunt?.event;
  if(incident?.warning){
    if(incident.rare)rareWarning(c,incident.warning,t);
    else warning(c,incident.warning,t,g.reducedMotion);
  }
  for(const f of g.fx){
    if(f.under&&!f.behindCaster)drawFx(c,f,t,g);
    if(f.swords)windBlades(c,f,t,false,decal,g.reducedMotion||g.visualLevel>=2);
    if(f.type==='whirlwind')drawWind(c,f,t,false,g.reducedMotion||!!f.swordStorm&&g.visualLevel>=2,decal,lit.whirlwind.sheet);
  }
  refract(c,g,x,y,vw,vh);
  // Attack indicators must stay aligned with collision geometry.
  if((g.boss?.master||g.boss?.chief)&&g.boss.hp>0){
    const a=g.boss.cast;
    if(a?.grand&&!g.reducedMotion){
      c.save();c.globalAlpha=.26*unit((t-a.at)*4)*unit((a.until-t)*3);
      c.fillStyle=a.art.revenge?'#400124':'#1d1142';c.fillRect(x,y,vw,vh);c.restore();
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
  if(g.signatureCast)drawSignature(c,g.signatureCast,t,g.reducedMotion,view);
  const behindHero=f=>f.id===2||f.id===3||f.id===4||f.id!==48&&Math.sin(f.action.a)<-.48;
  for(const f of g.fx)if(f.type==='blink'||f.type==='gather'&&behindHero(f))drawFx(c,f,t,g);
  c.imageSmoothingQuality='medium';
  // The tail sweeps behind the caster, above the enemy sprites.
  const trailStyle=g.p.journey?.trail;
  const aura=g.p.bounty?.aura;
  const outfit=!g.preview&&g.outfit,quiet=aura!=null||trailStyle!=null||g.p.relay?.aura;
  if(outfit)setAura(c,outfit.art,g.hero.x,g.hero.y,t,false,outfit.pulse,g.reducedMotion,quiet);
  if(g.p.relay?.aura&&!g.preview)twinMantle(c,g.hero.x,g.hero.y-(g.p.ride===4?0:23),t,g.reducedMotion);
  else if(aura!=null&&!g.preview)mantle(c,aura,g.hero.x,g.hero.y-(g.p.ride===4?0:23),t,g.reducedMotion);
  if(trailStyle!=null)regalia(c,trailStyle,g.hero.x,g.hero.y,t,false,g.reducedMotion);
  const backdrop=g.fx.filter(f=>!f.done&&(f.type==='dragon'||f.behindCaster));
  // Keep the wind-up and its timing bar visible through multi-dragon attacks.
  const winding=g.bounty?.window&&g.boss?.hp>0?g.boss:null;
  const jumping=g.hero.state?.id===44||!!g.lane?.riposte;
  const breathing=g.pet?.play?.id===5&&!g.preview;
  const focus=!!trance||crowdAtHero(g,queue);
  const stroke=g.hero.state??g.hero.followThrough;
  const crossing=stroke?.id===24&&stroke.link&&!stroke.cancelled&&t<stroke.at+stroke.wind+.63;
  const front=focus||jumping||!!g.endless||crossing;
  const crowd=g.hunt&&!g.preview&&queue.length>=24&&atlas[foeSheet(g.info.map)];
  // During a raid the expanding wave already lights the whole ground.
  // Avoid composing a second rim mask on every rank-and-file spectator.
  const raiding=crowd&&incident?.kind==='raid'&&(!incident.result||t-incident.result.at<.57);
  if(crowd)c.imageSmoothingQuality='low';
  if(!breathing&&!backdrop.length&&!front)queue.push(g.hero);
  const vault=g.arena?.vault;
  if(vault)queue.push(vault);
  queue.sort((a,b)=>a.y-b.y);
  for(const e of queue){
    if(e===g.hero){
      if(crowd)c.imageSmoothingQuality='medium';
      hero(c,g,lights);
      if(crowd)c.imageSmoothingQuality='low';
    }
    else if(e===vault)treasure(c,g);
    else if(e!==winding&&!e.intruder){
      const fade=focus&&!e.boss&&!e.cast&&!e.guardCaptain&&!e.ore&&overlap(g.hero,e);
      if(fade)c.globalAlpha=1-.64*fade;
      if(e.guest)drawGuest(c,e,t,line);
      else if(crowd&&e.home&&e.region===g.info.map&&!e.cast&&!e.boss&&!e.invaded&&e.eliteKind==null&&
          !(e.hurt>t)&&!(e.frozen>t)&&!(e.recoil&&e.recoil.at+e.recoil.span>t)&&
          (raiding||Math.abs(e.x-g.hero.x)>91||Math.abs(e.y-g.hero.y)>88)){
        drawPatrol(c,crowd,e,t);
        if(e.hp<e.max&&e.hp>0)line(c,e.x,e.y-e.size-6,e.size*.68,3,e.hp/e.max,'#ff4d44');
      }else if(!g.endless||!drawMarcher(c,e,t)){
        const simple=g.endless&&e.footSoldier||(raiding||g.visualLevel>=2)&&!e.cast&&!e.boss&&!e.invaded&&e.eliteKind==null;
        foe(c,e,t,simple?noLights:lights);
      }
      if(fade)c.globalAlpha=1;
    }
  }
  if(breathing||backdrop.length){
    c.imageSmoothingQuality='low';
    if(breathing)drawBreath(c,g);
    for(const effect of backdrop)drawFx(c,effect,t,g);
    c.imageSmoothingQuality='medium';
    if(!front)hero(c,g,lights);
  }
  c.imageSmoothingQuality='low';
  if(outfit)setAura(c,outfit.art,g.hero.x,g.hero.y,t,true,outfit.pulse,g.reducedMotion,quiet);
  if(trailStyle!=null)regalia(c,trailStyle,g.hero.x,g.hero.y,t,true,g.reducedMotion);
  for(const f of g.fx)if((f.type==='fade'||f.type==='mist'||f.type==='ashes')&&!f.front&&canSee(f))nearbyEffect(c,g,f,focus);
  for(const f of g.fx){
    if((f.type==='coin'||f.type==='shatter')&&!canSee(f))continue;
    if(f.type==='whirlwind'){
      drawWind(c,f,t,true,g.reducedMotion||!!f.swordStorm&&g.visualLevel>=2,decal,lit.whirlwind.sheet);
      if(f.swords)windBlades(c,f,t,true,decal,g.reducedMotion||g.visualLevel>=2);
    }
    else if(f.type!=='dragon'&&!f.under&&!['name','text','danger','fade','ashes','contact','gather','blink','mist','finisher','chainArt'].includes(f.type))drawFx(c,f,t,g);
  }
  for(const f of g.fx)if(f.type==='gather'&&!behindHero(f))drawFx(c,f,t,g);
  for(const f of g.fx)if(f.type==='contact'&&canSee(f))nearbyEffect(c,g,f,focus);
  if(incident?.wave){
    drawWave(c,g,incident.wave);
    for(const f of g.fx)if(f.front)drawFx(c,f,t,g);
  }
  for(const f of g.fx)if(f.type==='chainArt')drawFx(c,f,t,g);
  if(trance)drawTrance(c,g);
  for(const f of g.fx)if(f.type==='finisher')finishingBlow(c,f,unit((t-f.at)/f.duration));
  if(g.pet&&!g.preview)drawCompanion(c,g,lettering);
  if(winding){
    c.imageSmoothingQuality='medium';foe(c,winding,t,lights);c.imageSmoothingQuality='low';
  }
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
    else signature(c,z,t,g.reducedMotion);
  }
  if(g.lane?.riposte)drawRiposte(c,g,g.lane.riposte);
  if(g.lane?.reversal)drawReversal(c,g,x,y,vw,vh);
  if(g.boss?.hp>0&&g.boss.brokenUntil>t)brokenArt(c,g.boss,t,g.reducedMotion);
  else if(!g.reducedMotion)drawOpening(c,g.boss,t);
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
  if(g.endless){
    for(const e of queue)if(e.intruder)drawIntruder(c,e,t,g.reducedMotion,warning,lettering,line,decal);
    powerAura(c,g,decal);
  }
  if(front){
    c.imageSmoothingQuality='medium';
    hero(c,g,lights);
    c.imageSmoothingQuality='low';
  }
  const visibility=front?0:heroVisibility(g);
  if(visibility>.01)hero(c,g,lights,visibility);
  if(ruined&&!g.reducedMotion&&!g.resting){
    const level=Math.max(g.renderTier||0,g.visualLevel||0);
    if(level<2)fieldAir(c,g,x,y,vw,vh,level?4:7);
  }else if(weather>=0&&weather<4)fieldAir(c,g,x,y,vw,vh,limits(weather).motes);
  if(g.bounty)vulnerabilityFx(c,g);
  if(g.arena)arenaFlare(c,g,decal,line,lettering);
  const band=g.arena&&timingBand(g,vw,vh);
  const title=trance&&!incident?.wave&&titlePosition(g,{x,y,vw,vh});
  numbers(c,g,view,{x,y,vw,vh,band,focus,title});
  if(title)tranceTitle(c,g,title,lettering);
  if(incident)fieldBanner(c,g,{x,y,vw,vh},lettering);
  if(g.arena)arenaMotes(c,g,x,y,vw,vh,band);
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

import {showSpark} from './endless.js';
import {clamp} from './terrain.js';
import {blinkId,techniques} from './codex.js';

// Displacement and height in world units. Entries follow the order of the books.
// Pushing and airborne time are independent of frame rate and damage.
const effect=(distance,lift,stun,size,duration,freeze,shake)=>({distance,lift,stun,size,duration,freeze,shake});
const basic=effect(12,3,.093,42,.18,0,.42);
const blows=[
  effect(38,8,.155,84,.28,.025,1.8),      // Taiji
  effect(11,6,.10,63,.23,0,.92),         // petal flurry
  effect(0,0,.053,51,.185,0,.38),        // pierce
  effect(49,22,.22,86,.32,.042,3.8),     // solar waves
  effect(123,51,.345,154,.43,.067,6.2),  // dragon
  effect(0,4,.205,69,.33,.025,1.5),      // suction
  effect(14,5,.125,69,.22,0,.85),        // paired palms
  effect(68,33,.265,85,.32,.033,2.3),    // gust
  effect(0,0,0,83,.29,0,0),              // ward
  effect(0,0,0,104,.51,0,0),             // recovery
  effect(22,8,.135,82,.21,0,1.1),        // blink cut
  effect(12,5,.095,85,.24,0,.63),       // frost shatter
  effect(14,4,.10,53,.20,0,.6),
  effect(31,9,.15,62,.23,.015,.95),
  effect(6,3,.085,48,.18,0,.57),
  effect(3,3,.09,51,.22,0,.74),
  effect(29,13,.16,64,.21,.014,1.2),
  effect(49,24,.24,86,.36,.035,3.25)
];
// Quick ticks do not repeatedly interrupt the action or push a target out
// of a sustained area. Reserve force and shake for finishers.
const finishers=new Set([19,22,23,35,38,41,44,45,48,49,50,51,53]);
for(let i=18;i<techniques.length;i++){
  const tier=Math.floor((i-18)/6);
  blows.push(effect(4+tier,3+tier,.074,42+tier*6,.17+tier*.011,0,.47+tier*.16));
}
function stop(g,duration,shake){
  if(g.reducedMotion)return;
  g.shake=Math.max(g.shake,shake);
  if(duration&&g.time>=g.nextStop){
    g.hold=duration;g.nextStop=g.time+.5;
  }
}
function contact(g,where,id,dir,lift,scale=1,index=0){
  const b=blows[id]??basic;
  return g.visual('contact',where,b.duration,{kind:id,size:b.size*scale,dir,lift,index,essential:!!where.boss||where.kind==null});
}
// Hold only the connecting swing and its victim for four 120 Hz ticks.
// Ease back onto the original animation clock before the follow-up can land.
export function strikeAge(elapsed){
  const hold=4/120,k=clamp((elapsed-hold)/.065,0,1);
  return Math.max(0,elapsed-hold*(1-k*k*(3-2*k)));
}
function react(g,e,id,crit,impact,lift){
  const b=blows[id]??basic;
  const origin=impact?.origin??g.hero;
  let dir=impact?.dir??Math.atan2(e.y-origin.y,e.x-origin.x);
  const finish=impact?.last;
  // Coalesce flashes and recoil, never the damage of the individual blades.
  if(id===48){
    if(e.swordFlash>g.time&&!finish)return;
    e.swordFlash=g.time+.068;
  }
  let distance=b.distance,up=b.lift,stun=b.stun;
  if(id===4&&impact?.glance){distance=13;up=7;stun=.09}
  if(id===blinkId&&finish){distance=47;up=18;stun=.18}
  if(id===5)distance=-Math.min(103,.72*Math.hypot(e.x-origin.x,e.y-origin.y));
  if(id===1&&finish){distance=24;up=15;stun=.17}
  if(id===6&&finish){distance=44;up=17;stun=.19}
  if(id===3&&!finish){distance=26;up=13;stun=.18}
  if(finish&&finishers.has(id)){
    distance=22+Math.floor((id-18)/6)*9;up=distance*.53;stun=.19;
    stop(g,e.boss&&id>=41?.018:0,id>=41?3.5:1.8);
  }
  if(impact?.pull)distance=-Math.min(72,Math.hypot(e.x-origin.x,e.y-origin.y)*.45);
  if(id===18&&impact?.pull){
    distance=-clamp(Math.hypot(e.x-g.hero.x,e.y-g.hero.y)-52,0,78);
    dir=Math.atan2(e.y-g.hero.y,e.x-g.hero.x);
    up=13;stun=.18;
  }
  if(id===28&&impact?.gather!==undefined){
    distance=impact.gather;up=8;stun=.2;
  }
  if(id===28&&finish){distance=45;up=19;stun=.21}
  if(id===29&&finish){distance=impact.perfect?72:39;up=17;stun=.21}
  if(id===53&&impact?.center){
    const p=impact.center;
    dir=Math.atan2(e.y-p.y,e.x-p.x);
    distance=finish?93:impact.pull?-Math.min(63,Math.hypot(e.x-p.x,e.y-p.y)*.32):0;
    up=finish?48:9;stun=finish?.32:.17;
  }
  if(id===54&&finish){distance=62;up=26;stun=.23}
  if(id===47){
    distance=finish?105:-Math.min(104,Math.hypot(e.x-origin.x,e.y-origin.y)*.54);
    up=finish?64:13;stun=finish?.37:.22;
  }
  if(id===50&&impact?.returning){
    const p=impact.foot;
    dir=Math.atan2(p.y-e.y,p.x-e.x);
    distance=Math.min(105,Math.hypot(p.x-e.x,p.y-e.y)*.48);up=13;stun=.24;
  }
  if(id===50&&finish){distance=117;up=58;stun=.37}
  if(id===43&&impact?.iceBreak){distance=63;up=36;stun=.24}
  if(id===44){distance=impact?.core?92:58;up=impact?.core?69:32;stun=impact?.core?.39:.26}
  if(id===45&&impact?.center){
    const d=Math.hypot(e.x-impact.center.x,e.y-impact.center.y);
    distance=finish?85:-Math.min(83,d*.42);up=finish?37:6;stun=finish?.3:.16;
  }
  if(id===46){distance=finish?59:0;up=finish?27:6;stun=finish?.26:.12}
  if(id===39){distance=0;up=impact?.hatch?15:3;stun=impact?.hatch?.19:.045}
  if(id===40&&e.boss)e.windBrace=g.time+.46;
  if(id===40&&impact?.pull&&impact.drift){
    dir=Math.atan2(impact.drift.y-e.y,impact.drift.x-e.x);
    distance=Math.min(142,Math.hypot(impact.drift.x-e.x,impact.drift.y-e.y)*.76);
    stun=.24;
  }
  if(id===40&&finish){distance=66;up=62;stun=.34}
  if(id===41){distance=impact?.core?99:68;up=impact?.core?38:17;stun=.31}
  if(id===42){distance=finish?51:0;up=finish?27:4;stun=finish?.26:.11}
  if(id===35){distance=finish?72:32;up=finish?53:24;stun=finish?.34:.23}
  if(id===36&&!finish)distance=0;
  if(id===38&&impact?.roar&&e.x===origin.x&&e.y===origin.y)dir=Math.atan2(e.y-g.hero.y,e.x-g.hero.x);
  if(id===38){distance=impact?.roar?94:0;up=impact?.roar?21:5;stun=impact?.roar?.24:.32}
  if(id===37&&!finish){distance=0;up=2}
  if(id===34){distance=finish?109:0;up=finish?36:6;stun=finish?.26:.115}
  if(id===33&&impact?.needleBurst){distance=17;up=12;stun=.15}
  if(id===23){distance=118;up=29;stun=.27}
  if(id===24&&finish){distance=33;up=16;stun=.19}
  if(id===25){distance=finish?48:0;up=finish?24:3;stun=finish?.2:.096}
  if(id===19){distance=95;up=19;stun=.235}
  if(id===20){distance=finish?42:0;up=finish?26:3;stun=finish?.22:.116}
  if(impact?.partner===5){
    distance=impact.glance?3:45;up=impact.glance?3:17;stun=impact.glance?.055:.15;
  }
  const swirl=(id===40||id===31||id===45)&&impact?.pull;
  if(swirl&&!g.reducedMotion)up=17;
  if(impact?.lock)stun=impact.lock;
  const push=e.boss?0:distance;
  const from=Math.max(0,(e.recoil?.at??0)+(e.recoil?.span??0)-g.time);
  const carry=from>0?recoilPose(e,g.time).up:0;
  const sign=Math.sign(Math.cos(dir))||1;
  e.recoil={at:g.time,span:swirl?.233:Math.max(.16,stun+.07),dir,up:e.boss?0:up,carry,sign,
    tilt:(e.boss?.09:.135+Math.abs(distance)*.0022)*(finish?1.1:1)};
  // Bosses still flash and lean into a blow. Their scripted attacks are never displaced.
  if(!e.boss&&!e.rare){
    e.stun=Math.max(e.stun||0,g.time+stun);
    if(push){
      e.slide={at:g.time,span:swirl?.225:stun*.91,swirl,x:Math.cos(dir)*push,y:Math.sin(dir)*push,progress:0};
    }
    if(stun>=.15&&e.cast&&!e.cast.done){e.cast=null;e.next=Math.max(e.next,e.stun+.36)}
  }
  // The volley paints one contact per projectile, including its splash.
  if(impact?.credit==='trance')return;
  const end=finish&&(id===1||id===6||id===blinkId);
  if(impact?.glance)stop(g,0,1.3);
  else stop(g,e.boss&&finish?Math.min(.018,end?.033:b.freeze):0,end?2.2:b.shake);
  if(g.endless&&!impact?.tap&&!showSpark(g,e))return;
  const flash=contact(g,e,id,dir,lift+(impact?.raise??0),(crit?1.17:1)*(e.boss?1.27:1),impact?.index);
  if(id===26&&impact?.link)flash.frost=true;
  if(id===36&&impact?.link)flash.ignited=true;
  if(impact?.partner)flash.partner=impact.partner;
  if(impact?.tap||finish&&crit)flash.essential=true;
  if(id===24&&finish)flash.cross=true;
  if(impact?.tap){
    flash.tap=true;
    e.recoil.anchor={x:e.x,y:e.y};
  }
}
function displace(g,e){
  const a=e.slide;
  if(a){
    const k=clamp((g.time-a.at)/a.span,0,1);
    const next=a.swirl?k*k*(3-2*k):1-(1-k)**3;
    // Bow the pull tangentially to follow the vortex. At the end of the
    // movement the net inward displacement is unchanged.
    const curl=a.swirl?.40*(Math.sin(Math.PI*next)-Math.sin(Math.PI*a.progress)):0;
    e.x+=(next-a.progress)*a.x-curl*a.y;e.y+=(next-a.progress)*a.y+curl*a.x;
    a.progress=next;if(k>=1)e.slide=null;
    g.contain(e);
  }
  if(g.time<e.stun){e.moving=false;return true}
  return false;
}
const still={up:0,tilt:0,squeeze:0,dx:0};
function recoilPose(e,t){
  const a=e.recoil;
  if(!a||t>=a.at+a.span)return still;
  const k=clamp((t-a.at)/a.span,0,1);
  const bounce=Math.sin(Math.PI*k),snap=Math.sin(Math.PI*Math.min(1,.14+2.28*k));
  const ease=snap-.23*Math.sin(2*Math.PI*Math.max(0,k-.41)/1.18);
  return {up:a.carry*(1-k)+a.up*4*k*(1-k),tilt:a.sign*a.tilt*ease,
    dx:a.sign*ease*(e.boss?5:3.4),squeeze:snap*.092-bounce*.052};
}
function playerRecoil(g,source){
  const h=g.hero,dir=Math.atan2(h.y-source.y,h.x-source.x);
  h.recoil={dir,at:g.time,span:.22,up:4,carry:0,sign:Math.sign(Math.cos(dir))||1,tilt:.13};
  stop(g,source.boss?.042:0,source.boss?5:1.8);
}

export {react,contact,playerRecoil,displace,recoilPose};

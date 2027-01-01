import {chapterDefeated} from './boss-defeat.js';

// One ordinary life bar builds 1.6 breaks. Bonus charge is per perfect
// dodge, never per projectile or per hit in a multi-strike counter.
export const breakSeconds=3;
export const pressure=1.6;
export const perfectBonus=.4;
export const finishRatio=.12;
export const relaySlow=.25,relayWindow=2;

// Each beat carries the cumulative fraction of the damage budget.
// A matching entry in the animation track makes contact on that frame.
export const finishers=[
  {name:'청풍월참',skill:12,span:1.02,beats:[[.32,.2],[.59,1]]},
  {name:'잔월십자참',skill:1,span:1.42,beats:[[.34,.1],[.81,.22],[.862,.34],[.914,.46],[.966,1]]},
  {name:'파산백열권',skill:17,span:1.51,beats:[[.255,.06],[.335,.12],[.415,.18],[.495,.24],[.575,.3],[.655,.36],[.735,.42],[.81,.5],[1.06,1]]},
  {name:'구천낙뢰',skill:42,span:1.55,beats:[[.36,.12],[.625,.2],[.77,.28],[1.025,1]]}
];

export function chargeBreak(g,b,damage,perfect=false){
  const meter=g.lane?.poise;
  if(!meter||b!==g.boss||b.hp<=0||b.brokenUntil>g.time||g.lane.finishing)return;
  // A successful relay read banks its stagger for the lethal window.
  if(meter.reserve){
    meter.value=meter.base+(1-meter.base)*(b.max-b.hp)/(b.max-meter.reserve);
    return;
  }
  meter.value=Math.min(1,meter.value+(perfect?perfectBonus:pressure*damage/b.max));
}

// Resolve after player damage, before the next boss cast. Never erase a
// dodge that has already been armed or interrupt the story phase change.
export function stepBreak(g){
  const l=g.lane,b=g.boss,m=l.poise;
  if(!m||m.value<1-1e-8||l.dodge||l.riposte||b.hp<=0||b.seal>g.time||b.brokenUntil>g.time)return;
  m.value=0;m.spent=false;
  b.brokenUntil=g.time+(m.reserve?relaySlow*relayWindow:breakSeconds);
  b.next=b.brokenUntil;
  b.cast=null;b.moving=false;
  l.hazards=l.hazards.filter(z=>z.hit||z.boss!==b);
  l.bannerUntil=g.time;
  g.sound('shatter');g.sound('counter');
  if(!g.reducedMotion)g.shake=Math.max(g.shake,4);
}

export function canFinish(g){
  return !!(g.lane?.poise&&!g.lane.fury&&(!g.trial||g.relay)&&g.state==='fight'&&g.hero.hp>0&&g.boss?.hp>0&&
    g.boss.brokenUntil>g.time&&!(g.boss.seal>g.time)&&!g.lane.poise.spent);
}

export function perfectOpening(g){
  return canFinish(g)&&g.lane.counteredBoss===g.boss&&
    g.boss.hp<=Math.round(g.boss.max*finishRatio)&&
    !(g.info.map===9&&g.p.round===1&&!g.second);
}

export function startFinish(g){
  if(!canFinish(g))return false;
  const l=g.lane,h=g.hero,b=g.boss,path=g.p.path||0;
  l.poise.spent=true;
  l.usedFinish=true;
  // Preserve active casts, queued attacks and the original dash cooldown.
  // The cut-in has its own clock and hands back the very same combat pose.
  l.finishing={path,age:0,hit:0,dir:h.x<=b.x?1:-1,damage:Math.round(b.max*finishRatio),
    total:0,shake:g.p.screenShake!==false,origin:{x:h.x,y:h.y},target:b,short:!!g.reducedMotion};
  if(b.label){
    g.fx=g.fx.filter(f=>f!==b.label);
    b.label=null;
  }
  g.sound('windup',finishers[path].skill,.29);
  g.sound('cast',[12,24,14,42][path],h.angle);
  return true;
}

export function stepFinish(g,dt){
  const l=g.lane,f=l.finishing,b=f.target;
  const {beats,skill,span}=finishers[f.path];
  f.age+=dt*(f.short?2:1);
  while(f.hit<beats.length&&f.age+1e-8>=beats[f.hit][0]){
    const i=f.hit++,last=i===beats.length-1;
    if(b.hp<=0||b.seal>g.time||b!==g.boss)break;
    // Let the last hit land, even against a nearly defeated boss.
    const amount=Math.min(Math.max(0,b.hp-(last?0:1)),Math.round(f.damage*beats[i][1])-f.total);
    if(amount>0){
      const before=b.hp;
      g.damage(b,0,-1,{finishDamage:amount,credit:'finisher',discipline:true,last,dir:f.dir>0?0:Math.PI});
      f.total+=before-b.hp;
    }
    if(last){
      f.lethal=amount>0&&chapterDefeated(g);
      g.sound('impact',[12,48,44,42][f.path],0);
      g.sound(['swordEnd','swordEnd','rupture','shatter'][f.path]);
    }else g.sound('impact',skill,0);
  }
  if(f.age<span&&b===g.boss&&!(b.seal>g.time))return;
  // The cut has already displayed the accumulated damage.
  if(f.total){
    // The last contact has already flashed during the cut-in.
    b.hurt=0;
    if(b.label){g.fx=g.fx.filter(v=>v!==b.label);b.label=null}
  }
  l.finishing=null;
  if(b.hp<=0){
    g.mobs=g.mobs.filter(e=>e.hp>0);
    if(!g.mobs.length)g.finishLane(f);
  }
}

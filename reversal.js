import {dashId} from './codex.js';
import {fracture} from './breakage.js';

// Each contact is [seconds after the dodge resolves, thousandths of max HP].
// Use the very same contacts for material motion, camera, damage and sound.
export const reversals=[
  {hint:'등불 베기',name:'홍매쌍참',effect:'왕복 베기',beats:[[.34,17],[.52,25]],peak:1},
  {hint:'대나무 튕기기',name:'청죽삼창',effect:'죽창 3연타',beats:[[.30,10],[.43,12],[.56,18]],peak:2,stagger:.28},
  {hint:'술통 차기',name:'화주폭쇄',effect:'술통 폭발',beats:[[.48,50]],peak:0},
  {hint:'등불 반사',name:'쌍등반조',effect:'약점 노출 연장',beats:[[.36,16],[.57,18]],peak:1,expose:.92},
  {hint:'낙뢰 유도',name:'금뢰관통',effect:'즉시 무력화',beats:[[.28,8],[.51,24]],peak:1,stagger:1},
  {hint:'파도 되돌리기',name:'역랑파선',effect:'파도와 돛대 충돌',beats:[[.38,14],[.62,28]],peak:1,stagger:.18},
  {hint:'독솥 뒤집기',name:'환독귀원',effect:'내 체력 8% 회복',beats:[[.32,12],[.49,11],[.66,11]],peak:0,heal:.08},
  {hint:'빙주 깨기',name:'빙옥쇄살',effect:'빙결 2초',beats:[[.31,9],[.69,28]],peak:1,expose:1.49,freeze:2},
  {hint:'월식 뒤집기',name:'역월붕성',effect:'경공 즉시 회복',beats:[[.28,6],[.39,6],[.5,6],[.64,21]],peak:3,rearm:true},
  {hint:'용기둥 베기',name:'천주붕괴',effect:'즉시 무력화',beats:[[.45,12],[.68,32]],peak:1,stagger:1}
];

// Once per chief. A miss never consumes it, even if a prop has already
// shattered. The return stroke can pick up its broken pieces.
export function opportunity(g,z){
  if(!z?.duel?.transformed||!z.boss.fury||g.lane.reversal||!g.lane.poise)return;
  return reversals[z.duel.map];
}
export function reverseStage(g,d,a){
  const l=g.lane,z=d.zone,rule=opportunity(g,z);
  if(!rule)return;
  const map=z.duel.map,b=a.boss,at=a.at,side=d.origin.x<=b.x?-1:1;
  const last=rule.beats.at(-1)[0];
  const r=l.reversal={at,map,rule,side,hit:0,last,boss:b,source:d.origin,
    peak:rule.beats[rule.peak][0],total:0,until:at+last+.53};
  // The prop in front is consumed by this player action, not the automatic
  // shattering at the end of the interrupted cast.
  if(l.ruin)l.ruin.fall[2]=Math.min(l.ruin.fall[2],at);
  a.reversal=r;
  a.finish=Math.max(a.finish,last+.055);
  if(rule.expose)b.openUntil+=rule.expose;
  r.openSpan=b.openUntil-at;
  b.next=Math.max(b.next,b.openUntil);
  g.sound('turn',map,side);
}
export function advanceReversal(g,r){
  const b=r.boss,h=g.hero,rule=r.rule,age=g.time-r.at;
  while(r.hit<rule.beats.length&&age+1e-8>=rule.beats[r.hit][0]&&b.hp>0){
    const index=r.hit++,[at,rate]=rule.beats[index],last=r.hit===rule.beats.length;
    const peak=index===rule.peak;
    r.total+=rate;
    const amount=Math.round(b.max*r.total/1000)-Math.round(b.max*(r.total-rate)/1000);
    // Only the main environmental hit gets the long material sample.
    g.sound(peak?'reversal':'recoil',r.map,index%2?-r.side:r.side);
    if(peak){
      if(!g.reducedMotion&&g.p.screenShake!==false)g.shake=Math.max(g.shake,r.map===9?11:7);
      fracture(g,b.x,b.y,r.map===9?269:212,r.at+at);
      if(rule.heal)h.hp=Math.min(g.status.max,h.hp+Math.round(g.status.max*rule.heal));
    }
    if(last){
      const m=g.lane.poise;
      // A relay's guaranteed lethal window always takes priority.
      if(m&&!m.reserve&&!(b.brokenUntil>g.time))m.value=Math.min(1,m.value+(rule.stagger??.16));
      if(rule.rearm)g.cds[dashId]=g.time;
      // Only this reflected glacier can bind the chief. Player frost
      // arts keep their normal boss immunity.
      if(rule.freeze){
        b.frostAt=g.time;b.frozen=g.time+rule.freeze;
        b.stun=b.frozen;b.slide=null;b.recoil=null;
      }
    }
    if(amount>0)g.damage(b,0,-1,{riposte:amount,credit:'reversal:'+r.map,discipline:true,
      last,dir:r.side<0?0:Math.PI,origin:r.source});
  }
}

import {castDuel} from './duel.js';
import {dashId} from './codex.js';

export const counterTime=.52,dodgeTime=.44;
const huntWind=[1.85,2.48,1.7,3.25,2.66,2.42];
export function createBounty(d){
  if(d?.kind!=='bounty')return null;
  return {id:d.id,attempts:0,breaks:0,regular:0,exposed:0,brokenAt:-5,window:null,attemptNext:true,failed:0};
}
export function bountyCast(g,e){
  const s=g.bounty,book=e.chief;
  const pool=g.second?book.awakened:book.arts;
  if(!s.attemptNext){
    const art=pool[s.regular++%(pool.length-1)];
    castDuel(g,e,art);
    s.attemptNext=true;
    return;
  }
  const id=s.id,base=pool.at(-1);
  const art={...base,volley:id,name:g.trial.attackName,row:id===2?3:base.row,style:id===2?'dash':'emblem',wind:huntWind[id]-(g.second?.2:0)};
  const a=castDuel(g,e,art);
  s.attemptNext=false;s.attempts++;
  s.window={at:a.at,until:a.impact,hits:0,mask:0,answer:id===4?Math.floor(Math.random()*3):0,
    held:false,heat:0,miss:false,cast:a};
  // Each crescent rush has its own dodge. An earlier dodge during the
  // wind-up still spends the cooldown and cannot save a second attempt.
  if(id===2)g.cds[dashId]=g.time;
  for(const z of g.lane.hazards)if(z.duel===a)z.power*=1.32;
}
export function windowReady(s,t){
  const w=s.window;
  if(!w||w.miss||t>=w.until)return false;
  if(s.id===3)return w.hits>=armorHits;
  if(s.id===4)return t-w.at>=.96;
  if(s.id===0||s.id===2)return w.until-t<=(s.id===0?counterTime:dodgeTime);
  return true;
}
export const armorHits=10,heatGoal=1.25;
function interrupt(g){
  const s=g.bounty,w=s.window,e=g.boss;
  if(!w||e.cast!==w.cast||e.hp<=0||g.time>=w.until)return false;
  g.lane.hazards=g.lane.hazards.filter(z=>z.duel!==w.cast);
  e.cast=null;e.moving=false;
  s.window=null;s.breaks++;s.brokenAt=g.time;s.exposed=g.time+3.2;
  e.next=s.exposed+.12;
  g.lane.bannerUntil=s.exposed;g.lane.spell='파훼 성공';
  if(!g.reducedMotion)g.shake=Math.max(g.shake,7);
  g.sound('impact',44,e.x-g.hero.x);
  g.sound('up');
  return true;
}
export function bountyInput(g,input){
  const s=g.bounty,w=s?.window;
  if(g.state!=='fight'||!w||w.miss||g.time>=w.until||g.boss.hp<=0)return false;
  const ready=windowReady(s,g.time);
  switch(s.id){
    case 0:
      if(input!==0)return false;
      if(!ready){w.miss=true;return false}
      return interrupt(g);
    case 1:
      if(!Number.isInteger(input)||input<0||input>2||w.mask&(1<<input))return false;
      w.mask|=1<<input;w.hits++;g.sound('impact',38,0);
      if(w.hits===3)return interrupt(g);
      return true;
    case 2:
      if(input!==0)return false;
      g.request(dashId);
      return !s.window;
    case 3:return input===0&&ready&&interrupt(g);
    case 4:
      if(!ready||!Number.isInteger(input)||input<0||input>2)return false;
      if(input!==w.answer){w.miss=true;return false}
      return interrupt(g);
    case 5:w.held=input===0;return true;
    default:return false;
  }
}
export function bountyDodge(g){
  const s=g.bounty;
  if(s?.id===2&&windowReady(s,g.time)&&g.hero.dash?.manual)interrupt(g);
}
export function vulnerability(g,dot){
  const s=g.bounty,w=s.window;
  if(w&&s.id===3&&!dot&&g.time<w.until&&w.hits<armorHits)w.hits++;
  return g.time<s.exposed?2.4:.38;
}
export function stepBounty(g,dt){
  const s=g.bounty,w=s.window,e=g.boss;
  if(!w)return;
  if(e.hp<=0||w.cast!==e.cast){s.window=null;return}
  if(g.time>=w.until){
    if(s.id===1){
      const missing=3-w.hits;
      e.hp=Math.min(e.max,e.hp+Math.ceil(e.max*.025*missing));
      g.notify('독병 '+missing+'개 흡수 · 체력 회복',1.1);
    }
    s.window=null;s.failed=g.time+1.05;
    return;
  }
  if(s.id===5){
    w.heat=Math.max(0,w.heat+dt*(w.held?1:-1.35));
    if(w.heat>=heatGoal)interrupt(g);
  }
}

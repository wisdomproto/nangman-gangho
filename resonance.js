import {techniques} from './codex.js';
import {fire,frost,electric,shatter} from './elements.js';

// Direct hits leave short-lived openings on their own victim. They expire by
// battle time, so pausing or changing the rendering tier cannot change a combo.
const wind=new Set([12,13,28,40,54]);
const water=new Set([25,33]);
const claws=new Set([10,20,38]);
const sword=id=>techniques[id]?.category==='검법';
const windowSeconds=3;
const has=(ids,p)=>{for(const id of ids)if(p.owned?.[id])return true;return false};
export function chainSheets(p){
  const sheets=[];
  if((has(electric,p)&&(has(frost.keys(),p)||has(water,p)))||(has(wind,p)&&has(fire,p)))sheets.push('chain-storm');
  if((p.owned?.[39]&&has(fire,p))||(has(claws,p)&&p.owned.some((level,id)=>level&&sword(id))))sheets.push('chain-cinder');
  return sheets;
}
export const reactionNames={ice:'빙뢰쇄',gust:'화룡권풍',rain:'수뢰진',venom:'독화연폭',rend:'혈월참'};
export function reactionInfo(id){
  const lines=[];
  if(frost.has(id))lines.push('빙뢰쇄 · 얼어붙은 적에게 번개를 맞히면 주변으로 전격이 튀어요.');
  if(electric.has(id))lines.push('빙뢰쇄 · 빙결을 깨고 최대 3명에게 전격이 튀어요. 수뢰진 · 젖은 적을 맞히면 젖은 적 모두에게 낙뢰가 떨어져요.');
  if(water.has(id))lines.push('수뢰진 · 적을 3초간 적셔요. 번개를 맞히면 젖은 적 모두에게 낙뢰가 떨어져요.');
  if(fire.has(id))lines.push('독화연폭 · 독접무의 잔독을 터뜨려요. 화룡권풍 · 화상 중 바람을 맞히면 불회오리가 적을 끌어당겨요.');
  if(id===39)lines.push('독화연폭 · 3초간 남는 잔독에 불을 붙이면 세 번 연달아 폭발해요.');
  if(wind.has(id))lines.push('화룡권풍 · 화상 중인 적에게 불회오리를 일으켜 적을 끌어당겨요.');
  if(claws.has(id))lines.push('혈월참 · 출혈이 3초간 최대 3회 쌓여요. 검법으로 베면 한 번에 터져요.');
  if(sword(id))lines.push('혈월참 · 출혈을 소모해 주변을 크게 베어요. 쌓인 출혈만큼 강해져요.');
  return lines.join(' ');
}
const live=(g,e)=>e.hp>0&&!(e.seal>g.time);
const point=e=>({x:e.x,y:e.y});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function nextArc(g,from,seen){
  let best=null,range=188;
  for(const e of g.mobs){
    if(!live(g,e)||seen.has(e))continue;
    const d=distance(from,e);
    if(d<range){best=e;range=d}
  }
  return best;
}

// One activation per element pair, not per target in an overlapping area.
// Resolve follow-up blows after the original hit has settled death/phase logic.
export function resonate(g,e,id,source,link){
  const t=g.time;
  if(claws.has(id)&&e.hp>0){
    e.bleedStacks=e.bleeding>t?Math.min(3,e.bleedStacks+1):1;
    e.bleeding=t+windowSeconds;
  }
  if(water.has(id)&&e.hp>0)e.wet=t+windowSeconds;
  if(id===39&&e.hp>0)e.venom=t+windowSeconds;
  const ready=k=>!(g.reactionReady[k]>t);
  let kind;
  if(electric.has(id)&&e.frozen>t&&ready('ice'))kind='ice';
  else if(electric.has(id)&&e.wet>t&&ready('rain'))kind='rain';
  else if(wind.has(id)&&e.burn&&ready('gust'))kind='gust';
  else if(fire.has(id)&&e.venom>t&&ready('venom'))kind='venom';
  else if(sword(id)&&e.bleeding>t&&ready('rend'))kind='rend';
  if(!kind)return;
  g.reactionReady[kind]=t+1.8;
  const start=point(e),wave=g.lane?.group,dir=Math.atan2(e.y-g.hero.y,e.x-g.hero.x);
  const later=(delay,fn)=>g.event(delay,()=>{
    if(g.state==='fight'&&wave===g.lane?.group)fn();
  });
  const hit=(victim,power)=>g.damage(victim,power,source,{reaction:kind,link});
  const effect=(p,duration,props)=>g.visual('chainArt',p,duration,{kind,dir,...props});
  const disc=(p,r,power,pull=false)=>{
    for(const v of g.mobs){
      if(!live(g,v)||distance(v,p)>r+v.r*.5)continue;
      hit(v,power);
      if(pull&&v.hp>0&&!v.boss&&!v.rare&&!v.ore&&!v.guest&&!v.intruder&&!(v.frozen>g.time)){
        v.slide={at:g.time,span:.18,swirl:true,x:(p.x-v.x)*.43,y:(p.y-v.y)*.43,progress:0};
      }
    }
  };
  if(kind==='ice'){
    if(e.stun===e.frozen)e.stun=t;
    shatter(g,e,e.hp<=0);
    effect(start,.55,{lead:true});
    const seen=new Set([e]);
    const arc=(from,n)=>{
      const victim=nextArc(g,from,seen);
      if(!victim)return;
      seen.add(victim);
      const to=point(victim);
      effect(to,.29,{from});
      hit(victim,68);
      if(n<3)later(.085,()=>arc(to,n+1));
    };
    later(.05,()=>{if(live(g,e))hit(e,92);arc(start,1)});
  }else if(kind==='gust'){
    const dx=106*Math.cos(dir),dy=106*Math.sin(dir);
    const wind=id===40?g.fx.findLast(f=>f.type==='whirlwind'&&!f.done):null;
    const flame=effect(start,1.12,{lead:true,dx,dy,wind});
    if(wind)wind.flameUntil=flame.at+flame.duration;
    for(let j=0;j<5;j++){
      const elapsed=.1+j*.2;
      later(elapsed,()=>{
        if(wind&&!wind.done)wind.step(g.time);
        disc(gustCenter(flame,elapsed),106,27,j<4);
      });
    }
  }else if(kind==='rain'){
    const soaked=[e];
    for(const v of g.mobs)if(v!==e&&live(g,v)&&v.wet>t)soaked.push(v);
    for(const v of soaked)v.wet=0;
    // Large packs get the same damage in four volleys with a bounded number
    // of full-height bolts. Each volley tracks its targets until contact.
    for(let j=0;j<Math.min(4,soaked.length);j++)later(.045+j*.055,()=>{
      for(let i=j;i<soaked.length;i+=4){
        const v=soaked[i];
        if(!live(g,v)&&v!==e)continue;
        if(i<7)effect(v,.49,{lead:i===0,small:i>=3});
        if(live(g,v))hit(v,108);
      }
    });
  }else if(kind==='venom'){
    e.venom=0;
    const used=new Set([e]);
    let center=e,where=start;
    for(let j=0;j<3;j++)later(.045+j*.18,()=>{
      if(j){
        const next=g.mobs.find(v=>!used.has(v)&&live(g,v)&&v.venom>g.time&&distance(where,v)<168);
        if(next){center=next;next.venom=0;used.add(next)}
      }
      if(live(g,center))where=point(center);
      effect(where,.46,{beat:j,lead:!j});
      disc(where,78+j*10,48);
    });
  }else{
    const stacks=e.bleedStacks;
    e.bleeding=0;e.bleedStacks=0;
    effect(start,.48,{lead:true,stacks});
    later(.075,()=>{
      // A wide cut across the attack line, not a radial blast.
      const x=Math.cos(dir),y=Math.sin(dir);
      for(const v of g.mobs){
        if(!live(g,v))continue;
        const dx=v.x-start.x,dy=v.y-start.y;
        if(Math.abs(dx*x+dy*y)<=52+v.r&&Math.abs(-dx*y+dy*x)<=101+stacks*18+v.r)hit(v,55+47*stacks);
      }
    });
  }
}
export function gustCenter(start,elapsed){
  const {dx,dy,wind}=start;
  if(wind)return wind;
  const k=Math.min(1,elapsed/.96);
  return {x:start.x+dx*k,y:start.y+dy*k};
}

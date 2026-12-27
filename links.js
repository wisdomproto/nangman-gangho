import {activeDeck} from './codex.js';

// First art is the trigger. The partner remains independently usable.
export const pairs=[
  {id:26,partner:43,name:'빙화쇄성',effect:'탄지신통이 처음 맞힌 적 3명까지 얼음 파편이 터져요. 빙결된 적은 얼음을 깨며 파편 피해가 2배가 돼요.'},
  {id:4,partner:3,name:'태양화룡',effect:'세 용이 태양의 불꽃을 두르고, 마지막으로 물어뜯은 자리에 화염 폭발과 화상을 남겨요.'},
  {id:40,partner:48,name:'만검회풍',effect:'회오리 안에서 비검 여덟 자루가 회전해요. 돌풍 사이에 네 번 더 베고 마지막에는 바깥으로 쇄도해요.'},
  {id:44,partner:50,name:'천마지진',effect:'착지한 자리에서 여섯 갈래 균열이 세 번 뻗어요. 갈라지는 지점을 따라 적이 다시 맞아요.'},
  {id:2,partner:32,name:'육맥뇌광',effect:'여섯 검기가 처음 맞힌 적에서 뇌격이 갈라져 가까운 적을 네 번까지 타격해요. 주변에 적이 없으면 첫 대상에 낙뢰가 떨어져요.'}
];
export function activePairs(p){
  const deck=activeDeck(p);
  return pairs.filter(({id,partner})=>deck.includes(id)&&deck.includes(partner)&&p.owned[id]&&p.owned[partner]);
}
const valid=(g,e)=>e.hp>0&&!(e.seal>g.time);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const point=e=>({x:e.x,y:e.y});
function later(g,delay,fn){
  const group=g.lane?.group;
  g.event(delay,()=>{if(g.state==='fight'&&g.lane?.group===group)fn()});
}
function burst(g,center,radius,power,id,tag,seen){
  for(const e of g.mobs){
    if(!valid(g,e)||seen?.has(e)||distance(center,e)>radius+e.r)continue;
    seen?.add(e);
    g.damage(e,power,id,{origin:center,link:tag,glance:true});
  }
}
export function iceBlast(g,f,e,frozen){
  if(f.hit.size>3)return;
  const radius=frozen?145:98;
  g.visual('linkIce',e,.58,{radius,dir:f.angle});
  if(frozen&&e.frozen) {
    if(e.stun===e.frozen)e.stun=g.time;
    e.frozen=0;
  }
  g.sound('shatter');
  burst(g,point(e),radius,f.power*(frozen?1.4:.7),26,'ice');
}
export function thunderChain(g,origin,power){
  const used=new Set([origin]);
  let from=point(origin);
  const jump=n=>{
    let target=null,nearest=232;
    for(const e of g.mobs){
      if(!valid(g,e)||used.has(e))continue;
      const d=distance(from,e);
      if(d<nearest){nearest=d;target=e}
    }
    if(!target){
      if(n||!valid(g,origin))return;
      target=origin;
    }
    const to=point(target);
    used.add(target);
    g.visual('linkArc',to,.38,{dx:from.x-to.x,dy:from.y-to.y,final:target===origin||n===3});
    g.damage(target,power*(target===origin?1.6:.8),32,{origin:from,link:'storm'});
    g.sound('impact',32,to.x-g.hero.x);
    from=to;
    if(n<3&&target!==origin)later(g,.085,()=>jump(n+1));
  };
  later(g,.05,()=>jump(0));
}
export function solarBite(g,center,f){
  const pointOfImpact=point(center);
  g.visual('linkSun',center,.67,{dir:f.dir});
  later(g,.095,()=>{
    g.sound('impact',3,center.x-g.hero.x);
    for(const e of g.mobs){
      if(valid(g,e)&&e.camp===f.camp&&distance(e,pointOfImpact)<=165+e.r)
        f.hit(e,335,{origin:pointOfImpact,link:'sun',glance:true});
    }
  });
}
export function bladeWind(g,f,base,radius,laterWind){
  f.swords=true;
  for(let i=0;i<4;i++)laterWind(.087+(i+.5)*f.period,()=>{
    f.step(g.time);
    burst(g,point(f),radius*.8,base*.34,40,'wind');
  });
  laterWind(.087+4*f.period,()=>{
    f.step(g.time);
    g.visual('linkFan',f,.4,{radius:radius*1.23});
    burst(g,point(f),radius*1.23,base*.72,40,'wind');
  });
}
export function quake(g,floor,dir,base){
  for(let n=0;n<3;n++){
    const cracks=Array.from({length:6},(_,i)=>{
      const a=dir+i*Math.PI/3+.13*Math.sin(n*2+i),r=104+108*n;
      return {x:floor.x+Math.cos(a)*r,y:floor.y+Math.sin(a)*r,dir:a};
    });
    later(g,.15+n*.175,()=>{
      const seen=new Set();
      for(const q of cracks){
        g.visual('linkRift',q,.48,{dir:q.dir,under:true,beat:n});
        burst(g,q,85,base*.24,50,'quake',seen);
      }
      g.sound('impact',50,0);
      if(!g.reducedMotion)g.shake=Math.max(g.shake,2+n);
    });
  }
}

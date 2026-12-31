import {schoolRank} from './career.js';
import {isSupport,techniques,assigned} from './codex.js';

export function discipline(path,level){
  const rank=Math.max(1,level),tier=Number(rank>=3)+Number(rank>=6)+Number(rank>=9);
  const reach=330+rank*19,blows=2+Number(rank>=3)+Number(rank>=9);
  const pulses=3+tier,period=rank>=9?2:3;
  const names=['','비천검기','철산연타','삼재환술'];
  const details=['','공격 무공마다 관통 검기 · 사거리 ' +reach+(tier?' · 검법은 귀환':'')+(tier>=2?' · 쌍검기':''),
    '같은 적 3타 → '+blows+'연권'+(tier>=2?' · 치명타는 2타로 계산':'')+' · 끝타 충격파',
    '공격 무공 '+period+'회마다 같은 무공 재현 · 원소진 '+pulses+'회'];
  return {rank,tier,path,reach,blows,pulses,period,name:names[path],detail:details[path]};
}
export function resetStyle(g){
  const path=g.p.path;
  g.style=path?{...discipline(path,schoolRank(g.p,path)),count:0,echo:null}:null;
}
const valid=(g,s,wave)=>g.style===s&&g.p.path===s.path&&g.lane?.group===wave&&g.hero.hp>0&&g.state==='fight';
const live=(g,e)=>e&&e.hp>0&&!e.ore&&!(e.seal>g.time);
function strike(g,e,n,dir,finish=false){
  g.damage(e,n,-1,{dir,last:finish,discipline:true,credit:'career'});
}
function blade(g,s,a){
  const h=g.hero,x=h.x,y=h.y,dir=a.a,dx=Math.cos(dir),dy=Math.sin(dir);
  const wave=g.lane?.group,back=s.tier>=1&&techniques[a.id]?.category==='검법';
  const length=s.reach,span=length/1190;
  function sweep(reverse,offset){
    if(!valid(g,s,wave))return;
    const start={x:x-dy*offset+(reverse?dx*length:0),y:y+dx*offset+(reverse?dy*length:0)};
    const sign=reverse?-1:1,angle=dir+(reverse?Math.PI:0),hit=new Set();
    g.visual('pathBlade',start,span,{dir:angle,length,reverse});
    const steps=Math.ceil(span*40);
    for(let j=1;j<=steps;j++)g.event(span*j/steps,()=>{
      if(!valid(g,s,wave))return;
      for(const e of g.mobs){
        if(!live(g,e)||hit.has(e))continue;
        const px=e.x-start.x,py=e.y-start.y,d=(px*dx+py*dy)*sign;
        if(d<length*(j-1)/steps-e.r||d>length*j/steps+e.r||Math.abs(py*dx-px*dy)>32+e.r)continue;
        hit.add(e);strike(g,e,(13+2*s.rank)*(reverse?.65:1)*(offset?.72:1),angle);
      }
    });
  }
  for(const offset of s.tier>=2?[-23,23]:[0]){
    sweep(false,offset);
    if(back)g.event(span+.065,()=>sweep(true,offset));
  }
}
export function fistContact(g,e,crit){
  const s=g.style;
  if(s?.path!==2||g.p.path!==2||g.preview||e.ore||e.hp<=0)return;
  if(s.target!==e||g.time>s.until){s.count=0;s.target=e}
  s.count+=crit&&s.tier>=2?2:1;s.until=g.time+2.4;
  if(s.count<3||s.next>g.time)return;
  s.count=0;s.next=g.time+.68;
  const wave=g.lane?.group;
  for(let i=0;i<s.blows;i++)g.event(.16+i*.138,()=>{
    if(!valid(g,s,wave)||!live(g,e))return;
    const dir=Math.atan2(e.y-g.hero.y,e.x-g.hero.x),last=i===s.blows-1;
    const radius=83+s.rank*6;
    g.visual('pathFist',e,last?.43:.31,{dir:dir+(i%2?.49:-.49),last,radius});
    strike(g,e,(14+2*s.rank)*(last?1.7:1),dir,last);
    if(last)for(const m of g.mobs)if(m!==e&&live(g,m)&&Math.hypot(m.x-e.x,m.y-e.y)<=radius+m.r)
      strike(g,m,12+s.rank,Math.atan2(m.y-e.y,m.x-e.x),true);
  });
}
export function followArt(g,a){
  const s=g.style;
  if(!s||g.preview||s.path===2||a.id<0||isSupport(a.id))return;
  const wave=g.lane?.group,repeated=s.repeating,original=a.target;
  g.event(a.wind+.025,()=>{
    if(!valid(g,s,wave)||a.cancelled)return;
    if(s.path===1)return blade(g,s,a);
    if(repeated||++s.count<s.period)return;
    s.count=0;s.echo={id:a.id,until:g.time+3.5};
    // A sword combo can lose its last target before the echo is released.
    const center=a.target??original??g.hero;
    const point={x:center.x,y:center.y},radius=92+5*s.rank;
    for(let i=0;i<s.pulses;i++)g.event(i*.46,()=>{
      if(!valid(g,s,wave))return;
      const element=['ice','fire','violet'][i%3];
      g.visual('pathRune',point,.61,{element,radius});
      for(const e of g.mobs)if(live(g,e)&&Math.hypot(e.x-point.x,e.y-point.y)<=radius+e.r){
        if(i%3===0&&!e.boss)e.frozen=Math.max(e.frozen||0,g.time+.32);
        if(i%3===2)e.shocked=g.time+1.2;
        strike(g,e,(i%3===1?13:8)+s.rank,Math.atan2(e.y-point.y,e.x-point.x));
      }
    });
  });
}
// Re-enter the actual art only after its pose releases. Manual commands have priority.
export function replayArt(g){
  const s=g.style,echo=s?.echo;
  if(!echo||g.pending>=0)return false;
  const {id,until}=echo;
  if(g.time>until||!assigned(g.loadout,id)){s.echo=null;return false}
  const target=g.target(id);
  if(!target)return false;
  const ready=g.cds[id];
  s.echo=null;s.repeating=true;
  try{g.cast(id,target)}finally{
    s.repeating=false;g.cds[id]=ready;
    if(g.paired[id])g.cds[g.paired[id].partner]=ready;
  }
  if(g.hero.state)g.hero.state.auto=true;
  return true;
}

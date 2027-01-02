import {artScale,tier} from './masters.js';
import {activeDeck,deck,rankedArts,techniques} from './codex.js';

// One cast uses the lead choreography and both ranks. Force accounts for each
// sequence's hit count and the partner's lost independent casts.
export function castScale(id,points,pair){
  const lead=artScale(id,points[id]||1);
  return pair?pair.force*(lead+artScale(pair.partner,points[pair.partner]||1))/2:lead;
}
export const pairs=[
  {id:12,force:2.2,partner:13,name:'낙엽참',effect:'세 갈래 검기로 꿰뚫고, 적에게 닿은 낙엽장이 주변을 밀어내요.'},
  {id:14,force:2.7,partner:15,name:'매화폭권',effect:'세 번 연타한 자리에 매화 검흔이 다섯 번 피어나요. 중심에선 다섯 번 모두 맞아요.'},
  {id:16,force:2.3,partner:18,name:'월영비각',effect:'돌진하며 초승달 두 개를 날려요. 되돌아오는 검기가 일반 적을 끌어당겨요.'},
  {id:17,force:1.85,partner:19,name:'파천권',effect:'주먹 앞에서 지면이 차례로 솟고, 넓어지는 장풍이 적을 밀어내며 공격을 끊어요.'},
  {id:22,force:2.3,partner:20,name:'귀영살',effect:'축지한 자리에서 세 그림자가 적을 나눠 할퀴어요. 같은 적을 세 번 맞히면 마지막에 50% 더 강하게 띄워요.'},
  {id:24,force:2.2,partner:52,name:'뇌광십자',effect:'돌진하며 교차로 베고 벼락을 내려요. 두 번 베면 두 번째 피해가, 돌진에 맞으면 역류 피해가 50% 늘어요.'},
  {id:27,force:2.25,partner:28,name:'빙익천파',effect:'얼음 날개로 양옆의 적을 모아 정면에 빙결 장력을 터뜨려요.'},
  {id:30,force:2.15,partner:11,name:'설화검우',effect:'서리검 다섯 자루가 적을 추적해 얼음 파편을 퍼뜨려요. 적이 쓰러지면 같은 무리의 새 적을 노려요.'},
  {id:31,force:2.85,partner:33,name:'만침귀원',effect:'적을 끌어당겨 체력을 회복하고 은침을 세 차례 날려요. 세 차례 모두 맞은 적에게 박힌 침이 터져요.'},
  {id:36,force:2.95,partner:37,name:'칠성화겁',effect:'일곱 별에 불덩이가 떨어지고 마지막 별이 땅을 여섯 번 태워요. 화상 중이면 마지막 불길이 75% 강해요.'},
  {id:26,force:2.8,partner:43,name:'빙화쇄성',effect:'첫 명중 지점에서 빙주 네 개가 솟아요. 처음 맞힌 세 명까지 파편이 터지고 빙결을 깨면 파편 피해가 2배예요.'},
  {id:4,force:1.75,partner:3,name:'태양화룡',effect:'세 용의 마지막 공격마다 태양이 세 개씩 터져요. 겹친 폭발은 각각 피해를 주고 첫 폭발 때 체력을 회복해요.'},
  {id:40,force:12,partner:48,name:'만검회풍',effect:'회오리가 네 번 더 벤 뒤 비검 여덟 자루가 적을 나눠 추적해요. 두목에게는 비검이 50% 강해요.'},
  {id:44,force:9.8,partner:50,name:'천마지진',effect:'내려찍은 자리에서 여섯 갈래 균열이 뻗고, 되돌아온 불길이 적을 끌어당겨 마지막에 띄워요.'},
  {id:2,force:2.4,partner:32,name:'육맥뇌광',effect:'여섯 검기가 처음 맞힌 적에서 뇌격이 갈라져 가까운 적을 여덟 번까지 타격해요. 마지막 적에게 강한 낙뢰가 떨어지고, 주변에 적이 없으면 첫 대상을 노려요.'}
].map((q,i)=>({...q,cd:Math.round((techniques[q.id].cd+techniques[q.partner].cd)*5)/10,group:Math.floor(i/5),need:3+2*Math.floor(i/5)}));
export const pairLevel=(p,q)=>tier(p,q.id)+tier(p,q.partner);
export const unlocked=(p,q)=>!!(p.owned[q.id]&&p.owned[q.partner]&&pairLevel(p,q)>=q.need);
export const newPair=(p,q)=>unlocked(p,q)&&!p.seenPairs?.[q.id];
// Eligibility is permanent. The player's explicit connections belong to a preset.
const inRow=i=>i>=0&&i%4!==3;
const member=(q,id)=>id===q.id||id===q.partner;
// Do not disturb connected arts during the introductory pair lessons.
function spareArts(p,slots){
  const linked=activePairs(p);
  return rankedArts(p).reverse().filter(id=>slots.includes(id)&&!linked.some(link=>member(link,id)));
}
// If there is no free slot, suggest the same older pair for both lessons.
function replaceablePairs(p){
  const priority=link=>link.id===17?0:link.id===22?2:1;
  return activePairs(p).filter(link=>!member(link,26)).sort((a,b)=>priority(a)-priority(b));
}
export function artPracticeSlot(p){
  const slots=activeDeck(p),empty=slots.indexOf(null);
  if(empty>=0)return empty;
  const spare=spareArts(p,slots).find(id=>id!==26)??replaceablePairs(p).find(q=>q.id!==24)?.id;
  return spare==null?-1:slots.indexOf(spare);
}
export function pairSpareSlots(p,q){
  const slots=activeDeck(p);
  const spare=spareArts(p,slots).filter(id=>!member(q,id));
  if(q.id!==24)return spare.map(id=>slots.indexOf(id));
  // For 뇌광십자 keep 탄지신통 and prefer 귀영살. With a full deck
  // suggest dissolving just one older pair. The player must confirm.
  const ids=spare.filter(id=>id!==26);
  for(const link of replaceablePairs(p)){
    if(link===q)continue;
    if(ids.length>=neededSlots(p,q))break;
    ids.push(link.id,link.partner);
  }
  return ids.map(id=>slots.indexOf(id));
}
function chosenPairs(p,slots){
  const ids=p.linkedArts?.[p.preset];
  if(!Array.isArray(ids))return [];
  return pairs.filter(q=>ids.includes(q.id)&&unlocked(p,q)&&slots.includes(q.id)&&slots.includes(q.partner));
}
export function activePairs(p){
  const slots=activeDeck(p);
  return chosenPairs(p,slots).filter(q=>{
    const i=slots.indexOf(q.id);
    return inRow(i)&&slots[i+1]===q.partner;
  }).sort((a,b)=>slots.indexOf(a.id)-slots.indexOf(b.id));
}

// At most four pairs. Try legal two-slot runs, keeping other arts in order.
// Prefer existing bonds and place the new one where its first member used to be.
function arrange(slots,links,moved){
  const single=slots.filter(id=>!links.some(q=>member(q,id)));
  const plan=Array(slots.length);
  let best,cost=Infinity;
  function place(k,score){
    if(score>=cost)return;
    if(k===links.length){
      let pos=0;
      const next=Array.from(plan,(id,i)=>{
        if(id!==undefined)return id;
        const value=single[pos++];
        if(value!==null)score+=Math.abs(slots.indexOf(value)-i)*(value===moved?50:1);
        return value;
      });
      if(score<cost){best=next;cost=score}
      return;
    }
    const q=links[k],a=slots.indexOf(q.id),b=slots.indexOf(q.partner);
    for(let i=0;i<slots.length-1;i++){
      if(!inRow(i)||plan[i]!==undefined||plan[i+1]!==undefined)continue;
      const shift=Math.abs(a-i)+Math.abs(b-i-1);
      const goal=moved===q.id?a:moved===q.partner?b-1:Math.min(a,b);
      const weight=member(q,moved)?50:inRow(a)&&a+1===b?18:3;
      plan[i]=q.id;plan[i+1]=q.partner;
      place(k+1,score+shift+weight*Math.abs(i-goal));
      plan[i]=plan[i+1]=undefined;
    }
  }
  place(0,0);
  return best;
}
export function maintainPairs(p,moved){
  const slots=activeDeck(p),links=chosenPairs(p,slots);
  p.linkedArts[p.preset]=links.map(q=>q.id);
  if(links.length)deck(p).splice(0,slots.length,...arrange(slots,links,moved));
}
export function neededSlots(p,q){
  const slots=activeDeck(p);
  return Math.max(0,[q.id,q.partner].filter(id=>!slots.includes(id)).length-slots.filter(id=>id===null).length);
}
export function changePair(p,q,enable,removed,save){
  if(!pairs.includes(q)||!unlocked(p,q)||activePairs(p).includes(q)===enable)return false;
  const slots=activeDeck(p),key=p.preset;
  const list=deck(p).slice(),linkedArts=p.linkedArts.slice(),decks=p.decks.slice();
  if(enable){
    if(removed.length!==neededSlots(p,q)||new Set(removed).size!==removed.length)return false;
    for(const id of removed){
      if(id==null||member(q,id)||!slots.includes(id))return false;
      list[slots.indexOf(id)]=null;
    }
    for(const id of [q.id,q.partner]){
      if(slots.includes(id))continue;
      // An older save may already have this art in a currently locked slot.
      const dormant=list.indexOf(id,slots.length);
      if(dormant>=0)list[dormant]=null;
      const free=list.indexOf(null);
      if(free<0||free>=slots.length)return false;
      list[free]=id;
    }
    const open=list.slice(0,slots.length),links=[...chosenPairs(p,open).filter(r=>r!==q),q];
    const order=arrange(open,links);
    if(!order)return false;
    list.splice(0,slots.length,...order);
    linkedArts[key]=links.map(r=>r.id);
  }else linkedArts[key]=linkedArts[key].filter(id=>id!==q.id);
  decks[key]=list;
  const patch={decks,linkedArts,seenPairs:{...p.seenPairs,[q.id]:true}};
  // Looking at a recipe is distinct from ever applying one. Remember
  // the first link even when it is later removed or the preset changes.
  if(enable&&p.activities&&!p.activities.learned?.pair)
    patch.activities={...p.activities,learned:{...p.activities.learned,pair:true}};
  if(!save({...p,...patch}))return false;
  Object.assign(p,patch);
  return true;
}
// One number per active pair in this preset, independent of slot order.
export function pairBadge(index){
  if(index<0)return '';
  return '<span class="pairBadge pair'+index+'" aria-hidden="true">'+
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M9 14l6-5M9 8l4-4a5 5 0 0 1 7 7l-4 4M15 16l-4 4a5 5 0 0 1-7-7l4-4"/></svg>'+
    (index+1)+'</span>';
}
const valid=(g,e)=>e.hp>0&&!(e.seal>g.time);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const point=e=>({x:e.x,y:e.y});
function later(g,delay,fn){
  const group=g.lane?.group;
  g.event(delay,()=>{if(g.state==='fight'&&g.lane?.group===group)fn()});
}
function burst(g,center,radius,power,id,tag,seen,extra){
  for(const e of g.mobs){
    if(!valid(g,e)||seen?.has(e)||distance(center,e)>radius+e.r)continue;
    seen?.add(e);
    const props=typeof extra==='function'?extra(e):extra;
    g.damage(e,power*(props?.factor??1),id,{origin:center,link:tag,glance:true,...props});
  }
}
export function iceBlast(g,f,e,frozen){
  if(f.hit.size>3)return;
  const radius=frozen?210:170;
  g.visual('linkIce',e,.58,{radius,dir:f.angle,order:f.hit.size,frozen});
  if(frozen&&e.frozen) {
    if(e.stun===e.frozen)e.stun=g.time;
    e.frozen=0;
  }
  g.sound('shatter');
  burst(g,point(e),radius,f.power*(frozen?2.4:1.2),26,'ice');
  if(f.hit.size===1){
    const start=point(e);
    for(let i=0;i<4;i++)later(g,.095+i*.12,()=>{
      const p=shift(start,f.angle,80*i),last=i===3;
      g.contain(p);
      g.visual('icePillar',p,.56,{size:151+i*24,under:true,last,dir:f.angle,sequence:i});
      later(g,.106,()=>burst(g,p,78,f.power*.24,43,'ice',null,v=>{
        if(!last||!(v.frozen>g.time))return {dir:f.angle};
        if(v.stun===v.frozen)v.stun=g.time;
        v.frozen=0;
        g.visual('shatter',v,.39,{size:v.size});
        return {last,iceBreak:true,factor:1.55,dir:f.angle};
      }));
    });
  }
}
export function thunderChain(g,origin,power){
  const used=new Set([origin]),jumps=8;
  let from=point(origin),lastArc;
  const jump=n=>{
    let target=null,nearest=232;
    for(const e of g.mobs){
      if(!valid(g,e)||used.has(e))continue;
      const d=distance(from,e);
      if(d<nearest){nearest=d;target=e}
    }
    if(!target){
      if(n||!valid(g,origin)){
        // A short chain ends when the next search finds no target. Finish
        // the last visible arc without adding a hit or guessing the victim.
        if(lastArc){lastArc.final=true;lastArc.stopAt=g.time}
        return;
      }
      target=origin;
    }
    const to=point(target);
    used.add(target);
    const final=target===origin||n+1===jumps||!g.mobs.some(e=>!used.has(e)&&valid(g,e)&&distance(e,to)<232);
    lastArc=g.visual('linkArc',to,.38,{dx:from.x-to.x,dy:from.y-to.y,order:n,final});
    if(final)lastArc.stopAt=g.time+.085;
    g.damage(target,power*(final?2.56:1.6),32,{origin:from,link:'storm',last:final});
    from=to;
    if(!final)later(g,.085,()=>jump(n+1));
  };
  later(g,.05,()=>jump(0));
}
export function solarBite(g,center,f){
  // Three independent, overlapping suns per dragon. Split the old blast
  // budget so three central contacts still cost roughly one former explosion.
  const at=point(center);
  for(let j=0;j<3;j++){
    const dir=f.dir+Math.PI*2*j/3,site=shift(at,dir,66);
    const delay=.115+.047*j;
    g.visual('linkSun',site,delay+.42,{dir,delay,start:at});
    later(g,delay,()=>{
      let connected=false;
      for(const e of g.mobs){
        if(valid(g,e)&&e.camp===f.camp&&distance(e,site)<=112+e.r){
          connected=true;
          f.hit(e,112,{origin:site,link:'sun',glance:true,sunIndex:j});
        }
      }
      if(connected&&!f.team.healed&&g.hero.hp>0){
        f.team.healed=true;
        const hp=Math.min(g.status.max-g.hero.hp,Math.round(g.status.max*.025));
        if(hp>0){g.hero.hp+=hp;g.text(g.hero,'+'+hp,'heal')}
      }
    });
  }
}
export const bladeSpeed=j=>1.14+.115*(3-j%4);
export function bladeWind(g,f,base,radius,laterWind){
  f.swordStorm=true;
  f.swords=true;
  for(let i=0;i<4;i++)laterWind(.087+(i+.5)*f.period,()=>{
    f.step(g.time);
    burst(g,point(f),radius*.8,base*.34,40,'wind');
  });
  laterWind(.087+4*f.period,()=>{
    f.step(g.time);
    f.swords=false;
    const reach=radius*1.55,targets=g.mobs.filter(e=>valid(g,e)&&distance(f,e)<=reach+e.r)
      .sort((a,b)=>distance(f,a)-distance(f,b)).slice(0,8);
    const aims=Array.from({length:8},(_,j)=>targets.length?{enemy:targets[j%targets.length]}:null);
    const fan=g.visual('linkFan',f,.59,{aims,radius:radius*1.23,age:g.time-f.at,dir:f.dir,period:f.period});
    // Follow living foes until the blade reaches the same endpoint shown by
    // releasedBlade(). Empty sectors still have a visual exit, never a free hit.
    fan.seek=()=>{
      for(const aim of aims){
        if(!aim||aim.landed)continue;
        if(!valid(g,aim.enemy))aim.enemy=targets.find(v=>valid(g,v))??aim.enemy;
        aim.x=aim.enemy.x-fan.x;aim.y=aim.enemy.y-fan.y-23;
      }
    };
    fan.seek();
    const counts=new Map();
    aims.forEach((aim,j)=>{
      if(!aim)return;
      laterWind(fan.duration/bladeSpeed(j),()=>{
        fan.seek();aim.landed=true;
        const e=aim.enemy;
        if(!valid(g,e))return;
        const n=counts.get(e)||0;counts.set(e,n+1);
        const dir=Math.atan2(aim.y,aim.x);
        if(!n)g.visual('swordHit',e,.24,{dir,size:129,final:true});
        g.damage(e,base*(n?.055:.47)*(e.boss?1.5:1),48,{origin:fan,dir,glance:true,link:'wind',index:j});
      });
    });
  });
}
export function quake(g,floor,dir,base){
  const faults=[];
  g.visual('linkFault',floor,.96,{under:true,faults});
  for(let n=0;n<3;n++){
    const cracks=Array.from({length:6},(_,i)=>{
      const angle=m=>dir+i*Math.PI/3+.13*Math.sin(m*2+i);
      const a=angle(n),r=104+108*n,prev=Math.max(0,r-108),b=angle(n-1);
      const x=Math.cos(a)*r,y=Math.sin(a)*r;
      return {x:floor.x+x,y:floor.y+y,dir:a,dx:x-Math.cos(b)*prev,dy:y-Math.sin(b)*prev};
    });
    const contact=.15+n*.175;
    faults.push({contact,cracks});
    later(g,contact,()=>{
      const seen=new Set();
      for(const [branch,q] of cracks.entries()){
        g.visual('linkRift',q,.48,{dir:q.dir,branch,dx:q.dx,dy:q.dy,under:true,beat:n});
        burst(g,q,85,base*(.20+.10*n),50,'quake',seen);
      }
      if(!g.reducedMotion)g.shake=Math.max(g.shake,2+n);
    });
  }
  const drawn=new Set();
  for(let n=2;n>=0;n--)later(g,.57+(2-n)*.106,()=>{
    for(const q of faults[n].cracks){
      const to={x:q.x-q.dx,y:q.y-q.dy};
      g.visual('seam',{x:q.x-q.dx*.5,y:q.y-q.dy*.5},.31,
        {len:distance(to,q),dir:Math.atan2(-q.dy,-q.dx),under:true,returning:true});
      burst(g,q,95,base*.12,50,'quake',drawn,{returning:true,foot:floor});
    }
  });
  later(g,.94,()=>{
    g.visual('eruption',floor,.57,{size:329,stage:7,under:true});
    burst(g,floor,145,base*.24,50,'quake',null,{last:true});
  });
}

const shift=(p,a,r)=>({x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)});
const form=(g,p,kind,time,dir=0,size=0,details)=>g.visual('linkForm',p,time,{kind,dir,size,paired:true,...details});
export function starFall(g,q,base,last,j){
  form(g,q,'meteor',.31,j%2?.48:-.48,last?270:160,{last,index:j});
  later(g,.31,()=>{
    form(g,q,'flare',.52,0,last?320:198,{last,index:j});
    burst(g,q,last?145:88,base*(last?.43:.33),37,'meteor');
    if(last){
      const period=.22;
      g.visual('rite',q,1.48,{id:37,period,field:true,size:266,under:true});
      for(let i=0;i<6;i++)later(g,.18+i*period,()=>burst(g,q,133,base*.084,37,'meteor',null,v=>({
        last:i===5,factor:i===5&&v.burn?1.75:1
      })));
    }
  });
}
export function openingLink(g,act,start,p,a,power){
  const id=act.id,side=a+Math.PI/2;
  function hit(q,r,k,art=id,seen,extra){burst(g,q,r,k*power,art,act.link.name,seen,extra)}
  // The renderer samples the same world curve as the collision checks.
  function fly(kind,path,time,r,k,seen,art=id,index=0,extra){
    // Coast only the trail past the final contact. Its head uses the hit clock.
    const after={spark:.33,moon:.24,leaf:.23,needle:.12}[kind];
    form(g,start,kind,time+after,a,0,{path,flight:time,index});
    for(let i=1;i<=14;i++)later(g,time*i/14,()=>hit(path(i/14),r,k,art,seen,extra));
  }
  switch(id){
    case 12:{
      const seen=new Set();
      for(const sign of [-1,0,1])fly('leaf',t=>shift(shift(start,a,335*t),side,sign*122*t+13*Math.sin(7*t)),.41,36,.5,seen,id,sign);
      later(g,Math.min(.39,distance(start,p)/817),()=>{
        g.visual('inner',p,.34,{row:0,size:206,face:Math.cos(a)<0?-1:1,dir:a,kind:13});
        hit(p,96,.26,13,null,{dir:a});
      });
      break;
    }
    case 14:
      for(let j=0;j<5;j++)later(g,.058*j+.04,()=>{
        const dir=a+j*Math.PI*.4,q=shift(p,dir,j===4?0:42);
        form(g,q,'petals',.39,dir,j===4?218:121,{index:j});
        hit(q,j===4?105:63,j===4?.44:.22,15);
      });
      break;
    case 16:{
      // Two continuous loops. The return leg ends where the kick lands,
      // with a separate hit budget for each pass, including at the turn.
      const reach=Math.min(262,distance(start,p)+32);
      for(const sign of [-1,1]){
        const back=new Set(),out=new Set();
        const path=t=>shift(shift(start,a,t<.5?360*Math.sin(Math.PI*t):360-(360-reach)*(1-Math.sin(Math.PI*t))),
          side,sign*79*Math.sin(Math.PI*2*t));
        form(g,start,'moon',.86,a,0,{path,flight:.62,index:sign});
        for(let i=1;i<=24;i++)later(g,.62*i/24,()=>{
          const returning=i>12;
          hit(path(i/24),55,.23,18,returning?back:out,returning?{pull:true,last:true}:{dir:a});
        });
      }
      break;
    }
    case 17:{
      const seen=new Set();
      for(let j=0;j<6;j++)later(g,j*.062,()=>{
        const q=shift(start,a,55+j*62);
        form(g,q,'earth',.49,a,140+j*24,{index:j});
        hit(q,57+j*11,.78,19,seen,{dir:a});
      });
      break;
    }
    case 22:case 30:{
      const claw=id===22,used=new Set(),marks=new Map();
      for(let j=0;j<(claw?3:5);j++)later(g,claw?.12+.105*j:.18+.15*j,()=>{
        if(claw&&(act.cancelled||g.hero.dash?.manual))return;
        const pool=g.mobs.filter(e=>valid(g,e)&&e.camp===act.target.camp&&distance(e,p)<(claw?230:320));
        pool.sort((x,y)=>Number(used.has(x))-Number(used.has(y))||distance(x,p)-distance(y,p));
        const e=pool[0];if(!e)return;
        used.add(e);
        const q=point(e),angle=a+j*2.4;
        const shot=claw?form(g,q,'claw',.41,angle,173,{index:j,action:act}):
          form(g,q,'sleet',.28,j%2?.4:-.4,204,{index:j,mark:e});
        if(!claw)shot.seek=()=>{
          if(!valid(g,shot.mark)){
            const next=g.mobs.filter(v=>valid(g,v)&&v.camp===e.camp&&distance(v,shot)<320)
              .sort((x,y)=>distance(x,shot)-distance(y,shot))[0];
            if(!next)return;
            shot.mark=next;
          }
          const k=Math.min(1,(g.time-shot.at)/shot.duration);
          shot.x=q.x+(shot.mark.x-q.x)*k;shot.y=q.y+(shot.mark.y-q.y)*k;
        };
        later(g,claw?.08:.28,()=>{
          if(!claw){
            shot.seek();
            form(g,shot,'ice',.54,j%2?.4:-.4,168,{index:j});
            hit(shot,85,.312,27);
          }else hit(q,74,.27,20,null,v=>{
            const count=(marks.get(v)||0)+1;
            marks.set(v,count);
            return {last:count===3,factor:count===3?1.5:1};
          });
        });
      });
      break;
    }
    case 24:
      for(let j=0;j<2;j++)later(g,.17*j,()=>{
        const dir=a+(j?-.76:.76);
        // Collision belongs to the two real sword strokes. Use the old
        // secondary damage budget for the outward and returning charges.
        form(g,start,'spark',.56,a,0,{path:t=>shift(p,dir,390*t-195),flight:.23,index:j});
      });
      later(g,.39,()=>{form(g,p,'bolt',.57,a,238);hit(p,113,.52,52)});
      break;
    case 27:
      for(const sign of [-1,1]){
        const seen=new Set();
        for(let j=0;j<5;j++)later(g,.045*j,()=>{
          const q=shift(shift(p,side,sign*(4-j)*46),a,6*(4-j)**2);
          form(g,q,'wing',.60,a,117+21*j,{index:j,sign});
          hit(q,67,.42,28,seen,v=>{
            const across=(v.y-p.y)*Math.cos(a)-(v.x-p.x)*Math.sin(a);
            return {dir:side+(across>0?Math.PI:0),gather:Math.min(107,Math.abs(across)*.78)};
          });
        });
      }
      break;
    case 31:{
      const marks=new Map();
      for(let j=0;j<3;j++)later(g,.24*j,()=>{
        const seen=new Set();
        for(let n=0;n<5;n++)fly('needle',t=>shift(p,n*Math.PI*2/5+j*.38+(j%2?-1:1)*1.9*t,234*(1-t)),.46,47,.31,seen,33,n+5*j,v=>{
          marks.set(v,(marks.get(v)||0)+1);
          return {pull:true};
        });
      });
      later(g,.98,()=>{
        form(g,p,'nova',.52,0,311);hit(p,152,.53);
        for(const [v,count] of marks)if(count===3&&valid(g,v)){
          g.visual('rite',v,.3,{id:33,size:169,needleBurst:true,dir:a});
          g.damage(v,power*.43,33,{origin:point(v),link:act.link.name,glance:true,needleBurst:true});
        }
      });
      break;
    }
  }
}

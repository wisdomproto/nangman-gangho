import {artScale,tier} from './masters.js';
import {activeDeck,deck,rankedArts,techniques} from './codex.js';

// One cast uses the lead choreography and both ranks. Force accounts for each
// sequence's hit count and the partner's lost independent casts.
export function castScale(id,points,pair){
  const lead=artScale(id,points[id]||1);
  return pair?pair.force*(lead+artScale(pair.partner,points[pair.partner]||1))/2:lead;
}
export const pairs=[
  {id:12,force:2.2,partner:13,name:'낙엽참',effect:'세 갈래 잎새 검기가 적을 관통해요. 같은 적은 한 번만 베어요.'},
  {id:14,force:2.7,partner:15,name:'매화폭권',effect:'주먹이 닿은 자리에 매화가 세 번 피어나요. 마지막 꽃은 더 넓게 폭발해요.'},
  {id:16,force:2.3,partner:18,name:'월영비각',effect:'발끝에서 초승달 두 개가 갈라져 날아가고 다시 만나 두 번 벨 수 있어요.'},
  {id:17,force:1.85,partner:19,name:'파천권',effect:'주먹 앞에서 지면이 차례로 솟아올라 일직선으로 적을 휩쓸어요.'},
  {id:22,force:2.3,partner:20,name:'귀영살',effect:'축지한 자리에서 그림자 세 개가 가까운 적을 나눠 덮쳐요. 한 명만 있으면 공격이 집중돼요.'},
  {id:24,force:2.2,partner:52,name:'뇌광십자',effect:'두 검로를 따라 번개가 흐르고 교차점에 벼락이 떨어져요.'},
  {id:27,force:2.25,partner:28,name:'빙익천파',effect:'좌우로 퍼지는 얼음 날개를 따라 빙주가 솟아요. 양쪽 날개에 각각 한 번씩 맞아요.'},
  {id:30,force:2.15,partner:11,name:'설화검우',effect:'적을 나눠 노린 서리검 네 자루가 차례로 떨어져 얼음 파편을 퍼뜨려요.'},
  {id:31,force:2.85,partner:33,name:'만침귀원',effect:'두 차례 은침이 안으로 휘감기며 적을 꿰뚫고 중심에서 한 번 더 폭발해요.'},
  {id:36,force:2.95,partner:37,name:'칠성화겁',effect:'일곱 별마다 불덩이가 떨어져요. 마지막 별은 더 크게 폭발하며 화상을 입혀요.'},
  {id:26,force:2.8,partner:43,name:'빙화쇄성',effect:'탄지신통이 처음 맞힌 적 3명까지 얼음 파편이 터져요. 빙결된 적은 얼음을 깨며 파편 피해가 2배가 돼요.'},
  {id:4,force:1.75,partner:3,name:'태양화룡',effect:'세 용이 태양의 불꽃을 두르고, 마지막으로 물어뜯은 자리에 화염 폭발과 화상을 남겨요.'},
  {id:40,force:12,partner:48,name:'만검회풍',effect:'회오리 안에서 비검 여덟 자루가 회전해요. 돌풍 사이에 네 번 더 베고 마지막에는 바깥으로 쇄도해요.'},
  {id:44,force:9.8,partner:50,name:'천마지진',effect:'착지한 자리에서 여섯 갈래 균열이 세 번 뻗어요. 멀리 뻗을수록 균열이 더 강하게 터져요.'},
  {id:2,force:2.4,partner:32,name:'육맥뇌광',effect:'여섯 검기가 처음 맞힌 적에서 뇌격이 갈라져 가까운 적을 여덟 번까지 타격해요. 주변에 적이 없으면 첫 대상에 낙뢰가 떨어져요.'}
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
  const seenPairs={...p.seenPairs,[q.id]:true};
  if(!save({...p,decks,linkedArts,seenPairs}))return false;
  Object.assign(p,{decks,linkedArts,seenPairs});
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
function burst(g,center,radius,power,id,tag,seen){
  for(const e of g.mobs){
    if(!valid(g,e)||seen?.has(e)||distance(center,e)>radius+e.r)continue;
    seen?.add(e);
    g.damage(e,power,id,{origin:center,link:tag,glance:true});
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
  burst(g,point(e),radius,f.power*(frozen?3:1.5),26,'ice');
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
    lastArc=g.visual('linkArc',to,.38,{dx:from.x-to.x,dy:from.y-to.y,order:n,final:target===origin||n+1===jumps});
    g.damage(target,power*(target===origin?1.6:1.8),32,{origin:from,link:'storm'});
    g.sound('impact',32,to.x-g.hero.x);
    from=to;
    if(n+1<jumps&&target!==origin)later(g,.085,()=>jump(n+1));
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
  f.swordStorm=true;
  f.swords=true;
  for(let i=0;i<4;i++)laterWind(.087+(i+.5)*f.period,()=>{
    f.step(g.time);
    burst(g,point(f),radius*.8,base*.34,40,'wind');
  });
  laterWind(.087+4*f.period,()=>{
    f.step(g.time);
    f.swords=false;
    g.visual('linkFan',f,.4,{radius:radius*1.23,age:g.time-f.at,dir:f.dir,period:f.period});
    burst(g,point(f),radius*1.23,base*.72,40,'wind');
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
        burst(g,q,85,base*(.24+.13*n),50,'quake',seen);
      }
      g.sound('impact',50,0);
      if(!g.reducedMotion)g.shake=Math.max(g.shake,2+n);
    });
  }
}

const shift=(p,a,r)=>({x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)});
const form=(g,p,kind,time,dir=0,size=0,details)=>g.visual('linkForm',p,time,{kind,dir,size,paired:true,...details});
export function starFall(g,q,base,last,j){
  form(g,q,'meteor',.31,j%2?.48:-.48,last?270:160,{last,index:j});
  later(g,.31,()=>{
    form(g,q,'flare',.52,0,last?320:198,{last,index:j});
    burst(g,q,last?145:88,base*(last?.88:.39),37,'meteor');
  });
}
export function openingLink(g,act,start,p,a,power){
  const id=act.id,side=a+Math.PI/2;
  function hit(q,r,k,art=id,seen){burst(g,q,r,k*power,art,act.link.name,seen)}
  // The renderer samples the same world curve as the collision checks.
  function fly(kind,path,time,r,k,seen,art=id,index=0){
    // Coast only the trail past the final contact. Its head uses the hit clock.
    const after={spark:.33,moon:.24,leaf:.23,needle:.12}[kind];
    form(g,start,kind,time+after,a,0,{path,flight:time,index});
    for(let i=1;i<=14;i++)later(g,time*i/14,()=>hit(path(i/14),r,k,art,seen));
  }
  switch(id){
    case 12:{
      const seen=new Set();
      for(const sign of [-1,0,1])fly('leaf',t=>shift(shift(start,a,335*t),side,sign*122*t+13*Math.sin(7*t)),.41,36,.76,seen,id,sign);
      break;
    }
    case 14:
      for(let j=0;j<3;j++)later(g,.094*j+.048,()=>{
        const q=shift(p,side,[34,-34,0][j]);
        form(g,q,'petals',.46,a+j*2,j===2?225:130,{index:j});
        hit(q,j===2?105:62,j===2?.62:.35);
      });
      break;
    case 16:
      for(const sign of [-1,1])fly('moon',t=>shift(shift(start,a,360*t),side,sign*65*Math.sin(Math.PI*t)),.43,55,.46,new Set(),id,sign);
      break;
    case 17:{
      const seen=new Set();
      for(let j=0;j<6;j++)later(g,j*.062,()=>{
        const q=shift(start,a,55+j*62);
        form(g,q,'earth',.49,a,140+j*24,{index:j});
        hit(q,66+j*6,.78,id,seen);
      });
      break;
    }
    case 22:case 30:{
      const claw=id===22,used=new Set();
      for(let j=0;j<(claw?3:4);j++)later(g,claw?.12+.105*j:.18+.19*j,()=>{
        if(claw&&(act.cancelled||g.hero.dash?.manual))return;
        const pool=g.mobs.filter(e=>valid(g,e)&&distance(e,p)<(claw?230:320));
        pool.sort((x,y)=>Number(used.has(x))-Number(used.has(y))||distance(x,p)-distance(y,p));
        const e=pool[0];if(!e)return;
        used.add(e);
        const q=point(e),angle=a+j*2.4;
        if(claw)form(g,q,'claw',.41,angle,173,{index:j,action:act});
        else form(g,q,'sleet',.28,j%2?.4:-.4,204,{index:j});
        later(g,claw?.08:.28,()=>{
          if(!claw)form(g,q,'ice',.54,j%2?.4:-.4,168,{index:j});
          hit(q,claw?74:85,claw?.31:.39,claw?20:27);
        });
      });
      break;
    }
    case 24:
      for(let j=0;j<2;j++)later(g,.17*j,()=>{
        const dir=a+(j?-.76:.76);
        fly('spark',t=>shift(p,dir,390*t-195),.23,42,.37,new Set(),52,j);
      });
      later(g,.39,()=>{form(g,p,'bolt',.57,a,238);hit(p,113,.63,52)});
      break;
    case 27:
      for(const sign of [-1,1]){
        const seen=new Set();
        for(let j=0;j<5;j++)later(g,.075*j+.1,()=>{
          const q=shift(shift(p,side,sign*j*46),a,6*j*j);
          form(g,q,'wing',.60,a,117+21*j,{index:j,sign});
          hit(q,67,.42,id,seen);
        });
      }
      break;
    case 31:
      for(let j=0;j<2;j++)later(g,.42*j,()=>{
        const seen=new Set();
        for(let n=0;n<8;n++)fly('needle',t=>shift(p,n*Math.PI/4+j*.38+(j?-1:1)*1.9*t,234*(1-t)),.53,47,.49,seen,id,n+8*j);
      });
      later(g,.96,()=>{form(g,p,'nova',.52,0,311);hit(p,152,.91)});
      break;
  }
}

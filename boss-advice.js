import {activeDeck,books,isSupport,openSlots,presetFor,rankedArts} from './codex.js';
import {activePairs} from './links.js';
import {artRole} from './masters.js';

const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const members=p=>activePairs(p).flatMap(q=>[q.id,q.partner]);

// Compare a retry to the saved preset, even if the last attempt was itself a trial swap.
export function bossDiagnosis(g){
  if(g.state!=='lost'||g.trial||!g.elite||!g.phase)return null;
  const {p,phase}=g,boss=!!g.boss,route=boss?'boss':'gate',preset=phase.preset;
  const base={...p,preset},original=p.decks[preset],open=openSlots(p);
  const used=activeDeck(g.loadout),protectedIds=members(base);
  const damage=new Map();
  let total=0;
  // Exclude the gigantic crowd numbers from the single-target diagnosis.
  for(const part of boss?[phase]:[...g.phases,phase]){
    for(const [key,amount] of part.rows.values()){
      total+=amount;
      if(key.startsWith('art:')){
        const id=Number(key.slice(4));
        damage.set(id,(damage.get(id)||0)+amount);
      }
    }
  }
  const hurt=g.reason==='체력 소진',elapsed=g.elapsed();
  const duration=Math.max(0,elapsed-(boss?phase.at:0));
  const free=activeDeck(base).map((id,i)=>({id,i,amount:damage.get(id)||0}))
    .filter(({id})=>id==null||!protectedIds.includes(id));
  const priority=({id,amount})=>id==null?-2:!p.autoArts[id]&&!isSupport(id)?-1:
    isSupport(id)||boss&&id===26?Infinity:amount;
  free.sort((a,b)=>priority(a)-priority(b)||b.i-a.i);
  const empty=used.filter(id=>id==null).length;
  const disabled=used.find(id=>id!=null&&!p.autoArts[id]&&!isSupport(id)&&!g.links.some(q=>q.partner===id));
  const focus=hurt?'생존':boss?'보스 집중':'무리 소탕';
  let note;
  if(hurt)note='체력이 먼저 바닥났어요. 회복과 피해 감소를 우선해요.';
  else if(!boss)note='보스 등장 전에 시간이 끝났어요. 앞 무리의 처치 속도를 높여요.';
  else if(empty)note='열린 무공 칸 중 '+empty+'칸이 비어 있어요.';
  else if(p.auto&&disabled!=null)note=books[disabled].name+' 자동 사용이 꺼져 있어요.';
  else if(duration<9)note='보스와 싸울 시간이 '+duration.toFixed(1)+'초뿐이었어요.';
  else note='보스와 '+duration.toFixed(1)+'초 동안 싸웠어요. 단일 공격을 보강해요.';
  const shares=boss&&!hurt&&total&&duration>=9&&!empty&&disabled==null?
    used.map((id,i)=>id===original[i]&&!isSupport(id)?(damage.get(id)||0)/total:null):null;

  const eligible=id=>!!p.owned[id]&&!!p.autoArts[id]&&!original.includes(id);
  const pool=rankedArts(p).filter(eligible);
  const role=boss?'두목':'소탕';
  const ranked=pool.filter(id=>artRole(id)===role);
  const preferred=boss?[26,6]:[54,32,15];
  const offense=[...new Set([...preferred,...ranked,...pool.filter(id=>!isSupport(id))])].filter(eligible);
  const options=[];
  function offer(ids,slots=free){
    if(!ids.length||ids.length>slots.length||!ids.every(eligible))return;
    const deck=original.slice();
    ids.forEach((id,i)=>{deck[slots[i].i]=id});
    if(g.retry?.route===route&&same(g.retry.deck,deck))return;
    if(!options.some(row=>same(row,deck)))options.push(deck);
  }
  // Only try individual, learned arts. Leave both ends of a combo in place.
  const back=free.slice().sort((a,b)=>Number(a.id!=null)-Number(b.id!=null)||b.i-a.i);
  if(hurt){
    const defense=[8,9,31].filter(eligible);
    defense.forEach(id=>offer([id]));
    offer(defense.slice(0,2));
  }
  if(boss&&open>=2){
    offer([26,6],back.slice(0,2).reverse());
    offer([26],back);
    offer([6],back);
  }
  for(const id of offense.slice(0,3))offer([id]);
  offer(offense.slice(0,2));
  if(offense[0]!=null&&ranked[0]!=null&&offense[0]!==ranked[0])offer([offense[0],ranked[0]]);
  return {round:p.round,step:p.step,route,preset,original:original.slice(),focus,note,shares,
    open,protectedIds,options:options.slice(0,7)};
}

// A worker returns an index, never a loadout to write into the save.
export function retryPlan(p,review,index){
  if(!review||review.round!==p.round||review.step!==p.step||review.open!==openSlots(p))return null;
  const {route,preset,original,protectedIds}=review,deck=review.options[index];
  if(!deck||presetFor(p,route)!==preset||!same(p.decks[preset],original))return null;
  const decks=p.decks.slice();decks[preset]=deck;
  if(!same(members({...p,preset,decks}),protectedIds))return null;
  const changes=[];
  for(let i=0;i<deck.length;i++){
    const id=deck[i];
    if(id===original[i])continue;
    if(i>=review.open||!p.owned[id]||!p.autoArts[id]||deck.indexOf(id)!==i||protectedIds.includes(original[i]))return null;
    changes.push({slot:i+1,before:original[i],after:id});
  }
  return changes.length?{route,preset,deck:deck.slice(),changes}:null;
}

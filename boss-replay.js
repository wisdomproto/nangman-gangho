import {Battle} from './combat.js';
import {remaining} from './challenge.js';
import {retryPlan} from './boss-advice.js';

// Synchronous and isolated in the dedicated worker. Each deck sees the same
// spawn and critical roll streams. Never enter the real reward/claim handlers.
function rehearse(profile,retry,seed){
  const p=structuredClone(profile);
  p.auto=true;
  const random=Math.random;
  try{
    Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    const g=new Battle(p,undefined,undefined,true,null,{live:true,retry});
    for(let tick=0;tick<120*60;tick++){
      g.tick(1/120);
      if(g.state==='won')return {win:1,score:1+remaining(g)/60};
      if(g.state==='lost')return {win:0,score:g.boss?1-g.boss.hp/g.boss.max:g.kills/g.total-1};
    }
    throw Error('Gate simulation exceeded its time budget');
  }finally{Math.random=random}
}

export function compareRetries(profile,review){
  const seeds=[73921,301103,88667];
  function measure(index){
    const retry=index<0?null:retryPlan(profile,review,index);
    if(index>=0&&!retry)return null;
    const runs=seeds.map(seed=>rehearse(profile,retry,seed));
    const wins=runs.reduce((n,r)=>n+r.win,0);
    const score=runs.reduce((n,r)=>n+r.score,0)/runs.length;
    return {index,runs,wins,score};
  }
  const base=measure(-1);
  let best=base;
  for(let i=0;i<review.options.length;i++){
    const next=measure(i);
    if(!next||next.wins<best.wins||next.score<=base.score)continue;
    // A single lucky critical hit must not decide the suggested formation.
    if(next.runs.filter((r,j)=>r.score>base.runs[j].score).length<2)continue;
    if(next.wins===base.wins&&next.score-base.score<.035)continue;
    if(next.wins>best.wins||next.score>best.score)best=next;
  }
  const left=[base,best].every(m=>m.runs.every(r=>r.score>=0))
    ?[base,best].map(m=>Math.round(m.runs.reduce((n,r)=>n+Math.max(0,1-r.score),0)*100/seeds.length)):null;
  const faster=base.wins===seeds.length?((best.score-base.score)*60).toFixed(1):null;
  return {index:best.index,count:seeds.length,before:base.wins,after:best.wins,left,faster};
}

import {books} from './codex.js';
import {retryPlan} from './boss-advice.js';

const art=id=>id==null?'<i class="emptyArt">＋</i>빈칸':
  '<i class="glyph g'+books[id].icon+'" aria-hidden="true"></i>'+books[id].name;

export function adviceCard(review,result,plan){
  const {note,preset,options}=review;
  const route=plan?.route??review.route,early=route!==review.route;
  const focus=early?'무리 소탕':review.focus;
  const heading='<header><strong>무공 진단 <em>편성 '+(preset+1)+'</em></strong><b>'+focus+'</b></header>';
  let message=early?'앞 무리 소탕에 '+review.packTime.toFixed(1)+'초가 걸렸어요. 보스전 편성은 유지해요.':note;
  let body='';
  if(!options.length){
    body='<small>'+(review.protectedIds.length===review.open?'조합을 유지했어요. 무공 강화로 위력을 높여요.':'교체할 무공이 없어요. 현재 무공을 강화해 보세요.')+'</small>';
  }else if(!result){
    body='<div class="adviceBusy"><i></i> 보유 무공으로 자동 모의전 중…</div>';
  }else if(!plan){
    body='<small>자동 모의전에서 뚜렷한 차이가 없었어요. 지금 편성을 유지해요.</small>';
  }else{
    if(!early&&plan.changes.every(c=>review.shares?.[c.slot-1]!=null)){
      const share=plan.changes.reduce((v,c)=>v+review.shares[c.slot-1],0);
      const who=plan.changes.length===1?books[plan.changes[0].before].name:
        plan.changes.map(c=>c.slot).join('·')+'번 칸';
      message=who+'의 보스전 직접 피해 비중은 '+Math.round(100*share)+'%였어요.';
    }
    const swaps=plan.changes.map(({slot,before,after})=>'<div class="adviceSwap"><em>'+slot+'번</em><span>'+art(before)+'</span><b>→</b><span>'+art(after)+'</span></div>').join('');
    const evidence=!result.count?'보유 무공 기준 추천':
      result.before!==result.after?'자동 모의전 '+result.count+'판 · 기존 '+result.before+'승 → 추천 '+result.after+'승':
      result.faster?'자동 모의전 · 평균 '+result.faster+'초 단축':
      result.left&&result.left[0]>result.left[1]?'모의전 · 보스 잔여 체력 평균 '+result.left[0]+'% → '+result.left[1]+'%':'자동 모의전에서 더 멀리 진행했어요';
    body=swaps+'<div class="adviceProof">'+evidence+'</div>'+
      '<button class="go green" data-do="retryArts">추천으로 재도전 <small>이번 '+(route==='boss'?'보스전':'소탕전')+'만</small></button>';
  }
  const cue=review.opening;
  const reminder=cue?'<div class="adviceCue"><strong>'+cue.title+'</strong> '+cue.hint+'</div>':'';
  return heading+'<p>'+message+'</p>'+reminder+body;
}

// Losing is never a blocking operation. A retry, revive or dismissal cancels
// outstanding work and stale results cannot update a later defeat screen.
export function showAdvice(host,p,review){
  let worker,timer,index=-1,closed=false,finished=false;
  function stop(){
    clearTimeout(timer);
    worker?.terminate();worker=null;
  }
  function finish(result){
    if(finished)return;
    finished=true;
    stop();
    if(closed||!host.isConnected)return;
    index=result.index;
    const plan=retryPlan(p,review,index);
    host.innerHTML=adviceCard(review,result,plan);
    const retry=host.parentElement.querySelector('[data-do="challenge"]');
    if(plan&&retry){
      retry.textContent='기존 편성 도전';
      retry.classList.remove('green');
    }
  }
  function fallback(){finish({index:0})}
  host.innerHTML=adviceCard(review);
  if(review.options.length){
    try{
      worker=new Worker(new URL('./boss-worker.js',import.meta.url),{type:'module'});
      globalThis.ganghoErrors?.watchWorker(worker,'boss-worker.js');
      worker.onmessage=e=>finish(e.data);
      worker.onerror=e=>{e.preventDefault();fallback()};
      worker.onmessageerror=fallback;
      timer=setTimeout(fallback,8000);
      worker.postMessage({profile:{...p,battleLog:[]},review});
    }catch{fallback()}
  }
  return {
    take:()=>closed?null:retryPlan(p,review,index),
    dismiss(){closed=true;stop()}
  };
}

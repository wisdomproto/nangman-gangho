import {resetPeriods,mainJob,listJobs,claim,offers,available,rewardTicket,trials,dungeon,complete} from './economy.js';
import {adSource,presentRewarded} from './rewarded.js';

const modes={main:'메인',daily:'일일',weekly:'주간',repeat:'반복'};
const holidays={main:'보상을 받으면 다음 임무가 열려요. 회차가 바뀌어도 계속 이어져요.',daily:'매일 자정 초기화',weekly:'월요일 자정 초기화',repeat:'보상을 받을 때마다 다시 도전할 수 있어요.'};
const links={jobs:'임무',dungeons:'던전',supply:'광고 보상'};
const fmt=n=>n.toLocaleString('ko-KR');
const btn=(cmd,label,enabled=true,cls='green')=>`<button data-do="${cmd}" class="go ${cls}" ${enabled?'':'disabled'}>${label}</button>`;
const tab=(cmd,name,on)=>`<button data-do="${cmd}" class="tab ${on?'on':''}">${name}</button>`;
const icon=type=>`<i class="drop ${type==='xp'?'experience':type}"></i>`;
const prize=j=>[j.gold?icon('gold')+fmt(j.gold)+'냥':'',j.xp?icon('xp')+'경험치 '+fmt(j.xp):'',j.stones?icon('crystal')+fmt(j.stones):''].filter(Boolean).map(part=>'<span>'+part+'</span>').join('');
function routes(on=''){
  return `<div class="travel">${Object.entries(links).map(([key,name])=>btn(key,name,true,key===on?'green':'')).join('')}</div>`;
}
function activities({p,show,save,refresh,launch,sound}){
  let cancel=null;
  function book(mode,html,message=''){
    show(mode,'강호 · '+links[mode],routes(mode)+`<div class="activity">
      <div class="wallet">${icon('gold')}${fmt(p.coins)}냥 ${icon('crystal')}소환석 ${fmt(p.stones)}</div>
      ${message?`<div class="payout" role="status">${message}</div>`:''}${html}</div>`);
  }
  function commit(){save(p);refresh();sound('up')}
  function jobs(key='main',message=''){
    const tabs=`<div class="tabs">${Object.entries(modes).map(([k,name])=>{
      const available=listJobs(p,k).some(j=>!j.paid&&j.count>=j.goal);
      return tab('jobs:'+k,name+(available?' •':''),key===k);
    }).join('')}</div>`;
    const rows=listJobs(p,key).map((j,i)=>{
      const ready=j.count>=j.goal;
      const label=j.paid?'완료':ready?'받기':j.event==='ad'?'보상 보기':'진행 중';
      const next=!ready&&j.event==='ad',pay=ready&&!j.paid;
      const tag=pay?'button':'div',cmd='claim:'+key+':'+i;
      return `<${tag} class="job ${j.paid?'paid':''}" ${pay?`data-do="${cmd}"`:''}>
        <span><strong>${j.n?'제'+j.n+'회 · ':''}${j.name}</strong>
        <span class="taskBar"><span style="width:${Math.min(100,100*j.count/j.goal)}%"></span><b>${Math.min(j.count,j.goal)} / ${j.goal}</b></span></span>
        <span class="income">${prize(j)}</span>
        ${pay?'<span class="go green">받기</span>':btn(next?'supply':cmd,label,next,next?'':'green')}
      </${tag}>`;
    }).join('');
    let help='';
    if(key==='main'){
      const job=mainJob(p);
      const label={shop:'소환하러 가기',dungeons:'던전 고르기',field:'전장으로',stage:'다음 관 도전',
        char:job.event==='level'?'레벨 올리기':'캐릭터 수련',points:'성장점 투자',arts:'무공 배우기',
        book:'무공 배우기 · 강화',forge:'장비 강화'};
      help=`<div class="jobScene"><span>강호 길잡이</span></div>`;
      if(job.count<job.goal)help+=btn('followGuide',label[job.route],true,'');
    }
    book('jobs',tabs+rows+`<p>${holidays[key]}</p>`+help,message);
  }
  function dungeons(message=''){
    const a=resetPeriods(p);
    const html=Object.keys(trials).map(kind=>{
      const best=a.best[kind],keys=a.keys[kind],d=dungeon(kind,best+1);
      const loot=n=>fmt(n)+d.unit;
      const goal=kind==='gold'?'도적 36명 처치':'고수 3명 연속 격파';
      return `<div class="chamber chamber-${kind}">
        <div class="gate"><b>${d.name} · ${d.level}층</b><span>열쇠 ${keys} / 10</span></div>
        <div class="bounty"><span>${goal}</span><strong>${icon(kind)}최초 ${loot(d.amount*2)}</strong></div>
        <div class="travel">${btn('sweep:'+kind,best?best+'층 소탕 · '+loot(dungeon(kind,best).amount):'첫 돌파 후 소탕',best&&keys,'')}
          ${btn('trial:'+kind,'도전 · 30초',keys)}</div></div>`;
    }).join('');
    book('dungeons',html+`<p>돌파나 소탕 시 해당 열쇠 1개를 써요.<br>매일 자정에 각각 2개씩, 최대 10개까지 충전돼요.<br>경험치는 캐릭터에서 직접 레벨업할 때 사용해요.</p>`,message);
  }
  function supply(message=''){
    const a=resetPeriods(p);
    const rows=Object.entries(offers).map(([id,o])=>{
      const left=available(p,id),off=adSource(id)==='off',full=a.keys[id]>=10;
      return `<div class="job supply">
        ${icon(id==='stones'?'crystal':id)}
        <div><strong>${o.label}</strong><small>${full?'열쇠 보유 한도':`오늘 ${left} / ${o.limit}회 남음`}</small></div>
        ${btn('offer:'+id,off?'준비 중':left?'광고 보기':'마감',!off&&left)}</div>`;
    }).join('');
    const ad=listJobs(p,'daily').find(j=>j.event==='ad');
    book('supply',`<div class="jobScene"><span>객잔의 선물</span></div>
      <p>${adSource('stones')==='test'?'로컬 테스트 · 실제 광고는 재생되지 않아요.':'원하는 보상을 골라 광고를 시청하세요.'}</p>
      ${rows}<p>매일 자정에 충전돼요. 광고를 건너뛰어도 전투와 기본 보상은 그대로예요.</p>`+
      btn('jobs:daily','일일 임무 · 광고 2회 시청 시 소환석 300 '+(ad.paid?'✓':'›'),true,''),message);
  }
  function offer(id){
    if(!available(p,id))return supply();
    const test=adSource(id)==='test';
    show('offer','광고 보상',`<div class="activity"><div class="jobScene"><span>${offers[id].label}</span></div>
      <p>${test?'테스트 광고를 4초간':'광고를 끝까지'} 시청하면 ${offers[id].label}를 받아요.<br>
      중간에 닫으면 보상과 횟수 모두 그대로예요.</p>
      <div class="travel">${btn('supply','취소',true,'')}${btn('watch:'+id,test?'테스트 시청':'광고 시청')}</div></div>`);
  }
  function watch(id){
    const ticket=rewardTicket(p,id);
    if(!ticket)return supply('사용 가능한 횟수를 확인해 주세요.');
    const test=adSource(id)==='test';
    show('watch',test?'광고 보상 테스트':'광고를 불러오는 중',`<div class="activity">
      <div class="jobScene wait"><span>${offers[id].label}</span></div>
      <p id="adText">${test?'4초 남음':'잠시만 기다려 주세요.'}</p>
      <div class="taskBar"><span id="adClock"></span></div>
      ${btn('skip','닫기',true,'')}</div>`,false);
    const stop=presentRewarded(id,{
      progress:k=>{
        document.getElementById('adClock').style.width=k*100+'%';
        document.getElementById('adText').textContent=Math.ceil((1-k)*4)+'초 남음';
      },
      grant:()=>{
        if(!ticket.grant())return false;
        commit();return true;
      },
      finish:status=>{
        ticket.close();cancel=null;
        supply({granted:offers[id].label+' 지급 완료',skipped:'시청을 취소했어요. 횟수는 그대로예요.',
          expired:'보상 기간이 바뀌었어요. 다시 확인해 주세요.',unavailable:'지금은 광고를 불러올 수 없어요. 횟수는 그대로예요.'}[status]);
      }
    });
    if(document.getElementById('adClock'))cancel=stop;
  }
  function command(cmd){
    const [op,key,index]=cmd.split(':');
    if(cancel){if(op==='skip')cancel();return}
    if(op==='jobs')jobs(key);
    if(op==='dungeons')dungeons();
    if(op==='claim'){
      const j=claim(p,key,Number(index));
      if(j)commit();
      jobs(key,j?`${prize(j)} 지급 완료`:'');
    }
    if(op==='supply')supply();
    if(op==='offer')offer(key);
    if(op==='watch')watch(key);
    if(op==='trial'){
      const a=resetPeriods(p);
      if(a.keys[key])launch(dungeon(key,a.best[key]+1));
    }
    if(op==='sweep'){
      const amount=complete(p,key,p.activities.best[key],true);
      if(amount){commit();dungeons(`${trials[key].name} 소탕 · ${fmt(amount)}${trials[key].unit} 획득`)}
    }
  }
  function result(d){
    const amount=complete(p,d.kind,d.level);
    commit();
    dungeons(`${d.name} ${d.level}층 돌파 · ${fmt(amount)}${d.unit} 획득`);
  }
  return {jobs,result,command,dungeons};
}

export {activities,routes};

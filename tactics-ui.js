import {fullSet} from './gear-arts.js';
import {gearTag,gearStrip,wearName,setShelf} from './gear-plans-ui.js';
import {setPieces,sameGear,readGearPlans} from './gear-plans.js';
import {activeDeck,books,isSupport,acts} from './codex.js';
import {artForm} from './awakening.js';
import {discipline} from './discipline.js';
import {amount,pct,sourceIcon} from './training-ui.js';
import {sourceName} from './damage-source.js';
import {bountyOpen} from './bounty.js';
import {accessible,reportIndex,experiencePatch} from './chapter-unlocks.js';
import {showDungeon} from './guidance.js';
import {applyPlans,routes,presetFor,usable,battleReport,totals} from './tactics.js';

const seconds=n=>n.toFixed(1)+'초';
const safe=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const label=(key,report)=>sourceName(key,report,discipline(report.path,1))||'기타';
const phasesOf=r=>r.phases.map((s,i)=>r.relay?(i+1)+'전':s.boss?'보스':(i+1)+'무리');
const grade=(r)=>r.relay?r.kills+'명':r.route==='endless'?r.kills+'명':r.route==='hunt'?'사냥 중':r.won?'승리':'패배';
const icon='<i class="statBars" aria-hidden="true"></i>';
const duration=n=>n<60?seconds(n):Math.floor(n/60)+'분 '+Math.floor(n%60)+'초';

export function tacticsNav(p){
  const hunt=p.routes.hunt===undefined?'':' · 사냥 '+(presetFor(p,'hunt')+1);
  return `<div class="tacticsNav"><button data-strategy="setup"><i aria-hidden="true">⇄</i> 자동 편성${hunt}</button>
    <button data-strategy="reports">${icon} 전투 분석</button></div>`;
}
function pickEquipment(p,i,plan){
  const pinned=!!plan,wear=plan??p.wear;
  return `<div class="tacticScroll">
    <div class="planHeading"><button data-cancel-plan aria-label="편성 목록으로">‹</button>
      <b>편성 ${i+1} · 장비 선택</b></div>
    <div class="planHero">${gearStrip(wear)}<div>${gearTag(wear)}<small>${pinned?'고정 장비':'장비창 연동'}</small></div></div>
    <div class="bindOptions">
      <button data-bind-set="follow" aria-pressed="${!pinned}"><b>장비창 연동</b><small>장착할 때마다 변경</small></button>
      <button data-bind-set="worn" aria-pressed="${sameGear(plan,p.wear)}"><b>현재 장비 고정</b><small>${wearName(p.wear)} · 지금 착용한 4부위</small></button>
    </div>
    <h4>완성 세트 고정<span>4부위 보유</span></h4>
    ${setShelf(p,{current:pinned?fullSet(plan)?.id:null})}
    <p>고정한 장비는 다른 편성과 공유해요. 합성이나 무공 습득에 쓸 때도 마지막 한 개는 남겨요.</p>
    </div><div class="tacticFoot"><button data-cancel-plan>‹ 편성 목록</button></div>`;
}
function setup(p,draft,plans){
  const enabled=p.decks.map((_,i)=>usable(p,i));
  const presets=p.decks.map((_,i)=>{
    const profile={...p,preset:i};
    const cells=activeDeck(profile).map(id=>{
      if(id==null)return '<i></i>';
      const form=artForm(profile,id);
      return `<span class="${form}">${sourceIcon('art:'+id)}${form==='base'?'':'<small>'+(form==='focus'?'집중':'광역')+'</small>'}</span>`;
    }).join('');
    const fixed=plans[i],wear=fixed??p.wear;
    return `<div><b>편성 ${i+1}${enabled[i]?i===p.preset?'<em>기본</em>':'':'<em>비어 있음</em>'}</b>
      <div class="formationStrip">${cells}</div>
      <button data-plan="${i}" class="planEdit${fixed?' fixed':''}" aria-label="편성 ${i+1} 장비 변경 · ${wearName(wear)} ${fixed?'고정':'연동'}">
        ${gearTag(wear)}<small>${fixed?'고정':'연동'} ›</small></button></div>`;
  }).join('');
  const sections=[['전장',['hunt','gate','boss',...(accessible(p,'endless')?['endless']:[]),...(accessible(p,'stroll')?['journey']:[]),...(bountyOpen(p)?['bounty']:[])]],['던전',['gold','xp','chase','mine','archive'].filter(k=>showDungeon(p,k))],['대련',['career',...(accessible(p,'rivals')?['rival']:[]),...(accessible(p,'fortunes')?['hermit']:[])]]];
  const rows=sections.filter(([,keys])=>keys.length).map(([title,keys])=>`<h4>${title}</h4>`+keys.map(k=>{
    const buttons=[-1,0,1,2].map(i=>{
      const name=i===-1?k==='boss'?'소탕과 동일':'기본':i+1;
      return `<button data-route="${k}" data-choice="${i}" aria-label="${routes[k]} · ${i===-1?name:'편성 '+name}"
        aria-pressed="${(draft[k]??-1)===i}" ${i>=0&&!enabled[i]?'disabled':''}>${name}</button>`;
    }).join('');
    return `<div class="tacticRoute"><b>${routes[k]}</b>${buttons}</div>`;
  }).join('')).join('');
  return `<div class="tacticScroll">
    <div class="planHint">무공 편성<span>장비를 눌러 변경 ›</span></div>
    <div class="deckPreview">${presets}</div>
    <p>연동하면 장비창을 따라가요. 5·10관은 보스 등장 시 무공과 장비가 함께 바뀌어요.</p>
    ${rows}<p>기본은 무공 화면에서 선택한 편성이에요. 빈 편성은 건너뛰어요. 전직 시험에서는 시험 무기가 우선이에요.</p>
    </div><div class="tacticFoot"><button data-reset>모두 기본</button><button data-apply>적용하기</button></div>`;
}

const skills={bounty:'약점 공략',gold:'금종',xp:'받아치기',chase:'포박',mine:'낙석 격파',archive:'봉인 해제'};
const hints={
  bounty:'두목의 공격을 끊고 3.2초 동안 강한 무공을 집중하세요.',
  gold:'도적이 금고에 몰릴 때 종을 울리세요. 정중앙에 맞추면 금고를 수리해요.',
  xp:'받아치기 직후 상대가 약해져요. 강한 무공을 이때 몰아 쓰세요.',
  chase:'질주 중에 포박하고 움직임이 멈춘 동안 집중 공격하세요.',
  mine:'낙석을 깨면 모든 광맥에 피해를 줘요.',
  archive:'봉인 중에는 피해가 줄어요. 순서대로 해제한 뒤 공격하세요.'
};
function diagnosis(r,s){
  if(r.route==='endless')return '<b>'+s.kills.toLocaleString('ko-KR')+'명 처치 · 폭풍진 '+r.counters+'회</b><span>버틴 시간 '+duration(r.time)+' · '+safe(r.reason)+'</span>';
  if(r.route==='hunt'){
    const pace=s.time<10?'': ' · 분당 '+Math.floor(s.kills*60/s.time).toLocaleString('ko-KR')+'명';
    return '<b>이번 사냥 '+s.kills.toLocaleString('ko-KR')+'명 처치'+pace+'</b><span>편성이나 각성, 전장이 바뀌면 새로 측정해요.</span>';
  }
  const phase=r.phases.at(-1);
  const status=r.relay?r.kills+'명 격파 · 완벽 '+r.counters+'명':r.left>0?'상대 체력 '+r.left+'% 남음':r.route==='mine'?'광맥 '+s.kills+' / '+r.total+'개':
    r.route==='bounty'?'토벌 완료':r.route==='gate'||r.route==='journey'||r.total>1?'처치 '+s.kills+' / '+r.total+'명':'대련 종료';
  const record=[r.won?'승리':safe(r.reason),status,skills[r.route]?skills[r.route]+' '+r.counters+'회':''].filter(Boolean).join(' · ');
  let tip='';
  if(r.relay&&r.reason==='중단')return '<b>'+record+'</b>';
  if(!r.won){
    if(r.reason==='체력 소진'){
      const worst=r.phases.reduce((a,b)=>a.taken>=b.taken?a:b);
      const where=r.relay?acts[r.phases.indexOf(worst)].boss+'에게 ':r.phases.length===1?'':worst.boss?'보스전에서 ':phasesOf(r)[r.phases.indexOf(worst)]+'에서 ';
      tip=where+'피해를 '+worst.taken.toLocaleString('ko-KR')+' 받았어요. '+(hints[r.route]||'피해 감소나 체력 수련을 보강해 보세요.');
    }
    else if(hints[r.route])tip=hints[r.route];
    else if(phase.boss&&r.route==='gate'&&phase.time<r.time/3)
      tip='보스전에 '+seconds(phase.time)+'밖에 쓰지 못했어요. 앞 무리에 광역 무공을 더 배치해 보세요.';
    else if(phase.boss)tip='상대가 한 명일 때 강한 집중형 무공으로 바꿔 보세요.';
    else tip=r.phases.length+'번째 무리에서 멈췄어요. 여러 적을 함께 맞히는 무공을 늘려 보세요.';
  }
  return '<b>'+record+'</b>'+(tip?'<span>'+tip+'</span>':'');
}
function compare(r,prior){
  if(!prior)return '';
  if(r.relay&&(!r.won||!prior.won))return '직전 대비 격파 수 '+prior.kills+' → '+r.kills+'명';
  if(r.won&&prior.won){
    const delta=prior.time-r.time;
    return Math.abs(delta)<.05?'직전 승리와 같은 시간':('직전 승리보다 '+seconds(Math.abs(delta))+(delta>0?' 단축':' 더 걸림'));
  }
  if(r.won)return '직전 패배 후 이번 도전에서 승리했어요.';
  if(prior.won)return '직전 도전에서는 '+seconds(prior.time)+' 만에 이겼어요.';
  if(prior.left!=null&&r.left!=null)return '상대 남은 체력 '+prior.left+'% → '+r.left+'%';
  return '직전 대비 '+(r.route==='mine'?'채굴 ':'처치 ')+prior.kills+' → '+r.kills;
}
function breakdown(r,index,prior){
  const list=index<0?r.phases:[r.phases[index]],s=totals(list);
  const used=[...new Set(list.map(a=>a.preset+1))].join(' → ');
  const outfits=list.filter((s,i)=>s.wear&&!sameGear(s.wear,list[i-1]?.wear));
  const gear=outfits.map(s=>gearTag(s.wear)).join(' → ');
  const diff=compare(r,prior);
  const arts=new Set(list.flatMap(a=>a.arts));
  const rows=s.rows.map(({key,damage,hits,crits})=>{
    const share=damage/s.damage*100;
    if(key.startsWith('art:'))arts.delete(+key.split(':')[1]);
    if(key.startsWith('pair:'))arts.delete(+key.split(':')[1]);
    const forms=new Set(list.map(a=>a.forms?.[key.split(':')[1]]));
    const form=forms.size===1&&key.startsWith('art:')?[...forms][0]:null;
    const variant=form==='focus'?' · 집중':form==='sweep'?' · 광역':'';
    const type=r.enhanced?.includes(key)?'강호행 강화':{set:'세트',journey:'기연',evolution:'비급 진화',signature:'절기',career:'전직',moon:'기연',pair:'조합'}[key.split(':')[0]];
    return `<div class="damageEntry">${sourceIcon(key)}
      <div><div><b>${safe(label(key,r))}${variant}</b><strong>${amount(damage)}</strong></div>
        <div class="damageTrack"><i style="width:${share}%"></i></div>
        <small>${type?type+' · ':''}${hits.toLocaleString('ko-KR')}회 적중 · 치명타 ${crits}회</small></div>
      <em>${pct(share)}</em></div>`;
  }).join('');
  const empty=[...arts].filter(id=>!isSupport(id)).map(id=>books[id].name);
  return `<div class="fightHead">
      <div><b>${index===-1?'전체 전투':r.relay?acts[index].boss+(list[0].perfect?' · 완벽':''):phasesOf(r)[index]}</b><span>편성 ${used}</span><strong>${duration(s.time)}</strong></div>
      ${gear?'<div class="fightWear">'+gear+(outfits.length===1?gearStrip(outfits[0].wear):'')+'</div>':''}
      <section><div>가한 피해<b>${amount(s.damage)}</b></div>
        <div>초당 피해<b>${amount(s.time?s.damage/s.time:0)}</b></div>
        <div>받은 피해<b>${s.taken.toLocaleString('ko-KR')}</b></div></section>
    </div>
    ${index<0?'<div class="fightTip">'+diagnosis(r,s)+(diff?'<span class="comparison">'+diff+'</span>':'')+'</div>':''}
    <h4>피해 기여도 <span>${s.hits.toLocaleString('ko-KR')}회 적중 · 치명타 ${pct(s.hits?100*s.crits/s.hits:0)}</span></h4>
    <div class="damageList">${rows||'<p>적중한 공격이 없어요.</p>'}</div>
    ${empty.length?'<p>직접 피해 없음 · '+empty.join(', ')+'</p>':''}
    <p>적의 남은 체력을 넘긴 피해는 제외해요. 조합한 두 무공의 피해는 조합기 하나로 집계해요.</p>`;
}

function history(records,pos,phase){
  const options=records.map((r,i)=>`<option value="${i}" ${pos===i?'selected':''}>${r.route==='hunt'?'현재':i===0?'최근':i+'전'} · ${safe(r.title)} · ${grade(r)}${r.revived?'(부활)':''} · ${duration(r.time)}</option>`).join('');
  if(!records.length)return '<p>전투를 마치면 여기에 기록이 남아요.</p>';
  const r=records[pos];
  const prior=records.slice(pos+1).find(q=>q.title===r.title&&q.round===r.round&&q.route===r.route);
  const parts=r.route==='gate'||r.phases.length>1?`<div class="phaseNav${r.relay?' relayNav':''}"><button data-phase="-1" aria-pressed="${phase===-1}">전체<br>${seconds(r.time)}</button>`+
    phasesOf(r).map((name,i)=>`<button data-phase="${i}" aria-pressed="${phase===i}">${name}<br>${seconds(r.phases[i].time)}</button>`).join('')+'</div>':'';
  return `<select aria-label="전투 기록 선택">${options}</select>${parts}
    <div class="tacticScroll">${breakdown(r,phase,prior)}<p>이 기기에 최근 8전까지 저장해요.</p></div>`;
}

export function tacticsMenu({view,p,battle,save,refresh,sound,onPlans}){
  let layer,records,pos,phase,draft,plans,editing,dimmed,opener,lesson;
  function dismiss(){
    layer.remove();layer=null;
    for(const node of dimmed)node.inert=false;
    if(opener?.isConnected)opener.focus({preventScroll:true});
    records=dimmed=opener=null;
  }
  function render(options){
    const tab=options?'setup':'reports';
    for(const b of layer.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',b.dataset.tab===tab);
    editing=null;
    const hint=lesson!==tab?'':options?'전투 종류 옆의 편성 번호를 고르고 적용하세요.':
      p.activities.experienced?.reports?'분석 완료 · 닫고 전장에서 보상을 받으세요.':'전체 옆의 한 무리를 눌러 피해 기여도를 확인하세요.';
    layer.querySelector('.tacticPage').innerHTML=(hint?'<div class="tacticTip">'+hint+'</div>':'')+
      (options?setup(p,draft,plans):history(records,pos,phase));
  }
  function open(button,key){
    if(layer)return;
    const g=battle();
    if(!g)return;
    lesson=key;opener=button;draft={...p.routes};plans=readGearPlans(p,p.presetGear);
    phase=-1;pos=key==='reports'?Math.max(0,reportIndex(p)):0;
    records=p.battleLog.slice();
    if(g.phase&&!g.lane)records.push(battleReport(g));
    dimmed=[...view.children].filter(node=>!node.inert);
    for(const n of dimmed)n.inert=true;
    layer=document.createElement('div');
    layer.className='itemVeil strategy';layer.role='dialog';
    layer.setAttribute('aria-modal','true');layer.setAttribute('aria-label','무공·장비 편성과 실전 분석');
    layer.innerHTML=`<div class="popupBody">
      <div class="tacticTop"><button data-tab="setup">자동 편성</button>
      <button data-tab="reports">전투 분석</button><button data-close aria-label="닫기">×</button></div>
      <div class="tacticPage"></div></div>`;
    view.append(layer);
    layer.onchange=e=>{
      if(!e.target.matches('select'))return;
      pos=+e.target.value;phase=-1;render(false);
      layer.querySelector('select').focus({preventScroll:true});
    };
    layer.onclick=e=>{
      const b=e.target.closest('button');
      if(!b&&e.target!==layer)return;
      sound('ui');
      if(!b||b.hasAttribute('data-close'))return dismiss();
      if(b.dataset.tab)return render(b.dataset.tab==='setup');
      if(b.dataset.plan!=null){
        editing=+b.dataset.plan;
        layer.querySelector('.tacticPage').innerHTML=pickEquipment(p,editing,plans[editing]);
        layer.querySelector('[data-cancel-plan]').focus({preventScroll:true});return;
      }
      if(editing!=null&&(b.hasAttribute('data-cancel-plan')||b.dataset.bindSet!=null)){
        const i=editing,key=b.dataset.bindSet;
        if(key!=null)plans[i]=key==='follow'?null:key==='worn'?p.wear.slice():setPieces(+key);
        render(true);
        layer.querySelector('[data-plan="'+i+'"]').focus({preventScroll:true});
        return;
      }
      if(b.dataset.phase){
        phase=+b.dataset.phase;
        const r=records[pos];
        if(phase>=0&&r.route==='gate'&&r.phases.length>1&&!p.activities.experienced?.reports){
          const activities=experiencePatch(p,'reports');
          if(save({...p,activities})){p.activities=activities;refresh()}
        }
        render(false);
        layer.querySelector('[data-phase="'+phase+'"]').focus({preventScroll:true});
        return;
      }
      if(b.dataset.route){
        const {route,choice}=b.dataset;
        if(choice==='-1')delete draft[route];else draft[route]=+choice;
        for(const opt of b.parentElement.querySelectorAll('button'))opt.setAttribute('aria-pressed',opt===b);
      }else if(b.hasAttribute('data-reset')){
        draft={};plans=[null,null,null];render(true);
      }else if(b.hasAttribute('data-apply')){
        if(lesson==='setup'&&!Object.values(draft).some(i=>usable(p,i))){
          layer.querySelector('.tacticTip').textContent='기본 대신 숫자 1, 2, 3 중 하나를 선택하세요.';
          layer.querySelector('[data-route][data-choice="0"]:not(:disabled)')?.focus();
          return;
        }
        if(!applyPlans(p,draft,plans,save)){
          b.textContent='저장 실패 · 재시도';return;
        }
        dismiss();
        onPlans?.();
        // On a defeat screen a revival still belongs to the original fight.
        if(!g.lane)refresh();
        sound('equip');
      }
    };
    render((key??button.dataset.strategy)==='setup');
    layer.querySelector('[data-tab][aria-pressed=true]').focus({preventScroll:true});
  }
  view.addEventListener('click',e=>{
    const b=e.target.closest('[data-strategy]');
    if(b&&!layer){sound('ui');open(b)}
  });
  function attach(){
    const r=p.battleLog[0];
    if(!r||view.querySelector('#overlay').hidden||view.querySelector('#content .foot.otherGate'))return;
    const first=totals(r.phases).rows[0];
    const best=first?safe(label(first.key,r))+' · '+amount(first.damage):'피해 기여도';
    const button=`<button class="reviewFight" data-strategy="reports">${icon} 전투 분석 <span>${best}</span> ›</button>`;
    const exam=view.querySelector('[data-detail="examEnd"] .examVerdict');
    const loss=view.querySelector('#content .lossReport');
    if(exam)exam.insertAdjacentHTML('afterend',button);
    else if(loss)loss.insertAdjacentHTML('beforeend',button);
    else view.querySelector('#content .foot')?.insertAdjacentHTML('beforebegin',button);
  }
  return {get visible(){return !!layer},dismiss,attach,openLesson:key=>open(null,key)};
}

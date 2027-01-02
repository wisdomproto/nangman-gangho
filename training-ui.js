import {evolutionByKey} from './journey-scrolls.js';
import {artRole} from './masters.js';
import {scrolls} from './journey.js';
import {formBadge,formPicker} from './awakening-ui.js';
import {forms,formLabels,chooseForm,artForm,paths} from './awakening.js';
import {crest,fullSet,setOwned} from './gear-arts.js';
import {gearTag,wearName,setShelf} from './gear-plans-ui.js';
import {formLesson,compareForms,compareSets,trainingWear,duration,hz,targets,modes,planMatches,trainingMatch,targetHealth,sourceName} from './training.js';
import {activeDeck,canAwaken,artGrade,books,deck,studyOrder} from './codex.js';
import {put,tier} from './progress.js';
import {activePairs,pairs,changePair,unlocked,maintainPairs} from './links.js';
import {discipline} from './discipline.js';
import {damageScale} from './damage-art.js';
import {paint,prepareSpirits} from './render.js';
import {loadRival} from './rival-art.js';
import {equipHD} from './hd-effects.js';

import {partners} from './companions.js';

// A temporary challenger in the hall's cloned profile. Neither the active
// deck nor any saved preset is edited. Keep existing linked pairs intact.
export function prepareBossTest(profile,base){
  const original=withPreset(profile,base),slots=activeDeck(original);
  const paired=new Set(activePairs(original).flatMap(q=>[q.id,q.partner]));
  const free=slots.map((id,i)=>i).filter(i=>!paired.has(slots[i]));
  const pick=profile.owned.findIndex((n,id)=>n&&artRole(id)==='두목'&&!slots.includes(id));
  let swap=free.find(i=>slots[i]==null||artRole(slots[i])==='소탕')??free.find(i=>artRole(slots[i])!=='두목');
  if(pick<0||swap==null)return -1;
  const i=(base+1)%profile.decks.length;
  profile.decks[i]=profile.decks[base].slice();
  profile.linkedArts[i]=profile.linkedArts[base].slice();
  profile.artForms[i]={...profile.artForms[base]};
  profile.presetGear[i]=profile.presetGear[base]?.slice()??null;
  profile.decks[i][swap]=pick;
  return i;
}
const modesKo={boss:'보스전',pack:'다수전'};
const art=id=>id==null?'<i class="testEmpty">+</i>':
  `<i class="glyph g${books[id].icon} grade${artGrade(id)}" title="${books[id].name}"></i>`;
const imgMap={counter:8,tempest:17,ascend:30,career:14,moon:17,signature:3};
const button=(op,text,cls='',attrs='')=>`<button data-hall="${op}" class="${cls}" ${attrs}>${text}</button>`;
export const pct=n=>n>0&&n<.1?'0.1% 미만':Number(n.toFixed(1))+'%';
const exact=n=>Math.round(n*damageScale).toLocaleString('ko-KR');
const units=['','만','억','조','경','해'];
export function amount(n){
  let v=n*damageScale,i=0;
  while(v>=10000&&i<units.length-1){v/=10000;i++}
  return i?Number(v.toFixed(v>=100?0:v>=10?1:2))+units[i]:Math.round(v).toLocaleString('ko-KR');
}
const trophy='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5H2v2q0 5 6 5M18 5h4v2q0 5-6 5M12 13v6m-4 1h8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path fill="currentColor" d="M5 2h14v5q0 7-7 9-7-2-7-9Z"/></svg>';
export function sourceIcon(key){
  const [kind,id]=key.split(':');
  if(kind==='friend'||kind==='duet')return `<i class="glyph g${partners[id].icon}"></i>`;
  if(kind==='set')return crest(+id);
  if(kind==='evolution'){
    const {a,b}=evolutionByKey[id];
    return `<i class="hallLinked">${art(scrolls[a].id??scrolls[a].icon)}${art(scrolls[b].id??scrolls[b].icon)}</i>`;
  }
  if(kind==='journey')return art(scrolls[id].icon);
  if(kind==='art')return art(+id);
  if(kind==='pair'){
    const q=pairs.find(item=>item.id===Number(id));
    return `<i class="hallLinked">${art(q.id)}${art(q.partner)}</i>`;
  }
  if(kind==='basic')return '<i class="glyph hallStrike"></i>';
  return `<i class="glyph g${imgMap[key]}"></i>`;
}
const withPreset=(p,i)=>({...p,preset:i});
const filled=(p,i)=>activeDeck(withPreset(p,i)).some(id=>id!==null);
const difference=(p,ref,i)=>p.decks[i].join()!==ref.decks[i].join()||p.linkedArts[i].join()!==ref.linkedArts[i].join()||
  Object.keys(paths).some(id=>artForm(withPreset(p,i),id)!==artForm(withPreset(ref,i),id));
const labels={friend:'동료',duet:'합격기',set:'세트',basic:'',career:'전직',signature:'절기',moon:'기연',pair:'조합'};

export function trainingHall({p,show,content,sound,finishLesson=()=>{},field=()=>p,silence,back,say}){
  let host,profile,results,worker,revision=0,mode,selected,sortBy,match,rate,paused,carry,untilUpdate,frame;
  let draft,slot,baseline,returnToSet,details='';
  const column=i=>profile.gearStudy?(i?wearName(trainingWear(profile,i)):'기준'):
    profile.study?['각성 전','집중','광역'][i]:'편성 '+(i+1);
  const player=i=>withPreset(profile,i);
  const tabs=()=>`<div class="hallModes">${modes.map(k=>button(k,modesKo[k],'',`aria-pressed="${k===mode}"`)).join('')}</div>`;
  const presets=(op,edit=false)=>`<div class="hallPresets">${profile.decks.map((_,i)=>button(op+'-'+i,column(i),'tone'+i,
      `aria-pressed="${i===selected}" ${!edit&&!filled(profile,i)?'disabled':''}`)).join('')}</div>`;
  const foot=(...items)=>`<div class="foot">${items.join('')}</div>`;
  const compareBtn=()=>button('compare','‹ 비교표','go secondary');
  const helpBtn=()=>button('help','?','hallHelp','aria-label="측정 기준"');
  let bossVariant=-1;
  function open(setId,returnTo,lesson=false){
    profile=lesson==='forms'?formLesson(p):structuredClone(p);
    selected=filled(profile,p.preset)?p.preset:Math.max(0,profile.decks.findIndex((_,i)=>filled(profile,i)));
    mode=lesson===true?'pack':'boss';sortBy=null;details='';returnToSet=returnTo;
    bossVariant=-1;
    if(lesson===true)bossVariant=prepareBossTest(profile,selected);
    if(lesson==='forms')selected=1;
    show('sparring','무공 수련장','<div class="trainingHall"></div>');
    host=content.querySelector('.trainingHall');
    host.onchange=e=>{
      if(e.target.matches('.studySelect'))study(e.target.value);
      if(e.target.matches('.gearSource'))testSets(+e.target.value,profile.gearStudy.ids);
    };
    host.onclick=e=>{
      const key=e.target.closest('[data-hall]')?.dataset.hall;
      if(key){sound('ui');command(key)}
    };
    if(setId!=null&&filled(profile,selected))testSets(selected,[setId]);
    else measure();
  }
  function stopWatch(){
    if(!match)return;
    match=null;silence();equipHD(activeDeck(field()),field().transcended,activePairs(field()));
  }
  function stop(){
    revision++;
    worker?.terminate();worker=null;
    stopWatch();
    if(host)host.onclick=host.onchange=null;
    host=profile=results=draft=frame=baseline=returnToSet=null;
  }
  function measure(){
    stopWatch();
    const token=++revision,jobs=planMatches(profile);
    results={boss:[],pack:[]};draft=null;details='';
    if(!jobs.length){compare();return}
    let complete=0;
    host.innerHTML=`<div class="hallBusy"><div>${activeDeck(player(selected)).map(art).join('')}</div>
      <b>${profile.gearStudy?'세트별':'편성별'} 피해 측정 중</b><progress value="0" max="${jobs.length}"></progress>
      <small>보스전 · 다수전 각 ${duration}초</small></div>`;
    function accept({presets,report}){
      if(token!==revision)return;
      for(const i of presets)results[report.mode][i]={...report,preset:i};
      host.querySelector('progress').value=++complete;
      if(complete===jobs.length){
        worker?.terminate();worker=null;compare();
      }
    }
    // WebViews without module workers still advance in small, cancellable batches.
    function fallback(){
      if(token!==revision)return;
      worker?.terminate();worker=null;
      let local;
      function step(){
        if(token!==revision||complete>=jobs.length)return;
        const job=jobs[complete];
        local??=trainingMatch(profile,job.presets[0],job.mode);
        const start=performance.now();
        do local.step(48);while(!local.finished&&performance.now()-start<7);
        if(local.finished){accept({presets:job.presets,report:local.report});local=null}
        if(complete<jobs.length)requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    try{
      worker=new Worker(new URL('./training-worker.js',import.meta.url),{type:'module'});
      globalThis.ganghoErrors?.watchWorker(worker,'training-worker.js');
      worker.onmessage=e=>accept(e.data);
      worker.onerror=e=>{e.preventDefault();fallback()};
      worker.postMessage({profile,jobs});
    }catch{fallback()}
  }

  function testSets(preset,ids=[],wounded=profile.gearStudy?.wounded??false){
    const origin=baseline?.profile??profile;
    if(!filled(origin,preset))preset=origin.decks.findIndex((_,i)=>filled(origin,i));
    if(preset<0)return;
    const next=compareSets(origin,preset,ids,wounded);
    if(!next)return;
    baseline??={profile,selected,results};
    profile=next;
    selected=ids[0]===fullSet(next.wear)?.id?0:1;
    sortBy=null;
    measure();
  }
  function setHeader(){
    const {preset}=profile.gearStudy;
    const source=baseline.profile;
    const options=source.decks.map((_,i)=>`<option value="${i}" ${i===preset?'selected':''} ${filled(source,i)?'':'disabled'}>편성 ${i+1}</option>`).join('');
    return `<div class="gearSourceRow">
      <select class="gearSource" aria-label="세트 비교 기준 무공 편성">${options}</select>
      <div><b>세트 비교</b><small>같은 무공 · 4부위 가상 장착</small></div>
      ${helpBtn()}</div>`;
  }
  function pickSet(i){
    const {ids}=profile.gearStudy;
    const exclude=[fullSet(profile.wear)?.id,ids[2-i]];
    host.innerHTML=`<div class="hallLine"><strong>비교할 세트 선택</strong>${gearTag(trainingWear(profile,i))}</div>
      <p class="hallTip">보유하지 않은 세트도 시험할 수 있어요. 재료는 쓰지 않아요.</p>
      <div class="hallScroll">${setShelf(profile,{current:ids[i-1],trial:true,exclude})}</div>
      ${foot(compareBtn())}`;
    host.querySelector('.planTile[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  }
  const returnBtn=()=>profile.study?.lesson?button('back','‹ 전장으로','go secondary'):button('normal',returnToSet?'‹ 장비로':'‹ 편성 비교','go secondary');
  function studies(){
    const source=baseline?.profile??profile;
    return source.decks.flatMap((_,i)=>activeDeck(withPreset(source,i))
      .filter(id=>paths[id]&&source.owned[id]&&canAwaken(source,id)).map(id=>({id,preset:i,key:i+':'+id})));
  }
  function study(key){
    const options=studies();
    const which=key?options.find(o=>o.key===key):options.find(o=>o.preset===selected)??options[0];
    if(!which)return;
    baseline??={profile,selected,results};
    profile=compareForms(baseline.profile,which.preset,which.id);
    selected=mode==='boss'?1:2;sortBy=null;measure();
  }
  function studyTitle(){
    const {id,preset,level,preview,lesson}=profile.study;
    if(lesson)return '<div class="studyHead">'+art(id)+'<b>'+books[id].name+' Lv.'+level+' · 각성 체험</b></div>';
    const options=studies().map(o=>`<option value="${o.key}" ${o.id===id&&o.preset===preset?'selected':''}>편성 ${o.preset+1} · ${books[o.id].name}</option>`);
    return `<div class="studyHead">${art(id)}<select class="studySelect" aria-label="각성 비교 대상">${options.join('')}</select>
      <span>Lv.${level} ${preview?'가정':'기준'} · 자동 사용</span></div>`;
  }
  function summary(){
    const decks=profile.decks.map((_,i)=>{
      if(profile.gearStudy){
        const wear=trainingWear(profile,i),set=fullSet(wear);
        const owned=i&&setOwned(profile,set.id)===4;
        return button((i?'pick-':'preview-')+i,
          `<b>${i?'비교 '+i+' ›':'기준'}</b>${gearTag(wear)}<small>${i?(owned?'보유':'체험'):'편성 '+(profile.gearStudy.preset+1)}</small>`,
          'hallTeam setTeam tone'+i,`aria-label="${i?'비교 '+i+' 세트 변경':'기준 전투 보기'} · ${wearName(wear)}"`);
      }
      if(profile.study){
        const path=paths[profile.study.id][forms[i]];
        return button('preview-'+i,`<b>${column(i)}</b><small>${path?.[0]??'보너스 없음'}</small>`,
          'hallTeam tone'+i,`aria-label="${column(i)} 전투 보기"`);
      }
      if(i===bossVariant){
        const icons=activeDeck(player(i)).map(art).join('');
        return button('preview-'+i,'<b>편성 '+(i+1)+'<em>두목용</em></b><span>'+icons+'</span>'+gearTag(trainingWear(profile,i)),'hallTeam tone'+i);
      }
      const attrs=`aria-label="편성 ${i+1} 시험 편성 열기"`;
      const edited=difference(profile,p,i);
      const icons=activeDeck(player(i)).map(art).join('');
      return button('edit-'+i,`<b>편성 ${i+1}${edited?'<em>시험</em>':p.preset===i?'<em>현재</em>':''}</b>
        <span>${icons}</span>${gearTag(trainingWear(profile,i))}`,'hallTeam tone'+i,attrs);
    }).join('');
    const rows=modes.map(k=>{
      const reports=results[k],best=Math.max(0,...reports.filter(Boolean).map(r=>r.total));
      const cells=profile.decks.map((_,i)=>{
        const r=reports[i];
        if(!r)return '<span class="hallMissing">빈 편성</span>';
        const win=r.total===best&&best>0&&reports.filter(x=>x?.total===best).length===1&&reports.filter(Boolean).length>1;
        let delta='';
        if(profile.gearStudy&&reports[0].total>0){
          const n=100*(r.total/reports[0].total-1);
          delta=`<em class="hallChange ${n<0?'loss':''}">${i?(n===0?'동일':(n>0?'▲ ':'▼ ')+pct(Math.abs(n))):'기준 대비'}</em>`;
        }
        return `<span class="tone${i}${win?' hallBest':''}" title="${exact(r.total)}">
          <b>${win?trophy:''}${amount(r.total)}</b>
          <small>${k==='boss'?'초당 '+amount(r.total/duration):r.kills.toLocaleString('ko-KR')+'명 처치'}</small>${delta}</span>`;
      }).join('');
      return button(k,`<strong>${modesKo[k]}<small>${k==='boss'&&profile.gearStudy?.wounded?'체력 30%':'총피해'}</small></strong>${cells}`,'hallTotals',`aria-pressed="${k===mode}"`);
    }).join('');
    return `<div class="hallScore"><div class="hallDecks"><div><b>${duration}초</b>자동 전투</div>${decks}</div>${rows}</div>`;
  }
  function contribution(){
    const reports=results[mode],keys=new Set(reports.flatMap(r=>Object.keys(r.rows)));
    const score=key=>sortBy===null?reports.reduce((s,r)=>s+(r.rows[key]?.damage??0),0):reports[sortBy]?.rows[key]?.damage??0;
    const study=profile.study?.id;
    const pair=activePairs(profile).find(q=>q.id===study||q.partner===study);
    const pinned=pair?'pair:'+pair.id:profile.study&&'art:'+study;
    const first=key=>profile.gearStudy?key.startsWith('set:'):key===pinned;
    const sorted=[...keys].sort((a,b)=>Number(first(b))-Number(first(a))||score(b)-score(a));
    const style=discipline(profile.path,1);
    const rows=sorted.map(key=>{
      const tag=key.split(':')[0],label=sourceName(key,profile,style);
      const code=tag==='art'?Number(key.split(':')[1]):null;
      const extra=labels[tag]||(code!==null&&profile.autoArts[code]===false?'자동 끔':'');
      const cells=profile.decks.map((_,i)=>{
        const r=reports[i],item=r?.rows[key];
        if(!item)return '<span class="hallDash">—</span>';
        const share=r.total?100*item.damage/r.total:0;
        const form=code!==null&&!profile.study?artForm(player(i),code):'base';
        const tag=form==='base'?'':`<em class="hallForm ${form}">${formLabels[forms.indexOf(form)]}</em>`;
        let delta='';
        if(key===pinned){
          const before=reports[0].rows[key].damage;
          const change=before?100*(item.damage/before-1):0;
          const amountText=!before?'—':(change>0?'▲ ':change<0?'▼ ':'')+pct(Math.abs(change));
          delta=`<em class="hallChange ${change<0?'loss':''}">${i?amountText:'각성 전 대비'}</em>`;
        }
        return `<span class="hallValue tone${i}">${tag}<b>${amount(item.damage)}</b>
          <i><i style="width:${share}%"></i></i><small>${pct(share)}</small>${delta}</span>`;
      }).join('');
      const expanded=details===key;
      const detail=expanded?`<span class="hallDetail">${profile.decks.map((_,i)=>{
        const item=reports[i]?.rows[key];
        return item?`<span>${column(i)} · ${item.hits}타 <b>${exact(item.damage)}</b></span>`:'';
      }).join('')}</span>`:'';
      return button('row-'+key,`<span class="hallSource">${sourceIcon(key)}<span>${extra?'<small>'+extra+'</small>':''}${label}</span></span>
        ${cells}${detail}`,'hallRow'+(key===pinned?' hallPinned':''),`aria-expanded="${expanded}"`);
    }).join('');
    return rows||'<div class="hallBlank">편성된 무공이 없어요.<br>시험 편성에서 무공을 골라 보세요.</div>';
  }
  function comparisonTip(){
    if(profile.study?.lesson)return p.activities.experienced?.forms?'비교 완료 · 전장으로 돌아가 보상을 받으세요.':'다수전을 눌러 집중과 광역의 피해량을 비교하세요.';
    const [first,second]=results[mode].filter(Boolean).sort((a,b)=>b.total-a.total);
    if(!first)return '무공을 한 개 이상 넣으면 측정할 수 있어요.';
    if(!second)return '위쪽 빈 편성을 눌러 비교할 무공을 골라 보세요.';
    if(first.total===second.total){
      return planMatches(profile).length===modes.length?'편성이 같아요. 시험 편성에서 무공을 바꿔 보세요.':'총피해 공동 1위예요.';
    }
    const gap=second.total?(' · '+column(second.preset)+'보다 '+pct(100*(first.total/second.total-1))+' 높아요'):'';
    return `<b>${modesKo[mode]} 1위 · ${column(first.preset)}</b>${gap}`;
  }
  function compare(){
    stopWatch();draft=null;
    const names=profile.decks.map((_,i)=>button('sort-'+i,column(i)+(sortBy===i?' ▾':''),'tone'+i,
        `aria-label="${column(i)} 피해순 정렬" aria-pressed="${sortBy===i}" ${results[mode][i]?'':'disabled'}`)).join('');
    const comparing=!!profile.study||!!profile.gearStudy;
    const wounded=profile.gearStudy?.wounded;
    const extra=profile.gearStudy&&mode==='boss'?button('wounded','보스 체력 '+(wounded?'30%':'100%')+' ⇄','hallMinor hpOption',`aria-pressed="${wounded}"`):
      comparing?'':button('sets','세트 비교','hallMinor hallSets',results[mode].some(Boolean)?'':'disabled')+
      (studies().length?button('study','각성 비교','hallMinor hallPath'):'');
    host.innerHTML=`${profile.gearStudy?setHeader():profile.study?studyTitle():''}${summary()}
      <div class="hallLine hallTools"><strong>기여도</strong>${profile.gearStudy?'':helpBtn()}${extra}${tabs()}</div>
      <div class="hallColumns">${button('sort-all','무공'+(sortBy===null?' ▾':''),'',`aria-pressed="${sortBy===null}"`)}${names}</div>
      <div class="hallScroll">${contribution()}</div>
      <div class="hallTip">${comparisonTip()}</div>
      ${foot(comparing?returnBtn():button('back',returnToSet?'‹ 장비로':'‹ 무공','go secondary')+button('edit-'+selected,'시험 편성','go'),
        button('watch','▶ 전투 보기','go green',results[mode].some(Boolean)?'':'disabled'))}`;
  }

  function help(){
    host.innerHTML=`<div class="hallRules hallScroll">
      <h3>측정 기준</h3>
      ${profile.gearStudy?'<b>세트 비교</b><p>기준은 선택한 무공 편성의 장비예요. 비교 칸을 눌러 세트를 바꿔 보세요. 강화 단계와 전직 보너스는 무기 계열에 맞춰 계산해요. 보스 체력을 30%로 바꾸면 흑월 등 체력이 낮은 적에게 강한 효과도 확인할 수 있어요. 체험한 장비는 가방에 들어오지 않아요.</p>':profile.study?`<b>각성 전과 두 공격 방식</b><p>선택한 편성에서 ${books[profile.study.id].name}만 Lv.${profile.study.level}로 맞춰 자동 사용해요. 각성 전은 추가 단계 없이, 집중과 광역은 각성 보너스 1단계를 포함해요. 첫 줄의 막대는 기여도, 화살표는 각성 전과 비교한 이 무공의 피해 변화예요.</p>
      ${Object.values(paths[profile.study.id]).map(([name,text])=>'<b>'+name+'</b><p>'+text+'</p>').join('')}`:
      '<b>편성을 비교하는 법</b><p>위쪽 무공 아이콘을 누르면 시험 편성을 바꿀 수 있어요. 편성 번호를 누르면 피해순으로 정렬되고, 무공을 누르면 타격 수와 정확한 피해가 보여요.</p>'}
      <b>${duration}초 자동 전투</b><p>편성별 장비와 현재 동료, 전직, 절기, 기연을 적용해요. 치명타 판정에 쓰는 난수 순서는 편성마다 같아요. 자동 사용을 꺼 둔 무공은 시전하지 않아요.</p>
      <b>보스전 · 한 명에게 집중</b><p>쓰러지지 않는 보스를 상대해요. 총피해를 ${duration}으로 나누면 초당 피해예요.</p>
      <b>다수전 · ${targets}명 유지</b><p>현재 관문 일반 적 기준으로 한 명당 체력은 ${amount(targetHealth(profile))}이에요. 적이 쓰러지면 새 적이 합류해요. 남은 체력보다 큰 피해는 남은 만큼만 세요.</p>
      <b>무공별 기여도</b><p>각 무공의 피해를 그 편성의 총피해로 나눈 값이에요. 화상은 불을 붙인 무공에 포함해요. 조합 중에는 첫 타격부터 추가 피해까지 조합기 하나로 집계해요. 절기와 전직의 추가 피해는 따로 세요.</p>
      <b>0과 — 의 차이</b><p>0은 직접 준 피해가 없다는 뜻이에요. 방어와 회복은 피해에 더하지 않아요. — 는 해당 항목이 없다는 뜻이에요.</p>
      <b>수련장 규칙</b><p>상대는 공격하지 않아요. 전투와 같은 단위로 표시하되 숫자 연출용 끝자리는 빼요. 경험치와 재화, 지령, 사냥 실적에는 영향이 없어요.</p>
      </div>${foot(compareBtn())}`;
  }

  function edit(i){
    const scroll=draft&&i===selected?host.querySelector('.hallScroll').scrollTop:0;
    draft??=structuredClone(profile);
    selected=i;draft.preset=i;
    const current=activeDeck(draft),joins=activePairs(draft);
    const available=pairs.filter(q=>current.includes(q.id)&&current.includes(q.partner)&&unlocked(draft,q));
    const slots=current.map((id,j)=>button('slot-'+j,art(id)+formBadge(draft,id)+`<small>${id===null?'빈칸':books[id].name}</small>`,
      'testSkill'+(joins.some(q=>q.id===id||q.partner===id)?' bonded':''),`aria-pressed="${slot===j}"`)).join('');
    const choices=studyOrder.filter(id=>draft.owned[id]).map(id=>button('put-'+id,art(id)+`<small>${books[id].name}</small>
      <em>${current.includes(id)?(current.indexOf(id)+1)+'번':draft.autoArts[id]?'Lv.'+tier(draft,id):'자동 끔'}</em>`,
      'testSkill',`aria-pressed="${id===current[slot]}"`)).join('');
    const pairsUI=available.map(q=>{
      const on=joins.includes(q);
      return button('join-'+pairs.indexOf(q),q.name+(on?' 해제':' 조합'),'testPair',`aria-pressed="${on}"`);
    }).join('');
    host.innerHTML=`<div class="hallLine"><strong>시험 편성</strong>${presets('edit',true)}</div>
      <p class="hallTip">실제 장착은 바뀌지 않아요. 수련장을 나가면 초기화돼요.</p>
      <div class="hallSlots">${slots}</div>
      ${formPicker(draft,current[slot],true)}
      ${pairsUI?'<div class="hallJoins">'+pairsUI+'</div>':''}
      <div class="hallLine"><strong>${slot+1}번 칸에 넣을 무공</strong>
        ${button('remove','칸 비우기','hallMinor',current[slot]==null?'disabled':'')}
        ${button('restore','원래 편성','hallMinor',!difference(draft,p,i)?'disabled':'')}</div>
      <div class="hallScroll"><div class="hallChoices">${choices}</div></div>
      ${foot(button('compare','취소','go secondary'),button('measure','피해 비교하기','go green'))}`;
    host.querySelector('.hallScroll').scrollTop=scroll;
  }

  function watch(){
    if(!filled(profile,selected))selected=profile.decks.findIndex((_,i)=>filled(profile,i));
    if(selected<0)return;
    if(match)silence();
    paused=false;carry=0;untilUpdate=0;
    match=trainingMatch(profile,selected,mode,(...cue)=>{if(rate<=1)sound(...cue)});
    equipHD(activeDeck(player(selected)),player(selected).transcended,activePairs(player(selected)));
    if(profile.signature!=null)loadRival(profile.signature).then(prepareSpirits).catch(()=>{});
    host.innerHTML=`<div class="hallLine">${presets('view')}${tabs()}</div>
      <div class="hallStage"><canvas width="960" height="540" aria-label="${modesKo[mode]} ${column(selected)} 자동 전투"></canvas>
        <b class="hallTimer"></b><span hidden>수련 종료</span><i></i></div>
      <div class="hallResult"><span>총피해<b></b></span><span>초당 피해<b></b></span><span>${mode==='pack'?'처치 수':'타격 수'}<b></b></span></div>
      <div class="hallLine"><strong>${profile.gearStudy&&mode==='boss'&&profile.gearStudy.wounded?'보스 체력 30%':profile.study?books[profile.study.id].name:'피해 순위'}</strong>${button('pause','일시 정지','hallMinor')+button('rate',rate+'×','hallMinor')+button('retry','다시 시작','hallMinor')}</div>
      <div class="hallScroll hallLive"></div>
      ${foot(compareBtn(),profile.study||profile.gearStudy?returnBtn():button('edit-'+selected,'시험 편성','go'))}`;
    frame=host.querySelector('canvas');
    tick(0);
  }
  function updateLive(){
    const {total,hits,kills,rows}=match.report;
    const data=host.querySelectorAll('.hallResult b');
    data[0].textContent=amount(total);
    data[1].textContent=amount(total/Math.max(match.elapsed,.01));
    data[2].textContent=mode==='boss'?hits+'타':kills+'명';
    host.querySelector('.hallTimer').textContent=(duration-match.elapsed).toFixed(1)+'초';
    host.querySelector('.hallStage i').style.width=(100*match.elapsed/duration)+'%';
    const top=Object.entries(rows).filter(([,r])=>r.damage>0).sort((a,b)=>b[1].damage-a[1].damage);
    host.querySelector('.hallLive').innerHTML=top.map(([key,r])=>{
      const share=100*r.damage/total;
      return `<div class="tone${selected}">${sourceIcon(key)}<span>${sourceName(key,profile,match.game.style)}<i><i style="width:${share}%"></i></i></span>
        <b>${amount(r.damage)}</b><small>${pct(share)}</small></div>`;
    }).join('')||'<p>첫 타격을 기다리고 있어요.</p>';
    if(match.finished){
      host.querySelector('.hallStage span').hidden=false;
      host.querySelector('[data-hall=pause]').disabled=true;
      silence();
    }
  }
  function tick(dt){
    if(!match||match.finished||paused||!host)return;
    carry+=dt*hz*rate;
    const steps=Math.floor(carry);carry-=steps;
    match.step(steps);
    const g=match.game;
    const cx=Math.min(489,Math.max(380,(g.hero.x+(g.boss?.x??g.pursuit?.x??452))/2));
    paint(frame,null,g,frame.width,frame.height,{x:cx-306,y:g.lane.midY-215,vw:612,vh:344.25});
    untilUpdate-=dt;
    if(untilUpdate<=0||match.finished){untilUpdate=.12;updateLive()}
  }
  function command(key){
    const [op,value]=key.split('-'),i=Number(value);
    if(modes.includes(op)){
      if(op==='pack'&&profile.study&&results?.pack.some(Boolean))finishLesson('forms');
      if(op==='boss'&&mode==='pack'&&results?.boss.some(Boolean)&&!profile.study&&!profile.gearStudy)finishLesson();
      mode=op;details='';sortBy=null;
      if(match)watch();else compare();
      return;
    }
    switch(op){
      case 'back':(returnToSet??back)();break;
      case 'sets':testSets(selected);break;
      case 'wounded':{
        const {preset,ids,wounded}=profile.gearStudy,target=selected;
        testSets(preset,ids,!wounded);selected=target;break;
      }
      case 'pick':selected=i;pickSet(i);break;
      case 'candidate':{
        const ids=profile.gearStudy.ids.slice(),target=selected;
        ids[target-1]=i;
        testSets(profile.gearStudy.preset,ids);
        selected=target;break;
      }
      case 'study':study();break;
      case 'preview':selected=i;rate=1;watch();break;
      case 'normal':
        if(returnToSet){returnToSet();break}
        ({profile,selected,results}=baseline);
        baseline=null;sortBy=null;details='';compare();break;
      case 'form':
        if(chooseForm(draft,activeDeck(draft)[slot],forms[i]))edit(selected);
        break;
      case 'compare':compare();break;
      case 'sort':
        sortBy=value==='all'?null:i;
        if(sortBy!==null)selected=sortBy;
        details='';compare();break;
      case 'row':{
        const list=host.querySelector('.hallScroll'),old=list.scrollTop;
        details=details===value?'':value;list.innerHTML=contribution();list.scrollTop=old;
        list.querySelector('[aria-expanded=true]')?.scrollIntoView({block:'nearest'});
        break;
      }
      case 'help':help();break;
      case 'edit':stopWatch();slot=0;edit(i);break;
      case 'slot':slot=i;edit(selected);break;
      case 'restore':
        draft.artForms[selected]={...p.artForms[selected]};
        draft.decks[selected]=p.decks[selected].slice();
        draft.linkedArts[selected]=p.linkedArts[selected].slice();edit(selected);break;
      case 'remove':deck(draft)[slot]=null;maintainPairs(draft);edit(selected);break;
      case 'put':
        if(put(draft,i,slot)){
          slot=deck(draft).indexOf(i);
          const free=activeDeck(draft).indexOf(null);
          if(free!==-1)slot=free;
        }
        edit(selected);break;
      case 'join':{
        const q=pairs[i];
        if(!changePair(draft,q,!activePairs(draft).includes(q),[],()=>true))say('두 무공이 붙을 자리를 먼저 마련해 주세요.');
        edit(selected);break;
      }
      case 'measure':profile=draft;sortBy=null;measure();break;
      case 'watch':rate=1;watch();break;
      case 'view':selected=i;watch();break;
      case 'retry':watch();break;
      case 'pause':
        paused=!paused;
        if(paused)silence();
        host.querySelector('[data-hall=pause]').textContent=paused?'계속하기':'일시 정지';break;
      case 'rate':
        rate=rate===4?.5:rate*2;
        if(rate>1)silence();
        host.querySelector('[data-hall=rate]').textContent=rate+'×';break;
    }
  }
  return {open,tick,stop};
}

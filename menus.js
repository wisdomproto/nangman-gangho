import {books,techniques,skins,steeds,isSupport,seekerId,fingerRay,sixSwords,sunStats} from './codex.js';
import {studyPaths,schoolNames,artScale,artRate} from './masters.js';
import {statusText} from './elements.js';
import {mainJob} from './economy.js';
import {growthCap,growthRate,growthNames,growthBonus,growthState,investGrowth,advanceGrowth,refundGrowth,characterAlerts} from './progress.js';
import {prepareExam,trialWeapon,commitCareer} from './progress.js';
import {examState,currentRank,lastRank,hasSeal,licensed,pathTitle,careerWin,claimSeal,careerBonus} from './career.js';
import {playMenuEffect,playAscension} from './menu-effects.js';
import {loadForms,avatar,cell} from './actors.js';
import {save,stats,tier,deck,activeDeck,openSlots,slotLevels,assigned,put,learn,levelXP,levelUp,huntLevel,huntRoom,xpBonus,xpPerArt,studyOrder,syllabus,bookGroups,artGrade,rankedArts,requirements,
 bookProgress,parts,gear,gearOrder,gearLine,gearGrade,gearBonus,canFuse,gearNames,gearPercent,setSkill,sets,grades,slots,equip,best,recommended,combine,fusionPlan,salvage,salvageValue,
 forgeFee,forgeOdds,enhance,optionFee,optionTables,optionLevel,optionGrade,paths,ranks,titles,friends,cleared,fee,spare,train,roll,selectOptions,
 forgeIndex,forgeStep,forgeNames,forgeState,forgeDisplay,forgeValue,advanceForge,gearAlert,
 powerNames,trainingRate,trainingMax,draw,drawLevel,summonPrice,bonusRank,drawOdds} from './progress.js';
const fmt=n=>n.toLocaleString('ko-KR');
const pct=n=>Number((n*100).toFixed(1))+'%';
const glyph=i=>`<span class="glyph g${i}"></span>`;
const rankLabel=id=>grades[artGrade(id)];
const gradeBadge=grade=>`<span class="rankTag grade${grade}">${grades[grade]}</span>`;
function artIcon(id,slotTag=null){
  return `<span class="rankIcon grade${artGrade(id)}${slotTag===null?'':' cover'}" role="img" aria-label="${rankLabel(id)} 등급">
    ${glyph(books[id].icon)}${slotTag||''}</span>`;
}
const jewel=i=>`<span class="glyph jewel${i===12?' ore':''}" style="--x:${i%6*20}%;--y:${[55.4,75.6,97.9][Math.floor(i/6)]}%"></span>`;
const gearIcon=(s,id)=>{
  const line=gearLine(id),grade=gearGrade(id);
  if(line)return `<span class="glyph gearArt ${line===1?'blade':'fist'}" style="background-position:${grade*20}% ${s*100/3}%"></span>`;
  return s===3?jewel(grade):`<span class="glyph arsenal" style="background-position:${grade*20}% ${s*50}%"></span>`;
};

function artBanner(p,id,available=false){
  const position=activeDeck(p).indexOf(id);
  const detail=available?'무공 메뉴에서 배우기 ›':position<0?'편성 가득 참 · 무공에서 교체':(position+1)+'번 칸에 자동 장착';
  const star=Array.from({length:11},(_,j)=>`<i style="--a:${j*137}deg;--dist:${46+j%3*14}px;--delay:${j*32}ms"></i>`).join('');
  return `<div class="artReveal" role="status"><div class="artGlow">${artIcon(id)}${star}</div>
    <div><small>${available?'습득 가능':'새 무공 습득'}</small><strong>${books[id].name}</strong><span>${detail}</span></div></div>`;
}
export function rewardCards(items){
  const currency={
    coins:['금화',glyph(13),4],xp:['경험치','<i class="glyph drop experience"></i>',1],
    stones:['소환석',jewel(12),2],ore:['강화석',jewel(12),3],insight:['수련점',jewel(14),4]
  };
  return '<div class="rewardCards" role="list">'+items.map(({kind,slot,id,qty},k)=>{
    const [name,icon,grade]=kind==='gear'?[gear[slot][id],gearIcon(slot,id),gearGrade(id)]:
      kind==='page'?[books[id].name+' 비급','<span class="glyph navIcon"></span>',artGrade(id)]:currency[kind];
    const count=kind==='gear'||kind==='page'?'×'+qty:'+'+fmt(qty);
    return `<div class="rewardTile grade${grade} drop-${kind}" role="listitem" style="--order:${k}">
      <div>${icon}<b>${count}</b></div><span>${name}</span></div>`;
  }).join('')+'</div>';
}
const cash=n=>`<span class="cash">${glyph(13)}${fmt(n)}냥</span>`;
const chip=(i,n)=>`<span class="chip">${jewel(i)}${n}</span>`;
const line=(a,b)=>`<div class="focusLine"><span>${a}</span><span>${b}</span></div>`;
const bar=(a,b,extra='')=>`<span class="progress ${extra}"><i style="width:${Math.min(100,a/b*100)}%"></i></span>`;
const btn=(key,body,cls='',active=true)=>`<button class="${cls}" data-menu="${key}" ${active?'':'disabled'}>${body}</button>`;
const go=(key,label,enabled=true,color='green')=>btn(key,label,'go '+color,enabled);
const pick=(key,label,on,cls='')=>`<button data-menu="${key}" class="pickTab ${cls}" aria-pressed="${on}">${label}</button>`;
const tabRow=(op,names,index,cls='')=>`<div class="switches ${cls}">${names.map((t,i)=>pick(op+':'+i,t,i===index)).join('')}</div>`;
const note=s=>`<p class="guide">${s}</p>`;
const row=s=>`<div class="barActions">${s}</div>`;
const block=s=>`<div class="paper">${s}</div>`;
const head=(title,tail)=>`<div class="subhead"><strong>${title}</strong><span>${tail}</span></div>`;
const art=(i,k)=>i===4?'위력 '+Math.round(techniques[i].power*artScale(i,k))+' + '+Math.round(techniques[i].power*artScale(i,k)/4)+' × 8':i>=18?'위력 '+Math.round(techniques[i].power*artScale(i,k))+
  (techniques[i].hits>1?' × 최대 '+techniques[i].hits+'타':''):!isSupport(i)?`${i===3?'타격당 위력':'위력'} ${Math.round(techniques[i].power*artScale(i,k))}`+({1:' × 3',2:' × 6',10:' × 6명',11:' × 5',14:' × 3',15:' × 5'}[i]||''):[
  `처치 시 체력 +${2*k}`,`추가타 ${Math.round(100*19*k/28)}%`,
  `이동 속도 +${16*Math.min(6,k)}%`,`피해 감소 ${Math.round((1-1/(1+.18*k))*100)}%`,`재사용 가속 +${Number((11.5*k).toFixed(1))}%`
][i-5];
const passives=['적을 처치하면 체력을 회복해요.','기본 공격이 맞으면 한 번 더 타격해요.','더 빨리 달리고 경공을 더 자주 써요.','적에게 받는 피해를 줄여요.','공격 무공의 재사용 시간이 짧아져요.'];
const face=(kind='full',idx='',cls='')=>`<canvas data-portrait="${kind}" data-idx="${idx}" class="doll ${cls}" width="336" height="320"></canvas>`;
const tabs=['수련','성장','돌파','전직'];
const equips=['장비','동료','탈것'];
const powerText=(i,n)=>'+'+n+([3,4].includes(i)?'%p':'%');
const quality=(s,g,p)=>gearNames[s]+' +'+gearPercent(s,g,p)+'%';
const oneBased=n=>(Math.floor((n-1)/10)+1)+'-'+((n-1)%10+1);
const presetNames=['1','2','3'];
const pursuitScenes=['분산 추적','표적 전환','집중 공격'];

export function createMenus({p,show,refresh,sound,demo,exit,launchExam}){
  const body=document.getElementById('content'),panel=document.getElementById('panel');
  const back=document.getElementById('back'),pop=document.getElementById('flash');
  let route='',stack=[],timer,slot=0,shop=1,dir=0,scene=0,items=[],animated=null,stamp='';
  let jobPath=1,jobTier=1,report=null;
  let fused=null,attribute=-1,beforeAscent=null;
  let branch=0,lessonFilter=0,bookView=0,portraitAt=-1,mount=p.ride,skin=p.skin,ally=p.friend,viewing=false;
  const dialogs=new Set(['gear','sets','art','fund','source','study','rates','forge','forgeHelp','merge',
    'ascended','exam','examEnd','examHelp','promoted','optionRates','fused','salvage','salvaged','collection','learnList','upgradeList','legacy','place','choose','learnable']);
  const isDialog=key=>dialogs.has(key.split(':')[0]);
  const view=document.getElementById('view');
  // The drill buttons are replaced every time a level is paid for. Capture a
  // long press on the stable container so release cannot buy one extra level.
  let press=null;
  function stopDrill(){
    if(!press)return;
    const {id,key,timeout}=press;
    press=null;clearTimeout(timeout);
    body.querySelector('[data-menu="'+key+'"]')?.classList.remove('trainingHeld');
    if(body.hasPointerCapture(id))body.releasePointerCapture(id);
  }
  function insideDrill(){
    const button=body.querySelector('[data-menu="'+press.key+'"]:enabled');
    if(!button||route!=='char:0'||document.hidden||dialog||body.inert)return false;
    const r=button.getBoundingClientRect();
    return press.x>=r.left&&press.x<=r.right&&press.y>=r.top&&press.y<=r.bottom;
  }
  function repeatDrill(){
    if(!press||!insideDrill())return stopDrill();
    if(!press.count){
      try{body.setPointerCapture(press.id)}catch{return stopDrill()}
    }
    const {index}=press;
    if(!train(p,index))return stopDrill();
    press.count++;
    commit(powerNames[index]+' Lv.'+p.training[index]+'  ·  연속 수련 '+press.count+'회');
    if(!insideDrill())return stopDrill();
    body.querySelector('[data-menu="'+press.key+'"]').classList.add('trainingHeld');
    press.timeout=setTimeout(repeatDrill,press.count<5?175:93);
  }
  body.addEventListener('pointerdown',e=>{
    const button=e.target.closest('button[data-menu^="train:"]:enabled');
    if(!button||!e.isPrimary||e.button!==0)return;
    stopDrill();
    const key=button.dataset.menu;
    press={key,index:Number(key.slice(6)),id:e.pointerId,x:e.clientX,y:e.clientY,count:0,timeout:setTimeout(repeatDrill,380)};
  });
  window.addEventListener('pointermove',e=>{
    if(e.pointerId!==press?.id)return;
    press.x=e.clientX;press.y=e.clientY;
    if(!insideDrill())stopDrill();
  },true);
  for(const name of ['pointerup','pointercancel','lostpointercapture']){
    window.addEventListener(name,e=>{
      if(e.pointerId===press?.id&&(name!=='lostpointercapture'||e.target===body))stopDrill();
    },true);
  }
  body.addEventListener('contextmenu',e=>{if(press)e.preventDefault()});
  window.addEventListener('blur',stopDrill);
  document.addEventListener('visibilitychange',stopDrill);
  let dialog=null;
  const active=()=>dialog||body;
  function hideDialog(){
    if(!dialog)return;
    dialog.remove();dialog=null;
    for(const node of view.querySelectorAll(':scope > [data-obscured]')){
      node.inert=false;delete node.dataset.obscured;
    }
  }
  function showDialog(title,contents){
    const name=route.split(':')[0];
    dialog=document.createElement('div');
    dialog.className='itemVeil';dialog.dataset.detail=name;
    dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');
    dialog.setAttribute('aria-label',title);
    dialog.innerHTML=`<div class="popupBody">${contents}<div class="dialogNotice" role="status" hidden></div></div>
      <button class="popupClose" data-menu="back" aria-label="팝업 닫기">×</button>`;
    dialog.onclick=e=>{
      if(e.target===dialog){command('back');return}
      body.onclick(e);
    };
    view.append(dialog);
    dialog.querySelector('.popupClose').focus({preventScroll:true});
    for(const node of view.children)if(!node.inert&&node!==dialog&&node.id!=='guideHand'){node.dataset.obscured='';node.inert=true}
  }
  function info(text){
    const target=dialog?.querySelector('.dialogNotice')||pop;
    clearTimeout(timer);target.textContent=text;target.hidden=false;
    timer=setTimeout(()=>target.hidden=true,1650);
  }
  function reset(){
    stopDrill();
    hideDialog();
    stack=[];route='';back.hidden=true;pop.hidden=true;animated=null;viewing=false;
    delete panel.dataset.school;delete panel.dataset.page;delete panel.dataset.branch;
  }
  function paintAvatar(canvas,t){
    const kind=canvas.dataset.portrait,id=Number(canvas.dataset.idx);
    if(kind==='teacher'){
      const c=canvas.getContext('2d');c.clearRect(0,0,336,320);
      cell(c,'cast',id,0,168,311,292);
    }else if(kind==='friend'){
      const c=canvas.getContext('2d');c.clearRect(0,0,336,320);
      if(id===0)avatar(canvas,p.skin,p.ride,t,'skin');
      else cell(c,id===4?'cast':'foes',id===4?0:id-1,0,168,279,212);
    }else if(kind==='skin')avatar(canvas,id,p.ride,t,'skin');
    else if(kind==='mount')avatar(canvas,p.skin,id,t,'mount');
    else avatar(canvas,kind==='outfit'?skin:p.skin,kind==='steed'?mount:p.ride,t,kind==='face'?'face':'full');
  }
  function screen(section,title,top,center,foot='',classes=''){
    const page=`<div class="dojo ${classes}">${top?`<div class="pin">${top}</div>`:''}<div class="shelf">${center}</div>${foot?`<div class="rail">${foot}</div>`:''}</div>`;
    if(isDialog(route)){
      showDialog(title,page);
      for(const c of dialog.querySelectorAll('[data-portrait]'))paintAvatar(c,0);
      stamp='';sync(0);return;
    }
    viewing=true;panel.dataset.school=section;panel.dataset.page=route.split(':')[0];
    show(section,title,page);
    back.hidden=!stack.length;
    for(const c of body.querySelectorAll('[data-portrait]'))paintAvatar(c,0);
    animated=body.querySelector('.animated');
    stamp='';sync(0);
  }
  function sync(time){
    if(!viewing)return;
    if(animated&&time-portraitAt>=1/30){
      if(animated.offsetWidth)paintAvatar(animated,time);
      portraitAt=time;
    }
    const key=[p.level,p.coins,p.xp,p.huntLoot.xp,p.kills,p.ore,p.stones].join('/');
    if(stamp===key)return;
    stamp=key;
    const xp=levelXP(p),bindings={coins:fmt(p.coins)+'냥',xp:fmt(p.xp)+' / '+fmt(xp),
      levelHint:p.xp>=xp?'성장점 +1':!huntRoom(p)?(p.level<huntLevel(p)?'전리품 확인':'사냥 한도 도달'):fmt(xp-p.xp)+' 부족',spare:spare(p)+'점',ore:fmt(p.ore)+'개'};
    const strike=route==='forge'&&active().querySelector('[data-menu="strike"]');
    if(strike){
      const low=p.ore<forgeFee(p,slot);
      bindings.strike=low?'강화석 부족':forgeNames[slot]+' 강화';
      strike.disabled=low;
    }
    if(route.startsWith('salvage:')){
      const [,s,id]=route.split(':').map(Number);
      bindings.previewOre=fmt(p.ore)+'개 → '+fmt(p.ore+salvageValue(p,s,id))+'개';
    }
    for(const el of active().querySelectorAll('[data-bind]'))el.textContent=bindings[el.dataset.bind];
    for(const el of active().querySelectorAll('[data-cost]')){
      el.disabled=p.coins<Number(el.dataset.cost);
      if(el.dataset.menu.startsWith('train:'))el.classList.toggle('notify',!el.disabled);
    }
    const fill=body.querySelector('.xpMeter i');if(fill)fill.style.width=Math.min(100,p.xp/xp*100)+'%';
    const levelBtn=body.querySelector('[data-menu="levelUp"]');
    if(levelBtn){levelBtn.disabled=p.xp<xp;levelBtn.classList.toggle('notify',!levelBtn.disabled)}
  }
  const purse=()=>`<span class="cash">${glyph(13)}<span data-bind="coins"></span></span>`;
  const paid=(key,label,cost,cls='')=>`<button data-menu="${key}" class="${cls}" data-cost="${cost}">${label}</button>`;
  function scroller(){
    const all=active().querySelector('.dojo');
    return all?.scrollHeight>all?.clientHeight+1?all:active().querySelector('.shelf');
  }
  function navigate(next,replace=false,change={}){
    stopDrill();
    if(route&&!replace)stack.push({route,y:scroller()?.scrollTop||0,slot,shop,items});
    slot=change.slot??slot;shop=change.shop??shop;items=change.items??items;
    route=next;render(0);
  }
  function home(section){
    reset();dir=0;scene=0;
    if(section==='character')attribute=-1;
    if(section==='gear'){slot=0;ally=p.friend;mount=p.ride}
    if(section==='shop'){shop=1;items=[]}
    navigate(({character:'char:0',gear:'armory',book:'library',shop:'market',profile:'profile'})[section]);
  }
  function previous(){
    const last=stack.pop();
    if(!last){exit();return}
    ({route,slot,shop,items}=last);
    render(last.y);
  }
  function returnToBook(){
    const from=stack.findLastIndex(entry=>entry.route==='library');
    if(from<0)return route==='library'?render():home('book');
    const [{y}]=stack.splice(from);
    route='library';render(y);
  }
  function finishSlot(id,index,remove=false){
    if(index<0||index>=openSlots(p))return;
    const current=deck(p)[index];
    if(remove){
      if(current!==id)return;
      deck(p)[index]=null;
    }else if(current===id||!put(p,id,index))return;
    const ok=save(p);refresh();returnToBook();
    const cell=body.querySelectorAll('.deckCell')[index];
    cell?.classList.add(remove?'justRemoved':'justSet');
    const msg=remove?books[id].name+' 해제':index+1+'번 · '+books[id].name+(current===null?' 장착':' 교체');
    info(ok?msg:'저장 공간을 확인해 주세요');
    sound('equip');
  }
  function render(scroll=scroller()?.scrollTop||0){
    const previousDialog=dialog?.dataset.detail;
    hideDialog();
    pop.hidden=true;
    if(isDialog(route)){
      // Rebuild the live page behind the dialog after an equip or purchase.
      const parent=stack.findLast(entry=>!isDialog(entry.route));
      if(parent){
        const current={route,slot,shop,items};
        ({route,slot,shop,items}=parent);
        render(parent.y);
        ({route,slot,shop,items}=current);
      }
    }
    const [page,which,value]=route.split(':'),i=Number(which),j=Number(value);
    switch(page){
      case 'char':character(i);break;
      case 'optionRates':optionRates(i);break;
      case 'ascended':showAscent();break;
      case 'exam':examIntro();break;
      case 'examEnd':examEnd();break;
      case 'examHelp':examHelp();break;
      case 'promoted':showAscent(true);break;
      case 'refund':refundDialog();break;
      case 'profile':profile();break;
      case 'dress':dress(false);break;
      case 'mount':dress(true);break;
      case 'friend':partner();break;
      case 'armory':armory();break;
      case 'forge':forge();break;
      case 'forgeHelp':forgeHelp();break;
      case 'merge':merge();break;
      case 'fused':mergeResult();break;
      case 'salvage':salvageInfo(i,j);break;
      case 'salvaged':salvageResult(i,j);break;
      case 'gear':gearInfo(i,j);break;
      case 'sets':setPanel(i);break;
      case 'collection':collection(i||0);break;
      case 'source':source(i);break;
      case 'study':study(i);break;
      case 'library':library();break;
      case 'learnList':learnList();break;
      case 'upgradeList':upgradeList();break;
      case 'learnable':{
        const ids=studyOrder.filter(id=>syllabus[id][1]===p.level&&!p.owned[id]&&requirements(p,id).ready);
        screen('character','새 무공 습득 가능',head('연우 Lv.'+p.level+' 달성',slotLevels.includes(p.level)?openSlots(p)+'번 무공 칸 열림':'성장점 +1'),
          ids.map(id=>btn('detail:'+id,artBanner(p,id,true),'artLink')).join(''),row(go('back','나중에 배우기',true,'secondary')));
        break;
      }
      case 'legacy':legacy();break;
      case 'art':detail(i);break;
      case 'place':place(i);break;
      case 'choose':choose(i);break;
      case 'fund':fund(i);break;
      case 'market':market();break;
      case 'rates':rates(i);break;
    }
    if(dialog&&previousDialog){
      dialog.classList.add('continued');
      if(previousDialog===page)dialog.classList.add('sameDetail');
    }
    scroller().scrollTop=scroll;
  }
  function profile(){
    const s=stats(p);
    const headshot=`<div class="landscape">${face('full','','animated')}<div><small>${titles[p.rank]} · ${pathTitle(p)}</small><h3>Lv.${p.level} 연우</h3>${skins[p.skin].name} · ${steeds[p.ride]}</div></div>`;
    const fields=[['전투력',fmt(s.strength)],['사냥 경험치 한도','Lv.'+huntLevel(p)+' · 관문 돌파 시 증가'],['최대 체력',fmt(s.max)],['기본 공격',fmt(Math.round(s.attack*28))],
      ['치명타 확률',pct(s.crit)],['치명타 피해',pct(s.critPower)],['피해 감소',pct(1-s.resist)],
      ['이동 속도',Math.round(s.speed)],['경공 재사용',Number(s.dash.toFixed(2))+'초'],
      ['전직 효과','공격력 · 체력 +'+careerBonus(p,gearLine(p.wear[0])).total+'%']];
    screen('profile','소협 정보',headshot,block(fields.map(([n,v])=>line(n,v)).join(''))+
      note('모아 둔 경험치와 전리품 경험치도 사냥 한도에 포함돼요.<br>한도에 도달하면 임무와 연무탑에서 경험치를 얻어요.'),
      row(go('dress','의상 바꾸기',true,'')+go('char:0','수련하러 가기')));
  }
  function dress(ride){
    const names=ride?steeds:skins.map(x=>x.name),idx=ride?mount:skin;
    const worn=ride?p.ride:p.skin,stage=`<div class="gallery">${face(ride?'steed':'outfit','','animated')}<h3>${names[idx]}</h3></div>`;
    const choices=`<div class="showGrid">${names.map((name,i)=>pick('try:'+i,face(ride?'mount':'skin',i)+name,i===idx,i===worn?'isOn':'')).join('')}</div>`;
    screen(ride?'gear':'profile',ride?'탈것':'의상',stage,choices+row(go('outfit',idx===worn?'사용 중':ride?(idx===4?'내리기':'탑승 적용'):'의상 적용',idx!==worn)),ride?gearTabs(2):'');
  }
  function character(i){
    const s=stats(p);
    const summary=`<div class="heroStrip">
      ${btn('profile',face('face')+'<small>정보 ›</small>','headPic')}
      <div><div class="heroName">Lv.${p.level} 연우 <span>${titles[p.rank]}</span></div>
      <div class="xpBand">${bar(p.xp,levelXP(p),'xpMeter')}<span>경험치　<b data-bind="xp"></b></span></div>
      <div class="worth"><span>전투력 <b>${fmt(s.strength)}</b></span>${purse()}</div></div>
      ${go('levelUp','레벨업<small data-bind="levelHint"></small>',p.xp>=levelXP(p),'green raiseLevel')}</div>`;
    const center=[training,growth,elevation,career][i]();
    panel.dataset.branch=String(i);
    const flags=characterAlerts(p).tabs;
    const barTabs='<div class="switches">'+tabs.map((n,j)=>pick('char:'+j,n,i===j,flags[j]?'notify':'')).join('')+'</div>';
    screen('character','캐릭터',i===3?careerStrip():summary,center,barTabs,i===3?'cultivate trials':'cultivate');
  }
  function training(){
    const display=(s,i)=>[fmt(Math.round(s.attack*28)),fmt(s.max),pct(s.critPower),pct(s.crit),pct(1-s.resist),fmt(Math.round(s.speed))][i];
    const current=stats(p),job=mainJob(p);
    return `<div class="trainGrid">${powerNames.map((n,i)=>{
      const k=p.training[i],cost=fee(p,i),training=p.training.slice();
      const target=job.route==='char'&&job.slot===i&&k<job.goal;
      training[i]++;const next=stats({...p,training});
      return `<div class="drill${target?' guided':''}">${jewel(6+i)}<div><span>Lv.${k}${target?' / '+job.goal:''}</span> ${n}<strong>${display(current,i)} <i>›</i> ${k<trainingMax[i]?display(next,i):'최대'}</strong></div>
        ${k===trainingMax[i]?go('','최대 수련',false):paid('train:'+i,'수련 '+cash(cost),cost,'go coinBtn')}</div>`;
    }).join('')}</div>`;
  }
  function growth(){
    const {stage,levels,filled,total,carry,ready,bonus}=growthState(p);
    if(attribute<0)attribute=Math.max(0,levels.findIndex(n=>n<growthCap));
    const selected=attribute,left=spare(p),limit=growthCap-levels[selected],amount=Math.min(limit,left);
    const point=(i,r)=>[150+Math.sin(i*Math.PI/3)*r,150-Math.cos(i*Math.PI/3)*r];
    const shape=values=>values.map((r,i)=>point(i,r).join(',')).join(' ');
    const center=`<div class="hexCore"><b>${stage}단계</b><span>${filled}/${total}</span></div>`;
    const points=levels.map((n,i)=>point(i,n/growthCap*102));
    const chart=`<div class="growthHex"><svg viewBox="0 0 300 300" aria-hidden="true">
      ${[1,.75,.5,.25].map(f=>'<polygon points="'+shape(levels.map(()=>102*f))+'"/>').join('')}
      ${levels.map((_,i)=>{const [x,y]=point(i,102);return `<line x1="150" y1="150" x2="${x}" y2="${y}"/>`}).join('')}
      <polygon class="filledHex" points="${points.map(a=>a.join(',')).join(' ')}"/>
      ${points.map(([x,y],i)=>levels[i]?`<path d="M150 150 L${x} ${y}"/><circle cx="${x}" cy="${y}" r="5"/>`:'').join('')}
      </svg>${center}${levels.map((n,i)=>{
        const [x,y]=point(i,118),max=n===growthCap;
        return `<button class="growthNode${max?' capped':''}" data-menu="attribute:${i}" aria-pressed="${selected===i&&!ready}"
          aria-label="${growthNames[i]} · ${powerNames[i]} ${n}/${growthCap}" style="left:${x/3}%;top:${y/3}%">
          ${jewel(6+i)}<b>${max?'MAX':n+'/'+growthCap}</b></button>`;
      }).join('')}</div>`;
    const value=n=>powerText(selected,growthRate[selected]*(p.growth[selected]+n));
    const amountButtons=limit?
      go('point:'+selected,left?'1점 투자':'성장점 부족',amount>0,amount?'green notify':'green')+
      (amount>1?go('pointMax:'+selected,amount+'점 투자',true,''):''):
      go('attribute:'+levels.findIndex(n=>n<growthCap),'다음 능력치 ›',!ready,left?'secondary notify':'secondary');
    const side=ready?
      `<strong>육각형 완성</strong><small>성장 ${stage} → ${stage+1}단계</small>
        <span>공격력 · 체력</span><b>+${bonus}% → +${bonus+growthBonus}%</b>
        ${go('advanceGrowth','성장 승급',true,'notify')}<small>성장점 소모 없음</small>`:
      `<strong>${growthNames[selected]} Lv.${levels[selected]}</strong>
        <span>${powerNames[selected]} · 누적</span><b>${value(0)}${limit?' → '+value(1):''}</b>
        <small>${!limit?'이번 단계 최대치':left?'1점당 '+powerText(selected,growthRate[selected]):'레벨업 시 1점 획득'}</small>
        ${amountButtons}`;
    const heading=head('성장 '+stage+'단계',chip(14,'남은 성장점 '+fmt(left)+'점'));
    return heading+`<div class="growthBoard${ready?' complete':''}">${chart}<div class="growthDetail">${side}</div></div>`+
      `<div class="growthFoot"><span>승급 보너스 · 공격력과 체력 +${bonus}%</span>${btn('refund','무료 초기화','subtle',p.growth.some(Boolean))}</div>`+
      note(ready?'승급 후에도 투자한 능력치는 모두 유지돼요.':'원하는 능력치를 누르세요. 여섯 곳을 10점씩 채우면 승급해요.')+
      (carry?note('이전 버전에서 투자한 '+fmt(carry)+'점의 효과도 유지 중이에요. 다음 단계에 순서대로 표시돼요.'):'');
  }
  function refundDialog(){
    const {stage,bonus}=growthState(p),spent=p.growth.reduce((s,n)=>s+n,0);
    screen('character','성장점 초기화','',block(head('투자한 성장점 전부 회수',spent+'점')+
      line('성장 단계',stage+'단계 → 1단계')+line('승급 보너스','+'+bonus+'% → 0%')+
      line('남은 성장점',spare(p)+'점 → '+(spare(p)+spent)+'점'))+
      note('투자한 능력치와 성장 승급을 초기화해요. 캐릭터 레벨, 금화 수련과 경지 돌파는 유지돼요.'),
      row(go('back','취소',true,'secondary')+go('confirmRefund','무료 초기화',true,'releaseArt')));
  }
  const gradeSeal=letter=>`<b class="gradeSeal grade-${letter}" aria-label="${letter}등급">${letter}</b>`;
  function elevation(){
    const after=ranks[p.rank+1],ready=cleared(p)>=after,level=optionLevel(p);
    return head(titles[p.rank]+' · 공격력과 체력 +'+p.rank*4+'%',go('ascend',!after?'최고 경지':ready?'경지 돌파':oneBased(after)+' 돌파 필요',ready,ready?'green notify':'green'))+
      (p.rank?head('돌파 옵션 Lv.'+level+btn('optionRates:'+level,'등급 확률','rateLink'),tabRow('option',presetNames,p.optionPage,'presets')):'')+
      `<div class="optList">${p.options.map((v,i)=>btn('lock:'+i,
        (p.rank?gradeSeal(optionGrade(p,i)):'')+jewel(6+i)+powerNames[i]+'<strong>'+powerText(i,v)+'</strong><span>'+(p.locks[i]?'잠금':'열림')+'</span>',p.locks[i]?'keep':'',!!p.rank)).join('')}</div>`+
      (p.rank?row(p.locks.every(Boolean)?go('roll','잠금을 풀어 주세요',false):paid('roll',chip(16,'옵션 변경')+cash(optionFee(p)),optionFee(p),'go'))+
        note('지킬 옵션을 눌러 잠그세요. 잠금 한 줄마다 변경 비용이 20냥 늘어요.'):note('첫 돌파로 다섯 줄의 옵션을 얻어요.'));
  }
  function optionRates(level){
    const levels=[1,2].map(n=>pick('optionRates:'+n,'Lv.'+n+(n===optionLevel(p)?' · 현재':''),level===n)).join('');
    const rows=optionTables[level].map(([letter,chance,low,high])=>
      `<tr><td>${gradeSeal(letter)}</td><td>+${low}${low===high?'':'~'+high}%</td><td>${chance}%</td></tr>`).join('');
    screen('character','돌파 옵션 등급',head('돌파 옵션 등급','')+'<div class="switches">'+levels+'</div>',
      block(`<table class="rollChart"><thead><tr><th>등급</th><th>옵션 수치</th><th>변경 확률</th></tr></thead><tbody>${rows}</tbody></table>`)+
      note('삼류 무사부터 Lv.1, 이류 무사부터 Lv.2가 적용돼요. 기존 옵션은 변경하기 전까지 등급과 수치가 유지돼요.')+
      note('치명타 확률과 피해 감소는 %p 단위로 적용돼요.'),row(go('back','확인')));
  }
  function showAscent(promotion=false){
    const now=stats(p),old=beforeAscent;
    const gain=(name,a,b)=>line(name,fmt(a)+' <i>›</i> <b>'+fmt(b)+'</b>');
    const unlock=promotion?'모든 무기 · 공격력과 체력 +30%':['','돌파 옵션 5개 개방','돌파 옵션 Lv.2 개방'][p.rank];
    const banner=promotion?'전직 승급':'경지 돌파';
    const from=promotion?'세 계열 통과':titles[p.rank-1],to=promotion?p.career.rank+'단계 완성':titles[p.rank];
    screen('character',banner,'',
      `<div class="ascendSky"><canvas width="800" height="430" class="ascentStage"></canvas>
        <div class="ascendTitle">${banner}</div>
        <div class="realmName">${from} <i>›</i> <b>${to}</b></div></div>`+
      block(gain('전투력',old.strength,now.strength)+gain('공격력',Math.round(old.attack*28),Math.round(now.attack*28))+gain('체력',old.max,now.max))+
      (unlock?note(unlock):''),row(go('back','확인')),'realm');
    playAscension(active().querySelector('.ascentStage'),p.skin,sound);
  }
  function chooseExam(prefer=p.path||1){
    jobTier=currentRank(p);
    const order=[...new Set([prefer,1,2,3])];
    const tests=order.map(id=>examState(p,id));
    jobPath=(tests.find(s=>s.open)||tests.find(s=>s.won<s.count)||tests[0]).path;
  }
  function careerStrip(){
    return `<div class="careerStrip">${btn('profile',face('face')+`Lv.${p.level}　${pathTitle(p)} ›`)}
      <span>${p.path?paths[p.path][1]:'첫 사부 격파 시 전직'}</span>${btn('examHelp','?','examHelp')}</div>`;
  }
  function examHelp(){
    const bonus=careerBonus(p,gearLine(p.wear[0]));
    screen('character','전직 안내',head('전직 시험','승급 '+p.career.rank+' / '+lastRank),
      block(line('모든 무기','공격력 · 체력 +'+bonus.common+'%')+
        line(gear[0][p.wear[0]]+' 계열','공격력 · 체력 +'+bonus.weapon+'%'))+
      note('문하생을 쓰러뜨리고 사부에게 도전하세요. 3단계부터는 수석 제자도 이겨야 해요.')+
      note('사부를 이기면 해당 계열로 전직할 수 있어요. 첫 직업은 자동으로 적용되고, 이후에는 계열을 눌러 바꿀 수 있어요.')+
      note('세 계열을 모두 통과한 뒤 승급하면 공격력과 체력이 30%씩 올라요. 시험 보너스는 누적되고 직업 효과는 선택한 하나만 적용돼요.'),
      row(go('back','확인')));
  }
  function examReward(s){
    return (s.final?s.school.weapon+' 착용 시 ':'')+'공격력 · 체력 +'+s.bonus+'%';
  }
  function career(){
    const tests=[1,2,3].map(id=>examState(p,id,jobTier)),s=tests[jobPath-1];
    const done=tests.filter(x=>x.won===x.count).length,ready=s.now&&hasSeal(p);
    const prev=jobTier-1,next=jobTier+1;
    const tier=`<div class="examTier">${btn('tier:'+prev,'‹','tierArrow',prev>0)}
        <div><b>${jobTier}단계</b><small>${s.now?'진행 중':jobTier<=p.career.rank?'승급 완료':'다음 단계'}</small></div>
        ${btn('tier:'+next,'›','tierArrow',next<=lastRank)}
        ${ready?go('seal:'+jobTier,'승급하기',true,'green notify'):`<div class="tierStatus">${jewel(14)} 사부 ${done} / 3</div>`}</div>`;
    const cards=tests.map(x=>{
      const passed=x.count===x.won;
      const steps=Array.from({length:x.count},(_,i)=>{
        const status=i<x.won?'done':i===x.won&&x.open?'next':'';
        return `<i class="${status}"><b>${i<x.won?'✓':i===x.count-1?'師':i+1}</b></i>`;
      }).join('');
      const hint=passed?'통과':x.open?x.goal:p.level<x.level?'Lv.'+x.level+' 필요':!s.now?'준비 중':oneBased(x.gate)+' 돌파';
      return pick('examPath:'+x.path,`<b>${x.title}</b>${face('teacher',x.school.portrait)}
        <span class="steps" aria-label="${x.won} / ${x.count} 통과">${steps}</span>
        <small>${hint}</small>`,x.path===jobPath,'examCard art'+x.path+(x.open?' notify':'')+(passed?' passed':''));
    }).join('');
    const weapon=trialWeapon(p,s.path),passed=s.won===s.count;
    const name=s.school.weapon+'의 시험 '+s.rank+'-'+s.part;
    const req=[];
    if(!s.now&&jobTier>p.career.rank)req.push(prev+'단계 승급');
    if(p.level<s.level)req.push('Lv.'+s.level);
    if(cleared(p)<s.gate)req.push(oneBased(s.gate)+' 돌파');
    const change=licensed(p,jobPath)&&jobPath!==p.path;
    const action=change?go('path:'+jobPath,pathTitle(p,jobPath)+' 전직',true,'secondary'):'';
    const prompt=passed?(ready?'세 사부를 모두 이겼어요. 승급하세요!':jobTier<=p.career.rank?'이 단계의 시험을 모두 통과했어요.':'다른 사부에게도 도전하세요.'):
      s.open?gear[0][weapon.id]+' · '+weapon.label:req.join(' · ')+' 필요';
    const detail=`<div class="examDetail">
        <div>${gearIcon(0,weapon.id)}<div><b>${name}　${passed?'통과':s.final?s.school.mentor:s.goal}</b>
        <span>${examReward(s)}</span></div></div>
        <small>${prompt}</small>
        ${row(action+(!passed?go('exam',s.open?'시험 도전':'도전 조건 미달',s.open):
            !action?go('examHelp',p.path===jobPath?'현재 직업 · '+paths[jobPath][1]:'전직 효과 보기',true,'secondary'):''))}
      </div>`;
    return tier+`<div class="examCards">${cards}</div>`+detail;
  }
  function examIntro(){
    const s=examState(p,jobPath),run=prepareExam(p,jobPath),weapon=trialWeapon(p,jobPath);
    const goal=run.boss?run.target+' 격파':'문하생 '+run.groups.reduce((a,b)=>a+b)+'명 처치';
    const lead=`<div class="examLead art${jobPath}">${face('teacher',s.school.portrait)}
      <div><small>시험관 · ${s.school.mentor}</small><b>${run.name}</b>${s.school.advice}</div></div>`;
    screen('character',run.name,'',lead+block(line('목표',run.span+'초 안에 '+goal)+
        line(weapon.label,gear[0][weapon.id])+line('시험 중 효과',s.school.condition)+line('첫 승리',examReward(s)))+
      note((s.final?s.title+(s.rank>1?' 칭호 · ':' 전직 개방 · ')+paths[s.path][1]+'<br>':'')+'시험이 끝나면 원래 장비로 돌아와요.'),
      row(go('back','돌아가기',true,'secondary')+go('beginExam','시작하기')),'examDialog');
  }
  function examResult(run,reason,seconds){
    const old=stats(p),before=p.path;
    if(!reason&&!commitCareer(p,careerWin(p,run)))reason='기록을 저장하지 못했어요';
    report={run,reason,seconds,old,before};
    reset();chooseExam(run.path);refresh();
    navigate('char:3');navigate('examEnd');
    if(!reason)sound('up');
  }
  function examEnd(){
    const {run,reason,seconds,old,before}=report,now=stats(p);
    const s=examState(p,run.path,run.rank),win=!reason;
    const title=win?'시험 통과':reason==='시험 중단'?'시험 중단':'시험 실패';
    const result=`<div class="examVerdict art${run.path}">${face('teacher',run.portrait)}
      <div><small>${run.name}</small><b>${title}</b>${win?seconds+'초 · '+run.target+' 격파':reason===title?'전장으로 복귀했어요':reason}</div></div>`;
    const equipped=gearLine(p.wear[0])===s.school.family;
    const change=run.final&&!equipped
      ?line(s.school.weapon+' 계열 누적','공격력 · 체력 +'+careerBonus(p,s.school.family).weapon+'%')
      :line('전투력',fmt(old.strength)+' › '+fmt(now.strength));
    const gains=line('획득',examReward({...s,final:run.final,bonus:run.bonus}))+
      (run.final?line(!before?'전직 완료':run.rank>1?'새 칭호':'전직 개방',run.title):'')+
      change;
    const message=hasSeal(p)?'세 계열을 모두 통과했어요. 승급할 수 있어요.':
      run.final&&!equipped?'장비에서 '+s.school.weapon+' 계열 무기를 착용하면 보너스가 적용돼요.':
      run.final?'선택한 직업의 효과가 적용돼요.':'다음 시험이 열렸어요.';
    screen('character',title,'',result+(win?block(gains)+note(message):note('이전 시험 기록은 유지돼요. 다시 도전할 수 있어요.')),
      row(win?go('back',hasSeal(p)?'승급하러 가기':'시험 목록'):go('back','시험 목록',true,'secondary')+go('retryExam','다시 도전')),'examDialog');
  }

  function gearTabs(i){
    const warn=i!==0&&gearAlert(p);
    return '<div class="switches">'+equips.map((n,j)=>pick('eqpage:'+j,n,i===j,!j&&warn?'notify':'')).join('')+'</div>';
  }
  const equipBox=(s,g)=>`<span class="slotArt grade${gearGrade(g)}">${gearIcon(s,g)}<b>+${p.forge[forgeIndex(s,g)]}</b></span>`;
  function armory(){
    const plan=fusionPlan(p),g=p.wear[slot],bag=p.bag[slot],suggested=recommended(p);
    const better=suggested.map((id,s)=>id!==p.wear[s]);
    const equipped=p.wear.map((id,s)=>`<button class="standItem pos${s}" data-menu="inspect:${s}:${id}"
      aria-label="${parts[s]} · ${gear[s][id]} +${p.forge[forgeIndex(s,id)]}">${equipBox(s,id)}</button>`);
    const badges=[...new Set(p.wear)].map(id=>{
      const a=setSkill(id,p.wear);
      return `<button class="setSeal grade${gearGrade(id)}" data-menu="sets:${id}"
        aria-label="${a.name} ${a.count}세트 · ${powerNames[a.stat]} ${powerText(a.stat,a.value)}">${gearIcon(0,id)}<b>${a.count}</b></button>`;
    }).join('');
    const rack=`<div class="rack">${equipped.join('')}${face('full','','animated')}
      <div class="seals" aria-label="세트 효과"><span>세트</span>${badges}</div>
      ${btn('best','자동 장착','wearAuto'+(better.some(Boolean)?' notify':''),better.some(Boolean))}</div>`;
    const tabs=`<div class="partTabs">${parts.map((name,s)=>`<button data-menu="part:${s}" aria-pressed="${slot===s}" aria-label="${name}">
      ${gearIcon(s,0)}${better[s]?'<i>⬆</i>':''}</button>`).join('')}</div>`;
    const inventory=`<div class="stock">${gearOrder.map(id=>{
      const n=bag[id],worn=g===id,grade=gearGrade(id);
      const status=worn?'착용 중':!n?'미보유':grade>gearGrade(g)?'장착 추천':'보유';
      return `<button class="piece grade${grade}${!n?' missing':worn?' worn':''}" data-menu="inspect:${slot}:${id}"
        aria-label="${grades[grade]} ${gear[slot][id]} ${status} ${n}개">
        <span class="stockArt">${gearIcon(slot,id)}${n?`<em>${n}</em>`:''}${worn?'<i>장착</i>':''}</span></button>`;
    }).join('')}</div>`;
    const actionBar=`<div class="armoryActions">${btn('forge:'+forgeIndex(slot,g),jewel(12)+'강화','smallAction'+(forgeState(p).ready?' notify':''))}
      ${go('merge','합성',!!plan.count,plan.count?'notify':'')}
      ${btn('collection',jewel(14)+'도감','smallAction')}</div>`;
    screen('gear','장비',rack+tabs,inventory,actionBar+gearTabs(0),'equipment');
  }
  function setContents(id,selected=-1){
    const a=setSkill(id,p.wear);
    const steps=a.steps.map((v,k)=>`<div class="${k+1===a.count?'applied':''}"><b>${k+1}세트</b>
      <span>${powerNames[a.stat]} ${powerText(a.stat,v)}</span>${k+1===a.count?'<i>적용 중</i>':''}</div>`).join('');
    const list=p.bag.map((bag,s)=>{
      const worn=p.wear[s]===id;
      return `<button data-menu="inspect:${s}:${id}" class="setPart grade${gearGrade(id)}${worn?' on':!bag[id]?' locked':''}"
        aria-label="${gear[s][id]} ${worn?'장착 중':bag[id]?'보유':'미보유'}" ${selected===s?'disabled':''}>
        ${gearIcon(s,id)}${worn?'<i>장착</i>':''}</button>`;
    }).join('');
    return `<div class="setTitle">${gearIcon(0,id)}<strong>${a.name} 세트</strong><span>${a.count} / 4</span></div>
      <div class="setSteps">${steps}</div><div class="setParts">${list}</div>`;
  }
  function gearInfo(s,g){
    const current=p.wear[s],amount=p.bag[s][g],worn=current===g,index=forgeIndex(s,g);
    const next=p.wear.slice();next[s]=g;
    const n=gear[s][g],{stat,value}=gearBonus(g);
    const title=`<div class="inspect">${equipBox(s,g)}<div><small>${grades[gearGrade(g)]} · ${forgeNames[index]} · ${amount?'보유 '+amount+'개':'미보유'}</small>
      <h3>${n}</h3>${quality(s,g,p)}${value?'　'+powerNames[stat]+' '+powerText(stat,value):''}</div></div>`;
    const before=stats(p).strength,after=stats({...p,wear:next}).strength;
    const detail=setContents(g,s)+`<div class="gearDiff">전투력　${fmt(before)}${!worn?` <b class="${after<before?'negative':''}">→ ${fmt(after)}</b>`:''}</div>`;
    screen('gear',n,title,detail,row(go('salvage:'+s+':'+g,'여분 분해',!!salvageValue(p,s,g),'secondary')+
      go('forge:'+index,forgeNames[index]+' 강화')+go('wear:'+s+':'+g,worn?'장착 중':amount?'장착':'미보유',!!amount&&!worn,'')),'pieceDetail');
  }
  function setPanel(id){
    screen('gear','세트 효과','',setContents(id),note('같은 문양의 장비를 모으면 해당 단계의 효과가 적용돼요.'),'pieceDetail');
  }
  function collection(tab=0){
    const {pair,full}=sets(p.wear);
    const summary=head('장비 도감',tab?'착용한 장비 기준':'공격력 +'+pair*4+'% · 체력 +'+full*8+'%')+
      tabRow('catalog',['등급 보너스','세트 효과'],tab);
    let content;
    if(tab){
      const byWear=gearOrder.slice().sort((a,b)=>setSkill(b,p.wear).count-setSkill(a,p.wear).count);
      content=byWear.map(id=>{
        const a=setSkill(id,p.wear);
        const pieces=parts.map((_,s)=>`<span class="${p.wear[s]===id?'on':p.bag[s][id]?'':'missing'}">${gearIcon(s,id)}</span>`).join('');
        return `<button class="gearFamily grade${gearGrade(id)}" data-menu="sets:${id}" aria-label="${a.name} 세트 ${a.count}개 착용">
          ${pieces}<b>${a.count} / 4</b><strong>›</strong></button>`;
      }).join('');
    }else{
      content='<div class="gradeList"><div><span>등급</span><span>착용</span><span>2부위 공격력</span><span>4부위 체력</span></div>'+
        grades.map((grade,k)=>{
          const n=p.wear.filter(id=>gearGrade(id)>=k).length;
          return `<div class="grade${k}"><span>${gearIcon(0,k)}${grade}</span><span>${n} / 4</span>
            <b class="${k===pair&&k?'on':''}">${k?'+'+k*4+'%':'—'}</b><b class="${k===full&&k?'on':''}">${k?'+'+k*8+'%':'—'}</b></div>`;
        }).join('')+'</div>';
    }
    const footer=tab?'한 줄이 한 세트예요. 눌러서 부위별 효과를 확인하세요.':'더 높은 등급도 포함해요. 각 열에서 달성한 최고 효과만 적용돼요.';
    screen('gear','장비 도감',summary,content,note(footer),'gearCatalog');
  }
  function merge(){
    const plan=fusionPlan(p),single=plan.steps.length===1;
    const icon=(s,id)=>`<span class="material grade${gearGrade(id)}">${gearIcon(s,id)}</span>`;
    const plate=({slot:s,id,n,fromPrevious})=>{
      const copies=Array(3).fill(icon(s,id)).join('<i>+</i>');
      const use=fromPrevious?'앞 단계에서 만든 '+Math.min(3*n,fromPrevious)+'개 포함':'';
      return `<div class="fusionPlate">
        <div><div class="recipe">${copies}</div>
          <strong>${gear[s][id]} ×${fmt(3*n)}</strong>
          <span>${grades[gearGrade(id)]} · ${n}회 합성</span></div>
        <i class="toResult" aria-label="합성 후">➜</i>
        <div class="recipeResult"><div class="recipe">${icon(s,id+1)}</div>
          <strong>${gear[s][id+1]} ×${fmt(n)}</strong>
          <span>${grades[gearGrade(id+1)]}${plan.wear[s]===id+1?' · 착용 예정':''}</span></div>
        ${use?'<small>'+use+'</small>':''}</div>`;
    };
    const changes=parts.map((name,s)=>{
      const steps=plan.steps.filter(step=>step.slot===s);
      if(!steps.length)return '';
      const now=p.wear[s],after=plan.wear[s];
      const worn=now===after?'착용 유지 · '+gear[s][now]:'착용 변경 · '+gear[s][now]+' → '+gear[s][after];
      return head(name,worn)+steps.map(plate).join('');
    }).join('');
    let detail='';
    if(single){
      const {slot:s,id}=plan.steps[0];
      detail=block(head('합성 후 보유량','착용 장비 포함')+[id,id+1].map(i=>
        line(`<span class="mergeItem">${icon(s,i)}${gear[s][i]}</span>`,fmt(p.bag[s][i])+'개 → '+fmt(plan.bag[s][i])+'개')).join(''));
    }
    const summary=single?'':head('최종 획득 '+plan.list.reduce((n,r)=>n+r.qty,0)+'개','총 '+fmt(plan.count)+'회 합성')+
      '<div class="fusionLoot">'+plan.list.map(r=>`<div>${icon(r.slot,r.id)}<b>×${r.qty}</b>${gear[r.slot][r.id]}</div>`).join('')+'</div>';
    const warning=plan.steps.some(({slot:s,id})=>p.wear[s]===id&&!plan.bag[s][id]);
    const help=warning?'착용 중인 장비도 합성돼요. 위의 착용 변경을 확인하세요.':
      single?'같은 장비 3개를 한 단계 높은 장비 1개로 합쳐요.':'모든 부위에 적용돼요. 만든 장비도 3개가 모이면 다시 합쳐요.';
    screen('gear','일괄 합성',summary,changes?changes+detail:note('합성할 수 있는 장비가 없어요.'),
      (changes?note(help):'')+row(go('back','취소',true,'secondary')+go('combine',fmt(plan.count)+'회 합성하기',!!plan.count)),
      'fusionPreview'+(single?' oneBatch':''));
  }
  function prizes(list){
    return '<div class="prizes">'+list.map(r=>
      btn('inspect:'+r.slot+':'+r.id,`<span>${r.equipped?'장착':r.bonus?'확정':r.first?'신규':grades[r.grade]}</span>${gearIcon(r.slot,r.id)}${gear[r.slot][r.id]}${r.qty>1?'<b>×'+r.qty+'</b>':''}`,
        'prize grade'+r.grade+(r.bonus?' bonus':'')+(r.equipped||r.first?' won':''))).join('')+'</div>';
  }
  function mergeResult(){
    screen('gear','합성 결과',head('일괄 합성 '+fused.count+'회 완료','획득 '+fused.list.reduce((n,r)=>n+r.qty,0)+'개'),
      prizes(fused.list)+note('연속으로 합성한 장비는 최종 보유 수량이 늘어난 만큼 표시해요.'),row(go('back','확인')));
  }
  function salvageInfo(s,g){
    const n=p.bag[s][g],amount=salvageValue(p,s,g);
    const item=`<div class="inspect">${equipBox(s,g)}<div><small>${grades[gearGrade(g)]} · ${parts[s]}</small><h3>${gear[s][g]}</h3>${p.wear[s]===g?'착용 중인 1개는 남겨요.':'마지막 1개는 남겨요.'}</div></div>`;
    screen('gear','여분 분해',item,block(head('장비 1개 분해',chip(12,'강화석 +'+amount))+
      line('보유 장비',n+'개 → '+(n-1)+'개')+line('강화석','<b data-bind="previewOre"></b>'))+
      note('분해한 장비는 복구하거나 합성에 쓸 수 없어요. 부위 강화 단계는 유지돼요.'),
      row(go('back','취소',true,'secondary')+go('breakOne:'+s+':'+g,'1개 분해',!!amount,'releaseArt')));
  }
  function salvageResult(s,g){
    const loot=`<div class="salvageLoot">${jewel(12)}<h3>강화석 +${gearGrade(g)+1}개</h3></div>`;
    screen('gear','분해 완료','',loot+block(line(gear[s][g]+' 1개 분해',p.bag[s][g]+'개 남음')+line('보유 강화석','<b data-bind="ore"></b>')),row(go('back','확인')));
  }
  function forge(){
    const {stage,cap,progress,bonus,ready,max}=forgeState(p);
    const {s,worn}=forgeDisplay(p,slot),l=p.forge[slot],limit=l>=cap;
    const cost=forgeFee(p,slot),name=forgeNames[slot],chance=forgeOdds(p,slot);
    const nodes=[0,4,3,2,1,5].map(i=>{
      const {s,id,owned}=forgeDisplay(p,i);
      return `<button class="forgeNode grade${gearGrade(id)}${owned?'':' absent'}" data-menu="forgeSlot:${i}" aria-pressed="${slot===i}">
        ${gearIcon(s,id)}<span>${forgeNames[i]} +${p.forge[i]}</span></button>`;
    }).join('');
    const wheel=`<div class="forgeWheel">${nodes}
      <div class="forgeTotal${ready?' ready':''}" style="--total:${max?360:progress/forgeStep*360}deg">
        <strong>${stage}단계</strong><small>${max?'최고 단계':progress+' / '+forgeStep}</small></div></div>`;
    const help='<button class="forgeHelp" data-menu="forgeHelp" aria-label="장비 강화 도움말">?</button>';
    const title=head('장비 강화 '+help,chip(12,'강화석 <b data-bind="ore"></b>'));
    let detail,action;
    if(ready){
      detail=head('강화 '+(stage+1)+'단계 돌파','재료 소모 없음')+
        line('모든 부위 상한','+'+cap+'　→　<b>+'+(cap+4)+'</b>')+
        line('강화 효과','+'+bonus+'%　→　<b>+'+(bonus+10)+'%</b>');
      action=go('breakForge',(stage+1)+'단계 돌파',true,'notify');
    }else{
      detail=head(name+' +'+l+' / '+cap,worn?'장착 중':name+' 장착 시 적용')+
        line(gearNames[s],'+'+forgeValue(p,slot)+'%'+(limit?'':'　→　<b>+'+forgeValue(p,slot,l+1)+'%</b>'))+
        (limit?note(max?'최고 레벨에 도달했어요.':'다른 부위를 강화해 다음 단계로 돌파하세요.'):
          line('성공 확률 <b>'+chance+'%</b>',p.miss[slot]>=3?'이번 강화 확정 성공':'연속 실패 '+p.miss[slot]+' / 3'));
      action=limit?go('back',name+' 강화 한도 도달',false,'secondary'):
        go('strike','<span data-bind="strike"></span>'+chip(12,cost+'개'),p.ore>=cost);
    }
    screen('gear','장비 강화',title,wheel+block(detail),row(action),'smith');
  }
  function forgeHelp(){
    const {total,stage,cap,bonus}=forgeState(p);
    screen('gear','장비 강화 도움말',head('장비 강화',stage+'단계 · 합계 +'+total),
      block(`<p>검·도·권갑은 따로 강화해요. 같은 종류로 바꾸면 강화 레벨이 유지되고, 지금 장착한 종류만 능력치에 반영돼요.</p>
        <p>강화석은 적 30명 처치나 여분 장비 분해로 얻어요. 실패해도 레벨은 유지되고 강화석은 소모돼요. 같은 부위에서 연속 3회 실패하면 다음 강화는 반드시 성공해요.</p>
        <p>여섯 부위 레벨을 합쳐 +${forgeStep}마다 돌파할 수 있어요. 돌파하면 부위별 상한이 4씩, 강화 효과가 10%p씩 올라요.</p>`+
        line('현재 상한','+'+cap)+line('강화 효과','+'+bonus+'%')),row(go('back','확인')));
  }
  function partner(){
    const [name,effect,need]=friends[ally],ready=cleared(p)>=need;
    const list=`<div class="showGrid">${friends.map(([n],i)=>pick('ally:'+i,face('friend',i)+n,i===ally,p.friend===i?'isOn':'')).join('')}</div>`;
    screen('gear','동료',`<div class="landscape">${face('friend',ally)}<div><h3>${name}</h3>${effect}</div></div>`,
      list+row(go('allySet',ready?(ally===p.friend?'동행 중':ally?'동행하기':'혼자 다니기'):oneBased(need)+' 돌파 필요',ready&&ally!==p.friend))+note('동행 중인 한 명의 능력치가 전투에 적용돼요.'),gearTabs(1));
  }

  function formation(moving=-1,target=-1){
    const editing=moving>=0||target>=0;
    const open=activeDeck(p);
    const barTop=editing?head(target>=0?'아래에서 무공 선택':'장착할 자리 선택','편성 '+(p.preset+1)):
      head('무공 편성　'+open.filter(i=>i!==null).length+' / '+open.length+
        '<button class="lineageHelp" data-menu="legacy" aria-label="무공 등급과 계보, 보유 효과" title="무공 등급과 계보, 보유 효과">?</button>',tabRow('preset',presetNames,p.preset,'presets'));
    const cells=deck(p).map((id,k)=>{
      if(k>=open.length)return `<div class="slotWrap"><button class="deckCell empty locked" disabled
        aria-label="${k+1}번 무공 칸 · Lv.${slotLevels[k]}에 열림"><i>Lv.${slotLevels[k]}</i></button></div>`;
      const book=books[id];
      const key=moving>=0?'put:'+moving+':'+k:target>=0||!book?'choose:'+k:'detail:'+id;
      const text=book?artIcon(id):'<i>+</i>';
      const mark=target===k||moving===id;
      const remove=!editing&&book?`<button class="slotStep minus" data-menu="remove:${id}" aria-label="${k+1}번 ${book.name} 해제">−</button>`:'';
      const prompt=moving>=0?(book?'교체':'장착'):!book?'무공 고르기':'상세';
      return `<div class="slotWrap"><button class="deckCell${book?'':' empty'}${mark?' moving':''}" data-menu="${key}"
        aria-label="${k+1}번 ${book?book.name+' '+rankLabel(id):'빈칸'} ${prompt}" ${mark||target>=0&&book?'disabled':''}>${text}</button>${remove}</div>`;
    }).join('');
    return `<div class="formation${moving>=0?' placing':''}">${barTop}<div class="deckGrid">${cells}</div></div>`;
  }
  function scrolls(pos=-1){
    const ranked=pos>=0||bookView===1;
    const ids=ranked?rankedArts(p):studyOrder;
    const slots=activeDeck(p);
    const items=ids.map(i=>{
      const b=books[i];
      const {level,need,have}=bookProgress(p,i),req=requirements(p,i);
      const on=slots.indexOf(i);
      const label=level?have+' / '+need:req.ready?'습득 가능':req.prior===undefined?oneBased(req.stage)+' 돌파':
        p.level<req.lv?'Lv.'+req.lv:Math.floor(100*req.done/req.total)+'%';
      const meter=pos>=0?'':`<span class="artMeter">${level?bar(have,need):bar(req.done,req.total,'unlearned')}<small>${label}</small></span>`;
      const tag=level?`<span class="artState" aria-hidden="true">${on>=0?'<b>'+(on+1)+'</b>장착':'보유'}</span>`:'';
      const status=level?'Lv.'+level+(on>=0?' '+(on+1)+'번 칸 장착 중':' 보유 중, 미장착'):'미습득';
      const quick=pos<0&&level&&on<0?`<button class="slotStep plus" data-menu="equip:${i}" aria-label="${b.name} ${rankLabel(i)} 장착">+</button>`:'';
      const key=pos<0?'detail:'+i:'put:'+i+':'+pos;
      const card=`<button class="spell ${!level?'sealed ':''}${on>=0?'slotted ':''}${req.ready&&pos<0?'available notify':''}"
        aria-label="${b.name} ${rankLabel(i)} ${b.kind} ${status} ${pos>=0?'선택':(level?'비급 ':'')+label+' 상세'}" data-menu="${key}">
        ${artIcon(i,tag)}${meter}</button>`;
      return '<div class="slotWrap">'+card+quick+'</div>';
    }).join('');
    return `<div class="scrolls">${items}</div>`;
  }
  function legacy(){
    const track=studyPaths[branch],known=track.filter(([id])=>p.owned[id]).length;
    const paths=track.map(([id,lv],step)=>{
      const r=requirements(p,id),has=p.owned[id],b=books[id];
      const label=has?'습득 완료':r.ready?'배우기 ›':!r.reached?oneBased(r.stage)+' 돌파':!r.trained?'선행 필요':p.level<lv?'레벨 필요':'장비 필요';
      return btn('detail:'+id,`<b>Lv.${lv}</b>${artIcon(id)}<span aria-label="${b.name}">${bookGroups[step]} · ${b.kind}<small>${techniques[id].style||'지속 효과'}</small></span><em>${label}</em>`,
        'lesson '+(has?'learned':r.ready?'available':'later'));
    }).join('');
    const owned=p.owned.filter(Boolean).length;
    const key=grades.map((_,g)=>gradeBadge(g)).join('<i aria-hidden="true">›</i>');
    screen('book','무공 계보',head('무공 등급','총 '+owned+' / '+books.length+' 습득')+
      `<div class="gradeKey" aria-label="낮은 등급부터 높은 등급 순">${key}</div>`+
      tabRow('branch',schoolNames,branch,'lineages')+
      head(schoolNames[branch]+' 계보 · '+known+' / '+track.length+' 습득','강화하면 무공 레벨만 올라요'),
      paths,head('보유 효과','적 처치 경험치 +'+xpBonus(p)+'%')+
      note('배운 무공 한 종류당 +'+xpPerArt+'%예요. 편성하지 않아도 적용돼요. 강화해도 이 보너스는 그대로예요.'),'curriculum');
  }

  function library(){
    const n=p.owned.filter(Boolean).length,job=mainJob(p);
    const title=job.event==='mastery'?'무공 레벨 합계 '+job.count+' / '+job.goal:'무공 · Lv.'+p.level;
    const ready=studyOrder.filter(i=>requirements(p,i).ready);
    const upgrades=ready.filter(i=>p.owned[i]).length,lessons=ready.length-upgrades;
    const action=(key,label,count,color='')=>go(key,label+(count?' <small>'+count+'종</small>':''),true,color+(count?' notify':''));
    const tools=`<div class="subhead bookTools"><strong>습득 ${n} / ${books.length}</strong>
      ${tabRow('bookView',['전체','보유 등급순'],bookView,'bookOrder')}${chip(14,'수련점 '+p.insight)}</div>`;
    screen('book',title,formation()+tools,
      scrolls(),row(action('learnList','무공 배우기',lessons,'green')+action('upgradeList','무공 강화',upgrades)),'manuals');
  }
  function upgradeList(){
    const arts=rankedArts(p).map(id=>({id,...bookProgress(p,id)}));
    const list=arts.sort((a,b)=>a.left-b.left).map(({id,level,have,need,left})=>{
      const ready=left<=p.insight;
      const label=!left?'강화 가능':ready?'수련점 '+left+'점':'재료 부족';
      return btn('detail:'+id,`<b>Lv.${level}</b>${artIcon(id)}
        <span aria-label="${books[id].name}"><small>비급 ${have} / ${need}권</small>${bar(have,need)}</span><em>${label}</em>`,
        'lesson '+(ready?'available notify':''));
    }).join('');
    screen('book','무공 강화',head('무공 강화',chip(14,'수련점 '+p.insight))+
      note('무공을 눌러 강화 효과를 확인하세요. 부족한 비급은 수련점으로 채울 수 있어요.'),
      list||note('먼저 무공을 배워 주세요.'),row(go('back','무공으로',true,'secondary')),'curriculum upgrades');
  }
  function learnList(){
    const lessons=studyOrder.map(id=>({id,...requirements(p,id),known:!!p.owned[id]}));
    const missing=lessons.filter(r=>!r.known),available=missing.filter(r=>r.ready);
    const tabs=tabRow('lessons',['전체 '+lessons.length,'미습득 '+missing.length,'습득 가능 '+available.length],lessonFilter);
    const list=[lessons,missing,available][lessonFilter].map(r=>{
      const {id,lv,slot,grade,stage,known,ready}=r;
      const left=[];
      if(p.level<lv)left.push('Lv.'+lv+' 달성');
      if(!r.reached)left.push(oneBased(stage)+' 돌파');
      if(!r.trained)left.push('선행 무공 습득');
      if(r.prior!==undefined&&!r.equipment)left.push(r.advanced?'재료 장비 필요':grades[grade]+' '+parts[slot]+' 이상');
      if(r.advanced&&!p.pages[id])left.push('비급 필요');
      const detail=known?'무공 Lv.'+tier(p,id)+(assigned(p,id)?' · 편성 중':''):
        ready?'모든 조건 달성':left.slice(0,2).join(' · ')+(left.length>2?' 외 '+(left.length-2)+'개':'');
      const state=known?'습득 완료':ready?'배우기 ›':'조건 '+r.done+'/'+r.total;
      return btn('detail:'+id,`<b>Lv.${lv}</b>${artIcon(id)}
        <span aria-label="${books[id].name}"><small>${detail}</small></span><em>${state}</em>`,
        'lesson '+(known?'learned':ready?'available notify':p.level<lv?'later':''));
    }).join('');
    const empty=lessonFilter===2?'지금 배울 수 있는 무공이 없어요.':'모든 무공을 배웠어요!';
    screen('book','레벨별 무공 습득',head('캐릭터 Lv.'+p.level,'습득 '+(lessons.length-missing.length)+' / '+lessons.length)+tabs,
      list||note(empty),row(go('back','무공으로',true,'secondary')),'curriculum');
  }
  function place(i){
    const active=assigned(p,i),b=books[i];
    const detail=`<div class="pickedArt" aria-label="${b.name} ${rankLabel(i)}">${artIcon(i)}
      <span>${active?'위에서 자리를 바꿀 무공이나 빈칸을 누르세요.':'위에서 교체할 무공을 누르세요.'}</span></div>`;
    screen('book','무공 편성',formation(i),detail,row(go('back','취소',true,'secondary')),'manuals selecting');
  }
  function choose(i){
    screen('book','무공 편성',formation(-1,i)+head(i+1+'번 칸에 장착','보유 무공 · 높은 등급순'),
      scrolls(i),row(go('back','취소',true,'secondary')+go('learnList','무공 배우기')),'manuals choosing');
  }
  const directionalHeight=(id,d)=>d%4===0?(id===4?666:id===2?492:360):d%2&&id!==4?756:900;
  function detail(i){
    const a=techniques[i],b=books[i],{have,level,need,left}=bookProgress(p,i),is=assigned(p,i);
    const on=level?pick('auto:'+i,'자동 사용 '+(p.autoArts[i]?'켬':'끔'),p.autoArts[i]):'';
    const top=`<div class="manualTitle"><button data-menu="adjacent:-1" aria-label="이전 무공">‹</button>
      ${artIcon(i)}<div><h3>${gradeBadge(artGrade(i))}${b.name}</h3>
      <small>${b.kind}${level?' Lv.'+level:''} · 재사용 ${Number((a.cd*stats(p).cooldown).toFixed(1))}초</small></div>${on}
      <button data-menu="adjacent:1" aria-label="다음 무공">›</button></div>`;
    const tracks=i===seekerId||[30,38,39,48,51].includes(i);
    const caption=i===seekerId||i===30||i===39||i===48?'분산 추적':'이동 표적';
    const turns=[0,2,4,26,44,50].includes(i),height=i===2||i===4||i===26?directionalHeight(i,dir):i===3||i===50?704:i===40?468:[48,49,51,53].includes(i)?609:i===44?540:i===43?423:360;
    const hear=p.sound&&p.effects;
    const loop=`<div class="spar"><button data-do="audio:effects" class="hear" aria-pressed="${hear}">효과음 ${hear?'켬':'끔'}</button><canvas id="demonstration" width="900" height="${height}" aria-label="${b.name} 시연"></canvas>${turns?btn('turn:'+i,'방향 바꾸기 ⟳'):tracks?btn('pursuit:'+i,(scene?pursuitScenes[scene]:caption)+' ⟳','pursuit'):''}</div>`;
    const {lv,slot:s,grade,equipment,ready,stage,reached,trained,prior}=requirements(p,i);
    const sun=i===3?sunStats(level):null;
    const metric=i===4?'첫 반경 '+a.radius:sun?'열기 반경 '+sun.radius+' · 폭발 반경 '+sun.blastRadius:i===26?'관통 '+fingerRay.reach:i>=18?(i===32?'연쇄 거리 ':i===18||i===19||i===33?'폭 ':i===30?'추적 거리 ':'반경 ')+
      (i===30?a.range:[18,19,33].includes(i)?Math.round((i===33?1.68:2)*a.radius):a.radius):a.radius?'반경 '+a.radius:i===2?'관통 '+sixSwords.reach:'사거리 '+a.range;
    const plus=Number(isSupport(i)&&is);
    let actions,lesson;
    if(level){
      lesson=line('강화 비급 '+have+' / '+need+'권',left?(ready?'수련점 '+left+'점으로 보충 가능':left+'권 부족'):'강화 가능')+bar(have,need)+
        line(is?(deck(p).indexOf(i)+1)+'번 장착 중':'미장착',is?btn('place:'+i,'위치 변경 ›','subtle'):'장착하면 전투에서 사용해요.');
      actions=go((left?'fund:':'upgrade:')+i,left?(ready?'강화 재료 확인':'재료 보기'):'비급 '+need+'권으로 강화',true,ready?'green notify':'green')+
        go((is?'remove:':'equip:')+i,is?'해제':'장착',true,is?'releaseArt':'');
    }else if(prior===undefined){
      lesson=note(ready?'재료 없이 바로 배울 수 있어요.':oneBased(stage)+' 관문을 돌파한 뒤 여기서 배울 수 있어요.');
      actions=ready?go('learnNow:'+i,'배우기',true,'green notify'):go('exitBook',oneBased(stage)+' 돌파하러 가기');
    }else{
      const {item,advanced,copies}=requirements(p,i);
      const tile=(key,img,name,text,ok)=>`<button data-menu="${key}" class="${ok?'met':'lack'}">${img}
        <span>${name}</span><b>${text}</b></button>`;
      const material=advanced?gear[s][item]:grades[grade]+' '+parts[s]+' 이상';
      lesson=`<div class="learnTiles">
        ${tile('exitBook',artIcon(i),advanced?'비급':'관문',advanced?have+' / 1':oneBased(stage),reached&&(!advanced||have>0))}
        ${tile('source:'+i,gearIcon(s,item??grade),material,advanced?'여분 '+copies+' / 1':equipment?'보유':'획득처 ›',equipment)}
        ${tile('char:0',jewel(14),'레벨',p.level+' / '+lv,p.level>=lv)}
        ${tile('detail:'+prior,artIcon(prior),'선행 무공',trained?'습득':'확인 ›',trained)}
      </div>`;
      if(advanced&&!reached)lesson+=note(oneBased(stage)+' 관문 돌파 시 비급 1권을 받아요.');
      actions=ready?go((advanced?'study:':'learnNow:')+i,advanced?'재료 확인 후 배우기':'배우기',true,'green notify'):
        !reached?go('exitBook',oneBased(stage)+' 돌파하러 가기'):
        !trained?go('detail:'+prior,books[prior].name+' 먼저 보기'):
        p.level<lv?go('char:0','캐릭터 레벨 올리기'):!equipment?go('source:'+i,'장비 획득처 보기'):go('exitBook','비급 얻으러 가기');
    }
    const manual=loop+block(line(art(i,Math.max(1,level)+plus),metric)+
      (!isSupport(i)?line('강화당 기본 위력 +'+Math.round(100*artRate(i))+'%',level?'다음 '+art(i,level+1):'습득 Lv.'+lv):'')+
      (i>=18||i===4?line('준비 '+a.wind+'초 · 연출 약 '+a.span+'초',i===30?'최대 '+a.hits+'발':'사거리 '+a.range):'')+
      `<p>${a.style?`<b class="artStyle">${a.style}</b> · `:''}${a.note}${sun?' (최대 '+sun.heal+' 회복)':''}</p>`+
      (statusText(i)?`<div class="condition">${statusText(i)}</div>`:'')+
      (isSupport(i)?note('지속 효과 · '+passives[i-5]+(is?' 편성 보너스 +1 적용 중':'')):'')+lesson);
    screen('book',level?'무공 관리':'무공 습득',top,manual,row(actions),'singleArt');
    demo(i,turns?dir:tracks?scene:0);
}
  function fund(i){
    const {level,have,need,left}=bookProgress(p,i),name=books[i].name;
    const bonus=Number(isSupport(i)&&assigned(p,i)),enough=left>0&&p.insight>=left;
    const top=`<div class="manualTitle">${artIcon(i)}<div><h3>${name} 강화</h3>Lv.${level} → Lv.${level+1}</div></div>`;
    const cost=(have?'비급 '+have+'권 + ':'')+'수련점 '+left+'점';
    const material=block(line('현재',art(i,level+bonus))+line('강화 후',art(i,level+1+bonus)))+
      block(head('강화 재료','비급 '+need+'권 필요')+
        line(name+' 비급',have+' / '+need+'권')+bar(have,need)+
        line(chip(14,'수련점 '+fmt(p.insight)+'점 보유'),left+'점 필요')+
        note('부족한 비급 '+left+'권을 수련점으로 채워요. 1권당 1점이 들어요.'));
    const action=go('points:'+i,enough?cost+'으로 강화':'수련점 '+(left-p.insight)+'점 부족',enough);
    screen('book','무공 강화',top,material+note('관문에서 비급을 얻을 수 있어요. 두목을 쓰러뜨리거나 장비를 10회 소환하면 수련점 1점을 받아요.'),
      row(go('back','돌아가기',true,'secondary')+action),'manualCost');
  }
  function study(i){
    const {item,slot:s,ready,copies}=requirements(p,i);
    const cost=`<div class="consume">${artIcon(i)}<span>${books[i].name} 비급</span>${p.pages[i]} → ${p.pages[i]-1}</div>
      <div class="consume">${gearIcon(s,item)}<span>${gear[s][item]} 여분</span>${copies} → ${copies-1}</div>`;
    screen('book','습득 확인',head(books[i].name+' 습득','Lv.1'),block(cost)+
      note('비급 1권과 장비 1개를 소모해요. 착용 중인 장비는 그대로 남아요.'),
      row(go('back','취소',true,'secondary')+go('useMaterials:'+i,'소모하고 배우기',ready)));
  }
  const category=s=>Math.min(s+1,3);
  function source(i){
    const {item,slot:s,grade,equipment,copies,advanced}=requirements(p,i);
    const id=item??grade;
    const name=advanced?gear[s][item]:grades[grade]+' '+parts[s]+' 이상';
    const intro=`<div class="manualTitle">${gearIcon(s,id)}<div><h3>${name}</h3>
      <small>${books[i].name} · ${advanced?'여분 '+copies+' / 1':equipment?'보유':'미보유'}</small></div></div>`;
    const path=(key,icon,title,desc)=>btn(key,icon+`<span>${title}<small>${desc}</small></span><b>›</b>`,'sourceRow');
    const guide=path('seek:'+i,gearIcon(s,id),slots[category(s)]+' 소환','확률에 따라 장비 획득')+
      path('inventory:'+s,gearIcon(s,p.wear[s]),'보유 장비',parts[s]+' 목록 확인')+
      (grade?path('merge',gearIcon(s,id-1),'장비 합성',gear[s][id-1]+' 3개로 '+gear[s][id]+' 1개'):'');
    screen('book',name+' 획득처',intro,guide,
      note(advanced?'같은 장비의 여분 1개가 필요해요. 착용 중인 1개는 제외돼요.':'조건에 맞는 장비를 보유하면 돼요. 배우고 나서도 남아요.'));
  }
  function market(){
    const lv=drawLevel(p,shop),partial=p.draws[shop]%10,price=summonPrice(shop);
    const stone=n=>`<span class="cash"><i class="crystal"></i>${fmt(n)}</span>`;
    const target=stack.findLast(entry=>entry.route.startsWith('source:'));
    const id=target?Number(target.route.split(':')[1]):-1;
    const req=target?requirements(p,id):null;
    const goal=target&&category(req.slot)===shop;
    const top=`<div class="shopTools">${btn('rates','확률 보기','rateLink')}
      <button data-do="supply" aria-label="소환석 받기">${stone(p.stones)}<b>＋</b></button></div>`;
    const scene=`<div class="vaultScene"><div class="radiance"></div></div>`;
    const loot=`<div class="lootScene">${head('소환 결과'+(items.some(r=>r.study)?' · 수련점 +1':''),btn('clearLoot','닫기 ×','closeLoot'))}${prizes(items)}</div>`;
    const detail=goal?btn('returnArt:'+id,gearIcon(req.slot,req.item??req.grade)+(req.equipment?'조건 달성 · 무공으로':'습득 조건 보기')+' ›','goalLink'):
      items.length?btn('inventory:'+items[0].slot,'장비 보기 ›','goalLink'):'';
    const meter=`<div class="summonSummary"><div><strong>${slots[shop]} 소환</strong>${detail}</div>
      <div class="summonMeter"><b>Lv.${lv}</b>${bar(partial,10,'ten')}<span>${partial} / 10</span></div>
      <small>${10-partial}회 뒤 ${grades[bonusRank(lv)]} 이상 확정</small></div>`;
    const buttons=row([1,10].map(n=>go('draw:'+n,`<strong>${n}회 소환</strong>${stone(price*n)}`,p.stones>=price*n,n===1?'green':'')).join(''));
    screen('shop','소환',top,(items.length?loot:scene)+meter,buttons+tabRow('store',slots.slice(1),shop-1),'market');
  }
  function rates(level){
    const current=drawLevel(p,shop);
    if(!level)level=current;
    const rows=grades.map((name,i)=>{
      const chance=bonus=>(100*drawOdds(level,i,bonus)).toFixed(3)+'%';
      return `<div>${gearIcon(shop-1,i)}${name}</div><span>${chance(false)}</span><span>${chance(true)}</span>`;
    });
    const turn=d=>btn('seeRate:'+(level+d),d<0?'‹':'›','rateStep',level+d>0&&level+d<=10);
    const heading=`<div class="rateHeader">${turn(-1)}<div>${slots[shop]} 소환 Lv.${level}
      <small>${level===current?'현재 레벨':'미리보기 · 현재 Lv.'+current}</small></div>${turn(1)}</div>`;
    screen('shop','소환 확률',heading,
      `<div class="rates"><b>등급</b><b>일반 소환</b><b>매 10번째</b>${rows.join('')}</div>`+
      note('종류별로 10회마다 레벨이 올라요. 최대 Lv.10까지, 한 번씩 소환해도 10번째는 표 오른쪽 확률이 적용돼요.')+
      note((shop===3?'옥패와 반지가 각각 50%예요. ':'')+'같은 부위·등급 안에서 세 종류가 나올 확률은 각각 1/3이에요.'),
      head('다음 확정까지 '+(10-p.draws[shop]%10)+'회','전체 소환 '+(10-p.draws[0]%10)+'회 뒤 수련점 +1'));
  }
  function commit(text,rebuild=true){
    const ok=save(p);refresh();sound('up');
    if(rebuild)render();
    if(!ok)info('저장 공간을 확인해 주세요');else if(text)info(text);
  }
  function command(key){
    const [op,a,b]=key.split(':'),i=Number(a),j=Number(b);
    sound('ui');
    switch(op){
      case 'back':previous();return;
      case 'char':
        if(i===3)chooseExam();
        navigate('char:'+i,route.startsWith('char:'));return;
      case 'catalog':navigate('collection:'+i,true);return;
      case 'seeRate':if(i>0&&i<=10)navigate('rates:'+i,true);return;
      case 'legacy':
        if(stack.at(-1)?.route==='legacy'){previous();return}
        navigate('legacy');return;
      case 'profile':case 'sets':case 'rates':case 'merge':case 'collection':case 'source':case 'study':navigate(key);return;
      case 'dress':skin=p.skin;navigate('dress');return;
      case 'try':if(route==='mount')mount=i;else {skin=i;loadForms(i)}render();return;
      case 'outfit':
        if(route==='mount')p.ride=mount;else {p.skin=skin;loadForms(skin)}
        commit('꾸미기 적용 완료');return;
      case 'levelUp':
        if(levelUp(p)){
          const unlocked=studyOrder.some(id=>syllabus[id][1]===p.level&&!p.owned[id]&&requirements(p,id).ready);
          const slot=slotLevels.includes(p.level)?' · '+openSlots(p)+'번 무공 칸 열림':'';
          commit(unlocked?'':'연우 Lv.'+p.level+' 달성! · 성장점 +1'+slot);
          if(unlocked)navigate('learnable');
        }
        return;
      case 'train':{
        const old=stats(p).strength,rate=trainingRate[i];
        if(train(p,i))commit(powerNames[i]+' '+powerText(i,rate)+' · 전투력 +'+(stats(p).strength-old));
        return;
      }
      case 'attribute':attribute=i;render(0);return;
      case 'point':case 'pointMax':{
        if(route!=='char:1'||i!==attribute)return;
        const amount=investGrowth(p,i,op==='pointMax');
        if(amount){
          const {ready,levels}=growthState(p);
          commit(ready?'여섯 능력치 완성 · 승급 가능':growthNames[i]+' +'+amount+' · '+levels[i]+'/'+growthCap);
        }
        return;
      }
      case 'advanceGrowth':
        if(route==='char:1'&&advanceGrowth(p)){
          attribute=-1;
          commit('성장 '+(p.growthBreaks+1)+'단계 · 공격력과 체력 +'+growthBonus+'%');
          playMenuEffect(body,'growth',sound);
        }
        return;
      case 'refund':if(p.growth.some(Boolean))navigate('refund');return;
      case 'confirmRefund':
        if(route==='refund'){refundGrowth(p);attribute=-1;previous();commit('성장점을 모두 돌려받았어요')}
        return;
      case 'ascend':
        if(cleared(p)>=ranks[p.rank+1]){
          beforeAscent=stats(p);
          p.rank++;
          if(p.rank===1)p.options.fill(2);
          commit('',false);navigate('ascended');
        }return;
      case 'optionRates':navigate(key,route.startsWith('optionRates:'));return;
      case 'option':if(selectOptions(p,i)){save(p);refresh();render()}return;
      case 'lock':p.locks[i]=!p.locks[i];save(p);render();return;
      case 'roll':
        if(!roll(p)){info('열린 옵션이 필요해요');return}
        commit('');
        body.querySelectorAll('.optList button:not(.keep)').forEach((b,k)=>{
          b.style.setProperty('--i',k);b.classList.add('renewed');
        });
        return;
      case 'tier':
        if(i>=1&&i<=lastRank){jobTier=i;render(0)}
        return;
      case 'examPath':
        if(i>=1&&i<=3){jobPath=i;render()}
        return;
      case 'examHelp':navigate(key);return;
      case 'exam':
        if(examState(p,jobPath,jobTier)?.open)navigate('exam');
        return;
      case 'beginExam':case 'retryExam':{
        const retry=op==='retryExam';
        if(route!==(retry?'examEnd':'exam')||(retry&&!report.reason))return;
        const run=prepareExam(p,retry?report.run.path:jobPath);
        if(run)launchExam(run);
        return;
      }
      case 'seal':
        beforeAscent=stats(p);
        if(!commitCareer(p,claimSeal(p,i))){info('승급을 저장할 수 없어요');return}
        chooseExam();refresh();navigate('promoted');return;
      case 'path':
        if(!licensed(p,i)||p.path===i)return;
        if(!commitCareer(p,{...p,path:i})){info('전직을 저장할 수 없어요');return}
        refresh();render();sound('up');info(pathTitle(p)+' 전직 완료');return;
      case 'eqpage':
        ally=p.friend;mount=p.ride;
        navigate(['armory','friend','mount'][i],true);return;
      case 'part':case 'forgeSlot':slot=i;render(0);return;
      case 'inspect':navigate('gear:'+i+':'+j,route.startsWith('gear:'));return;
      case 'inventory':navigate('armory',false,{slot:i});return;
      case 'seek':navigate('market',false,{shop:category(requirements(p,i).slot),items:[]});return;
      case 'returnArt':{
        const index=stack.findLastIndex(entry=>entry.route==='art:'+i);
        if(index>=0){stack.length=index+1;previous()}
        return;
      }
      case 'best':{
        const count=best(p);
        if(count)commit(count+'부위 자동 장착 완료');
        return;
      }
      case 'wear':if(equip(p,i,j))commit(gear[i][j]+' 장착');return;
      case 'combine':{
        if(route!=='merge')return;
        const plan=fusionPlan(p);
        if(!combine(p,plan))return;
        const {slot:s,id}=plan.steps[0];
        fused={count:plan.count,list:plan.list};refresh();navigate('fused',true);
        playMenuEffect(active(),'fusion',sound,gearIcon(s,id));return;
      }
      case 'salvage':if(salvageValue(p,i,j))navigate(key);return;
      case 'breakOne':{
        if(route!=='salvage:'+i+':'+j)return;
        if(!salvage(p,i,j)){info('여분 장비와 저장 공간을 확인해 주세요');return}
        refresh();navigate('salvaged:'+i+':'+j,true);
        playMenuEffect(active(),'salvage',sound,gearIcon(i,j));return;
      }
      case 'forge':navigate('forge',false,{slot:i});return;
      case 'forgeHelp':navigate('forgeHelp');return;
      case 'breakForge':
        if(route==='forge'&&advanceForge(p))commit('돌파 성공 · 강화 효과 +'+forgeState(p).bonus+'%');
        return;
      case 'strike':{
        if(route!=='forge')return;
        const level=p.forge[slot],msg=enhance(p,slot);
        if(!msg)return;
        const ok=save(p);refresh();render();info(ok?msg:'저장 공간을 확인해 주세요');
        playMenuEffect(active(),p.forge[slot]>level?'success':'fail',sound);return;
      }
      case 'ally':ally=i;render();return;
      case 'allySet':if(cleared(p)>=friends[ally][2]){p.friend=ally;commit('동료 변경 완료')}return;
      case 'preset':p.preset=i;save(p);refresh();render();return;
      case 'bookView':bookView=i;render(0);return;
      case 'detail':
        if(route==='learnable')home('book');
        dir=0;scene=0;navigate('art:'+i);return;
      case 'adjacent':{
        const current=Number(route.split(':')[1]);
        const ids=bookView&&stack.at(-1)?.route==='library'&&p.owned[current]?rankedArts(p):studyOrder;
        const index=ids.indexOf(current);
        dir=0;scene=0;navigate('art:'+ids[(index+i+ids.length)%ids.length],true);return;
      }
      case 'equip':{
        if(!p.owned[i]||assigned(p,i))return;
        const empty=activeDeck(p).indexOf(null);
        if(empty>=0)finishSlot(i,empty);
        else navigate('place:'+i);
        return;
      }
      case 'place':navigate(key);return;
      case 'choose':if(i>=0&&i<openSlots(p))navigate(key,route.startsWith('choose:'));return;
      case 'put':finishSlot(i,j);return;
      case 'remove':if(assigned(p,i))finishSlot(i,deck(p).indexOf(i),true);return;
      case 'turn':
        dir=(dir+1)%8;
        if(i===2||i===4||i===26)active().querySelector('#demonstration').height=directionalHeight(i,dir);
        demo(i,dir);return;
      case 'pursuit':
        scene=(scene+1)%pursuitScenes.length;
        active().querySelector('.pursuit').textContent=(scene||i===seekerId||i===30||i===39||i===48?pursuitScenes[scene]:'이동 표적')+' ⟳';
        demo(i,scene);return;
      case 'auto':p.autoArts[i]=!p.autoArts[i];save(p);render();return;
      case 'learnList':
        if(stack.at(-1)?.route==='learnList'){previous();return}
        lessonFilter=studyOrder.some(id=>!p.owned[id]&&requirements(p,id).ready)?2:p.owned.some(n=>!n)?1:0;navigate('learnList');return;
      case 'branch':branch=i;render(0);return;
      case 'lessons':lessonFilter=i;render(0);return;
      case 'library':case 'upgradeList':case 'fund':navigate(key);return;
      case 'exitBook':exit();return;
      case 'learnNow':case 'useMaterials':case 'upgrade':case 'points':{
        if(op==='learnNow'&&route!=='art:'+i)return;
        if(op==='useMaterials'&&route!=='study:'+i)return;
        if(op==='points'&&route!=='fund:'+i)return;
        const fund=op==='useMaterials'?'materials':op==='points'?'insight':'';
        if((op==='learnNow'||op==='useMaterials')===!!p.owned[i])return;
        if(learn(p,i,fund)){
          if(fund)previous();
          if(op==='learnNow'||op==='useMaterials'){
            commit('');
            const list=active().querySelector('.singleArt .shelf');
            if(list){list.insertAdjacentHTML('afterbegin',artBanner(p,i));list.scrollTop=0}
            sound('learn');
          }else{
            commit(books[i].name+' Lv.'+tier(p,i)+' 강화 완료!');
            playMenuEffect(active(),'study',sound);
          }
        }
        return;
      }
      case 'store':shop=i+1;items=[];render(0);return;
      case 'clearLoot':items=[];render(0);return;
      case 'draw':{
        const result=draw(p,shop,i);
        if(result.length){items=result;refresh();render(0);playMenuEffect(body,'summon',sound)}
        return;
      }
    }
  }
  function direct(i){
    home('book');if(i!==undefined)command('detail:'+i);
  }
  back.onclick=previous;
  return {home,direct,sync,reset,command,previous,examResult};
}

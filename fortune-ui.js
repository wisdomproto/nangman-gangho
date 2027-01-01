import {requirement} from './chapter-unlocks.js';
import {fortuneBookOpen,receiveFortune,fortunes,nextFortune,hasFortune,openFortunes,huntInterval,discoveryChance,guaranteedRoll} from './fortunes.js';
import {moonPower,moonCadence,moonDelay,healingThreshold,healingRate,healingDelay} from './fortune-combat.js';
import {hermitLesson} from './rivals.js';
import {loadRival,portraitRival} from './rival-art.js';
import {atlas,loadArt} from './actors.js';
import {prepareSpirits} from './render.js';
import {beginFortune} from './fortune-trial.js';
import {fortuneReel} from './fortune-reel.js';

const stories={
  cave:{title:'절벽 아래의 동굴',short:'폭포 뒤 동굴',role:'숨은 무공',name:'잔월비검',
    text:'폭포가 걷히자 허공에 검 한 자루가 떠올랐다. 바위에 남은 검흔을 손끝으로 따라 그리니, 물에 비친 달이 둘로 갈라졌다.',
    effect:`공격 무공을 ${moonCadence}번 쓰면 가까운 적 하나에게 위력 ${moonPower}의 비검을 날려요. 적이 먼저 쓰러지면 가까운 적을 다시 노려요.`,
    rule:`편성 없이 자동 발동 · 재사용 ${moonDelay}초`},
  doctor:{title:'떠돌이 신의',short:'대숲의 신의',role:'특별한 체질',name:'청명지체',
    text:'“맥이 뒤엉켰네요. 이 환약을 삼키고 깊이 숨을 들이쉬어요.” 대숲을 울리던 바람 소리가 손끝에서 또렷하게 느껴졌다.',
    effect:`피격 후 체력이 ${healingThreshold}% 이하면 최대 체력의 ${healingRate}%를 회복해요. 쓰러지면 발동하지 않아요.`,
    rule:`전투마다 한 번 · 기본 전장에서는 ${healingDelay}초마다`},
  hermit:{title:'은둔 고수와의 만남',short:'구름 위 비무',role:'절기 초식',name:'추혼식',act:'무허와 비무',
    text:'“하나를 쓰러뜨린 뒤 남은 힘은 어디로 가느냐?” 노인은 허공에 손을 뻗었다. 산등성이의 낙엽이 하나씩 허공에서 흩어졌다.',
    effect:'한 적을 집중 공격하다 쓰러뜨리면 남은 타격을 다음 적에게 이어가요. 최대 5명까지 추적해요.',
    rule:'절기마다 선택 가능 · 총 위력과 재사용 시간 유지'},
  spirit:{title:'신비한 영물',short:'달밤의 영물',role:'희귀 동료',name:'비취룡 소옥',
    text:'연잎 아래서 작은 뿔이 쏙 올라왔다. 눈이 마주치자 녀석은 달빛을 한 움큼 물고 연우의 어깨에 머리를 부볐다.',
    effect:'공격력 +2%, 체력 +5%. 비취빛 숨결로 앞쪽의 적을 휩쓸어요.',
    rule:'장비 → 동료에서 한 명만 동행 가능'}
};
const button=(key,title,style='green')=>`<button class="go ${style}" data-do="${key}">${title}</button>`;
const picture=id=>`<div class="fateArt ${id}" aria-hidden="true"></div>`;

export function fortuneMenu({p,invitation,content,show,save,sound,say,refresh,launch,preview}){
  const label=invitation.querySelector('small'),icon=invitation.querySelector('canvas');
  let shown='';
  function hud(g){
    const id=nextFortune(p);
    const invited=openFortunes(p)&&p.rivalWins&&!Object.hasOwn(p.signatureForms,0);
    const pending=p.encounters.found.length-p.encounters.done.length;
    const key=g.lane?'':id?id+pending:(invited?'invitation':'');
    if(shown===key)return;
    shown=key;invitation.hidden=!key;
    if(!key)return;
    if(id&&pending>1)invitation.dataset.count=pending;
    else delete invitation.dataset.count;
    invitation.classList.toggle('discovered',!!id);
    label.textContent=(stories[id]?.short??'연비의 초대')+' ›';
    const c=icon.getContext('2d');
    c.clearRect(0,0,132,132);
    if(id){
      loadArt(['encounters']).then(()=>{
        if(shown!==key)return;
        const img=atlas.encounters,i=fortunes.indexOf(id),w=img.width/2,h=img.height/2;
        const cx=(i%2+[.5,.46,.53,.51][i])*w;
        c.drawImage(img,cx-h*.455,Math.floor(i/2)*h+h*.025,h*.91,h*.91,0,0,132,132);
      }).catch(()=>{});
    }else loadRival(0).then(()=>{if(shown===key)portraitRival(icon,0)}).catch(()=>{});
  }
  function book(){
    if(!fortuneBookOpen(p))return;
    const {found,done,kills,misses}=p.encounters,all=found.length===fortunes.length;
    const list=fortunes.map(id=>{
      const s=stories[id],seen=found.includes(id),got=done.includes(id);
      return `<button class="fateEntry ${seen&&!got?'ready':''}" data-do="fortune:${id}" ${seen?'':'disabled'}>
        ${seen?picture(id):'<span class="fateSeal">?</span>'}
        <span>${s.title}<small>${seen?s.role+' · '+s.name:s.role}</small></span>
        <b>${got?(id==='cave'||id==='doctor'?'자동 발동 ›':'상세 ›'):seen?'만나기 ›':'미발견'}</b></button>`;
    }).join('');
    const progress=all?`<p>${done.length===fortunes.length?'네 인연을 모두 맺었어요. 각 이야기를 다시 볼 수 있어요.':'발견한 기연은 언제든 다시 열 수 있어요.'}</p>`:
      !openFortunes(p)?`<p>발견한 기연은 그대로예요. ${requirement('fortunes')} 후 새 기연을 만날 수 있어요.</p>`:
      `<div class="fateProgress"><b>기본 전장 사냥</b><strong>${kills.toLocaleString('ko-KR')} / ${huntInterval.toLocaleString('ko-KR')}명</strong>
        <progress value="${kills}" max="${huntInterval}"></progress>
        <small>다음 발견 확률 ${misses+1===guaranteedRoll?100:discoveryChance*100}% · 늦어도 ${guaranteedRoll-misses}번 안에 새 기연을 만나요.</small></div>`;
    show('fortune','기연록 · '+done.length+' / '+fortunes.length,`<div class="album fates">${progress}${list}
      <div class="foot">${button('dungeons','‹ 강호','secondary')}${button('resume','전장으로')}</div></div>`);
  }
  function scene(id,{reward=false,reason='',elapsed}={}){
    if(!fortuneBookOpen(p)||!p.encounters.found.includes(id))return;
    const s=stories[id],done=hasFortune(p,id),duel=id==='hermit';
    const trial=!done&&!duel,reel=done&&(id==='cave'||id==='doctor');
    const action=done?duel?(p.rivalWins?button('fortune:form','초식 선택'):button('rivals','비무첩 열기')):
      id==='spirit'?button('fortune:friend','동료 선택'):id==='cave'?button('fortune:library','무공에서 보기'):button('resume','전장으로'):
      duel?button('fortune:fight',reason?'다시 겨루기':s.act):button('resume','나중에','secondary');
    const note=reason||reward&&(duel?'비무 승리 · '+elapsed+'초':s.name+(reel?' · 영구 적용':' 합류'));
    const rule=duel&&!done?'45초 안에 무허를 이기세요.':
      duel&&!p.rivalWins?'비무첩에서 첫 절기를 전수받으면 적용할 수 있어요.':s.rule;
    show('fortune',s.title,`<div class="album fateScene ${reward?'fateWon':''}">
      <div class="fatePainting">${reel?'<canvas class="fateDemo" width="804" height="442"></canvas>':picture(id)}
        ${trial?'<div class="fateTrial '+id+'"></div>':'<span>'+(reel?(id==='cave'?'공격 무공 '+moonCadence+'회째 · 잔월비검':'체력 '+healingThreshold+'% 이하 · 청명지체'):done?'인연을 맺다':'기연 발견')+'</span>'}</div>
      ${trial?'<div role="status" class="fatePrompt"></div>':''}
      ${note?`<p class="fateNote ${reason?'failed':''}" role="status">${note}</p>`:`<p class="fateStory">${s.text}</p>`}
      <div class="fateReward"><span>${s.role}</span> <b>${s.name}</b><p>${s.effect}</p><small>${rule}</small></div>
      ${done?'<p class="fateWhere">강호 › 기연록 › '+s.title+(id==='cave'?'<br>무공의 잔월비검을 누르면 발동 장면을 다시 볼 수 있어요.':'')+'</p>':''}
      <div class="foot">${button('fortune:book','기연록','secondary')}${action}</div></div>`);
    if(trial)beginFortune(id,content.querySelector('.fateTrial'),content.querySelector('.fatePrompt'),sound,()=>claim(id));
    if(reel)preview(fortuneReel(content.querySelector('.fateDemo'),id));
  }
  function claim(id,elapsed){
    if(!receiveFortune(p,id,save,elapsed!==undefined)){scene(id);say('저장하지 못했어요. 다시 시도하세요.');return}
    refresh();sound(id==='hermit'?'towerClear':'learn');
    scene(id,{reward:true,elapsed});
  }
  async function fight(){
    const run=hermitLesson(p),go=content.querySelector('[data-do="fortune:fight"]');
    if(!run||!go||go.disabled)return;
    go.disabled=true;go.textContent='비무 준비 중…';
    try{
      await loadRival(run.rival);
      if(!go.isConnected)return;
      prepareSpirits();launch(run);
    }catch{
      if(go.isConnected){go.disabled=false;go.textContent='다시 불러오기';say('비무를 준비하지 못했어요')}
    }
  }
  function command(value){
    if(!fortuneBookOpen(p))return;
    if(value==='book')book();
    else if(fortunes.includes(value))scene(value);
    else if(value==='fight')fight();
  }
  function result(reason,elapsed){
    if(!reason)return claim('hermit',elapsed);
    sound('defeat');scene('hermit',{reason});
  }
  return {hud,scene,command,result};
}

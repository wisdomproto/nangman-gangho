import {rivals,volumes,rivalRun,prize,settleRival,rivalsOpen,signaturesOpen,equipSignature,learnedSignature,forms,signatureForm,chooseForm,canUseForm} from './rivals.js';
import {portraitRival,loadRival} from './rival-art.js';
import {Battle} from './combat.js';
import {castDuel} from './duel.js';
import {castSignature,signatureStats} from './signature.js';
import {previewHD} from './hd-effects.js';
import {paint,prepareSpirits} from './render.js';

export function sparring(canvas,p,id,move,ally=false,group=false){
  previewHD('rival'+id);
  const run=rivalRun(id),art=run.arts[move];
  const g=new Battle({...p,signature:ally?id:null,auto:false,damageNumbers:false,screenShake:false});
  let until;
  function reset(){
    g.begin(true,true,run,0);
    g.hero.x=350;g.hero.hp=g.status.max=1e8;g.boss.x=532;g.boss.hp=g.boss.max=1e9;
    g.cooldown=Infinity;
    if(ally){
      // A neutral target makes the friendly echo easy to distinguish.
      Object.assign(g.boss,{speed:0,rival:null,master:null,sheet:'foes',type:0,size:72});
      if(group){
        g.hero.x=288;g.boss.x=472;
        for(const side of [-1,1]){
          const dummy=g.spawn({x:556,y:g.lane.midY+side*59},side<0?1:2,false);
          Object.assign(dummy,{speed:0,hp:1e9,max:1e9,next:Infinity,size:56});
        }
      }
      castSignature(g);
      // Let the opening hit defeat the first dummy so the hand-off is visible.
      if(g.signatureCast.form==='pursuit')g.boss.hp=g.boss.max=1;
      until=g.signatureCast.finish+.48;
    }else{
      const a=castDuel(g,g.boss,art);
      until=a.until+.44;
    }
    g.boss.next=Infinity;
  }
  reset();
  return dt=>{
    if(g.time>=until)reset();
    while(dt>0){const step=Math.min(dt,1/90);g.tick(step);dt-=step}
    paint(canvas,null,g,canvas.width,canvas.height,{x:165,y:g.lane.midY-177,vw:550,vh:252});
  };
}
const button=(cmd,label,css='')=>`<button class="${css}" data-do="${cmd}">${label}</button>`;
const loot=id=>'소환석 '+prize(id).stones+(prize(id).insight?' · 공용 비급 2권':'');
const hints={꽃:'꽃잎이 양쪽을 베고 중앙으로 돌아와요.',산:'지면을 따라 바위 기둥이 차례로 솟아요.',
  파:'직선 공격 뒤 처음 자리에서 한 번 더 터져요.',음:'메아리가 왼쪽과 오른쪽을 오가요.',조:'연속으로 긁으며 앞쪽을 훑어요.',
  월:'첫 베기 뒤 반대 방향으로 돌아와요.',별:'바깥에서 중앙으로 운석이 모여요.',침:'양쪽에서 검기가 좁혀 와요.',
  풍:'세 곳에 번개가 떨어지고 가운데를 다시 쳐요.',룡:'양쪽에서 영물이 날아든 뒤 지면이 터져요.'};

const formNotes={
  pursuit:'한 적을 집중 공격하다 쓰러지면 남은 타격을 주변 적에게 이어가요. 최대 5명까지 추적해요.',
  base:'원래 초식대로 공격해요. 범위 안의 적이 모두 맞아요.',
  focus:'두목을 먼저 노려요. 모든 타격이 한 적의 움직임을 따라가요.',
  spread:'가까운 적을 최대 셋까지 골라 한 타씩 번갈아 공격해요.'
};
export function rivalMenu({p,show,content,save,refresh,sound,launch,preview,say,backToBook}){
  let selected=-1;
  async function open(id=Math.min(29,p.rivalWins||0),move){
    const r=rivals[id];if(!r||!rivalsOpen(p))return;
    selected=id;
    const win=p.rivalWins||0,chapter=r.chapter,run=rivalRun(id);
    const offset=chapter*3,locked=id>win,done=id<win;
    move??=r.arts.length-1;
    if(!r.arts[move])return;
    const tabs=rivals.slice(offset,offset+3).map(q=>button('rivals:'+q.id,
      `<canvas width="206" height="170"></canvas><span>${q.id<win?'✓ ':''}${q.name}</span>`,q.id===id?'picked':'')).join('');
    const next=chapter===9?0:offset+3;
    const list=r.arts.map((a,i)=>button('moveRival:'+i,(a.pattern?'✦ ':'')+a.name,i===move?'picked':'')).join('');
    show('rivals','비무첩 · '+win+' / 30',`<div class="album">
      <div class="albumTurn">${button('rivals:'+(chapter?offset-3:27),'‹')} <b>제${chapter+1}권　${volumes[chapter]}</b> ${button('rivals:'+next,'›')}</div>
      <div class="albumCards">${tabs}</div>
      <div class="albumStage"><canvas width="880" height="403"></canvas><span>${r.name} · ${r.arts[move].name}</span></div>
      <div class="albumMoves">${list}</div>
      <p>${move===r.arts.length-1?hints[r.arts[move].pattern]:'대표 무공 ✦ '+r.signature+' · 체력이 절반으로 줄면 다시 사용해요.'}</p>
      <div class="albumPrize">${done?button('signatures:'+id,'✦ '+r.signature+' 전수 완료 · '+(p.signature===id?'장착 중':'장착하기')+' ›','learned'):locked?rivals[id-1].name+'에게 승리하면 도전 가능':'첫 승 · '+r.signature+' 전수<br>'+loot(id)}</div>
      <div class="foot">${button('dungeons','강호','go')}${locked?button('rivals:'+win,'현재 상대 보기','go green'):button('fightRival:'+id,done?'다시 겨루기':'비무 시작 · '+run.span+'초','go green')}</div></div>`);
    const host=content.querySelector('.album'),go=host.querySelector('[data-do^="fightRival"]');
    if(go)go.disabled=true;
    try{
      await loadRival(id);
      if(!host.isConnected)return;
      prepareSpirits();
      host.querySelectorAll('.albumCards canvas').forEach((c,i)=>portraitRival(c,offset+i));
      preview(sparring(host.querySelector('.albumStage canvas'),p,id,move));
      if(go)go.disabled=false;
    }catch(error){
      console.error(error);
      host.querySelector('p').innerHTML=button('rivals:'+id,'비무 준비 실패 · 다시 불러오기','go');
    }
  }
  function result(run,reason,elapsed){
    const id=run.rival,first=!reason&&(p.rivalWins||0)===id;
    const won=first&&settleRival(p,id,save);
    if(first&&!won)reason='저장 공간 부족 · 보상 미지급';
    refresh();sound(reason?'defeat':'towerClear');
    const next=!reason&&id<29?id+1:id;
    show('rivalEnd','비무첩',`<div class="album verdict"><canvas width="350" height="300"></canvas>
      <h2>${run.target} · ${reason?'비무 종료':id===29?'천하제일':'비무 승리'}</h2>
      <p>${reason||elapsed+'초 · '+(won?loot(id)+' 획득':'재대결 완료')}</p>
      ${won?button('signatures:'+id,'✦ '+rivals[id].signature+' 전수 · 장착하기 ›','prizeArt'):''}
      <div class="foot">${button('rivals:'+id,'비무첩','go')}${button('rivals:'+next,next===id?'다시 준비':'다음 고수','go green')}</div></div>`);
    portraitRival(content.querySelector('.verdict canvas'),id);
  }
  async function signatures(id=p.signature??p.rivalWins-1){
    if(!signaturesOpen(p))return;
    if(!p.rivalWins){
      show('signatures','전수 절기',`<div class="album">
        <p>비무첩에서 고수를 이기면 그 고수의 절기를 전수받아요.</p>
        <div class="albumPrize">일반 무공 8칸과 별도로 절기 1개를 장착해요.<br>모든 편성에서 함께 사용해요.</div>
        <div class="foot">${button('backToBook','무공','go')}${button('rivals:0','첫 고수 만나기','go green')}</div></div>`);
      return;
    }
    if(!learnedSignature(p,id))return;
    const r=rivals[id],{cd,power}=signatureStats(p,id),on=p.signature===id;
    const rows=rivals.slice(0,p.rivalWins);
    const scroll=content.querySelector('.secretList')?.scrollTop;
    const cards=rows.map(q=>button('signatures:'+q.id,
      `<canvas width="156" height="124"></canvas><span>${q.signature}</span>${p.signature===q.id?'<i>장착</i>':''}`,q.id===id?'picked':'')).join('');
    show('signatures','전수 절기 · '+p.rivalWins+' / '+rivals.length,`<div class="album secretBook">
      <div class="secretHead">공용 1칸　${p.signature==null?'미장착':rivals[p.signature].signature+' 장착 중'}${rivalsOpen(p)?button('rivals:'+id,'비무첩 ›'):''}</div>
      <div class="albumStage"><canvas width="880" height="403"></canvas><span>${r.name} · ${r.signature}</span></div>
      <div class="secretStats"><b>위력 ${power.toLocaleString('ko-KR')}</b>
        ${button('encounter:'+id,'초식 · '+forms[signatureForm(p,id)]+' ›','formOpen')}
        <b>재사용 ${cd}초</b></div>
      <p>${signatureForm(p,id)==='base'?hints[r.arts.at(-1).pattern]:formNotes[signatureForm(p,id)]}<br>전수받을수록 모든 절기의 위력이 올라요.</p>
      <div class="secretList">${cards}</div>
      <p>모든 편성에 공통 적용 · 자동 전투 시 자동 발동<br>수동 전투에서는 고수 초상화를 눌러요.</p>
      <div class="foot">${button('backToBook','무공','go')}${button('equipSignature:'+(on?'off':id),on?'해제':p.signature!=null?'절기 교체':'절기 장착','go '+(on?'':'green'))}</div>
      </div>`);
    const host=content.querySelector('.secretBook'),list=host.querySelector('.secretList');
    if(scroll!=null)list.scrollTop=scroll;
    else list.scrollTop=list.querySelector('.picked').offsetTop-4;
    const play=async()=>{
      await loadRival(id);
      if(!host.isConnected)return;
      prepareSpirits();
      preview(sparring(host.querySelector('.albumStage canvas'),p,id,r.arts.length-1,true,signatureForm(p,id)!=='base'));
    };
    const icons=[...list.querySelectorAll('canvas')];
    for(let start=0;start<rows.length;start+=6){
      loadRival(start).then(()=>{
        if(!host.isConnected)return;
        for(let i=start;i<Math.min(start+6,icons.length);i++)portraitRival(icons[i],i);
      }).catch(()=>{});
    }
    try{await play()}catch(error){
      console.error(error);
      if(host.isConnected)host.querySelector('.albumStage').innerHTML=button('signatures:'+id,'시연 다시 불러오기','go');
    }
  }
  let lesson;
  async function encounter(id,preferred){
    if(!learnedSignature(p,id))return;
    const r=rivals[id],{power,cd}=signatureStats(p,id);
    const choices=Object.entries(forms).filter(([key])=>canUseForm(p,key)).map(([key,label])=>
      `<button data-do="tryForm:${key}">${label}</button>`).join('');
    show('encounter','초식 · 다시 만난 '+r.name,`<div class="album formLesson">
      <div class="formStory"><canvas width="188" height="170"></canvas>
      <div><b>${r.name}의 가르침</b><p>“${r.signature}, 이제 제법이구나.<br>이번엔 어디를 노릴지 정해 보거라.”</p></div></div>
      <div class="albumStage"><canvas width="880" height="403"></canvas>
        <span>${r.signature} · 위력 ${power.toLocaleString('ko-KR')} · ${cd}초</span></div>
      <div class="formTabs">${choices}</div>
      <p class="formNote" role="status"></p>
      <small>절기마다 초식을 따로 선택할 수 있어요.</small>
      <div class="foot">${button('signatures:'+id,'절기 목록','go secondary')}${button('keepForm','초식 적용','go green')}</div></div>`);
    const host=content.querySelector('.formLesson');
    lesson={id,host,ready:false};
    tryForm(preferred??p.signatureForms[id]??'focus');
    try{
      await loadRival(id);
      if(!host.isConnected)return;
      prepareSpirits();
      portraitRival(host.querySelector('.formStory canvas'),id);
      lesson.ready=true;tryForm(lesson.form);
    }catch(error){
      if(host.isConnected)host.querySelector('.albumStage').innerHTML=button('encounter:'+id,'시연 다시 불러오기','go');
    }
  }
  function tryForm(form){
    if(!lesson?.host.isConnected||!canUseForm(p,form))return;
    const {host,id}=lesson;
    lesson.form=form;
    for(const btn of host.querySelectorAll('.formTabs button')){
      btn.setAttribute('aria-pressed',String(btn.dataset.do==='tryForm:'+form));
    }
    host.querySelector('.formNote').textContent=formNotes[form];
    const apply=host.querySelector('[data-do="keepForm"]');
    apply.disabled=p.signatureForms[id]===form;
    apply.textContent=apply.disabled?'적용 중':forms[form]+' 적용';
    if(lesson.ready){
      const data={...p,signatureForms:{...p.signatureForms,[id]:form}};
      preview(sparring(host.querySelector('.albumStage canvas'),data,id,rivals[id].arts.length-1,true,true));
    }
  }
  function keepForm(){
    if(!lesson?.host.isConnected)return;
    const {id,form}=lesson;
    if(!chooseForm(p,id,form,save)){say('초식을 저장할 수 없어요');return}
    refresh();sound('learn');signatures(id);
    say(rivals[id].signature+' · '+forms[form]+' 적용');
  }
  function equip(id){
    if(!content.querySelector('.secretBook')||!signaturesOpen(p))return;
    if(!equipSignature(p,id,save)){say('절기를 저장할 수 없어요');return}
    refresh();backToBook();
    say(id===null?'절기 해제':rivals[id].signature+' 장착');
  }
  return {open,result,signatures,equip,encounter,tryForm,keepForm,move:i=>open(selected,i),fight:id=>{
    if(rivalsOpen(p)&&selected===id&&id<=(p.rivalWins||0)&&content.querySelector('.album [data-do^="fightRival"]:enabled'))launch(rivalRun(id));
  }};
}

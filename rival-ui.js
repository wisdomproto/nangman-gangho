import {rivals,volumes,rivalRun,prize,settleRival} from './rivals.js';
import {portraitRival,loadRival} from './rival-art.js';
import {Battle} from './combat.js';
import {castDuel} from './duel.js';
import {paint} from './render.js';

export function sparring(canvas,p,id,move){
  const run=rivalRun(id),art=run.arts[move];
  const g=new Battle({...p,auto:false,damageNumbers:false,screenShake:false});
  let until;
  function reset(){
    g.begin(true,true,run,0);
    g.hero.x=350;g.hero.hp=g.status.max=1e8;g.boss.x=532;g.boss.hp=g.boss.max=1e9;
    g.cooldown=Infinity;
    const a=castDuel(g,g.boss,art);
    until=a.until+.44;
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
const hints={꽃:'꽃잎이 양쪽을 베고 중앙으로 돌아와요.',산:'기둥이 차례로 솟아요. 지나간 자리로 피하세요.',
  파:'직선 공격 뒤 처음 자리에서 한 번 더 터져요.',음:'메아리가 왼쪽과 오른쪽을 오가요.',조:'연속으로 긁으며 앞쪽을 훑어요.',
  월:'첫 베기 뒤 반대 방향으로 돌아와요.',별:'바깥에서 중앙으로 운석이 모여요.',침:'양쪽에서 검기가 좁혀 와요.',
  풍:'세 곳에 번개가 떨어지고 가운데를 다시 쳐요.',룡:'양쪽에서 영물이 날아든 뒤 지면이 터져요.'};

export function rivalMenu({p,show,content,save,refresh,sound,launch,preview}){
  let selected=-1;
  async function open(id=Math.min(29,p.rivalWins||0),move){
    const r=rivals[id];if(!r)return;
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
      <div class="albumPrize">${done?'첫 승 보상 수령 완료':locked?rivals[id-1].name+'에게 승리하면 도전 가능':'첫 승 · '+loot(id)}</div>
      <div class="foot">${button('dungeons','강호','go')}${locked?button('rivals:'+win,'현재 상대 보기','go green'):button('fightRival:'+id,done?'다시 겨루기':'비무 시작 · '+run.span+'초','go green')}</div></div>`);
    const host=content.querySelector('.album'),go=host.querySelector('[data-do^="fightRival"]');
    if(go)go.disabled=true;
    try{
      await loadRival(id);
      if(!host.isConnected)return;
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
      <div class="foot">${button('rivals:'+id,'비무첩','go')}${button('rivals:'+next,next===id?'다시 준비':'다음 고수','go green')}</div></div>`);
    portraitRival(content.querySelector('.verdict canvas'),id);
  }
  return {open,result,move:i=>open(selected,i),fight:id=>{
    if(selected===id&&id<=(p.rivalWins||0)&&content.querySelector('.album [data-do^="fightRival"]:enabled'))launch(rivalRun(id));
  }};
}

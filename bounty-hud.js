import {windowReady,bountyInput,heatGoal,armorHits} from './bounty-combat.js';
import {targets} from './bounty.js';

const count=id=>id===1||id===4?3:1;
const labels=['반격','독병','경공','파쇄','가면','운기'];
const shortcuts=['KeyJ','KeyK','KeyL'];
export function bountyControls(cue,active){
  let last=null,heldBy=null;
  const note=cue.querySelector('b'),bar=cue.querySelector('i'),group=cue.querySelector('div');
  function press(i,source){
    const g=active(),s=g?.bounty;
    if(!s?.window||i<0||i>=count(s.id))return;
    if(s.id===5)heldBy=source;
    bountyInput(g,i);draw(g);
  }
  function release(source){
    if(heldBy==null||source!=null&&source!==heldBy)return;
    heldBy=null;
    const g=active();
    if(g?.bounty?.id===5)bountyInput(g,-1);
  }
  cue.onpointerdown=e=>{
    const btn=e.target.closest('button');
    if(!btn||e.button!==0)return;
    e.preventDefault();
    if(e.isTrusted&&last?.id===5)btn.setPointerCapture(e.pointerId);
    press(Number(btn.dataset.index),e.pointerId);
  };
  for(const event of ['pointerup','pointercancel','lostpointercapture'])cue.addEventListener(event,e=>release(e.pointerId));
  cue.onclick=e=>{
    const btn=e.target.closest('button');
    if(!btn||e.detail||active()?.bounty?.id===5)return;
    press(Number(btn.dataset.index));
  };
  function keydown(e){
    let i=shortcuts.indexOf(e.code);
    if(e.code==='KeyE'&&count(last?.id)===1)i=0;
    if(!last||i<0)return;
    e.preventDefault();press(i,e.code);
  }
  function draw(g){
    const s=g.bounty,w=g.state==='fight'&&s?.window;
    if(!w){
      if(last){cue.hidden=true;last=null;heldBy=null;group.replaceChildren()}
      return;
    }
    const id=s.id,ready=windowReady(s,g.time);
    if(last?.w!==w){
      last={w,id};cue.dataset.hunt=id;cue.hidden=false;
      group.innerHTML=Array.from({length:count(id)},(_,i)=>
        `<button data-index="${i}" aria-label="${labels[id]}${count(id)>1?' '+(i+1):''}" aria-keyshortcuts="${count(id)>1?'JKL'[i]:'E'}">
           ${id===4?'<span class="wantedFace" style="--x:50%;--y:100%"></span>':id===1?'<span class="flask"></span>':labels[id]}</button>`).join('');
    }
    const secs=Math.max(0,w.until-g.time),heat=Math.min(w.heat/heatGoal,1);
    const stamp=[ready,w.hits,w.miss,Math.floor(heat*100)].join();
    bar.style.transform='scaleX('+(id===5?heat:secs/(w.until-w.at))+')';
    if(stamp===last.stamp)return;
    last.stamp=stamp;
    const msg=w.miss?'파훼 실패 · 공격을 피하세요':[
      ready?'지금 반격!':'금빛을 기다리세요',
      '독병 깨기　'+w.hits+' / 3',
      ready?'지금 경공!':'섬광을 기다리세요',
      ready?'철갑에 균열 · 지금 파쇄!':'연속 타격　'+w.hits+' / '+armorHits,
      ready?'빛났던 가면을 누르세요':'금빛 위치를 기억하세요',
      '길게 눌러 운기　'+Math.floor(heat*100)+'%'
    ][id];
    if(note.textContent!==msg)note.textContent=msg;
    cue.classList.toggle('strike',ready);
    cue.classList.toggle('miss',w.miss);
    for(const btn of group.children){
      const i=Number(btn.dataset.index);
      const golden=id===4&&!ready&&!w.miss&&w.answer===i;
      btn.classList.toggle('lit',golden);
      btn.classList.toggle('smashed',id===1&&!!(w.mask&(1<<i)));
      if(id===4){
        const label=(golden?'금빛 ':'')+'가면 '+(i+1);
        if(btn.getAttribute('aria-label')!==label)btn.setAttribute('aria-label',label);
      }
    }
  }
  function warning(g){
    const s=g.bounty;
    if(s.exposed>g.time)return '파훼 성공 · 피해 2.4배　'+(s.exposed-g.time).toFixed(1)+'초';
    if(s.failed>g.time)return '공략 실패 · '+targets[s.id].skill;
    return '';
  }
  return {draw,keydown,release,warning};
}

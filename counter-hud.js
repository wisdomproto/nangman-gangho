import {moonStep,counterInput,gold,beats,guardTime,dodgeTime,iceHits,showTime,litMoon,jumpLow,jumpHigh,bonus} from './chief-counter.js';

const moons=['해','달','별'];
function put(node,text){if(node.textContent!==text)node.textContent=text}
function percent(x){return (x*100).toFixed(2)+'%'}
const positions=[.14,.32,.5,.68,.86];
export function parryControls(el,active){
  const title=el.querySelector('b'),clock=el.querySelector('small'),hint=el.querySelector('strong');
  const panel=el.querySelector('.answerMove'),skip=el.querySelector('.skipMove');
  let last,source=null,buttons=[],origin,width,railLeft;
  function send(action,arg){
    const g=active();
    if(!last||last!==g?.lane?.parry)return;
    counterInput(g,action,arg);draw(g);
  }
  function release(id,cancel=true){
    if(source==null||id!=null&&source!==id)return;
    source=null;
    send(cancel||last?.id===1?'cancel':'up');
  }
  function drag(x){
    if(last?.id===1)send('move',(x-origin)/width);
    if(last?.id===6)send('move',(x-railLeft)/width);
  }
  skip.onclick=()=>send('skip');
  panel.onpointerdown=e=>{
    const button=e.target.closest('button');
    if(!button||source!=null||e.button!==0||!last||last.result||!active())return;
    e.preventDefault();
    if([1,2,6,9].includes(last.id)){
      source=e.pointerId;
      if(e.isTrusted)button.setPointerCapture(source);
      const box=button.getBoundingClientRect();
      origin=e.clientX;width=box.width;railLeft=box.left;
      if(last.id===6)drag(origin);
    }
    send('down',+button.dataset.slot);
  };
  panel.onpointermove=e=>{if(source===e.pointerId)drag(e.clientX)};
  panel.onpointerup=e=>{
    if(source===e.pointerId)drag(e.clientX);
    release(e.pointerId,false);
  };
  for(const type of ['pointercancel','lostpointercapture'])panel.addEventListener(type,e=>release(e.pointerId));
  panel.onclick=e=>{
    const button=e.target.closest('button');
    if(!e.detail&&button&&last&&![1,2,6,9].includes(last.id))send('down',+button.dataset.slot);
  };
  function keydown(e){
    const q=active()?.lane?.parry;
    if(!q||q!==last)return false;
    if(!/^([1-8]| )$/.test(e.key)&&!['ArrowLeft','ArrowRight','Enter','KeyE','Space'].includes(e.code))return false;
    e.preventDefault();
    if(q.result)return true;
    if(e.target===skip&&e.code==='Enter'){send('skip');return true}
    if(q.id===1||q.id===6){
      const d=e.code==='ArrowRight'?1:e.code==='ArrowLeft'?-1:0;
      if(d)send('move',q.id===1?d:.5+d*.31);
    }else if(buttons.length>1){
      const index=e.target.closest?.('.answerMove button')?.dataset.slot;
      if(/^[1-5]$/.test(e.key))send('down',+e.key-1);
      else if(index!=null&&['Space','Enter'].includes(e.code))send('down',+index);
    }else if(['Space','KeyE','Enter'].includes(e.code)&&source==null){
      if(q.id===9||q.id===2)source=e.code;
      send('down');
    }
    return true;
  }
  function setup(q){
    el.dataset.map=q.id;
    el.style.setProperty('--side',q.dir);
    const count=q.id===3?5:[5,8].includes(q.id)?3:1;
    buttons=Array.from({length:count},(_,i)=>{
      const b=document.createElement('button');
      b.dataset.slot=i;
      b.type='button';
      b.setAttribute('aria-keyshortcuts',count>1?String(i+1):[1,6].includes(q.id)?'ArrowLeft ArrowRight':'Space');
      const label=q.id===8?moons[i]:q.id===3?String(i+1):q.id===5?String(q.links[i]+1):q.move.button||'구슬 이동';
      b.setAttribute('aria-label',q.id===3?label+'번 '+(q.answer===i?'금빛 본체':'분신'):label);
      b.innerHTML='<span></span><em></em>';
      put(b.firstElementChild,label);
      if(q.id===3)b.style.left=percent(positions[i]);
      if(q.id===6)b.style.setProperty('--safe',percent(q.safe));
      return b;
    });
    panel.replaceChildren(...buttons);
    if([0,2,4,9].includes(q.id))panel.insertAdjacentHTML('afterbegin','<div class="goldRail"><i></i></div>');
    if(q.id===8)panel.insertAdjacentHTML('afterbegin','<div class="moonSteps"><i></i><i></i><i></i></div>');
  }
  function draw(g){
    const q=g?.state==='fight'&&g.lane?.parry||null;
    if(q!==last){
      last=q;source=null;el.hidden=!q;
      if(q)setup(q);
    }
    if(!q)return false;
    const {id,age,span,result,hits,charge}=q;
    const lit=gold(q);
    if(el.dataset.outcome!==result)el.dataset.outcome=result;
    if(result){
      put(title,result==='win'?q.move.win:'파훼 실패');
      put(clock,'');
      const success=q.stagger?'파훼 성공!  무력화 발동':'파훼 성공!  무력화 +'+Math.round(100*bonus)+'%';
      const missed=id===8?'정답  '+q.moons.map(i=>moons[i]).join(' → '):id===3?'본체는 '+(q.answer+1)+'번이었어요':'보스의 공격이 이어져요';
      put(hint,result==='win'?success:missed);
      return true;
    }
    let instruction=q.move.hint,label=q.move.button;
    let fraction=age/span,from=1;
    const wrong=age-q.wrong<.43&&!lit;
    if(id===0||id===4){
      const start=hits?beats[hits-1]:0,until=id===0?span:beats[hits];
      from=1-(id===0?dodgeTime:guardTime)/(until-start);
      fraction=(age-start)/(until-start);
      label=(lit?'지금!  ':'')+label+(id===4?'  '+hits+'/3':'');
      if(lit)instruction=id===0?'지금 회피하세요!':'지금 막으세요!';
      else if(wrong)instruction='아직 일러요! 금빛에 누르세요';
      else if(hits)instruction=hits+'회 방어! 다음 금빛을 기다리세요';
    }else if(id===1){
      const d=q.dir>0;
      label=d?'오른쪽으로 밀기   →':'←   왼쪽으로 밀기';
      panel.style.setProperty('--slide',percent(d?.12+.76*q.drag:.88-.76*q.drag));
      if(wrong)instruction=d?'오른쪽으로 미세요!':'왼쪽으로 미세요!';
    }else if(id===2){
      from=jumpLow/jumpHigh;
      fraction=charge/jumpHigh;
      label=lit?'지금 떼기':q.held?'모으는 중':'도약  꾹 누르기';
      if(lit)instruction='지금 손을 떼세요!';
      else if(wrong)instruction='다시 꾹 누르세요!';
    }else if(id===5){
      buttons.forEach((b,i)=>{
        b.classList.toggle('snapped',q.links[i]<hits);
        b.classList.toggle('lit',q.links[i]===hits);
      });
      if(wrong)instruction=(hits+1)+'번 사슬부터 끊으세요!';
    }else if(id===6){
      panel.style.setProperty('--ball',percent(q.ball));
      if(charge)instruction='그대로 유지하세요!';
    }else if(id===7){
      label='얼음 깨기  '+hits+'/'+iceHits;
      if(hits)instruction='조금만 더!  '+(iceHits-hits)+'번 남았어요';
    }else if(id===8){
      const show=age<showTime,step=litMoon(q),seen=Math.floor((age-.55)/moonStep);
      if(!show)instruction='기억한 순서대로 누르세요';
      buttons.forEach((b,i)=>{
        b.classList.toggle('lit',show&&q.moons[step]===i);
        const dot=panel.firstChild.children[i];
        put(dot,show&&i<=seen||!show&&i<hits?moons[q.moons[i]]:'·');
        dot.classList.toggle('lit',i===(show?step:hits));
      });
    }else if(id===9){
      fraction=charge;
      label=q.held?'밀어내는 중  '+Math.floor(charge*100)+'%':'검기  꾹 누르기';
      if(q.held)instruction='손을 떼지 마세요!';
    }
    put(title,'파훼  ·  '+q.move.name);
    put(hint,instruction);
    put(clock,(Math.ceil((span-age)*10)/10).toFixed(1)+'초');
    el.style.setProperty('--remain',percent(1-age/span));
    if(buttons.length===1){
      const btn=buttons[0];
      if(label)put(btn.firstChild,label);
      btn.classList.toggle('lit',lit||id===9&&q.held||id===6&&charge>0);
      btn.classList.toggle('thump',age-q.last<.098);
      panel.style.setProperty('--from',percent(from));
      panel.style.setProperty('--fill',percent(fraction));
    }
    return true;
  }
  return {draw,release,keydown};
}

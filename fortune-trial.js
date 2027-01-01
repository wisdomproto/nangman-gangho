import {partnerPortrait} from './companion-sprites.js';
import {spiritFriend} from './fortunes.js';
import {jewel} from './gear-plans-ui.js';

// Keep all input local to the current painting. Leaving the story never
// completes it, and a detached button cannot apply an award on a later visit.
export function beginFortune(id,board,status,sound,award){
  let ended=false;
  function complete(){
    if(ended||!board.isConnected)return;
    ended=true;award();
  }
  const hint=text=>{status.textContent=text};
  if(id==='cave'){
    const marks=[[15,74],[33,38],[56,28],[83,53]];
    board.innerHTML=marks.map(([x,y],i)=>'<button class="swordSeal" style="left:'+x+'%;top:'+y+'%" aria-label="검흔 '+(i+1)+'">'+(i+1)+'</button>').join('');
    const nodes=[...board.children];
    let step=0,pointer=null;
    nodes[0].classList.add('lit');
    hint('1부터 4까지 검흔을 이어 그리거나 차례로 누르세요.');
    function trace(i){
      if(i!==step||ended)return;
      nodes[i].className='swordSeal passed';
      nodes[i].textContent='✓';
      if(++step===marks.length)return complete();
      sound('ui');nodes[step].classList.add('lit');
      hint('검흔 '+step+' / 4　·　'+(step+1)+'번으로 이어가세요.');
    }
    function touch(e){
      const rect=board.getBoundingClientRect(),mark=marks[step];
      if(!mark)return;
      const dx=e.clientX-rect.left-rect.width*mark[0]/100;
      const dy=e.clientY-rect.top-rect.height*mark[1]/100;
      if(Math.hypot(dx,dy)<rect.width*.093)trace(step);
    }
    board.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      pointer=e.pointerId;board.setPointerCapture(pointer);touch(e);
    };
    board.onpointermove=e=>{if(e.pointerId===pointer)touch(e)};
    board.onlostpointercapture=()=>{pointer=null};
    nodes.forEach((node,i)=>node.onclick=e=>{if(!e.detail)trace(i)});
  }else if(id==='doctor'){
    board.innerHTML='<button class="pulseSeal" aria-label="맥 짚기">'+jewel(7)+'<b>맥 짚기</b></button>';
    const btn=board.firstElementChild,still=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let ready=false,beats=0,origin=performance.now();
    hint('초록빛이 켜질 때 심장을 두 번 짚으세요.');
    function tick(t){
      if(!board.isConnected||ended)return;
      const f=((t-origin)%1650)/1650;
      const now=f>=.46&&f<.87;
      if(!still)btn.style.setProperty('--pulse',(.83+.4*Math.sin(Math.PI*f)).toFixed(2));
      if(now!==ready){
        ready=now;btn.classList.toggle('lit',now);
        btn.lastElementChild.textContent=now?'지금!':'기다려요';
      }
      requestAnimationFrame(tick);
    }
    btn.onclick=()=>{
      if(!ready){hint('맥이 뛰기 전이에요. 초록빛을 기다리세요.');return}
      if(++beats===2)return complete();
      sound('up');hint('첫 맥을 짚었어요. 초록빛이 돌아오면 한 번 더!');
      origin=performance.now();tickState();
    };
    function tickState(){
      ready=false;btn.classList.remove('lit');btn.lastElementChild.textContent='기다려요';
    }
    tickState();requestAnimationFrame(tick);
  }else if(id==='spirit'){
    let turn=0,at=Math.floor(Math.random()*3);
    function appear(){
      board.innerHTML=Array.from({length:3},(_,i)=>'<button class="lotusSeal" aria-label="'+(i===at?'소옥':'연꽃')+'">'+
        (i===at?'<canvas width="180" height="180"></canvas>':jewel(14))+'</button>').join('');
      partnerPortrait(board.querySelector('canvas'),spiritFriend);
      hint('연꽃 사이에 숨은 소옥을 찾으세요.　'+turn+' / 3');
      [...board.children].forEach((node,i)=>node.onclick=()=>{
        if(i!==at){hint('연꽃이에요. 작은 뿔이 보이는 곳을 누르세요.');return}
        if(++turn===3)return complete();
        sound('ui');at=(at+1+Math.floor(Math.random()*2))%3;appear();
      });
    }
    appear();
  }
}

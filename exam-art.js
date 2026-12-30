import {cell,rider} from './actors.js';
import {masterBody} from './duel-art.js';
import {burstArt,scatter,frames} from './impact-art.js';
import {castMotion} from './choreography.js';

const unit=t=>Math.max(0,Math.min(1,t));
const ease=t=>1-(1-unit(t))**3;
const element=['','ice','fire','violet'];

// Use the equipped skin, the same attack poses as combat and the actual examiner.
// All staging is local to the canvas, without delaying or advancing a battle tick.
function fighter(c,run,skin,t,x,y,zoom,mentor=false){
  const {path}=run;
  c.save();c.translate(x,y);c.scale(zoom,zoom);
  if(mentor){
    const frame=t<.19?0:t<.39?1:t<.48?2:t<.59?3:t<.76?4:t<.9?5:0;
    const m={row:0,frame,lean:0,x:0};
    if(!masterBody(c,{master:path},-1,m,73))cell(c,'cast',run.portrait,0,0,0,73,-1);
  }else{
    const dir=Math.PI/4;
    const state={at:0,wind:.48,a:dir,id:[0,12,17,9][path]};
    const stance=t<.98?castMotion({state},t<.48?t:.48+(t-.48)*.42):null;
    rider(c,skin,4,t,dir,0,false,stance);
  }
  c.restore();
}
function aura(c,run,t,x,y,size){
  c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
  const elapsed=t-.46;
  const kind=element[run.path];
  scatter(c,kind,size*.85,.86-unit(t/.48)*.86,.84);
  burstArt(c,kind,0,0,size,elapsed/.76,.94);
  scatter(c,'gold',size*1.22,(elapsed-.045)/1.08,.93);
  c.restore();
}

export function examOpening(el,g){
  const {trial:run,lane}=g;
  const t=g.time-lane.opened,end=lane.entry-lane.opened;
  const age=g.reducedMotion?1.18:t;
  if(el.hidden){
    el.className='art'+run.path;
    el.querySelector('b').textContent=(run.rank===1?'전직':'승급')+' 시험 · '+run.rank+'단';
    el.querySelector('strong').textContent='연우 VS '+run.target;
    el.querySelector('small').textContent=run.span+'초 안에 사부 격파';
    el.hidden=false;
    g.sound('gate');
  }
  el.style.opacity=unit((end-t)*4.8);
  const c=el.querySelector('canvas').getContext('2d');
  c.clearRect(0,0,960,344);
  const glide=ease(age/.4),dash=ease((age-.38)/.12)*(1-ease((age-.59)/.3));
  const x=161-244*(1-glide)+61*dash;
  aura(c,run,age,242,195,330);
  aura(c,run,age,718,195,330);
  fighter(c,run,g.p.skin,age,x,291,3.06);
  fighter(c,run,g.p.skin,age,960-x,291,3.06,true);
}

export function playExamResult(canvas,run,skin,win,sound){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const c=canvas.getContext('2d'),start=performance.now();
  const power=canvas.closest('.verdict').querySelector('[data-strength]');
  let struck=false;
  if(!reduced)sound(win?'forge':'hurt');
  function paint(now){
    if(!canvas.isConnected||canvas.closest('[hidden]'))return;
    const t=reduced?2.4:Math.min((now-start)/1000,2.4);
    if(!struck&&t>=.48){struck=true;if(win)sound('learn')}
    if(power){
      const {from,strength}=power.dataset;
      const value=Math.round(+from+(strength-from)*ease((t-.67)/.86));
      power.textContent=value.toLocaleString('ko-KR');
    }
    c.clearRect(0,0,900,430);
    const push=ease((t-.37)/.13)*(1-ease((t-.59)/.41));
    const x=450+(win?1:-1)*(push*21-69*(1-ease(t/.36)));
    c.save();c.translate(450,210);c.globalCompositeOperation='lighter';
    const u=ease((t-.46)/.47),charge=.38+.48*u;
    frames(c,'qi-currents',0,1+t*.92,0,85,685,182,charge*.42);
    frames(c,run.path===3?'impact-wisp':'impact-bloom',[0,3,1,1][run.path],2+t*.81,0,91,694,176,charge);
    if(win){
      for(let i=0;i<2;i++){
        c.save();c.scale(i?1:-1,1);
        frames(c,'impact-wisp',0,2.45+t*.6,155,4,460,376,.74*u);
        c.restore();
      }
    }
    c.restore();
    aura(c,run,t,x,211,687);
    fighter(c,run,skin,t,x,310,3.41,!win);
    if(win){
      burstArt(c,'gold',x+63,199,342,(t-.49)/.45,.63);
      for(let j=0;j<run.rank+7;j++){
        const a=j*2.4+.31*t,r=130+(j%6)*39;
        const phase=unit((t-.46-j%5*.09)/1.63);
        if(!phase||phase>=1)continue;
        const d=28+j%4*9;
        burstArt(c,'gold',450+Math.cos(a)*r,241+Math.sin(a)*98-104*phase,d,phase);
      }
    }
    if(t<2.4)requestAnimationFrame(paint);
  }
  paint(start);
}

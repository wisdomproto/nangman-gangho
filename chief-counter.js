import {stepBreak,finishRatio} from './guard-break.js';

// One optional read of the first signature attack, on a separate presentation
// clock. An unanswered move resumes the exact original wind-up and hit boxes.
export const bonus=.60;
export const patterns=[
  {name:'돌진 회피',hint:'금빛 순간에 회피를 누르세요',button:'회피',span:2.95,win:'돌진 역이용',cue:0},
  {name:'파도 반전',hint:'화살표 쪽으로 길게 미세요',button:'밀기',span:3.25,win:'역류 반격',cue:24},
  {name:'철퇴 뛰어넘기',hint:'도약을 꾹 누르다 금빛에 떼세요',button:'도약',span:4.2,win:'공중 반격',cue:44},
  {name:'환영 간파',hint:'발밑이 금빛인 본체를 누르세요',span:3.65,win:'분신 격파',cue:46},
  {name:'삼연격 방어',hint:'금빛에 맞춰 세 번 막으세요',button:'방어',span:4.45,win:'삼연격 반사',cue:50},
  {name:'쇠사슬 절단',hint:'사슬을 1 → 2 → 3 순서로 누르세요',span:3.9,win:'쇄혼 절단',cue:47},
  {name:'독무 탈출',hint:'구슬을 푸른 틈으로 옮기세요',span:3.8,win:'독무 정화',cue:38},
  {name:'빙옥 탈출',hint:'얼음을 빠르게 다섯 번 누르세요',button:'얼음 깨기',span:3.75,win:'빙옥 분쇄',cue:48},
  {name:'월영 기억',hint:'빛나는 순서를 기억하세요',span:6.1,win:'월식 역전',cue:53},
  {name:'검기 대결',hint:'검기를 꾹 눌러 끝까지 밀어내세요',button:'검기',span:4,win:'마기 소멸',cue:51}
];
export const beats=[2,3.24,4.45],guardTime=.62,dodgeTime=.77;
export const jumpLow=.76,jumpHigh=1.58,showTime=2.74,moonStep=.69;
export const clashGoal=1.72,iceHits=5;
export const impactAt=[.47,.53,.51,.44,.48,.45,.51,.52,.57,.52];
const order=[[1,0,2],[2,0,1],[1,2,0],[0,2,1],[2,1,0]];
const unit=x=>Math.min(1,Math.max(0,x));
export function offerCounter(g,b){
  const l=g.lane,a=b.cast;
  if(!g.live||(g.trial&&!g.relay)||l.counterSeen||!l.poise||b!==g.boss||!b.chief||!a||a.art.style!=='emblem'||
     a.impact-g.time<.36||b.hp<=0||b.seal>g.time||l.dodge||l.riposte)return;
  l.counterSeen=true;
  const id=b.chief.map,move=patterns[id];
  const pick=()=>Math.floor(Math.random()*3);
  const first=id===8?pick():0;
  l.parry={id,move,cast:a,boss:b,dir:g.hero.x<=b.x?1:-1,age:0,span:move.span,
    result:'',out:0,hits:0,last:-10,wrong:-10,held:false,charge:0,drag:0,
    answer:id===3?Math.floor(Math.random()*5):0,
    links:id===5?order[Math.floor(Math.random()*order.length)]:null,
    safe:(id===6&&Math.random()<.5) ? .19 : .81,ball:.5,
    moons:id===8?[first,(first+1+Math.floor(Math.random()*2))%3,pick()]:null,
    quiet:!!g.reducedMotion,shake:!g.reducedMotion&&g.p.screenShake!==false};
  g.sound('windup',move.cue,.45);
}
export function gold(q){
  if(q.id===2)return q.held&&q.charge>=jumpLow&&q.charge<=jumpHigh;
  return q.id===0?q.age>=q.span-dodgeTime:q.id===4&&q.age>=beats[q.hits]-guardTime;
}
export function litMoon(q){
  const n=(q.age-.55)/moonStep;
  return n>=0&&n<3&&n%1<.8?Math.floor(n):-1;
}
function valid(g,q){
  return g.state==='fight'&&g.boss===q.boss&&q.boss.hp>0&&g.hero.hp>0&&
    !(q.boss.seal>g.time)&&!(q.boss.brokenUntil>g.time)&&q.boss.cast===q.cast;
}
function miss(g,q){
  q.result='miss';q.held=false;q.out=0;
}
function win(g,q){
  const l=g.lane,b=q.boss;
  l.counteredBoss=b;
  q.result='win';q.held=false;q.out=0;q.last=q.age;
  l.hazards=l.hazards.filter(z=>z.duel!==q.cast);
  b.cast=null;b.moving=false;
  // Interrupting a long invasion combo must not bring the next strike forward.
  const recovery=g.time+1.2;
  b.next=!g.trial&&g.p.round===2?Math.max(b.next,recovery):recovery;
  l.bannerUntil=g.time;
  q.stagger=l.poise.value+bonus>=1-1e-8;
  g.sound('counter');
}
function progress(g,q,total){
  q.last=q.age;q.hits++;
  if(q.hits>=total)win(g,q);
  else g.sound('impact',q.move.cue,0);
}
// Buttons use their visual slot, drags use the fraction along the touch rail.
// Cancel (lost focus, interrupted gesture) must never count as a release.
export function counterInput(g,action,value=0){
  const q=g?.lane?.parry;
  if(!q||q.result||!valid(g,q))return false;
  if(action==='skip'){g.lane.parry=null;return true}
  if(action==='cancel'){q.held=false;q.drag=0;if(q.id===2)q.charge=0;return true}
  if(action==='up'){
    if(!q.held)return false;
    if(q.id===2){
      if(gold(q))win(g,q);
      else{q.wrong=q.age;q.charge=0}
    }
    q.held=false;return true;
  }
  if(q.age<.16&&q.id!==2&&q.id!==9)return false;
  if(action==='move'&&Number.isFinite(value)){
    if(q.id===1){
      q.drag=unit(value*q.dir/.48);
      if(q.drag>=1)win(g,q);
      else if(value*q.dir<-.15)q.wrong=q.age;
    }else if(q.id===6)q.ball=unit(value);
    else return false;
    return true;
  }
  if(action!=='down'||!Number.isInteger(value)||value<0||value>=(q.id===3?5:[5,8].includes(q.id)?3:1))return false;
  switch(q.id){
    case 0:
      if(gold(q))win(g,q);else q.wrong=q.age;
      break;
    case 2:case 9:q.held=true;break;
    case 3:
      if(q.age<.43)return false;
      if(value===q.answer)win(g,q);else miss(g,q);
      break;
    case 4:
      if(gold(q))progress(g,q,3);
      else if(q.age-q.last>.28)q.wrong=q.age;
      break;
    case 5:
      if(q.links[value]===q.hits)progress(g,q,3);
      else if(q.links[value]>q.hits)q.wrong=q.age;
      break;
    case 7:progress(g,q,iceHits);break;
    case 8:
      if(q.age<showTime)return false;
      if(q.moons[q.hits]===value)progress(g,q,3);else miss(g,q);
      break;
    default:return false;
  }
  return true;
}
export function stepCounter(g,dt){
  const l=g.lane,q=l.parry;
  if(q.result==='win'){
    const contact=impactAt[q.id];
    q.out+=dt*(q.quiet?1.5:1);
    if(!q.paid&&q.out>=contact){
      q.paid=true;
      l.poise.value=Math.min(1,l.poise.value+bonus);
      if(g.relay){
        l.poise.reserve=Math.round(q.boss.max*finishRatio);
        l.poise.base=l.poise.value;
      }
      g.sound('impact',q.move.cue,q.dir);
      g.sound(['rupture','swordEnd','rupture','shatter','rupture','swordEnd','counter','shatter','swordEnd','rupture'][q.id]);
    }
    if(q.out>=contact+.69){
      l.parry=null;
      stepBreak(g);
    }
    return;
  }
  if(!valid(g,q)||l.poise.value>=1){l.parry=null;return}
  if(q.result==='miss'){
    if((q.out+=dt)>=.7)l.parry=null;
    return;
  }
  const sound=gold(q),moon=q.id===8?litMoon(q):-1;
  q.age+=dt;
  if(q.age>=q.span||q.id===4&&q.age>=beats[q.hits]){miss(g,q);return}
  if(q.id===2&&q.held){
    q.charge+=dt;
    if(q.charge>jumpHigh){q.charge=0;q.wrong=q.age;q.held=false}
  }else if(q.id===6){
    q.charge=Math.abs(q.ball-q.safe)<=.13?unit(q.charge+dt/.46):0;
    if(q.charge>=1)win(g,q);
  }else if(q.id===9){
    q.charge=unit(q.charge+dt*(q.held?1/clashGoal:-.3));
    if(q.charge>=1)win(g,q);
  }
  if((!sound&&gold(q))||(q.id===8&&litMoon(q)>=0&&litMoon(q)!==moon))g.sound('impact',q.move.cue,0);
}

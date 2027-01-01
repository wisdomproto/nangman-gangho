import {finishRatio} from './guard-break.js';
import {openRuin} from './breakage.js';

// The half-life rotation (and Soha's rescue) still happens first. At low
// life each chapter chief can shed its first form once, on the real HP bar.
export const furyThreshold=.30;
export const furyActorSheets=i=>['fury-'+(i+1),'glare-'+(i+1),'wrath-'+(i+1)];
export const furySheets=i=>[...furyActorSheets(i),'ruin-'+(i+1),'wreck-'+(i+1),'turn-'+(i+1)];
// Title, challenge, opening technique, posture, cue, following technique,
// posture, cue. The two signatures alternate with the existing rage book.
export const furies=[
  ['적풍귀','내 칼보다 빠를까?','적풍왕복참',3,52,'잔화십자',0,0],
  ['해룡장','물살을 거슬러 봐라!','창해역조',2,24,'파도 가르기',0,47],
  ['화로대왕','외상값은 몸으로 받아야지!','용광파쇄',1,44,'불씨 터뜨리기',1,43],
  ['삼미화령','어느 쪽이 진짜일까?','삼미환무',2,46,'낙화비선',3,24],
  ['금모웅왕','산이 무너지는 소릴 들어라!','황금삼조',0,50,'웅왕진산',1,40],
  ['망령제독','강바닥에 잠들어라!','유령 닻',2,47,'유령선 돌격',3,42],
  ['독후','숨 쉴 곳이 있을까?','청사포위진',2,38,'사독잔영',2,46],
  ['빙천검제','눈송이조차 벤다.','빙검낙성',2,48,'절대빙하',3,35],
  ['혈월사신','네 그림자도 내 것이다.','월식윤회',3,53,'그믐낫',0,24],
  ['천마현신','감히 본좌를 여기까지 몰다니!','천마복천장',2,51,'멸세겁화',1,44]
];
export function furyMoves(i){
  const list=furies[i];
  return [0,1].map(n=>{
    const k=2+3*n;
    return {name:list[k],row:list[k+1],cue:list[k+2],style:'emblem',rage:true,
      fury:n,index:8+n,wind:n===0?(i<3?.94:i===9?1.15:.91):.79};
  });
}

export function enterFury(g,show=g.live){
  const l=g.lane,b=g.boss;
  if(!l||!b?.chief||b.fury||b.hp<=0||g.hero.hp<=0||g.state!=='fight'||(g.trial&&!g.relay))return false;
  // A gold dodge already armed must get the same hit it was waiting for.
  if(l.parry||l.finishing||l.dodge||l.riposte||b.seal>g.time)return false;
  if((b.brokenUntil>g.time||l.poise?.value>=1-1e-8)&&b.hp<=Math.round(b.max*finishRatio)){
    // Do not queue an interruption for the instant a lethal opening expires.
    b.furyReady=false;
    return false;
  }
  b.fury=true;b.furyReady=false;b.furyStep=0;
  b.cast=null;b.moving=false;b.next=g.time+.048;
  b.angle=g.hero.x<b.x?Math.PI:0;
  l.turn=0;l.bannerUntil=g.time;
  l.hazards=l.hazards.filter(z=>z.boss!==b||z.hit);
  // Nothing in this cut spends guard, exposure, break or the mission timer.
  if(show){
    openRuin(g);
    const quiet=!!g.reducedMotion;
    l.fury={age:0,quiet,span:quiet?.82:1.86,side:g.hero.x<b.x?-1:1};
    g.sound('windup',furies[b.chief.map][4],.54);
    g.sound('awaken',b.chief.map);
  }
  return true;
}
export function advanceFury(g,dt){
  const q=g.lane.fury;
  q.age+=dt;
  if(!q.struck&&q.age>=q.span*.32){
    q.struck=true;
    g.sound('cast',furies[g.boss.chief.map][4],g.boss.angle);
    g.sound('rupture');
  }
  if(q.age>=q.span)g.lane.fury=null;
}

// No homing after the tell. Exact positions and times feed the warning,
// dodge, wound, pose, particles and camera. Order simultaneous hits together.
export function furyCombo(a,beat,leg,through,limit){
  const {map:i,sx,x,dir,impact}=a;
  const point=(t,dx,r,kind='wrath',face=dir)=>beat(t,kind,x+dx*dir,r,x+dx*dir,face);
  function pair(t,d,r,kind){
    point(t,-d,r,kind,dir);point(t,d,r,kind,-dir);
  }
  function rush(t,from,to,r){
    if(t)leg(impact+t,from,to);
    beat(t,'dash',from,r,to,Math.sign(to-from)||dir);
  }
  const back=limit(x-dir*100);
  if(a.art.fury===1){
    switch(i){
      case 0:point(0,0,49,'cross');point(.36,0,61,'wrath',-dir);break;
      case 1:point(0,0,52);pair(.32,84,43);pair(.58,152,36);break;
      case 2:point(0,0,56,'land');pair(.41,92,43,'stone');point(.85,0,66);break;
      case 3:rush(0,sx,through,35);point(.39,0,49,'shade',-dir);pair(.83,55,52);break;
      case 4:point(0,0,80);pair(.42,98,44,'pillar');point(.84,0,72,'land');break;
      case 5:rush(0,sx,through,39);point(.38,0,49,'thunder');rush(.79,through,back,43);break;
      case 6:point(0,0,53);point(.39,-75,49,'echo');point(.72,75,49,'echo',-dir);point(1.11,0,65);break;
      case 7:rush(0,sx,through,36);for(let j=0;j<5;j++)point(.32+.14*j,96-j*48,41,j%2?'blade':'wrath');break;
      case 8:point(0,0,53,'cross');pair(.38,91,53);point(.82,0,62);break;
      case 9:point(0,0,78,'land');pair(.38,123,56,'stone');pair(.73,62,47,'stone');point(1.22,0,88);break;
    }
    return;
  }
  switch(i){
    case 0: // Saber passes through, reverses and detonates the cut.
      rush(0,sx,through,32);rush(.44,through,back,36);point(.84,0,59);break;
    case 1: // Outgoing breakers and a taller undertow.
      for(let n=0;n<4;n++)point(.18*n,(n-1)*62,45);
      for(let n=0;n<3;n++)point(.95+.16*n,100-n*50,55,'wrath',-dir);
      break;
    case 2: // Jump into the target, split the ground, collapse the caldera.
      point(0,0,65);pair(.25,78,46,'pillar');pair(.48,146,45,'pillar');point(.97,0,78);
      break;
    case 3: // Each illusion approaches from the opposite side of its fan.
      point(0,-73,47,'echo');point(.21,73,47,'echo',-dir);
      point(.47,0,58);pair(.85,100,49);point(1.25,0,69,'shade',-dir);
      break;
    case 4: // Step in and rake across the lane, then pound with both paws.
      point(0,0,59);point(.33,67,55,'wrath',-dir);point(.65,-58,56);
      pair(1.08,53,63,'land');break;
    case 5: // Anchor lands first. Only its return chain sweeps the lane.
      point(0,0,62);beat(.53,'chain',x,32,sx,-dir);point(.96,-78,51,'thunder');point(1.36,0,70);
      break;
    case 6: // Two venom banks leave a short safe gap before the centre bite.
      pair(0,133,44);pair(.31,85,43);point(.8,0,58);pair(1.22,95,49);point(1.68,0,65);break;
    case 7: // Offset salvos, then one broad crystal sword.
      for(const [n,d] of [-140,99,-75,38,0].entries())point(.15*n,d,38,'blade');
      pair(1,107,45);point(1.47,0,77);break;
    case 8: // Slash through, leave a delayed eclipse, flash back across it.
      rush(0,sx,through,33);pair(.35,93,46,'echo');point(.79,0,65);
      rush(1.23,through,back,39);point(1.66,0,76,'wrath',-dir);break;
    case 9: // Seal the exits, hammer the middle, split the sky and strike twice.
      pair(0,124,55,'stone');point(.4,0,77);pair(.78,82,50,'thunder');
      beat(1.2,'beam',sx,34,sx+dir*403);pair(1.64,80,52);point(2.12,0,91);break;
  }
}

// Only campaign lanes and hunting grounds enter the invasion. Trials share
// maps and portraits with them, but keep their own moves and balance.
export const invasionTitle='마교의 역습';
export const invasions=[
  ['혈풍회랑','칼바람이 양쪽에서 교차한 뒤 되돌아온다.'],
  ['역린폭포','물기둥이 안쪽으로 좁혀 들고 물길이 터진다.'],
  ['파천낙암','망치가 떨어진 곳부터 바위가 연달아 솟는다.'],
  ['나찰백희','양옆의 환영이 엇갈리며 빈틈을 벤다.'],
  ['산군답지','세 번의 발구름이 지면을 양쪽으로 가른다.'],
  ['쇄혼뇌진','번개 사슬이 좌우를 오간 뒤 중앙을 꿰뚫는다.'],
  ['만사식심','독영 사이로 독기가 모여 두 번 폭발한다.'],
  ['빙천설옥','빙검이 바깥에서 안으로 꽂힌 뒤 얼음벽이 깨진다.'],
  ['적월윤회','검은 달을 베는 십자 검기가 두 번 되감긴다.'],
  ['멸세겁화','마룡의 숨결과 낙뢰 뒤에 세 갈래 겁화가 솟는다.']
];
// HP in millions. Round two starts with a developed deck and gains the
// boss talisman halfway through. Later rounds retain their curse curve.
const revengeHP=[44,61,81,108,142,176,202,238,282,350];
const curseBaseHP=[12,17,24,33,45,60,79,104,135,178];
export function invasionStats(step,round){
  const chapter=Math.floor(step/10),k=(step+1)/100,mid=step%10===4;
  const common=34500+69000*k+50000*k*k;
  if(round===2){
    const chief=revengeHP[chapter]*1e6;
    // One captain per wave takes sustained hits. The three escorts before
    // each chief grow stronger as the invasion progresses.
    const escort=step%10===9?Math.min(.17,.06+.015*chapter):mid?.09:.045;
    return {common:Math.round(common*1.5),boss:Math.round(chief*(mid?.53:1)),
      captain:Math.round(chief*escort),guard:0,attack:130+281*k};
  }
  const scale=1.65**Math.max(0,round-3);
  const chief=86+curseBaseHP[chapter]*1.56;
  return {common:Math.round((common+92000)*scale),
    boss:Math.round(chief*1e6*(mid?.53:1)*scale),
    guard:0,attack:(198+225*k)*1.3**Math.max(0,round-3)};
}
export const invasionCount=map=>204+12*Math.floor(map/2);
export const captains=['철갑','질풍','혈독'];
export function promote(e,i,captainHP){
  e.eliteKind=i%captains.length;
  const armored=e.eliteKind===0;
  e.hp=e.max=Math.ceil(captainHP?captainHP*(armored?1.2:1):e.max*(armored?3.2:2.2));
  e.size+=15;e.r+=4;
  if(e.eliteKind===1)e.speed*=1.65;
}
// Shuffle once per save, round and gate, not on each retry or phase.
export const curses=['잔영','낙뢰','균열','추혼'];
export function cursesFor(p,map){
  if(p.round<3)return [];
  let r=(p.invasionSeed^Math.imul(p.round,0x85ebca6b)^Math.imul(map+1,0x9e3779b9))>>>0;
  const pool=[...curses],result=[];
  while(result.length<Math.min(3,p.round-1)){
    r=(Math.imul(r^(r>>>16),0x7feb352d)+0x165667b1)>>>0;
    result.push(pool.splice(Math.floor(r/4294967296*pool.length),1)[0]);
  }
  return result;
}
export function seedInvasion(p){
  if(p.round>=3&&!p.invasionSeed)p.invasionSeed=1+Math.floor(Math.random()*0x7ffffffe);
}
export function invade(g,e){
  e.invaded=true;
  e.size+=8;
  if(!e.chief)return;
  const {map}=e.chief;
  seedInvasion(g.p);
  const curses=cursesFor(g.p,map);
  for(const book of [e.chief.arts,e.chief.awakened]){
    const art=book.at(-1);
    book.push({...art,index:book.length,name:invasions[map][0],revenge:true,curses,wind:art.rage?.61:.78});
  }
  e.next=g.time+.22;
}
export function invasionCombo(a,beat){
  const {map,x,sx,dir,art:{rage,curses}}=a;
  const wave=(t,type,d,r)=>{for(const sign of [-1,1])beat(t,type,x+sign*d,r,x+sign*d,-sign)};
  const line=(t,type,d,r,side=dir)=>beat(t,type,x-side*d,r,x+side*d,side);
  const seal=(t,r=76)=>beat(t,'emblem',x,r);
  switch(map){
    case 0:
      line(0,'dash',134,45);beat(.21,'cross',x,59);line(.43,'dash',150,46,-dir);seal(.72);break;
    case 1:
      for(let i=0;i<3;i++)wave(.19*i,'pillar',145-54*i,43);
      seal(.61);beat(.86,'beam',sx,41,x+dir*120);break;
    case 2:
      beat(0,'land',x,80);wave(.15,'stone',54,40);wave(.31,'stone',122,52);seal(.62,89);break;
    case 3:
      wave(0,'echo',110,47);wave(.19,'shade',54,48);beat(.38,'cross',x,57);
      wave(.57,'echo',83,54);seal(.91);break;
    case 4:
      for(let i=0;i<3;i++){
        beat(i*.39,'land',x,60+i*7);wave(i*.39+.13,'pillar',70+i*34,43);
      }
      seal(1.12,86);break;
    case 5:
      for(let i=0;i<4;i++)beat(i*.16,'thunder',x+[-126,83,-42,0][i],49);
      line(.76,'beam',175,42);seal(1.03);break;
    case 6:
      wave(0,'shade',138,56);wave(.24,'echo',70,52);seal(.46,73);
      wave(.79,'shade',97,59);seal(1.11,91);break;
    case 7:
      for(let i=0;i<4;i++)wave(i*.14,'blade',158-41*i,40);
      wave(.65,'pillar',84,51);seal(.96,90);break;
    case 8:
      for(let i=0;i<2;i++){
        const sign=i?-dir:dir;
        line(i*.59,'dash',148,44,sign);beat(i*.59+.15,'cross',x,76,x,sign);
        beat(i*.59+.32,'emblem',x+sign*58,64,x+sign*58,sign);
      }
      seal(1.32,85);break;
    case 9:
      beat(0,'beam',sx,45,x+dir*158);wave(.24,'thunder',126,47);beat(.46,'thunder',x,63);
      wave(.73,'pillar',122,59);seal(.73,78);wave(1.03,'sunder',66,54);seal(1.36,92);break;
  }
  let tail=a.beats.at(-1)-a.impact;
  if(rage){tail+=.37;wave(tail,'emblem',60,68)}
  for(const curse of curses){
    tail+=.4;
    if(curse==='잔영')wave(tail,'echo',48,60);
    if(curse==='낙뢰')beat(tail,'thunder',x,68);
    if(curse==='균열')wave(tail,'pillar',79,56);
    if(curse==='추혼')line(tail,'dash',156,42,-dir);
  }
}


// A talisman complements the four armour slots. The highest cleared gate
// is also the collection record, including for legacy players past round 2.
export const talismans=[
  {gate:120,name:'풍뢰인',effect:'부하와 정예에게 주는 피해 +18%',icon:'wind'},
  {gate:150,name:'파마경',effect:'중간 보스와 두목에게 주는 피해 +14%',icon:'mirror'},
  {gate:180,name:'현천주',effect:'받는 피해 20% 감소',icon:'pearl'}
];
export function ownsTalisman(p,id){
  return p.round>=2&&Number.isInteger(id)&&talismans[id-1]?.gate<=(p.round-1)*100+p.step+Number(!!p.won);
}
export function wearTalisman(p,id){
  if(!ownsTalisman(p,id)||p.talisman===id)return false;
  p.talisman=id;
  return true;
}

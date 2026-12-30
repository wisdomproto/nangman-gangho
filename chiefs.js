import {invasionCombo} from './invasion.js';
export const chiefColors=['#ff4527','#29ecff','#ffb52c','#ff5089','#bc76ff','#2dd8fa','#7be34f','#8bbfff','#ce2c65','#ff5311'];

// A gate chief has a regular rotation and two forms of a signature move.
// Mix the common techniques with a distinct opener for each chapter.
// School palette, opening, enraged opening, pose, sound, regular moves.
const gates=[
  [2,'흑풍회도','흑풍쌍참',0,0,[['산채 돌진','dash',3,52]]],
  [1,'역류파','쌍룡역류',2,24,[['청류격','cut',0,24]]],
  [2,'파산철퇴','천근붕산',1,44,[['철퇴 내려찍기','drop',1,43],['장궤의 호통','blast',2,36]]],
  [3,'환영탈춤','천면분신',2,46,[['접선무','shade',2,46],['비연회귀','return',3,24]]],
  [2,'금강웅왕','패왕진각',1,50,[['산군연타','blast',2,36],['대지진동','ridge',1,50],['철산고','dash',3,40]]],
  [1,'쇄혼회류','철쇄용권',2,47,[['해일참','cut',0,24],['회선쇄','return',3,47],['폭풍낙뢰','storm',2,42]]],
  [3,'청사독무','만독귀심',2,38,[['독영분신','echo',2,46],['자전독침','storm',2,42],['귀영보','dash',3,52],['독연장','shade',2,46]]],
  [1,'설랑검우','설령검옥',2,48,[['빙하연섬','return',3,47],['서릿발','ridge',1,43],['칠성빙검','rain',2,35],['만년설벽','cage',2,48]]],
  [3,'흑월식','혈월무간',2,53,[['월영삼절','echo',2,46],['낙월','drop',1,47],['자전마광','storm',2,42],['반월귀참','return',3,24],['적월십자','cross',0,53]]],
  [2,'천마강림','천마멸세',2,51,[['마염관일','beam',2,4],['멸혼보','return',3,40],['겁화유성','meteor',1,44],['마룡진각','ridge',1,50],['무간폭렬','blast',2,36],['적뢰삼겁','storm',2,42]]]
];
export function chapterBoss(map){
  const [path,first,second,row,cue,moves]=gates[map];
  const regular=moves.map(([name,style,row,cue],index)=>({name,style,row,cue,index}));
  const signature=(name,rage)=>({name,style:'emblem',row,cue,index:moves.length,rage});
  return {map,path,rank:map+1,arts:[...regular,signature(first,false)],
    awakened:[...regular.slice().reverse(),signature(second,true)]};
}

// Offsets run on the combat clock. All targets are fixed at the start of the
// animation, so a late follow-up can be avoided even if the first hit landed.
export function chiefCombo(a,beat){
  if(a.art.revenge)return invasionCombo(a,beat);
  const {map,sx,x,dir,art:{rage}}=a;
  const seal=(t,r,side=dir,dx=0)=>beat(t,'emblem',x+dx,r,x+dx,side);
  const pair=(t,type,d,r)=>{
    beat(t,type,x-d,r,x-d,1);
    beat(t,type,x+d,r,x+d,-1);
  };
  switch(map){
    case 0:
      seal(0,52);if(rage)seal(.41,57,-dir);
      break;
    case 1:
      seal(0,58);if(rage)seal(.48,64,-dir,dir*24);
      break;
    case 2:
      seal(0,63);
      pair(.34,'pillar',rage?45:71,46);
      if(rage)pair(.53,'pillar',106,53);
      break;
    case 3:
      beat(0,'echo',x,56,x,-dir);
      if(rage)beat(.38,'echo',x,56);
      seal(rage?.79:.42,68);
      break;
    case 4:
      seal(0,71);pair(.4,'pillar',53,58);
      if(rage)beat(.82,'land',x,88);
      break;
    case 5:
      beat(0,'dash',sx,39,x+dir*115);
      seal(.4,60,-dir,dir*32);
      if(rage){seal(.83,68,dir,-dir*32);beat(1.25,'thunder',x,76)}
      break;
    case 6:
      pair(0,'emblem',84,57);seal(.41,65);
      if(rage){pair(.84,'emblem',51,61);seal(1.3,77,-dir)}
      break;
    case 7:
      pair(0,'blade',99,45);pair(.23,'blade',48,48);
      beat(.47,'blade',x,48);seal(.89,69);
      if(rage){pair(1.28,'pillar',57,58);beat(1.7,'sunder',x,85)}
      break;
    case 8:
      seal(0,68);
      beat(.39,'echo',x,52,x,-dir);beat(.78,'echo',x,52);
      if(rage){beat(1.18,'cross',x,61,x,-dir);seal(1.6,83,-dir)}
      break;
    case 9:
      seal(0,74);
      pair(.43,'stone',64,62);
      if(rage){
        beat(.84,'thunder',x,68);
        seal(1.26,85,-dir);
      }
      beat(rage?1.71:.88,'beam',sx,41,sx+dir*414);
      if(rage)beat(2.15,'land',x,94);
      break;
  }
}

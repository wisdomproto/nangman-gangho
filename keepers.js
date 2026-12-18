import {clamp} from './terrain.js';

// The three normal attacks, then the two gate-5 techniques in casting order.
// Rows 0–2 use the local fighters' art. Row 3 belongs to the keeper.
export const regionSkills=[
  ['낙매참','매화비선','홍매권',['낙매섬',.89,0,'꽃잎을 두르고 전방을 단숨에 가로질러요.'],['매화선풍',.98,15,'매화가 피어난 뒤 양옆으로 꽃잎이 퍼져요.']],
  ['쌍엽절','죽엽침','죽순격',['청죽포위진',.98,43,'양쪽 죽창이 솟은 뒤 가운데를 옥룡이 덮쳐요.'],['비엽삼침',.82,11,'높낮이를 바꿔 죽엽침 세 발을 차례로 쏴요.']],
  ['화염볶음','찜통만두','끓는 솥',['취선비호',1.04,44,'술병을 던져 깨뜨리고 흩어진 술에 불을 붙여요.'],['팔팔탕진',.88,36,'식객 쪽부터 솥 세 개가 차례로 끓어올라요.']],
  ['채단봉','금전표','사자폭죽',['금전회선',.84,24,'동전 바퀴가 양쪽으로 갈라졌다가 한곳에 모여요.'],['폭죽잔영',.88,46,'스쳐 지나간 자리에 폭죽을 심고 뒤에서 터뜨려요.']],
  ['흑랑조','흡혈박쥐','열지부',['야천급습',1.02,40,'그림자 속에서 날아올라 까마귀와 함께 내려찍어요.'],['흑익협살',.88,47,'양옆에서 박쥐 떼가 날아들고 발톱이 길을 가로질러요.']],
  ['파도참','수탄','철갑협',['해룡투묘',1.12,50,'닻이 떨어진 자리를 상어가 덮치고 파도가 되돌아와요.'],['역조쇄파',.84,47,'양쪽 물결이 좁혀 오며 한가운데서 집게가 솟아요.']],
  ['근영채찍','독포자','맹독분출',['식혈독화',1,38,'독꽃이 피어 양쪽으로 독포자를 뱉어요.'],['삼중독담',.98,27,'같은 자리에 독이 세 번 솟아요. 늦게 돌아오세요.']],
  ['설호조','빙우침','동토격',['설랑쇄빙',1.01,43,'늑대가 뛰어든 자리에서 양쪽으로 얼음이 솟아요.'],['서리깃비',.91,35,'빙우침이 위에서 지그재그로 떨어져요.']],
  ['혈월참','마안탄','흑요창',['자전쇄옥',.88,42,'번개가 좌우를 오가며 떨어진 뒤 가운데에 모여요.'],['마안귀환',.92,52,'마안이 양방향으로 길을 훑은 뒤 흑요석이 솟아요.']],
  ['염각참','홍련수','마화진각',['흑일천겁',1.13,51,'검은 해가 땅에 떨어지고 양옆과 중앙에 불기둥이 솟아요.'],['업화삼연참',.87,53,'두 번 교차해 베고 흑일의 폭발로 마무리해요.']]
];
export const enemyColors=['#ff4881','#88dd2c','#ff781b','#ffc236','#ce4696','#1de5ff','#9dd923','#67bfff','#bb4bff','#ff401a'];
export const foeArt=map=>'foe-arts-'+String(map+1).padStart(2,'0');
const unit=n=>clamp(n,0,1);
const smooth=k=>k*k*(3-2*k);

// All attacks lock in world coordinates at telegraph time. The warning,
// sprite, combat log and damage check refer to the same individual strikes.
export function castKeeper(g,e){
  const l=g.lane,map=e.region,move=l.turn++%2;
  const [name,wind,cue]=regionSkills[map][3+move];
  const at=g.time,impact=at+wind*(g.second?.86:1),x=g.hero.x,y=g.hero.y;
  const limit=n=>clamp(n,l.left,l.end),floor=n=>clamp(n,l.midY-l.halfDepth,l.midY+l.halfDepth);
  const sx=e.x,sy=e.y,dir=x<sx?-1:1,through=limit(x+dir*100);
  const a={signature:'keeper',map,move,name,cue,x,y,sx,sy,dir,at,impact,air:0,done:false,beats:[],legs:[]};
  const zones=[];
  function hit(delay,dx,dy,r,row,style='rise',options={}){
    const tx=limit(x+dx*dir),ty=floor(y+dy),when=impact+delay;
    const ex=options.end??tx;
    const id=style==='dash'?0:style==='stream'?4:style==='bolt'?2:['drop','lob'].includes(style)?3:1;
    const z={boss:e,keeper:a,id,row,style,focus:x,dir:options.dir??dir,x:tx,y:ty,r,ex,
      ox:options.ox??sx,oy:options.oy??sy,impact:when,at:delay?Math.max(at,when-(options.wind??.56)):at,
      duration:options.duration??.53,hit:false};
    zones.push(z);
    if(a.beats.at(-1)!==when)a.beats.push(when);
  }
  function pair(t,d,r,row,style,dy=0){
    for(const side of [-1,1])hit(t,side*d,dy,r,row,style,{dir:-side*dir});
  }
  function dash(t,from,to,row){
    const facing=Math.sign(to-from)||dir;
    hit(t,(from-x)*dir,0,34,row,'dash',{end:to,dir:facing});
    const cross=unit(Math.abs(x-from)/Math.max(1,Math.abs(to-from)));
    // Pass through the locked aim exactly on the hit tick.
    const start=impact+t-.26*cross;
    a.legs.push({start,end:start+.26,from,to,y:t?y:sy,dir:facing});
  }
  function leap(height){
    a.legs.push({start:at+.12,end:impact,from:sx,to:limit(x-dir*44),y:sy,dir,height});
  }
  switch(map*2+move){
    case 0:
      dash(0,sx,through,0);break;
    case 1:
      hit(0,0,0,63,3,'spin');pair(.31,89,43,0,'spin');break;
    case 2:
      pair(0,80,42,2,'rise');hit(.42,0,0,62,3);break;
    case 3:
      hit(0,0,0,42,1,'shot');hit(.2,62,42,42,1,'shot');hit(.4,-62,-42,42,1,'shot');break;
    case 4:
      hit(0,0,0,68,3,'lob');pair(.38,81,48,0,'spin');break;
    case 5:
      for(let i=-1;i<=1;i++)hit((i+1)*.235,i*72,0,48,2);break;
    case 6:
      for(const side of [-1,1])hit(0,side*78,0,41,1,'lob');
      hit(.47,0,0,63,3,'spin');break;
    case 7:
      dash(0,sx,through,0);hit(.45,0,0,61,2);hit(.68,-84,0,43,2);break;
    case 8:
      leap(140);hit(0,0,0,77,3,'dive');pair(.36,95,46,0,'spin');break;
    case 9:
      for(const s of [-1,1])hit(0,0,s*34,46,1,'shot',{ox:limit(x+s*173),oy:floor(y+s*88)});
      hit(.45,-125,0,38,0,'stream',{end:limit(x+dir*125)});break;
    case 10:
      hit(0,0,0,70,3,'drop');hit(.46,102,0,43,0,'stream',{end:limit(x-dir*105),dir:-dir});break;
    case 11:
      pair(0,142,48,0,'spin');pair(.24,73,48,0,'spin');hit(.51,0,0,64,2);break;
    case 12:
      hit(0,0,0,61,3);
      for(const s of [-1,1])hit(.54,s*108,s*31,50,1,'shot',{ox:x,oy:y,wind:.54});
      break;
    case 13:
      for(let j=0;j<3;j++)hit(j*.49,0,0,54+j*10,2,'pool',{duration:.51,wind:.45});break;
    case 14:
      leap(92);hit(0,0,0,66,3,'dive');pair(.23,76,47,2,'rise');pair(.46,145,44,2,'rise');break;
    case 15:
      for(let j=0;j<5;j++)hit(j*.17,(j-2)*56,(j%2?1:-1)*27,46,1,'rain');break;
    case 16:
      hit(0,0,0,51,3,'bolt');hit(.24,87,42,47,3,'bolt');hit(.48,-87,-42,47,3,'bolt');
      hit(.84,0,0,72,3,'bolt');break;
    case 17:
      for(const s of [1,-1])hit(s===1?0:.42,-s*144,s*24,38,1,'stream',{end:limit(x+s*dir*144),dir:s*dir});
      hit(.86,0,0,65,2);break;
    case 18:
      hit(0,0,0,83,3,'drop');pair(.36,102,42,2,'rise');hit(.8,0,0,78,2);break;
    case 19:
      dash(0,sx,through,0);dash(.41,through,limit(x-dir*98),0);hit(.89,0,0,70,3,'spin');break;
  }
  a.last=a.beats.at(-1);a.until=a.last+.34;
  // Only shots thrown by the keeper need an earlier hand motion. Bats
  // and spores start beside the target. Two coins leave on one gesture.
  for(const z of zones){
    if(z.style!=='lob'&&!(z.style==='shot'&&map===1))continue;
    z.launch=z.impact-Math.min(.52,(impact-at)*.53);
    z.ox=sx+dir*e.size*(map===3?.28:.43);
    z.oy=sy-e.size*(map===2?.54:.42);
  }
  if(zones[0].launch!=null){
    a.gestures=a.beats.map(time=>zones.find(z=>z.impact===time)?.launch??time);
  }
  // Simultaneous side hits share the hero's existing invulnerability window.
  // Spread a combo's damage over its independent windows to avoid burst deaths.
  let windows=0,guard=-Infinity;
  for(const when of a.beats)if(when>guard){windows++;guard=when+.31}
  const power=(.89+map*.022)*(g.second?1.08:1)/windows**.70;
  for(const z of zones){z.power=power;l.hazards.push(z)}
  e.cast=a;e.next=a.until+(g.second?.56:.89);e.angle=dir<0?Math.PI:0;e.moving=false;
  l.spell=name;l.bannerUntil=a.last+.29;
  g.sound('windup',cue,impact-at);
  return a;
}
export function advanceKeeper(g,e){
  const a=e.cast,t=g.time;
  for(const leg of a.legs){
    if(!leg.height&&leg.y!==a.y){
      // Line up with the marked lane before accelerating, even when
      // the player started the cast at the far edge of the road.
      e.y=leg.y+(a.y-leg.y)*smooth(unit((t-a.at)/(leg.start-a.at)));
    }
    if(t<leg.start)break;
    const k=unit((t-leg.start)/(leg.end-leg.start)),travel=leg.height?smooth(k):k;
    e.x=leg.from+(leg.to-leg.from)*travel;
    e.y=leg.height?leg.y+(a.y-leg.y)*smooth(k):a.y;
    e.angle=leg.dir<0?Math.PI:0;
    a.air=leg.height?4*leg.height*k*(1-k):0;
  }
  if(!a.done&&t>=a.impact)a.done=true;
  if(t>=a.until)e.cast=null;
}

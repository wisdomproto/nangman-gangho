import {chiefCombo} from './chiefs.js';
import {furyMoves,furyCombo} from './fury.js';

// The order in each school is also its unlock order. Pose rows on the three
// atlases are strike, leap, channel and lunge. Sounds use the combat cue bank.
const books=[null,[
  ['설월참','cut',0,24],['쇄빙낙검','drop',1,43],['유성섬','dash',3,52],
  ['칠성검우','rain',2,35],['빙하개벽','ridge',1,43],['학익쌍섬','return',3,47],
  ['청뢰삼절','storm',2,42],['빙봉출운','beast',2,49],['천봉검진','cage',2,48],
  ['만리설천','winter',2,48]
],[
  ['화운권','punch',0,14],['진악추','drop',1,44],['비룡각','dash',3,40],
  ['홍련장','blast',2,36],['산맥붕괴','ridge',1,50],['연환비각','return',3,34],
  ['적룡관일','beam',2,4],['염왕포효','beast',2,37],['천화유성','meteor',1,44],
  ['용호진천','inferno',2,51]
],[
  ['그믐베기','cut',0,0],['월영보','dash',3,52],['잔월낙하','drop',1,47],
  ['단혼연무','shade',2,46],['쌍월회귀','return',3,24],['자전쇄혼','storm',2,42],
  ['삼경분신','echo',2,46],['야오비상','beast',2,38],['혈월십자','cross',0,53],
  ['무영야행','eclipse',3,46]
]];
export function masterArts(path,rank){
  return books[path].slice(0,rank+1).map(([name,style,row,cue],index)=>({name,style,row,cue,index}));
}
const sat=x=>Math.max(0,Math.min(1,x));
const ease=x=>sat(x)**2*(3-2*sat(x));
const between=(a,b,t)=>a+(b-a)*t;
const rushes=new Set(['return','dash','eclipse']);
const longCasts=new Set(['cage','meteor','winter','inferno','eclipse']);

// World-space contacts are committed at wind-up. Nothing follows the
// player after that point, including the return strokes and the last blast.
export function castDuel(g,e,chosen){
  const {lane:l,hero:h,time:at}=g,book=e.chief??g.trial;
  const {path,rank,map}=book,arts=e.chief&&g.second?book.awakened:book.arts;
  // Open with the new move, then alternate late and early lessons. At half
  // health bring the strongest attack forward without losing the rotation.
  const turn=l.turn%arts.length;
  const idx=turn%2?(turn-1)/2:arts.length-1-turn/2;
  // Retain the original rage rotation, including later journey curses.
  // The new form opens with both unique attacks, then interleaves old ones.
  const step=e.fury&&!chosen?e.furyStep++%3:2;
  const art=chosen??(step<2?furyMoves(map)[step]:arts[l.reprise?arts.length-1:idx]);
  if(step===2&&(!l.reprise||idx===arts.length-1))l.turn++;
  l.reprise=false;
  const a=planDuel(book,e,h,art,at,l,g.second);
  a.transformed=!!e.fury;
  const {dir}=a,{style,index}=art,wind=a.impact-at;
  // Rapid contacts share a damage budget. Hero invulnerability after taking
  // damage still applies to overlapping circles, exactly as in gate battles.
  // Paired or overlapping strikes cannot bypass the hero's brief guard.
  // Budget chief damage by separate windows, including a full escape route.
  let power=(.76+.012*rank+.022*index)*(g.second?1.05:1)/a.beats.length**.8;
  if(e.chief){
    let windows=0,next=-Infinity;
    for(const when of a.beats)if(when>=next){windows++;next=when+.31}
    power=(.87+map*.029)*(style==='emblem'?1.1:1)*(g.second?1.17:1)/windows**.81;
  }
  for(const z of l.hazards)if(z.duel===a)z.power=power;
  l.spell=art.name;l.bannerUntil=a.last+.22;
  e.angle=dir<0?Math.PI:0;e.next=a.until+(g.second?.51:.87);
  g.sound('windup',art.cue,wind);
  return a;
}

// The opponent and the learned version share the exact same strokes and beats.
// Allied coordinates run along the player's aim instead of the arena's x-axis.
export function planDuel(book,e,h,art,at,l,second=false,allied=false){
  const {path,rank,map}=book;
  const {style,row,index}=art,dir=h.x<e.x?-1:1;
  const limit=x=>Math.max(l.left,Math.min(l.end,x));
  const aim=h.x,y=h.y,sx=e.x,sy=e.y;
  const grand=longCasts.has(style)||style==='emblem'&&(map>=4||art.rage);
  const rush=rushes.has(style)||art.fury!=null&&row===3,jump=row===1;
  const wind=art.wind??(allied?.55:1)*((grand?1.12:jump?.9:rush?.73:.81)+(rank<3?.15:0)-(second?.1:0));
  const impact=at+wind;
  const reach=e.chief?e.size*.78:61;
  const land=limit(aim-dir*reach),through=limit(aim+dir*82);
  const travel=rush?through:jump||row===0?land:sx;
  const a=e.cast={art,rival:book.rival,tint:book.tint,at,impact,dir,rank,path,map,sx,sy,x:aim,y,travel,rush,jump,grand,
    signature:'duel',done:false,beats:[],legs:[]};
  function leg(when,from,to){
    const span=rush?.246:jump?wind*.81:.23;
    // Invert smoothstep to put the outstretched limb at the target on
    // the contact tick, whatever distance remains on this side of the arena.
    const k=sat((Math.abs(aim-from)-35)/Math.max(1,Math.abs(to-from)));
    const fraction=rush?.5-Math.sin(Math.asin(1-2*k)/3):1;
    const begin=when-span*fraction;
    a.legs.push({begin,end:begin+span,when,from,to});
  }
  if(rush||travel!==sx)leg(impact,sx,travel);
  const size=1+.023*(rank-1);
  function beat(offset,type,x,r,ex=x,side=dir){
    const across=x!==ex;
    const id=type==='beam'?4:across?0:type==='thunder'?2:type==='stone'?3:1;
    const when=impact+offset;
    const z={id,duel:a,effect:type,boss:e,dir:side,at:offset?when-Math.min(.53,wind):at,
      impact:when,x:limit(x),ex:limit(ex),y,r:r*size,focus:aim,hit:false,
      duration:type==='wrath'?.54:type==='emblem'?.59:type==='spirit'?.62:.49};
    // Keep one source of truth for both wound timing and painted frames.
    if(a.beats.at(-1)!==when)a.beats.push(when);
    l.hazards.push(z);
  }
  const pass=(i,from,to)=>beat(i*.395,'dash',from,34,to,Math.sign(to-from)||dir);
  const spirit=(delay,side=dir)=>beat(delay,'spirit',aim,61,aim,side);
  if(art.fury!=null)furyCombo(a,beat,leg,through,limit);
  else if(art.volley!=null)huntVolley(art.volley,a,beat,leg,through,limit);
  else switch(style){
    case 'emblem':chiefCombo(a,beat);break;
    case 'cut':case 'punch':beat(0,style,aim,53);break;
    case 'drop':beat(0,'land',aim,72);break;
    case 'dash':pass(0,sx,through);break;
    case 'return':case 'eclipse':{
      pass(0,sx,through);
      const n=style==='eclipse'?4:2,back=limit(aim-dir*91);
      for(let i=1;i<n;i++){
        const [from,to]=i%2?[through,back]:[back,through];
        leg(impact+.395*i,from,to);
        pass(i,from,to);
      }
      if(n===4)spirit(1.63);
      break;
    }
    case 'rain':case 'cage':case 'winter':{
      const n=style==='rain'?3:style==='cage'?5:7;
      for(let i=0;i<n;i++){
        const sign=i%2?-1:1,d=Math.floor((n-i)/2)*34;
        beat(i*.185,'blade',aim+sign*d,47);
      }
      if(style==='winter'){spirit(1.52,-dir);beat(1.94,'sunder',aim,90)}
      break;
    }
    case 'ridge':
      for(let i=0;i<5;i++)beat(i*.145,'pillar',aim+(i-2)*dir*46,46);
      break;
    case 'storm':case 'meteor':
      for(let i=0;i<3;i++)beat(i*.395,style==='storm'?'thunder':'stone',aim+[0,-47,42][i],66);
      break;
    case 'shade':case 'blast':
      beat(0,style,aim,67);beat(.425,style==='blast'?'land':'cut',aim,57);break;
    case 'beam':
      for(let i=0;i<2;i++)beat(i*.39,'beam',sx,36,sx+dir*390);break;
    case 'beast':spirit(0);beat(.415,'land',aim,75);break;
    case 'inferno':spirit(0);spirit(.42,-dir);beat(.87,'beam',sx,42,sx+dir*420);
      beat(1.34,'stone',aim,88);break;
    case 'echo':case 'cross':
      for(let i=0;i<3;i++)beat(.385*i,style,aim,55,aim,i%2?-dir:dir);
      if(style==='cross')beat(1.18,'thunder',aim,75);
      break;
    default:throw Error('Unknown duel attack '+style);
  }
  if(art.pattern){
    const after=a.beats.at(-1)-impact+.39;
    const fan=(type,offsets,pace,radius)=>offsets.forEach((offset,i)=>
      beat(after+i*pace,type,limit(aim+offset*dir),radius));
    switch(art.pattern){
      case '꽃':fan('cut',[48,-48,0],.21,58);break;
      case '산':fan('pillar',[-98,-49,0,49,98],.12,52);break;
      case '파':beat(after,'beam',sx,37,limit(sx+dir*398));beat(after+.42,'land',aim,79);break;
      case '음':fan('shade',[95,0,-95,0],.27,65);break;
      case '조':fan('cross',[72,36,0,-36,-72],.106,49);break;
      case '월':{
        const from=a.legs.at(-1)?.to??sx;
        a.rush=true;
        leg(impact+after,from,through);
        beat(after,'cut',aim,68);
        leg(impact+after+.38,through,land);
        beat(after+.38,'dash',through,42,land,-dir);
        break;
      }
      case '별':fan('stone',[117,-117,58,-58,0],.17,64);break;
      case '침':fan('blade',[-108,108,-54,54,0],.128,48);break;
      case '풍':fan('thunder',[86,0,-86,0],.19,54);break;
      case '룡':spirit(after,-dir);spirit(after+.37,dir);beat(after+.82,'land',aim,85);break;
    }
  }
  a.last=a.beats.at(-1);a.until=a.last+.36;
  return a;
}

// Every opening is committed on the combat clock. All contact zones belong
// to the same cast, so interrupting the cast also cancels its later waves.
function huntVolley(id,a,beat,leg,through,limit){
  const {x,sx,dir,impact,art:{rage}}=a;
  const pair=(delay,type,gap,r)=>{beat(delay,type,x-gap,r,x-gap,1);beat(delay,type,x+gap,r,x+gap,-1)};
  switch(id){
    case 0: // The far fissures close in before the central stomp.
      pair(0,'pillar',118,42);pair(.22,'pillar',65,50);beat(.49,'emblem',x,77);
      if(rage)beat(.94,'land',x,87);
      break;
    case 1:
      for(let i=0;i<3;i++)beat(i*.41,'emblem',x+[-62,55,0][i]*dir,64);
      if(rage)pair(1.24,'shade',46,52);
      break;
    case 2:{ // The second crossing is also an actual movement of the actor.
      const back=limit(x-dir*105);
      beat(0,'dash',sx,38,through);
      leg(impact+.38,through,back);beat(.38,'dash',through,43,back,-dir);
      beat(.79,'echo',x,58,x,-dir);
      if(rage)beat(1.17,'cross',x,77);
      break;
    }
    case 3:
      beat(0,'emblem',x,65);
      for(let i=0;i<(rage?5:3);i++)beat(.38+i*.185,'stone',x+dir*[88,32,-26,-82,0][i],53);
      break;
    case 4:
      beat(0,'echo',x-53,49,x-53,1);beat(.35,'echo',x+53,49,x+53,-1);
      if(rage)pair(.7,'echo',32,44);
      beat(rage?1.06:.72,'emblem',x,75);
      break;
    case 5:
      for(let i=0;i<4;i++)pair(i*.17,'blade',143-i*39,39);
      beat(.71,'emblem',x,65);
      if(rage)pair(1.13,'pillar',34,51);
  }
}

export function duelPosition(a,t){
  let x=a.sx,dir=a.dir;
  for(const leg of a.legs){
    if(t<leg.begin)break;
    x=between(leg.from,leg.to,ease((t-leg.begin)/(leg.end-leg.begin)));
    if(a.rush)dir=Math.sign(leg.to-leg.from)||a.dir;
  }
  const k=sat((t-a.at)/(a.impact-a.at));
  const y=between(a.sy,a.y,ease((k-.28)/.72));
  return {x,y,dir};
}

export function advanceDuel(g,e){
  const a=e.cast,t=g.time,{x,y,dir}=duelPosition(a,t);
  e.x=x;e.y=y;e.angle=dir<0?Math.PI:0;
  if(t>=a.impact-.105&&!a.released){
    a.released=true;g.sound('cast',a.art.cue,e.angle);
  }
  a.done=t>=a.impact;
  if(t>=a.until)e.cast=null;
}

import {spareCount} from './gear-plans.js';
import {isRelic,relicSeries} from './gear-arts.js';
import {advanced,artRate,studyPaths,pathRanks,tier,bookProgress} from './masters.js';
import {accessible} from './chapter-unlocks.js';
import {cleared} from './career.js';
// Use the same names and limits in the menus, the upgrade actions and the guide.
export const parts=['무기','방어구','옥패','반지'];
export const powerNames=['공격력','체력','치명타 피해','치명타 확률','피해 감소','이동 속도'];
export const growthCap=10;
export const trainingMax=[140,140,50,30,25,20],forgeMax=30;
// The first four indices are persisted in older saves. Weapon families use 0, 4, 5.
export const forgeNames=['검','방어구','옥패','반지','도','권갑'];
export const forgeStep=24,forgeStages=5;
export function forgeState(p){
  const total=p.forge.reduce((n,v)=>n+v,0),b=p.forgeBreaks||0;
  const cap=Math.min(forgeMax,10+4*b),max=b>=forgeStages;
  const progress=Math.min(forgeStep,Math.max(0,total-forgeStep*b));
  return {total,stage:b+1,cap,max,progress,ready:!max&&progress===forgeStep,bonus:10*b};
}
const growthText=id=>'기본 위력의 '+Math.round(100*artRate(id))+'%씩 증가';
// Combat units are world pixels and seconds. See SOURCES.md for the reference tables.
// Hold starts on the first emission and includes the follow-through.
export const slamId=44,stompId=50,slamFlight=.39;
export const sixSwords={pulses:6,power:194,interval:.027,life:.41,reach:655,width:13,speed:4500,spread:.224};
export {fingerRay} from './masters.js';
const volley=(sixSwords.pulses-1)*sixSwords.interval+sixSwords.life;
export const arts=[
  {name:'태극검법',category:'검법',glyph:'太極劍法',icon:0,style:'회전 베기',power:225,radius:186,cd:2.3,range:189,wind:.15,
    note:'표적을 깊이 베고 태극의 검풍으로 주변을 휩쓸어요.',scale:growthText(0)},
  {name:'독고구검',category:'검법',glyph:'獨孤九劍',icon:1,style:'파검 삼식',power:406,radius:310,cd:6.6,range:392,wind:.18,hold:.41,
    note:'세 검으로 찌르고, 교차해 베고, 마지막 세 검으로 적진을 갈라요.',scale:'검기 범위와 위력 증가'},
  {name:'육맥신검',category:'지법',glyph:'六脈神劍',icon:2,style:'무지개 검기',power:sixSwords.power,cd:4.3,range:423,wind:.38,hold:volley+.24,
    note:'손끝에 모은 무지갯빛 검기가 여섯 갈래로 뻗어 적을 관통해요. 가까운 적은 여러 줄기에 함께 맞아요.',scale:growthText(2)},
  {name:'구양신공',category:'내공',glyph:'九陽神功',icon:3,style:'광역',power:572,radius:368,cd:6.9,range:315,wind:.21,hold:.47,
    note:'체력을 회복하고 열기로 한 번 공격해요. 이어서 아홉 태양이 터지고 폭발이 겹친 만큼 피해를 줘요.',scale:'폭발 범위와 회복량 증가'},
  {name:'항룡십팔장',category:'장법',glyph:'降龍十八掌',icon:4,style:'삼룡 연속 추적',hits:9,span:3.45,power:1440,radius:328,cd:7.6,range:447,wind:.28,hold:.54,
    note:'황금 용 세 마리가 세 번씩 덮쳐요. 선두는 두목을, 양옆 두 마리는 다른 적을 노려요. 첫 직격 뒤 여덟 번은 위력의 25%로 때려요. 주위 적은 직격 피해의 61%를 받아요.',scale:'위력 +35%'}
];
// The book, practice scene and battle use the same values after upgrades.
export const sunHits=[.04,.28];
export function sunStats(level){
  const extra=Math.max(0,(level||1)-1);
  const radius=Math.min(416,arts[3].radius+12*extra);
  // At the brightest frame each painted explosion spans about half
  // the heat wave's radius, measured across the entire sprite.
  return {radius,blastRadius:Math.round(radius*.26),heal:62+17*extra};
}
// Saved loadouts use numeric book IDs. New attacks follow the original five support arts.
export const blinkId=10,seekerId=11;
export const isSupport=id=>id>=5&&id<=9;
const blink={name:'추혼연참',category:'신법',icon:16,style:'점멸 연격',cd:4.1,range:385,wind:.065,
  interval:.139,hops:6,followRange:292,power:240,
  note:'적에게 순간이동해 베고, 같은 무리에서 가까운 적을 찾아 최대 여섯 명까지 연속으로 공격해요.'};
const seeker={name:'설영비검',category:'검법',icon:17,style:'다중 추적',cd:4.8,range:415,wind:.14,hold:.24,
  interval:.065,count:5,speed:895,lifetime:1.2,retarget:355,power:155,
  note:'비검 다섯 자루가 각자 적을 쫓아요. 목표가 쓰러지면 같은 무리에서 새 적을 찾고, 한 명만 남으면 집중 공격해요.'};
const disciples=[
  {name:'청풍일섬',category:'검법',icon:18,style:'부채꼴',cd:1.85,range:148,wind:.10,power:54,radius:165,
    note:'앞을 빠르게 가르며 부채꼴 안의 적을 베어요.'},
  {name:'낙엽장',category:'장법',icon:19,style:'충격파',cd:3.3,range:200,wind:.16,power:60,radius:96,
    note:'장풍을 날려 목표 주변의 적을 밀어내요.'},
  {name:'연환권',category:'권법',icon:20,style:'근접 연타',cd:2.7,range:129,wind:.09,power:34,radius:69,
    note:'한 적을 좇아 짧은 권격을 세 번 퍼부어요.'},
  {name:'매화검법',category:'검법',icon:21,style:'매화 오연참',cd:4.2,range:253,wind:.142,power:26,radius:134,
    note:'적이 모인 곳에 꽃잎 모양으로 검흔을 다섯 번 새겨요. 가운데서 겹쳐 맞으면 다섯 번 피해를 받아요.'},
  {name:'비연각',category:'각법',icon:22,style:'관통 돌진',cd:3.65,range:245,wind:.095,power:104,radius:68,
    note:'제비처럼 앞으로 파고들며 경로의 적들을 걷어차요.'},
  {name:'금강파산권',category:'권법',icon:23,style:'파쇄',cd:5.4,range:185,wind:.19,power:143,radius:153,
    note:'권기를 내려쳐 바위를 부수듯 무리 전체를 흔들어요.'}
];
export const books=[
  ...arts.map((s,i)=>({name:s.name,icon:i,desc:s.scale,kind:s.category,limit:3})),
  {name:'창해심법',icon:5,desc:'적을 쓰러뜨릴 때마다 체력 2 회복',kind:'심법',limit:3},
  {name:'쌍룡연환장',icon:6,desc:'기본 공격 뒤에 한 번 더 타격',kind:'기예',limit:2},
  {name:'유운보',icon:7,desc:'이동 속도 16% 증가, 경공 대기 0.4초 감소',kind:'경공',limit:3},
  {name:'호신강기',icon:14,desc:'받는 피해 15% 감소',kind:'심법',limit:3},
  {name:'연화심결',icon:15,desc:'모든 무공의 재사용 시간 10% 감소',kind:'심법',limit:3},
  ...[blink,seeker,...disciples,...advanced].map((s,i)=>({name:s.name,icon:s.icon,desc:growthText(i+10),kind:s.category,limit:3}))
];
export const techniques=[...arts,
  {power:238,radius:236,cd:8.4,range:302,wind:.19,hold:.33,note:'물결로 적을 끌어당기고 맞은 적마다 체력을 회복해요.'},
  {power:155,radius:165,cd:6.3,range:298,wind:.16,hold:.46,note:'눈앞의 적에게 쌍장을 세 번 연달아 날려요.'},
  {power:324,radius:95,cd:7.1,range:375,wind:.17,hold:.48,note:'전방에 녹색 돌풍을 보내 적을 관통하고 잠시 공격을 피합니다.'},
  {cd:12,range:239,wind:.12,note:'비취 보호막을 둘러 2초간 피해를 막아요.'},
  {cd:13,range:315,wind:.16,note:'연꽃을 피워 체력을 회복하고 다른 무공의 대기를 2초 줄여요.'},
  blink,seeker,...disciples,...advanced
];
export const dashId=techniques.length;
export const skins=[
  {name:'매화 소협',id:'young',face:'연우'},
  {name:'빙설검객',id:'jade',face:'연우'},
  {name:'흑룡문주',id:'lord',face:'연우'}
];
export const steeds=['뭉게구름','복돼지','꼬마 청룡','밤톨이','걸어가기'];
// Clearing stage 5 reveals the next clue. Stage 10 resolves the local conflict.
export const acts=[
  {name:'매화 산문',title:'빈 찜통',map:'courtyard',mid:'산적 너굴',boss:'흑풍채 두목',ally:'연우',prop:[0,3,2],
    start:'비급을 들고 사라진 소하 사저가 청죽림으로 오라는 쪽지를 남겼다. 산문을 막은 흑풍채 두목부터 찾아내자.',
    clue:'저 너굴이 허리춤에 달린 건… 사저의 매화 매듭이잖아! 두목에게서 받아 왔다고?',
    end:'네 사저가 직접 마교에 비급을 건넸다! 안 믿기면 청죽림 나루의 뱃사공에게 물어봐라.'},
  {name:'청죽림',title:'열 번째 만두',map:'bamboo',mid:'대숲의 망꾼',boss:'독안 뱃사공',prop:[1,2,3],
    start:'청죽림 나루에 다다르자 배 한 척이 떠났다. 빈 선착장에 아직 따뜻한 열 번째 만두가 놓여 있다.',
    clue:'나루의 배마다 사저가 매어 준 매듭이 걸려 있다. 매듭코가 전부 거꾸로다. 위험하단 신호다.',
    end:'소매에 매화를 수놓은 여자가 맞아. 아이들 열을 태워 먼저 보냈지. 용문객잔으로 말이야.'},
  {name:'용문객잔',title:'외상 장부',map:'tales',tile:0,mid:'객잔의 식객',boss:'철퇴 장궤',prop:[4,7,5],
    start:'객잔에는 아이들이 없었다. 남은 건 빈 접시 열 개와 방값 대신 맡겨 둔 사저의 검뿐.',
    clue:'장부에 찍힌 붉은 손자국. 아침을 먹던 아이들이 마교의 채주들에게 또 끌려갔다.',
    end:'아이들? 낙양 저자에서 검은 패를 찬 놈을 찾아. 검은 네가 가져가라. 외상값은… 이봐!'},
  {name:'낙양 저자',title:'가짜 배신자',map:'tales',tile:1,mid:'장터의 소매치기',boss:'가면 장수',prop:[4,6,5],
    start:'검은 패를 쫓아간 곳에는 사저와 똑같이 생긴 사람이 세 명이나 서 있었다.',
    clue:'가면 안쪽에 마교의 낙인이 있다. 비급을 넘겼다는 목격담도 이제는 믿을 수 없다.',
    end:'가면은 내가 만들었다. 허나 비급을 판 건 진짜 네 사저야. 값을 뭘로 받았는지 아느냐?'},
  {name:'흑풍채',title:'한 권의 값',map:'night',mid:'검은 날개',boss:'채주 웅패',prop:[8,4,7],
    start:'마교의 장부에는 분명히 적혀 있었다. 매화심결 한 권. 그 대가는 아이 열 명의 목숨.',
    clue:'첫 장부터 끝 장까지 모두 만두 만드는 법이다. 진짜 구결은 사저와 내가 반씩 외우고 있지!',
    end:'속은 걸 안 교주가 그 계집을 잡아갔다. 백로 나루로 가면 아직 배를 따라잡을 수 있을 게다.'},
  {name:'백로 나루',title:'강물 위의 검',map:'tales',tile:2,mid:'수로채 선봉',boss:'철쇄 선장',prop:[7,5,2],
    start:'배에 갇힌 아이들이 보인다. 연우가 칼을 뽑자 선실 안에서 똑같은 검결이 대답처럼 울렸다.',
    clue:'사저의 목소리다! “뱃머리의 쇠사슬부터 끊어! 이쪽은 내가 맡을게.”',
    end:'막내야, 잘 왔어. 저들이 아이들한테서 내공을 빼앗았어. 약왕곡에 가야 되찾을 수 있어.'},
  {name:'약왕곡',title:'거꾸로 흐르는 기',map:'tales',tile:3,mid:'독초지기',boss:'독수 약사',prop:[9,0,2],
    start:'약왕의 처방은 뜻밖이었다. 아이들의 기를 모아 둔 천마종을 거꾸로 울려야 한다.',
    clue:'“검을 쥔 손을 펴라.” 매화심결의 내 마지막 구절과 사저의 첫 구절이 비로소 이어졌다.',
    end:'종을 거꾸로 울리려면 두 사람이 필요하다. 설령관의 백발 검객에게 그 합을 배워라.'},
  {name:'설령관',title:'빈손으로 받는 검',map:'snowgate',mid:'눈보라 파수꾼',boss:'설령 검왕',prop:[10,11,3],
    start:'검왕은 연우에게 검을 버리라 했다. “네가 손을 비워야 쓰러지는 사람을 잡지 않겠느냐.”',
    clue:'사저가 발을 헛디딘 순간 연우는 검 대신 사저의 손을 잡았다. 두 사람의 내공이 하나가 됐다.',
    end:'그것이 매화심결의 마지막 초식이다. 이제 내려가지 말고 올라가거라. 저 위가 마교의 본단이다.'},
  {name:'마교 본단',title:'마지막 문지기',map:'fort',mid:'자전 호법',boss:'흑월 좌사',prop:[12,13,15],
    start:'산문 너머로 천마종이 아홉 번 울렸다. 열 번째 종이 울리면 빼앗긴 기는 교주의 것이 된다.',
    clue:'“연우야, 내가 종루로 갈게. 교주가 내공을 끌어모을 때까지 조금만 버텨 줘.”',
    end:'좋다, 길을 열어 주마. 하나 명심해라. 교주가 쓰러져도 이 산을 내려갈 길은 없다.'},
  {name:'천마전',title:'집에 갈 시간',map:'summit',mid:'천마 우사',boss:'마교주 단천악',prop:[14,13,15],
    start:'“천하를 주겠다. 네 절반의 구결만 다오.” 연우는 고개를 저었다. “늦으면 저녁 당번을 놓쳐요.”',
    clue:'종루에 붉은 띠가 걸렸다. 사저가 무사히 도착했다! 교주의 기가 절반으로 떨어질 때가 기회다.',
    end:'열 번째 종소리가 거꾸로 울렸다. 열 줄기 빛이 산 아래로 달려갔다. 단천악의 손에는 텅 빈 종만 남았다.'}
];
// Standing heights in world units. Keep human rivals close to the hero
// regardless of their chapter, promotion level, or attack power.
export const heroHeight=69,duelistHeight=Math.round(heroHeight*1.1);
export const enemies=[
  {name:'너굴 도적',range:59,charge:.51,hp:42,speed:102,power:9,r:15,size:46},
  {name:'부엉 술사',range:186,charge:.86,hp:39,speed:78,power:13,r:15,size:48},
  {name:'멧돼지 권사',range:70,charge:.73,hp:82,speed:79,power:16,r:19,size:59},
  {name:'두목',range:107,charge:.84,hp:640,speed:115,power:28,r:31,size:109}
];

// Shared advancement rules for the player, the menus and the next order.
export const grades=['일반','고급','희귀','영웅','전설','신화'];

export const gearGrade=id=>isRelic(id)?grades.length-1:id%grades.length;
export const mythicFusionLevel=140;
export const rareFusionLevel=15;
// Gate the result, including items made earlier in the same batch.
export const fusionLevel=grade=>grade===grades.length-1?mythicFusionLevel:grade>=2?rareFusionLevel:1;
export const canFuse=(id,count,level)=>count>=3&&gearGrade(id)<grades.length-1&&
  level>=fusionLevel(gearGrade(id)+1);
export const gearSeries=id=>relicSeries(id)??Math.floor(id/grades.length);
export const gearLine=id=>gearSeries(id)%3;
export const variantOffset=3*grades.length;
export const forgeIndex=(s,id)=>s||[0,4,5][gearLine(id)];

// Keep all eight saved positions in every preset. A locked position in an
// older save becomes active again at its unlock level without losing the art.
export const slotLevels=[1,1,3,6,15,30,60,90];
export function openSlots(p){
  const locked=slotLevels.findIndex(level=>level>p.level);
  return Math.max(p.legacySlots||0,locked===-1?slotLevels.length:locked);
}
export const deck=p=>p.decks[p.preset];
export const activeDeck=p=>deck(p).slice(0,openSlots(p));
export const presetId=n=>Number.isInteger(n)&&n>=0&&n<3;
export function usable(p,n){
  return presetId(n)&&activeDeck({...p,preset:n}).some(id=>id!=null&&p.owned[id]);
}
// Never move the selected tab. Only the combat view follows this rule.
export function presetFor(p,route){
  const id=p.routes?.[route];
  if(usable(p,id))return id;
  return route==='boss'?presetFor(p,'gate'):p.preset;
}
export function assigned(p,id){
  const index=deck(p).indexOf(id);
  return index>=0&&index<openSlots(p);
}
export {bookProgress};
export const bookGroups=pathRanks;
// [rank, level, equipment slot, grade, clears, prerequisite]. Old saves retain
// all learned arts, including late skills moved further up a path.
export const syllabus=[];
for(const [path,nodes] of studyPaths.entries()){
  for(const [rank,[id,level,stage]] of nodes.entries()){
    const slot=[0,2,0,0,3,1][path];
    syllabus[id]=[rank,level,slot,[0,0,1,1,2,2,3,3,4][rank],stage,nodes[rank-1]?.[0]];
  }
}
// Optional sword branch. Existing sword progression keeps its prerequisites.
syllabus[54]=[3,36,0,1,23,24];
export const teachings=syllabus.map(row=>row[4]);
// Advanced manuals use a named piece. The three weapon schools use different families.
export const lessonGear=[];
for(const [path,nodes] of studyPaths.entries()){
  for(const [rank,[id]] of nodes.entries()){
    if(rank>=6)lessonGear[id]=syllabus[id][3]+grades.length*(([0,1,2,1,2,0][path]+rank-6)%3);
  }
}
// Awakening only applies to the last three steps of each school. Keep the
// actual level for book costs and combination requirements.
export const awakeningLevel=5;
// The Lv.31 lesson stays available for early orders. Its special attack
// unlocks on the actual ninth chapter clear, including on older saves.
export const canAwaken=(p,id)=>id===26?cleared(p)>=90:
  lessonGear[id]!==undefined&&(accessible(p,'awakening')||p.legacyAwakened?.includes(id)===true);
export const awakened=(p,id,level)=>level>=awakeningLevel&&canAwaken(p,id);
export const tempered=(p,id)=>!!(p.round>=2&&p.temper?.includes(id)&&awakened(p,id,tier(p,id)));
export const combatLevel=(p,id,level)=>level+Number(awakened(p,id,level))+Number(tempered(p,id));
export const temperCost=3;
export const canTemper=(p,id)=>p.round>=2&&p.cinders>=temperCost&&Number.isInteger(id)&&
  awakened(p,id,tier(p,id))&&!tempered(p,id);
export function temperArt(p,id){
  if(!canTemper(p,id))return false;
  p.cinders-=temperCost;
  (p.temper??=[]).push(id);
  return true;
}
export const studyOrder=syllabus.map((_,i)=>i).sort((a,b)=>syllabus[a][1]-syllabus[b][1]||teachings[a]-teachings[b]);
// The six item grades follow each manual's base unlock level, independent
// of the nine school steps, the equipment cost and the player's training.
const artGradeStarts=[1,6,24,74,117,170];
const artGrades=syllabus.map(([,lv])=>artGradeStarts.findLastIndex(start=>lv>=start));
export const artGrade=id=>artGrades[id];
export const rankedArts=p=>studyOrder.filter(id=>p.owned[id]).sort((a,b)=>
  artGrade(b)-artGrade(a)||tier(p,b)-tier(p,a)||syllabus[b][1]-syllabus[a][1]);
export function requirements(p,i){
  const [,lv,slot,grade,stage,prior]=syllabus[i],progress=bookProgress(p,i);
  const {level,have,left}=progress;
  const base=lessonGear[i],advanced=base!==undefined;
  const spare=id=>spareCount(p,slot,id)>0;
  const item=advanced&&!spare(base)&&spare(base+variantOffset)?base+variantOffset:base;
  const copies=advanced?spareCount(p,slot,item):0;
  const equipment=advanced?copies>0:p.bag[slot].some((n,id)=>n>0&&gearGrade(id)>=grade);
  const reached=cleared(p)>=stage,trained=prior===undefined||!!p.owned[prior];
  const checks=prior===undefined?[reached]:[equipment,p.level>=lv,reached,trained];
  if(advanced)checks.push(have>=1);
  // The detail view quotes the payment used by learn(). Spend manuals first.
  const fund=level?(left?'insight':''):(advanced?'materials':'');
  return {...progress,lv,slot,grade,equipment,prior,reached,trained,stage,item,advanced,copies,fund,
    done:checks.filter(Boolean).length,total:checks.length,ready:level?left<=p.insight:checks.every(Boolean)};
}
export function nextLesson(p,freeOnly=false){
  return studyOrder.find(id=>{
    if(p.owned[id])return false;
    const r=requirements(p,id);
    return r.ready&&(!freeOnly||!r.advanced);
  });
}

// Level reachable by hunting at the start of each chapter. Interpolate
// within the chapter and continue the curve across repeat campaigns.
const huntLevels=[3,9,16,26,39,50,67,88,113,144,185];
function limitAfter(n){
  const chapter=Math.floor(n/10);
  if(chapter>=10)return huntLevels[10]+n-100;
  return huntLevels[chapter]+Math.floor((huntLevels[chapter+1]-huntLevels[chapter])*(n%10)/10);
}
export const huntLevel=p=>limitAfter(cleared(p));
// Some early gates share a hunting cap. Name the gate that will actually
// raise it so the chest and character screens can give a precise hint.
export function nextHuntRaise(p){
  const from=cleared(p),cap=limitAfter(from);
  let n=from+1;
  while(limitAfter(n)<=cap)n++;
  const step=(n-1)%100;
  return {gate:Math.floor(step/10)+1+'-'+(step%10+1),remaining:n-from,level:limitAfter(n)};
}
export const nextHuntGate=p=>nextHuntRaise(p).gate;

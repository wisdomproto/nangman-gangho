import {emptyCareer,restoreCareer,paths,examState,careerRun,careerBonus,cleared,hasSeal} from './career.js';
export {paths,cleared};
import {ledger,resetPeriods,record,drawCost,forgeFee,levelXP} from './economy.js';
import {studyPaths,pathRanks,tier,bookProgress} from './masters.js';
import {acts,books,techniques,isSupport,parts,powerNames,trainingMax,forgeMax,forgeNames,forgeState,forgeStep,forgeStages} from './codex.js';
export {parts,powerNames,trainingMax,forgeMax,forgeNames,forgeState,forgeStep,drawCost,forgeFee,tier};

export const grades=['일반','고급','희귀','영웅','전설','신화'];
// IDs 0–5 are the original items. Each additional family occupies six IDs
// in the same order, so saved equipment never changes its meaning.
export const gear=[
  ['목검','청강검','금사검','현철검','의천검','천룡검',
    '환도','청월도','빙하도','귀영도','용아도','홍련도',
    '가죽권갑','비취권갑','서리권갑','흑옥권갑','금룡권갑','적호권갑'],
  ['수련복','청운포','연위갑','묵룡갑','천잠의','불멸갑',
    '철편갑','청린갑','은하갑','야차갑','황금갑','염제갑',
    '행자포','죽림포','설화포','자련포','금익포','천봉포'],
  ['동환','백옥패','비취환','용린패','봉황옥','천명주',
    '죽문패','청화패','쌍어패','백호패','일륜패','홍봉패',
    '석영주','취옥주','빙심주','자운주','금룡주','적염주'],
  ['동가락지','청옥지환','창해지환','자하금환','금봉지환','염룡지환',
    '철인환','죽인환','해인환','월인환','제왕인환','봉인환',
    '깃털반지','연화반지','파도반지','월광반지','천익반지','불새반지']
];
export const gearGrade=id=>id%grades.length;
export const gearLine=id=>Math.floor(id/grades.length);
export const forgeIndex=(s,id)=>s||[0,4,5][gearLine(id)];
export const forgePart=i=>i<4?i:0;
export function forgeDisplay(p,i){
  const s=forgePart(i),worn=forgeIndex(s,p.wear[s])===i;
  const match=id=>forgeIndex(s,id)===i;
  const id=worn?p.wear[s]:gearOrder.findLast(g=>match(g)&&p.bag[s][g])??gearOrder.find(match);
  return {s,id,worn,owned:!!p.bag[s][id]};
}
export const gearOrder=gear[0].map((_,id)=>id).sort((a,b)=>gearGrade(a)-gearGrade(b));
export const canFuse=(id,count)=>count>=3&&gearGrade(id)<grades.length-1;
export function gearBonus(id){
  const grade=gearGrade(id);
  return [{stat:2,value:grade*2},{stat:4,value:Math.ceil(grade/2)},{stat:5,value:grade*2}][gearLine(id)];
}
export const saveKey='gangho-journey-v1';
const empty=n=>Array(n).fill(0);
const bagRow=()=>[1,...empty(gear[0].length-1)];
const initialDeck=()=>[12,13,null,null,null,null,null,null];
export const huntLimit=12*60*60*1000;
// Match the faster clear rate of larger packs. Repeat runs retain the
// final chapter's density. No timer contributes to this requirement.
const huntTargets=[150,300,450,540,600,690,780,900,1200,1500];
export const nextHuntTarget=p=>huntTargets[Math.min(huntTargets.length-1,Math.floor(cleared(p)/10))];
export const huntTarget=p=>p.huntLoot.target??nextHuntTarget(p);
const emptyHunt=()=>({kills:0,target:null,at:null,elapsed:0,carry:0,coins:0,xp:0,ore:0,stones:0});
export function fresh(){
  const player={step:0,round:1,level:1,xp:0,xpRemainder:0,coins:500,stones:1000,activities:ledger(),school:2,insight:0,skin:0,ride:4,auto:true,sound:true,music:true,effects:true,damageNumbers:true,screenShake:true,
    autoArts:techniques.map(()=>true),fieldKills:0,continuous:false,owned:books.map((_,i)=>Number(i===12||i===13)),pages:empty(books.length),bag:parts.map(bagRow),wear:empty(4),
    draws:0,summon:defaultSummon(),kills:0,read:[],won:false,training:empty(6),growth:empty(6),growthBreaks:0,rank:0,path:0,career:emptyCareer(),
    optionPage:0,optionSets:[null,null,null],options:empty(5),optionLevels:Array(5).fill(1),locks:Array(5).fill(false),forge:empty(forgeNames.length),miss:empty(forgeNames.length),forgeBreaks:0,ore:20,
    huntLoot:emptyHunt(),preset:0,decks:[initialDeck(),initialDeck(),initialDeck()],friend:0,
    showHints:true,keepAwake:true,challengeTaught:false};
  resetPeriods(player);return player;
}
export function restore(){
  try{
    const prior=JSON.parse(localStorage.getItem(saveKey)||'{}');
    const p=Object.assign(fresh(),prior);
    restoreSummon(p,prior);
    p.huntLoot={...emptyHunt(),...prior.huntLoot};
    if(prior.huntLoot&&prior.huntLoot.kills===undefined){
      // Old chests record ore at every 30th field kill. Exclude timed ore,
      // and only credit kills we can establish since the last collection.
      const h=p.huntLoot;
      const batches=h.ore-Math.floor((h.elapsed+h.carry)/600000);
      const minutes=Math.floor((h.elapsed+h.carry)/60000)-Math.floor(h.carry/60000);
      const timedMax=minutes*(6+Math.min(10,Math.floor(cleared(p)/10))*2);
      const fromCoins=Math.floor((h.coins-timedMax-batches*30)/2);
      const fromOre=batches>0?(batches-1)*30+1+p.fieldKills%30:0;
      h.kills=Math.min(p.fieldKills||0,Math.max(0,fromCoins,fromOre));
    }
    const h=p.huntLoot;
    // Honour the old 150-kill requirement for a chest already in progress.
    // An empty chest (including time-only bonuses) has no chapter locked in.
    if(!h.kills)h.target=null;
    else if(!Number.isSafeInteger(h.target)||h.target<=0)h.target=huntTargets[0];
    // Older chests pooled kill XP and timed XP. Move the mixed balance once,
    // keeping purely timed rewards in place. Only old chests had a remainder.
    if(h.xpRemainder!==undefined){
      if(h.kills>0){p.xp+=h.xp;h.xp=0}
      p.xpRemainder+=h.xpRemainder;
      p.xp+=Math.floor(p.xpRemainder/100);
      p.xpRemainder%=100;
      delete h.xpRemainder;
    }
    p.career=restoreCareer(prior);
    delete p.pathSeen;
    delete p.autoWear;
    // The old weapon slot applied to all three families. Preserve its levels once.
    const shared=p.forge.length===4;
    for(const key of ['forge','miss']){
      const old=p[key];
      p[key]=forgeNames.map((_,i)=>{
        const value=old[shared&&i>=4?0:i];
        return Number.isInteger(value)?Math.max(0,Math.min(key==='forge'?forgeMax:3,value)):0;
      });
    }
    const stages=Math.floor(forgeState(p).total/forgeStep);
    p.forgeBreaks=Number.isInteger(p.forgeBreaks)?Math.max(0,Math.min(stages,forgeStages,p.forgeBreaks)):0;
    // Keep old uncapped allocations and their full effects. Never grant a stage on load.
    const earned=Math.floor(Math.min(...p.growth)/growthCap);
    p.growthBreaks=Number.isInteger(p.growthBreaks)?Math.max(0,Math.min(earned,p.growthBreaks)):0;
    p.autoArts=techniques.map((_,i)=>p.autoArts?.[i]??true);
    // Keep old accessory IDs in position 2, append rings without reindexing inventory.
    if(!prior.decks){
      if(p.bag.length===3){p.bag.push(bagRow());p.wear.push(0)}
      p.ore+=3*cleared(p);
      p.decks=p.decks.map(()=>{
        const known=books.map((_,i)=>i).filter(i=>p.owned[i]);
        return [...known,...Array(8).fill(null)].slice(0,8);
      });
    }
    p.bag=gear.map((names,s)=>names.map((_,id)=>p.bag[s]?.[id]??0));
    p.pages=books.map((_,i)=>p.pages[i]??0);
    p.owned=books.map((_,i)=>p.owned[i]??0);
    if(prior.owned&&!prior.school){
      // Only the two starting arts are granted. Older saves keep their learned arts.
      for(const id of studyOrder){
        if(teachings[id]>cleared(p)||p.owned[id])continue;
        if(teachings[id]===0){
          p.owned[id]=1;
          for(const slots of p.decks){
            const free=slots.indexOf(null);
            if(free>=0)slots[free]=id;
          }
        }else if(syllabus[id][0]>0&&!p.pages[id])p.pages[id]=1;
      }
    }
    resetPeriods(p);
    return p;
  }catch{return fresh()}
}
export function save(p){
  try{localStorage.setItem(saveKey,JSON.stringify(p));return true}catch{return false}
}
export function resetProgress(p){
  const next=fresh();
  for(const key of ['sound','music','effects','damageNumbers','screenShake','showHints','keepAwake'])next[key]=p[key];
  // Commit only this game's save. The pagehide handler also saves the live object.
  if(!save(next))return false;
  for(const key of Object.keys(p))delete p[key];
  Object.assign(p,next);
  return true;
}

export const stageOf=p=>({map:Math.floor(p.step/10),stage:p.step%10+1,act:acts[Math.floor(p.step/10)]});
export const xpPerArt=2;
export const xpBonus=p=>p.owned.filter(Boolean).length*xpPerArt;
export {levelXP};
export const trainingRate=[4,5,6,1,1,2];
export function fee(p,i){
  const rank=p.training[i],base=(35+5*i)*(1+rank*.36)**1.45;
  // Shorter tracks (e.g. damage reduction) approach their cap much sooner.
  const late=Math.max(0,100*rank/trainingMax[i]-21);
  return Math.floor(base+late**4/50);
}
export const spare=p=>p.level-1-p.growth.reduce((a,b)=>a+b,0);
export const growthCap=10,growthRate=[3,4,5,1,1,2],growthBonus=10;
export const growthNames=['힘','근골','내력','감각','호신','신법'];
// growth[] is lifetime investment, also used by quests. Each rank exposes a new
// ten-point band. Rank-up never clears the totals or returns spent points.
export function growthState(p){
  const stage=p.growthBreaks+1,limit=stage*growthCap;
  const levels=p.growth.map(total=>Math.min(growthCap,Math.max(0,total-(limit-growthCap))));
  const carry=p.growth.reduce((n,total)=>n+Math.max(0,total-limit),0);
  const filled=levels.reduce((n,l)=>n+l,0),total=levels.length*growthCap;
  return {stage,levels,carry,filled,total,ready:filled===total,bonus:p.growthBreaks*growthBonus};
}
export function investGrowth(p,i,many=false){
  if(!Number.isInteger(i)||i<0||i>=growthRate.length)return 0;
  const room=(p.growthBreaks+1)*growthCap-p.growth[i];
  const amount=Math.min(spare(p),room,many?growthCap:1);
  if(!(amount>0))return 0;
  p.growth[i]+=amount;
  return amount;
}
export function advanceGrowth(p){
  if(!growthState(p).ready)return false;
  p.growthBreaks++;
  return true;
}
export function refundGrowth(p){
  p.growth.fill(0);p.growthBreaks=0;
}
export const titles=['강호 초출','삼류 무사','이류 무사','일류 고수','절정 고수','화경','현경'];
export const ranks=[0,2,5,10,30,60,100];
// Trial equipment is a temporary loadout. Keep both the campaign set and
// inventory intact, including on defeat, retreat or an interrupted session.
export function trialWeapon(p,path){
  const s=examState(p,path).school,match=g=>gearLine(g)===s.family;
  if(match(p.wear[0]))return {id:p.wear[0],label:'착용 중'};
  const owned=gearOrder.findLast(g=>match(g)&&p.bag[0][g]>0);
  return {id:owned??s.family*grades.length,label:owned===undefined?'시험용 대여':'시험 중 장착'};
}
export function prepareExam(p,path){
  if(!examState(p,path)?.open)return null;
  return careerRun(p,path,trialWeapon(p,path).id);
}
export function examProfile(p,run){
  if(run?.kind!=='career')return p;
  return {...p,wear:[run.weapon,...p.wear.slice(1)]};
}
export function commitCareer(p,next){
  if(!next||!save(next))return false;
  Object.assign(p,next);return true;
}
export function characterAlerts(p){
  const level=p.xp>=levelXP(p);
  const growth=spare(p)>0||growthState(p).ready;
  const rank=cleared(p)>=ranks[p.rank+1];
  const newPaths=paths.map((_,id)=>id>0&&examState(p,id).open);
  const training=p.training.some((n,i)=>n<trainingMax[i]&&p.coins>=fee(p,i));
  const tabs=[level||training,growth,rank,hasSeal(p)||newPaths.some(Boolean)];
  return {level,tabs,newPaths,any:tabs.some(Boolean)};
}
export const friends=[
  ['홀로 여행','혼자서도 씩씩하게',0],
  ['너굴이','공격력 +5%',1],
  ['부엉이','재사용 가속 +8%',5],
  ['산돼지','체력 +15%',10],
  ['소하 사저','피해 감소 +8%p',60]
];
export const optionFee=p=>40+20*p.locks.filter(Boolean).length;
// Two observed tables. Gangho applies the attack/health ranges to all five
// fixed stat rows. A kept row remembers the table it was rolled on.
export const optionLevel=p=>p.rank>=2?2:1;
export const optionTables={
  1:[['S',1.5,9,10],['A',5,7,8],['B',30,5,6],['C',30,3,4],['D',33.5,2,2]],
  2:[['S',2.5,11,12],['A',15,9,10],['B',30,7,8],['C',25,5,6],['D',27.5,3,4]]
};
export const optionGrade=(p,i)=>optionTables[p.optionLevels[i]].find(([, ,min])=>p.options[i]>=min)?.[0]||'D';
function rollOption(level){
  let pick=Math.random()*100;
  for(const [,chance,min,max] of optionTables[level]){
    pick-=chance;
    if(pick<0)return min+Math.floor(Math.random()*(max-min+1));
  }
}
export function train(p,i){
  const cost=fee(p,i);
  if(!(p.training[i]<trainingMax[i])||p.coins<cost)return false;
  p.training[i]++;p.coins-=cost;record(p,'train');return true;
}
export function selectOptions(p,index){
  if(!p.rank||![0,1,2].includes(index)||p.optionPage===index)return false;
  p.optionSets[p.optionPage]={options:p.options,locks:p.locks,levels:p.optionLevels};
  const saved=p.optionSets[index];
  p.options=saved?.options??Array(5).fill(2);
  p.optionLevels=saved?.levels??Array(5).fill(1);
  p.locks=saved?.locks??Array(5).fill(false);
  p.optionPage=index;p.optionSets[index]=null;return true;
}
export function roll(p){
  const cost=optionFee(p);
  if(!p.rank||p.coins<cost||p.locks.every(Boolean))return false;
  const level=optionLevel(p);
  p.options=p.options.map((n,i)=>{
    if(p.locks[i])return n;
    p.optionLevels[i]=level;
    return rollOption(level);
  });
  p.coins-=cost;return true;
}
export const forgeOdds=(p,i)=>p.miss[i]>=3?100:Math.max(30,100-5*Math.max(0,p.forge[i]-4));
export function advanceForge(p){
  if(!forgeState(p).ready)return false;
  p.forgeBreaks++;
  return true;
}
function canEnhance(p,i,cap){
  return Number.isInteger(i)&&i>=0&&i<forgeNames.length&&p.forge[i]<cap&&p.ore>=forgeFee(p,i);
}
export function forgeAlerts(p){
  const state=forgeState(p);
  // The breakthrough takes the place of the strike button until claimed.
  const available=forgeNames.map((_,i)=>!state.ready&&canEnhance(p,i,state.cap));
  return {...state,available,any:state.ready||available.some(Boolean)};
}
export function enhance(p,i){
  if(!canEnhance(p,i,forgeState(p).cap))return '';
  p.ore-=forgeFee(p,i);
  if(Math.random()*100<forgeOdds(p,i)){
    p.forge[i]++;p.miss[i]=0;return '강화 성공 · '+forgeNames[i]+' +'+p.forge[i];
  }
  p.miss[i]++;return '강화 실패 · 단계 유지';
}
export const gearNames=['공격력','최대 체력','재사용 가속','치명타 피해'];
export const forgeValue=(p,i,level=p.forge[i])=>[3,4,2,5][forgePart(i)]*level*(10+p.forgeBreaks)/10;
export const gearPercent=(i,id,p)=>[18,16,6,10][i]*gearGrade(id)+(p?forgeValue(p,forgeIndex(i,id)):0);
// One matching piece in each slot. Set membership is independent of slot enhancement.
const setData=[
  ['수련',1],['청운',5],['비룡',2],['자하',0],['봉황',1],['천명',0],
  ['철혈',1],['청린',4],['빙혼',2],['귀영',3],['일륜',0],['홍련',2],
  ['나한',4],['죽림',5],['설화',3],['자련',1],['금룡',2],['천익',0]
];
export const setName=id=>setData[id][0];
export function setSkill(id,wear){
  const [name,stat]=setData[id],grade=gearGrade(id);
  const count=wear.filter(piece=>piece===id).length;
  const steps=[1,2,4,6].map(n=>Math.round((grade+1)*n*[6,10,9,2,2.5,5][stat])/10);
  return {id,name,stat,steps,count,value:steps[count-1]||0};
}
// Keep the existing two/four-piece grade bonuses separate from named sets.
export function sets(wear){
  const sorted=wear.map(gearGrade).sort((a,b)=>b-a);
  return {pair:sorted[1],full:sorted[3]};
}
// Keep all eight saved positions in every preset. A locked position in an
// older save becomes active again at its unlock level without losing the art.
export const slotLevels=[1,1,3,6,10,20,30,40];
export function openSlots(p){
  const locked=slotLevels.findIndex(level=>level>p.level);
  return locked===-1?slotLevels.length:locked;
}
export const deck=p=>p.decks[p.preset];
export const activeDeck=p=>deck(p).slice(0,openSlots(p));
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
export const teachings=syllabus.map(row=>row[4]);
// Advanced manuals use a named piece. The three weapon schools use different families.
const lessonGear=[];
for(const [path,nodes] of studyPaths.entries()){
  for(const [rank,[id]] of nodes.entries()){
    if(rank>=6)lessonGear[id]=syllabus[id][3]+grades.length*(([0,1,2,1,2,0][path]+rank-6)%3);
  }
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
  const item=lessonGear[i],advanced=item!==undefined;
  const copies=advanced?p.bag[slot][item]-Number(p.wear[slot]===item):0;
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
export function put(p,i,index){
  const count=openSlots(p);
  if(!(index>=0&&index<count)||!Number.isInteger(index)||!p.owned[i])return false;
  const list=deck(p),before=list.indexOf(i);
  if(before!==-1)list[before]=before<count?list[index]:null;
  list[index]=i;return true;
}
// Check the chosen payment again before consuming anything, including spare equipment.
export function learn(p,i,fund=''){
  const {level,have,need,left}=bookProgress(p,i);
  if(!level){
    const r=requirements(p,i);
    if(!r.ready||fund!==(r.advanced?'materials':''))return false;
    if(r.advanced){p.bag[r.slot][r.item]--;p.pages[i]--}
    p.owned[i]=1;
    return true;
  }
  if(left){
    if(fund!=='insight'||p.insight<left)return false;
    p.insight-=left;
  }else if(fund)return false;
  // Older saves can include partial progress in owned. Keep only complete levels there.
  p.pages[i]=have+left-need;
  p.owned[i]=need*(need+1)/2;
  return true;
}
export function stats(p){
  const points=books.map((_,i)=>tier(p,i)+Number(isSupport(i)&&assigned(p,i)));
  const plus=p.training.map((n,i)=>n*trainingRate[i]+p.growth[i]*growthRate[i]+(p.options[i]||0)+
    (i<2?p.growthBreaks*growthBonus:0));
  for(const id of p.wear){
    const {stat,value}=gearBonus(id);
    plus[stat]+=value;
  }
  for(const id of new Set(p.wear)){
    const {stat,value}=setSkill(id,p.wear);
    plus[stat]+=value;
  }
  const boost=careerBonus(p,gearLine(p.wear[0])).total;
  plus[0]+=boost;plus[1]+=boost;
  const [atk,hp,haste,critBonus]=p.wear.map((g,i)=>gearPercent(i,g,p));
  const {pair,full}=sets(p.wear);
  const attack=(1+(p.level-1)*.047)*(1+atk/100)*(1+Math.max(0,p.round-1)*.23)*
    (1+(plus[0]+pair*4+p.rank*4+(p.path===1?12:0)+(p.friend===1?5:0))/100);
  const max=Math.round((246+p.level*6)*(1+hp/100)*(1+(plus[1]+full*8+p.rank*4+(p.friend===3?15:0))/100));
  const crit=Math.min(.85,(15+plus[3]+(p.path===2?10:0))/100),critPower=(163+critBonus+plus[2])/100;
  const resist=(1-Math.min(75,plus[4]+(p.friend===4?8:0))/100)/(1+.18*points[8]);
  const speed=227*(1+.16*Math.min(6,points[7])+plus[5]/100);
  const cooldown=1/(1+.115*points[9]+(haste+(p.path===3?20:0)+(p.friend===2?8:0))/100);
  const strength=Math.round(attack*161*(1+crit*(critPower-1))/1.0945+points.reduce((a,b)=>a+b,0)*19+
    (max/resist-252)*.65+390*(1/cooldown-1)+p.level*7+(speed-227)*.45);
  return {points,attack,max,resist,speed,crit,critPower,cooldown,heal:2*points[5],strength,
    dash:Math.max(1.35,3.1-.4*points[7])};
}
function highest(row,current){
  // Keep a current piece if it ties for first. For new upgrades use the catalog order.
  let best=-1;
  for(const id of gearOrder){
    if(!row[id])continue;
    if(best<0||gearGrade(id)>gearGrade(best)||id===current)best=id;
  }
  return best;
}
export const recommended=p=>p.bag.map((row,i)=>highest(row,p.wear[i]));
export const gearAlert=p=>forgeAlerts(p).any||p.bag.some(a=>a.some((n,i)=>canFuse(i,n)))||
  recommended(p).some((id,s)=>id!==p.wear[s]);
export function best(p){
  const next=recommended(p),changed=next.filter((id,i)=>p.wear[i]!==id).length;
  if(changed)p.wear=next;
  return changed;
}
export function equip(p,i,id){
  if(!p.bag[i]?.[id])return false;
  p.wear[i]=id;return true;
}
export function fusionPlan(p){
  const bag=p.bag.map(items=>items.slice());
  const steps=[];
  let count=0;
  for(const [slot,arr] of bag.entries()){
    for(let i=0;i<arr.length-1;i++){
      if(!canFuse(i,arr[i]))continue;
      const n=Math.floor(arr[i]/3);
      // A batch may use output of a previous step together with existing copies.
      steps.push({slot,id:i,n,fromPrevious:arr[i]-p.bag[slot][i]});
      arr[i]-=3*n;arr[i+1]+=n;count+=n;
    }
  }
  // Only replace a worn piece if the batch actually consumed its last copy.
  const wear=p.wear.map((id,s)=>bag[s][id]?id:highest(bag[s],id));
  const list=[];
  for(const {slot,id:source} of steps){
    const id=source+1,qty=bag[slot][id]-p.bag[slot][id];
    if(qty>0)list.push({slot,id,qty,grade:gearGrade(id),equipped:id===wear[slot],first:!p.bag[slot][id]});
  }
  return {bag,count,wear,steps,list};
}
export function combine(p,{bag,wear,count}=fusionPlan(p)){
  if(count){p.bag=bag;p.wear=wear;save(p)}
  return count;
}
// Break down a single spare. Counts include the equipped copy.
export function salvageValue(p,slot,id){
  return gear[slot]?.[id]&&p.bag[slot]?.[id]>1?gearGrade(id)+1:0;
}
export function salvage(p,slot,id){
  const ore=salvageValue(p,slot,id);
  if(!ore)return 0;
  p.bag[slot][id]--;p.ore+=ore;
  if(save(p))return ore;
  p.bag[slot][id]++;p.ore-=ore;
  return 0;
}
// The equipment pool follows the hero. Only the highest *earned* old tier
// survives the move from three independent counters to one shared pool.
export const summonLevels=[1,10,20,35,50,70,95,125,160,200];
export const maxDrawLevel=summonLevels.length;
export const drawLevel=p=>Math.max(p.summon.floor,summonLevels.findLastIndex(lv=>lv<=p.level)+1);
export const drawLimits=[10,30,100,0]; // zero means the stones on hand at start
export const drawBatches=[1,2,4,6];
export const batchUnlock=[1,3,5,8];
const defaultSummon=()=>({floor:1,pending:null,grade:2,limit:10,batch:1,watch:-1,stat:-1,sets:true,sell:true});
function restoreSummon(p,prior){
  const count=n=>Number.isSafeInteger(n)&&n>0?n:0;
  const s=p.summon=defaultSummon(),old=prior.summon;
  if(Array.isArray(prior.draws)){
    const milestones=[0,20,50,100,180,300,500,800,1200,1800];
    p.draws=count(prior.draws[0]);
    for(let i=1;i<=3;i++){
      const n=count(prior.draws[i]);
      const points=Array.isArray(prior.drawCredit)?n+count(prior.drawCredit[i]):0;
      const lv=points?milestones.filter(t=>t<=points).length:Math.min(10,1+Math.floor(n/10));
      s.floor=Math.max(s.floor,lv);
    }
    delete p.drawCredit;
    return;
  }
  p.draws=count(prior.draws);
  if(!old)return;
  if(count(old.floor)<=maxDrawLevel)s.floor=count(old.floor)||1;
  for(const key of ['grade','limit','batch','watch','stat','sets','sell']){
    if(validPreference(p,key,old[key]))s[key]=old[key];
  }
  const r=old.pending;
  if(r&&Number.isInteger(r.slot)&&Number.isInteger(r.id)&&gear[r.slot]?.[r.id])
    s.pending={slot:r.slot,id:r.id,bonus:!!r.bonus};
}
function validPreference(p,key,value){
  switch(key){
    case 'grade':return Number.isInteger(value)&&!!grades[value]&&gradeOpensAt(value)<=drawLevel(p);
    case 'limit':return drawLimits.includes(value);
    case 'batch':return batchUnlock[drawBatches.indexOf(value)]<=drawLevel(p);
    case 'watch':return value===-1||Number.isInteger(value)&&!!parts[value];
    case 'stat':return [-1,2,4,5].includes(value);
    case 'sets':case 'sell':return typeof value==='boolean';
    default:return false;
  }
}
export function setDrawPreference(p,key,value){
  if(!validPreference(p,key,value))return false;
  const summon={...p.summon,[key]:value};
  if(!save({...p,summon}))return false;
  p.summon=summon;
  return true;
}
export const bonusRank=level=>Math.min(4,2+Math.floor(level/4));
export function drawProgress(p){
  const level=drawLevel(p);
  return {level,next:summonLevels[level],untilBonus:10-p.draws%10,guaranteed:bonusRank(level)};
}
// Per 10,000 rolls, in the order of grades. Zeroes are locked equipment
// grades, including on the guaranteed tenth draw. Both views use this table.
const drawWeights=[
  [7300,2200, 500,   0,  0,  0],
  [6600,2550, 850,   0,  0,  0],
  [6000,2700,1200, 100,  0,  0],
  [5300,2900,1500, 300,  0,  0],
  [4600,3000,1850, 500, 50,  0],
  [3900,3100,2100, 750,150,  0],
  [3400,3000,2300,1050,250,  0],
  [2900,2850,2450,1400,375, 25],
  [2400,2700,2600,1700,525, 75],
  [1900,2500,2800,1900,750,150]
];
const guaranteedWeights=drawWeights.map((weights,i)=>{
  const floor=bonusRank(i+1),result=weights.slice();
  for(let g=0;g<floor;g++){result[floor]+=result[g];result[g]=0}
  return result;
});
const weightsFor=(level,bonus)=>(bonus?guaranteedWeights:drawWeights)[level-1];
export const drawOdds=(level,grade,bonus=false)=>weightsFor(level,bonus)[grade]/10000;
export const gradeOpensAt=grade=>drawWeights.findIndex(row=>row[grade]>0)+1;
export function rollGrade(level,bonus,roll=Math.random()){
  let ticket=Math.floor(roll*10000);
  return weightsFor(level,bonus).findIndex(weight=>(ticket-=weight)<0);
}
export const canDraw=(p,n=1)=>!p.summon.pending&&(n===1||n===10)&&p.stones>=drawCost*n;
export function menuAlerts(p){
  return {character:characterAlerts(p).any,book:books.some((_,i)=>requirements(p,i).ready),
    gear:gearAlert(p),shop:!!p.summon.pending||canDraw(p)};
}
export function compareDraw(p,{slot,id}){
  const worn=p.wear[slot],wear=p.wear.slice();
  wear[slot]=id;
  const before=stats(p).strength,after=stats({...p,wear}).strength;
  return {wear,worn,before,after,difference:after-before};
}
export function saleValue(p,{id}){
  const grade=gearGrade(id);
  return {gold:[20,40,80,160,320,640][grade],xp:Math.min(grade+1,huntRoom(p))};
}
function sellDraw(p,r){
  const value=saleValue(p,r);
  p.coins+=value.gold;p.xp+=value.xp;
  return value;
}
// Only the incoming copy can be sold. Neither pending comparisons nor
// automatic sales ever expose an extra item to fusion, salvage or lessons.
function autoChoice(p,r){
  const {slot,id,grade,first}=r,s=p.summon;
  if(grade>=s.grade||s.watch===slot||grade>0&&s.stat===gearBonus(id).stat)return 'compare';
  if(p.wear[slot]!==id&&(grade>gearGrade(p.wear[slot])||
    compareDraw(p,r).difference>0||first&&s.sets&&p.wear.includes(id)))return 'compare';
  if(first||!s.sell)return 'keep';
  const spare=p.bag[slot][id]-Number(p.wear[slot]===id);
  if(!spare&&lessonGear.some((item,i)=>item===id&&!p.owned[i]&&syllabus[i][2]===slot))return 'keep';
  return 'sell';
}
function rollEquipment(p,mode){
  const lv=drawLevel(p),bonus=++p.draws%10===0;
  if(bonus)p.insight++;
  const slot=Math.floor(Math.random()*parts.length);
  const grade=rollGrade(lv,bonus);
  const id=grade+Math.floor(Math.random()*3)*grades.length;
  const r={text:gear[slot][id],slot,id,grade,bonus,first:!p.bag[slot][id],study:bonus};
  r.action=mode==='auto'?autoChoice(p,r):mode;
  if(r.action==='compare')p.summon.pending={slot,id,bonus};
  else if(r.action==='sell')Object.assign(r,sellDraw(p,r));
  else p.bag[slot][id]++;
  return r;
}
function stagedDraw(p){
  return {...p,bag:p.bag.map(row=>row.slice()),summon:{...p.summon},wear:p.wear.slice()};
}
export function draw(p,n,mode='keep'){
  if(!canDraw(p,n)||!['keep','compare','auto'].includes(mode)||mode!=='keep'&&n!==1)return [];
  return commitDraws(p,n,mode);
}
// Commit a batch as one save, stopping the random rolls at the first match.
function commitDraws(p,n,mode){
  const next=stagedDraw(p),results=[];
  next.activities=structuredClone(p.activities);
  for(let i=0;i<n&&!next.summon.pending;i++)results.push(rollEquipment(next,mode));
  next.stones-=drawCost*results.length;
  record(next,'draw',results.length);
  if(!save(next))return [];
  Object.assign(p,next);
  return results;
}
export function resolveDraw(p,action){
  const r=p.summon.pending;
  if(!r||!['keep','sell','equip'].includes(action))return false;
  const next=stagedDraw(p),{slot,id}=r;
  if(action==='sell')sellDraw(next,r);
  else{
    next.bag[slot][id]++;
    if(action==='equip')equip(next,slot,id);
  }
  next.summon.pending=null;
  if(!save(next))return false;
  Object.assign(p,next);
  return true;
}
export const drawBudget=p=>Math.min(p.summon.limit||Infinity,Math.floor(p.stones/drawCost));
// Only a comparison from this live run can restart it after a decision.
// Check each item before spending for the next one, even in a fast batch.
export function createAutoSummon(p){
  let run=null,comparison=null;
  function stop(){
    comparison=null;
    if(run)run.active=false;
  }
  function remaining(){
    return run?Math.min(run.total-run.count,Math.floor(p.stones/drawCost)):0;
  }
  function start(){
    if(run?.active||!canDraw(p))return false;
    run={active:true,total:drawBudget(p),count:0,sold:0,kept:0,gold:0,xp:0,drops:[]};
    return true;
  }
  function resume(){
    if(!run||run.active||!canDraw(p)||run.count>=run.total)return false;
    run.active=true;
    return true;
  }
  function step(){
    if(!run?.active)return;
    run.drops=[];
    const count=Math.min(p.summon.batch,remaining());
    if(!canDraw(p)||count<=0){stop();return 'end'}
    const results=commitDraws(p,count,'auto');
    if(!results.length){stop();return 'error'}
    run.drops=results;
    run.count+=results.length;
    for(const r of results){
      if(r.action==='compare'){
        run.active=false;
        comparison=p.summon.pending;
        return 'compare';
      }
      tally(r.action,r);
    }
    if(run.count>=run.total||!canDraw(p)){stop();return 'end'}
    return 'running';
  }
  function tally(action,reward){
    if(action==='sell'){run.sold++;run.gold+=reward.gold;run.xp+=reward.xp}
    else run.kept++;
  }
  function decide(action){
    if(!p.summon.pending)return false;
    const fromRun=comparison===p.summon.pending;
    const reward=saleValue(p,p.summon.pending);
    if(!resolveDraw(p,action))return false;
    comparison=null;
    if(fromRun){
      tally(action,reward);
      resume();
    }
    return true;
  }
  return {
    get run(){return run},
    get remaining(){return remaining()},
    get afterComparison(){return comparison&&comparison===p.summon.pending?remaining():0},
    start,resume,step,stop,decide,clear(){stop();run=null}
  };
}
// Level reachable by hunting at the start of each chapter. Interpolate
// within the chapter and continue the curve across repeat campaigns.
const huntLevels=[3,15,27,39,51,63,75,95,125,155,185];
export function huntLevel(p){
  const n=cleared(p),chapter=Math.floor(n/10);
  if(chapter>=10)return huntLevels[10]+n-100;
  return huntLevels[chapter]+Math.floor((huntLevels[chapter+1]-huntLevels[chapter])*(n%10)/10);
}
// Count unspent XP and the unclaimed time bonus too. Neither banking XP
// nor delaying a level-up can restart the same stage's hunting allowance.
export function huntRoom(p){
  const limit=huntLevel(p);
  let room=-p.xp-p.huntLoot.xp;
  for(let level=p.level;level<limit;level++)room+=levelXP({level});
  return Math.max(0,room);
}
// Online and offline use the same clock. A reload never simulates kills or claims.
export function accrueHunt(p,now=Date.now()){
  const h=p.huntLoot;
  if(h.at===null)h.at=now;
  if(now<=h.at||h.elapsed>=huntLimit)return h;
  const start=h.elapsed+h.carry;
  h.elapsed=Math.min(huntLimit,h.elapsed+now-h.at);
  h.at=now;
  const end=h.elapsed+h.carry;
  const intervals=ms=>Math.floor(end/ms)-Math.floor(start/ms);
  const minutes=intervals(60000);
  if(minutes){
    const chapter=Math.min(10,Math.floor(cleared(p)/10));
    h.coins+=(6+chapter*2)*minutes;
    h.xp+=Math.min(huntRoom(p),(2+chapter)*minutes);
    h.stones+=intervals(120000);
    h.ore+=intervals(600000);
  }
  return h;
}
export const canCollect=h=>h.target>0&&h.kills>=h.target&&!!(h.coins||h.xp||h.ore||h.stones);
export function collectHunt(p,now=Date.now()){
  const h=accrueHunt(p,now);
  if(!canCollect(h))return null;
  const loot={coins:h.coins,xp:h.xp,ore:h.ore,stones:h.stones};
  // Persist both halves of the transfer together. Keep partial timed drops.
  const next={...p,huntLoot:{...emptyHunt(),at:Math.max(now,h.at),carry:(h.elapsed+h.carry)%600000}};
  for(const key of Object.keys(loot))next[key]+=loot[key];
  if(!save(next))return false;
  Object.assign(p,next);
  return loot;
}
export function gain(p,elite,field=false,now=Date.now()){
  p.kills++;record(p,'kill',1,now);
  const wallet=field?accrueHunt(p,now):p;
  if(field){
    // The first field kill fixes the goal until collection, even across
    // chapters. Keep adding every drop after the chest is ready.
    wallet.target??=nextHuntTarget(p);
    p.fieldKills++;
    wallet.kills++;
    if(p.fieldKills%30===0){wallet.ore++;wallet.coins+=30}
  }
  wallet.coins+=elite?37:2;
  // Field and gate kills share one XP balance, including fractional art bonuses.
  const units=(elite?20:2)*(100+xpBonus(p))+p.xpRemainder;
  const room=huntRoom(p),earned=Math.min(room,Math.floor(units/100));
  p.xp+=earned;
  if(room)p.xpRemainder=earned===room?0:units%100;
  return earned;
}
// Reaching the threshold unlocks a manual level, preserving surplus XP.
export function levelUp(p){
  const cost=levelXP(p);
  if(p.xp<cost)return false;
  p.xp-=cost;p.level++;record(p,'level');
  return true;
}
export function reward(p){
  const {stage,map}=stageOf(p);
  const bonus=stage%5===0,id=(map+stage)%4;
  const grade=Math.min(4,(bonus?1:0)+Math.floor((map+Math.random()*3)/5));
  // Ordinary clears build a consistent set of fusion materials. Alternate
  // the special families on boss maps so both drop during a full journey.
  const item=grade+(bonus?1+map%2:0)*grades.length;
  p.bag[id][item]++;
  const loot=[{kind:'gear',slot:id,id:item,qty:1}];
  const give=(kind,qty)=>{p[kind]+=qty;loot.push({kind,qty})};
  give('ore',bonus?10:3);
  give('coins',bonus?150:38);
  if(bonus)give('insight',1);
  const step=cleared(p)+1,lesson=teachings.indexOf(step);
  record(p,'stage');
  // A clear unlocks the lesson in the library. Only materials can drop here.
  if(lesson>=0?syllabus[lesson][0]>0:stage%2===0){
    const pool=studyOrder.filter(id=>teachings[id]<=step);
    const pick=lesson>=0?lesson:pool[Math.floor(Math.random()*pool.length)];
    p.pages[pick]++;
    loot.push({kind:'page',id:pick,qty:1});
  }
  if(bonus)give('stones',stage===10?1000:500);
  return loot;
}

// Shared by combat, equipment comparisons and the final tower lesson.
import {gearArts,relics,firstRelic} from './gear-arts.js';
import {gearGrade,gearSeries,gearLine,forgeIndex,combatLevel,assigned,books,isSupport,trainingMax} from './codex.js';
import {tier} from './masters.js';
import {careerBonus} from './career.js';
import {friendAvailable} from './companions.js';
import {spiritFriend} from './fortunes.js';

// IDs 0–5 are the original items. Each additional family occupies six IDs
// in the same order, so saved equipment never changes its meaning.
// Append after the original 18 IDs so inventory and pending draws stay valid.
const extraNames=(...suffix)=>gearArts.slice(18,firstRelic).map(({set},i)=>set+suffix[gearSeries(i)]);
export const gear=[
  ['목검','청강검','금사검','현철검','의천검','천룡검',
    '환도','청월도','빙하도','귀영도','용아도','홍련도',
    '가죽권갑','비취권갑','서리권갑','흑옥권갑','금룡권갑','적호권갑',...extraNames('검','도','권갑')],
  ['수련복','청운포','연위갑','묵룡갑','천잠의','불멸갑',
    '철편갑','청린갑','은하갑','야차갑','황금갑','염제갑',
    '행자포','죽림포','설화포','자련포','금익포','천봉포',...extraNames('도포','전갑','법의')],
  ['동환','백옥패','비취환','용린패','봉황옥','천명주',
    '죽문패','청화패','쌍어패','백호패','일륜패','홍봉패',
    '석영주','취옥주','빙심주','자운주','금룡주','적염주',...extraNames('옥패','호패','연주')],
  ['동가락지','청옥지환','창해지환','자하금환','금봉지환','염룡지환',
    '철인환','죽인환','해인환','월인환','제왕인환','봉인환',
    '깃털반지','연화반지','파도반지','월광반지','천익반지','불새반지',...extraNames('지환','인환','반지')]
];
// Draws, gate drops and fusion use the original 36 IDs. The workshop
// appends its unique, non-consumable pieces only to the equipment catalog.
export const equipment=gear.map((row,s)=>row.concat(relics.map(r=>r[s+1])));
export const forgePart=i=>i<4?i:0;
export function gearBonus(id){
  const grade=gearGrade(id);
  return [{stat:2,value:grade*2},{stat:4,value:Math.ceil(grade/2)},{stat:5,value:grade*2},
    {stat:3,value:Math.ceil(grade/2)},{stat:0,value:grade},{stat:1,value:grade*2}][gearSeries(id)];
}
export const trainingRate=[4,5,6,1,1,2];
export const growthRate=[3,4,5,1,1,2],growthBonus=10;
export const growthNames=['힘','근골','내력','감각','호신','신법'];
export const forgeValue=(p,i,level=p.forge[i])=>[3,4,2,5][forgePart(i)]*level*(10+p.forgeBreaks)/10;
export const gearPercent=(i,id,p)=>[18,16,6,10][i]*gearGrade(id)+(p?forgeValue(p,forgeIndex(i,id)):0);
// One matching piece in each slot. Set membership is independent of slot enhancement.
export const setName=id=>gearArts[id].set;
export function setSkill(id,wear){
  const {set:name,stat}=gearArts[id],grade=gearGrade(id);
  const count=wear.filter(piece=>piece===id).length;
  const steps=[1,2,4,6].map(n=>Math.round((grade+1)*n*[6,10,9,2,2.5,5][stat])/10);
  return {id,name,stat,steps,count,value:steps[count-1]||0};
}
// Keep the existing two/four-piece grade bonuses separate from named sets.
export function sets(wear){
  const sorted=wear.map(gearGrade).sort((a,b)=>b-a);
  return {pair:sorted[1],full:sorted[3]};
}
export const attackRate=s=>s.attack*(1+s.crit*(s.critPower-1))/s.cooldown;
// The equipment, set and growth totals must be identical in the shop and battle.
const caps={3:85,4:75};
function bonuses(p){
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
  plus[3]+=15+(p.friend===6&&friendAvailable(p,6)?4:0)+(p.path===2?10:0);
  plus[4]+=p.friend===4?8:0;
  return plus;
}
// Equipment can change again. Never lower a paid training rank or discard
// a fractional last gain when the build is temporarily at the combat cap.
export function trainingLimit(p,i,plus){
  if(i!==3&&i!==4)return trainingMax[i];
  const room=caps[i]-(plus??bonuses(p))[i];
  const steps=Math.max(0,Math.ceil(room/trainingRate[i]-1e-8));
  return Math.min(trainingMax[i],p.training[i]+steps);
}
export function trainingLimits(p){
  const plus=bonuses(p);
  return trainingMax.map((_,i)=>trainingLimit(p,i,plus));
}
export function stats(p){
  // Collection XP is separate. Only an open slot in the current preset
  // enables a support art, even when its automatic cast is switched off.
  const points=books.map((_,i)=>{
    const rank=combatLevel(p,i,tier(p,i));
    if(!isSupport(i))return rank;
    return rank&&assigned(p,i)?rank+1:0;
  });
  const plus=bonuses(p);
  const boost=careerBonus(p,gearLine(p.wear[0])).total;
  plus[0]+=boost;plus[1]+=boost;
  const [atk,hp,haste,critBonus]=p.wear.map((g,i)=>gearPercent(i,g,p));
  const {pair,full}=sets(p.wear);
  const spirit=p.friend===spiritFriend&&friendAvailable(p,p.friend);
  const attack=(1+(p.level-1)*.047)*(1+atk/100)*(1+Math.max(0,p.round-1)*.23)*
    (1+(plus[0]+pair*4+p.rank*4+(p.path===1?12:0)+(p.friend===1?5:spirit?2:0))/100);
  const max=Math.round((246+p.level*6)*(1+hp/100)*(1+(plus[1]+full*8+p.rank*4+(p.friend===3?15:spirit?5:0))/100));
  const crit=Math.min(caps[3],plus[3])/100,critPower=(163+critBonus+plus[2])/100;
  const resist=(1-Math.min(caps[4],plus[4])/100)/(1+.18*points[8]);
  const speed=227*(1+.16*Math.min(6,points[7])+plus[5]/100);
  const cooldown=1/(1+.115*points[9]+(haste+(p.path===3?20:0)+(p.friend===2?8:0))/100);
  const strength=Math.round(attack*161*(1+crit*(critPower-1))/1.0945+points.reduce((a,b)=>a+b,0)*19+
    (max/resist-252)*.65+390*(1/cooldown-1)+p.level*7+(speed-227)*.45);
  return {points,attack,max,resist,speed,crit,critPower,cooldown,heal:2*points[5],strength,
    dash:Math.max(1.35,3.1-.4*points[7])};
}

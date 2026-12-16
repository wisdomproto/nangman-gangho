import {masterArts} from './duel.js';
// A single duel now awards the outstanding credits for that school. Keep the
// original credit scale so partially cleared saves retain their exact bonuses.
export const paths=[
  ['견습 무인','첫 무공을 수련 중',1],
  ['검객','공격력 +12%',2],
  ['권사','치명타 확률 +10%p',4],
  ['도사','재사용 가속 +20%',6]
];
export const schools=[null,
  {weapon:'검',family:0,mentor:'설무백',portrait:2,condition:'검법 위력 +50%',
    advice:'첫 검은 비켜 내고, 다음 검으로 틈을 노려라.',
    titles:['검객','검사','검호','검수','검협','검공','검왕','검성','검선']},
  {weapon:'권갑',family:2,mentor:'진무혁',portrait:3,condition:'치명타 확률 +20%p',
    advice:'내 주먹이 땅에 닿기 전에 파고들어 봐라!',
    titles:['권사','권수','권호','권협','권장','권왕','권성','권제','권신']},
  {weapon:'도',family:1,mentor:'흑월',portrait:1,condition:'무공 재사용 시간 −20%',
    advice:'그림자에 속지 마라. 칼끝을 따라가면 길이 보여.',
    titles:['도사','도객','도호','도협','도군','도왕','도성','도제','도선']}
];
// Minimum level, last cleared gate, instructor HP and attack scale.
// These are tuned for Gangho. Nothing scales up in response to player strength.
export const exams=[
  [2,0,1400,.78],
  [12,5,15000,1.6],
  [26,14,72000,2.8],
  [41,25,246000,5.2],
  [58,40,920000,9],
  [78,54,2680000,18],
  [104,68,6600000,34],
  [140,82,17300000,51],
  [180,95,41000000,85]
];
export const lastRank=exams.length;
export const cleared=p=>(p.round-1)*100+p.step+Number(p.won);
const credits=rank=>rank<3?2:3;
export const emptyCareer=(legacy=0)=>({rank:0,wins:[0,0,0],legacy});
export function restoreCareer(prior){
  if(!prior.career)return emptyCareer(prior.path||0);
  const {rank,wins,legacy}=prior.career;
  const valid=Number.isInteger(rank)&&rank>=0&&rank<=lastRank;
  if(!valid||!Array.isArray(wins))return emptyCareer(prior.path||0);
  const result=emptyCareer(schools[legacy]?legacy:0);
  result.rank=rank;
  if(rank<lastRank)result.wins=result.wins.map((_,i)=>
    Number.isInteger(wins[i])?Math.max(0,Math.min(credits(rank+1),wins[i])):0);
  return result;
}
export const currentRank=p=>Math.min(lastRank,p.career.rank+1);
export const hasSeal=p=>p.career.rank<lastRank&&p.career.wins.every(n=>n===credits(currentRank(p)));
export function schoolRank(p,id){
  if(!schools[id])return 0;
  const {rank,wins}=p.career;
  return rank+Number(rank<lastRank&&wins[id-1]===credits(rank+1));
}
export const licensed=(p,id)=>!!schools[id]&&(p.career.legacy===id||schoolRank(p,id)>0);
export const pathTitle=(p,id=p.path)=>schools[id]?.titles[Math.max(0,schoolRank(p,id)-1)]||paths[0][0];
export function careerBonus(p,weaponFamily){
  const {rank,wins}=p.career;
  // Earlier cleared rounds are implicit, so a seal cannot pay its nodes twice.
  let common=rank*30+3*(rank*5+Math.max(0,rank-2)*10);
  for(const count of wins)common+=(count>=1?5:0)+(rank>=2&&count>=2?10:0);
  const path=[1,3,2][weaponFamily];
  const weapon=10*schoolRank(p,path);
  return {common,weapon,total:common+weapon};
}
export function examState(p,path,rank=currentRank(p)){
  const school=schools[path],row=exams[rank-1];
  if(!school||!row)return null;
  const now=rank===p.career.rank+1;
  const earned=rank<=p.career.rank?credits(rank):now?p.career.wins[path-1]:0;
  const passed=earned===credits(rank);
  const level=Math.max(row[0],paths[path][2]),gate=row[1];
  const open=now&&!passed&&p.level>=level&&cleared(p)>=gate;
  const common=(earned<1?5:0)+(rank>=3&&earned<2?10:0);
  return {path,rank,passed,now,open,level,gate,school,common,
    name:school.weapon+'의 시험 '+rank+'단계',title:school.titles[rank-1],bonus:common+10};
}
export function careerRun(p,path,weapon){
  const state=examState(p,path);
  if(!state?.open)return null;
  const {rank,school,name,title,common,bonus}=state;
  const [,,instructor,scale]=exams[rank-1];
  return {kind:'career',path,rank,weapon,boss:true,name,title,target:school.mentor,bonus,common,
    hp:instructor/640,span:60,attack:scale,groups:[1],arts:masterArts(path,rank),
    portrait:school.portrait,condition:school.condition};
}
export function careerWin(p,run){
  if(run?.kind!=='career')return null;
  const state=examState(p,run.path);
  if(!state?.open||state.rank!==run.rank)return null;
  const wins=p.career.wins.slice();wins[run.path-1]=credits(run.rank);
  const path=p.path||run.path;
  return {...p,path,career:{...p.career,wins}};
}
export function claimSeal(p,rank){
  if(!hasSeal(p)||rank!==p.career.rank+1)return null;
  return {...p,career:{rank,wins:[0,0,0],legacy:0}};
}

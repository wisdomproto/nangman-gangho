// Independent progression for the three weapon schools. Persist only the last
// claimed seal and the number of consecutive wins in each current branch.
export const paths=[
  ['견습 무인','첫 무공을 수련 중',1],
  ['검객','공격력 +12%',2],
  ['권사','치명타 확률 +10%p',4],
  ['도사','재사용 가속 +20%',6]
];
export const schools=[null,
  {weapon:'검',family:0,mentor:'설무백',portrait:2,patterns:[0,2,0,4],condition:'검법 위력 +50%',
    advice:'첫 검은 비켜 내고, 다음 검으로 틈을 노려라.',
    titles:['검객','검사','검호','검수','검협','검공','검왕','검성','검선']},
  {weapon:'권갑',family:2,mentor:'진무혁',portrait:3,patterns:[1,0,1,3],condition:'치명타 확률 +20%p',
    advice:'내 주먹이 땅에 닿기 전에 파고들어 봐라!',
    titles:['권사','권수','권호','권협','권장','권왕','권성','권제','권신']},
  {weapon:'도',family:1,mentor:'흑월',portrait:1,patterns:[3,2,4,3],condition:'무공 재사용 시간 −20%',
    advice:'불길이 피어나는 자리를 살피면 길이 보일 게다.',
    titles:['도사','도객','도호','도협','도군','도왕','도성','도제','도선']}
];
// Minimum level, last cleared gate, disciple HP, instructor HP and attack scale.
// These are tuned for Gangho. Nothing scales up in response to player strength.
export const exams=[
  [2,0,50,1400,.78],
  [12,5,145,15000,1.6],
  [26,14,540,72000,2.8],
  [41,25,2260,246000,5.2],
  [58,40,6100,920000,9],
  [78,54,18500,2680000,18],
  [104,68,52600,6600000,34],
  [140,82,165000,17300000,51],
  [180,95,385000,41000000,85]
];
export const lastRank=exams.length;
export const cleared=p=>(p.round-1)*100+p.step+Number(p.won);
export const stages=rank=>rank<3?2:3;
export const emptyCareer=(legacy=0)=>({rank:0,wins:[0,0,0],legacy});
export function restoreCareer(prior){
  if(!prior.career)return emptyCareer(prior.path||0);
  const {rank,wins,legacy}=prior.career;
  const valid=Number.isInteger(rank)&&rank>=0&&rank<=lastRank;
  if(!valid||!Array.isArray(wins))return emptyCareer(prior.path||0);
  const result=emptyCareer(schools[legacy]?legacy:0);
  result.rank=rank;
  if(rank<lastRank)result.wins=result.wins.map((_,i)=>
    Number.isInteger(wins[i])?Math.max(0,Math.min(stages(rank+1),wins[i])):0);
  return result;
}
export const currentRank=p=>Math.min(lastRank,p.career.rank+1);
export const hasSeal=p=>p.career.rank<lastRank&&p.career.wins.every(n=>n===stages(currentRank(p)));
export function schoolRank(p,id){
  if(!schools[id])return 0;
  const {rank,wins}=p.career;
  return rank+Number(rank<lastRank&&wins[id-1]===stages(rank+1));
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
  const count=stages(rank),now=rank===p.career.rank+1;
  const won=rank<=p.career.rank?count:now?p.career.wins[path-1]:0;
  const level=Math.max(row[0],paths[path][2]),gate=row[1];
  const open=now&&won<count&&p.level>=level&&cleared(p)>=gate;
  const part=Math.min(won+1,count);
  const final=part===count,elite=part===2&&!final;
  const goal=final?'사부 대련':elite?'수석 제자':'문하생 돌파';
  return {path,rank,count,won,now,part,final,elite,open,level,gate,goal,school,
    title:school.titles[rank-1],bonus:final||elite?10:5};
}
export function careerRun(p,path,weapon){
  const state=examState(p,path);
  if(!state?.open)return null;
  const {rank,part,final,elite,school,title,bonus}=state;
  const [,,disciples,instructor,scale]=exams[rank-1];
  const boss=final||elite;
  const target=final?school.mentor:elite?'수석 제자':'문하생';
  const name=school.weapon+'의 시험 '+rank+'-'+part;
  return {kind:'career',path,rank,part,weapon,boss,final,elite,name,title,target,bonus,
    hp:boss?instructor*(final?1:.43)/640:disciples/42,
    span:final?60:30,attack:scale*(final?1:elite?.78:.52),
    groups:boss?[1]:[6+rank,6+rank],patterns:final?school.patterns:school.patterns.slice(0,2),
    portrait:school.portrait,condition:school.condition};
}
export function careerWin(p,run){
  if(run?.kind!=='career')return null;
  const state=examState(p,run.path);
  if(!state?.open||state.rank!==run.rank||state.part!==run.part)return null;
  const wins=p.career.wins.slice();wins[run.path-1]++;
  const path=state.final&&!p.path?run.path:p.path;
  return {...p,path,career:{...p.career,wins}};
}
export function claimSeal(p,rank){
  if(!hasSeal(p)||rank!==p.career.rank+1)return null;
  return {...p,career:{rank,wins:[0,0,0],legacy:0}};
}

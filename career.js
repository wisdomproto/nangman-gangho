import {masterArts} from './duel.js';
export const paths=[
  ['견습 무인','첫 무공을 수련 중'],
  ['검객','공격력 +12%'],
  ['권사','치명타 확률 +10%p'],
  ['도사','재사용 가속 +20%']
];
export const schools=[null,
  {weapon:'검',family:0,mentor:'설무백',portrait:2,condition:'검법 위력 +50%',
    advice:'첫 검은 비켜 내고, 다음 검으로 틈을 노려라.',
    titles:['검객', '검객', '검호', '검호', '검호', '검성', '검성', '검성', '검신']},
  {weapon:'권갑',family:2,mentor:'진무혁',portrait:3,condition:'치명타 확률 +20%p',
    advice:'내 주먹이 땅에 닿기 전에 파고들어 봐라!',
    titles:['권사', '권사', '권호', '권호', '권호', '권성', '권성', '권성', '권신']},
  {weapon:'도',family:1,mentor:'흑월',portrait:1,condition:'무공 재사용 시간 −20%',
    advice:'그림자에 속지 마라. 칼끝을 따라가면 길이 보여.',
    titles:['도사', '도사', '진인', '진인', '진인', '천사', '천사', '천사', '신선']}
];
// [Level, cleared gates, ...[HP, attack] per instructor (sword, fist, dao)].
// All schools open together after the first chapter. Keep the field
// loadout's attack so training and equipping the fourth art matter.
// Combos land a different number of hits, especially in the second phase.
// These values never scale with the player's equipment or combat power.
export const exams=[
  [  6,10, [     14200,1.1], [     11800,1.05],[      9850,1.09]],
  [ 15,20, [     85000,5.0], [     82000,5.0], [    106000,5.0]],
  [ 26,30, [    395000, 16], [    395000, 16], [    395000, 16]],
  [ 41,45, [   2010000, 30], [   2140000, 32], [   1670000, 21]],
  [ 58,60, [   5600000, 56], [   5600000, 56], [   5600000, 46]],
  [110,80, [  46700000,147], [  46700000,147], [  46700000,147]],
  [135,85, [  85800000,183], [  85800000,227], [  76100000,144]],
  [160,90, [ 235000000,414], [ 240000000,419], [ 167000000,288]],
  [180,95, [ 701000000,507], [ 671000000,398], [ 647000000,404]]
];
export const lastRank=exams.length;
export const titles=['강호 초출','삼류 무사','이류 무사','일류 고수','절정 고수','화경','현경'];
export const ranks=[0,5,15,25,40,70,100];
export const cleared=p=>(p.round-1)*100+p.step+Number(p.won);
export const emptyCareer=(legacy=0)=>({levels:[0,0,0],legacy});
export function restoreCareer(prior){
  const old=prior.career;
  if(!old)return emptyCareer(prior.path||0);
  const result=emptyCareer(schools[old.legacy]?old.legacy:0);
  const valid=n=>Number.isInteger(n)&&n>=0&&n<=lastRank;
  if(Array.isArray(old.levels)){
    result.levels=result.levels.map((_,i)=>valid(old.levels[i])?old.levels[i]:0);
  }else if(valid(old.rank)&&Array.isArray(old.wins)){
    // Old seals represented three finished schools. A pending seal is already earned.
    const n=old.rank;
    result.levels=result.levels.map((_,i)=>n+Number(n<lastRank&&old.wins[i]>=(n<2?2:3)));
    const partial=old.wins.slice(0,3).reduce((v,w)=>v+(w>=1?5:0)+(n>=2&&w>=2?10:0),0);
    if(partial&&Math.max(...result.levels)===n)result.credit=partial;
  }
  if(old.levels&&Number.isInteger(old.credit)&&old.credit>0&&old.credit<=45)result.credit=old.credit;
  return result;
}
export const schoolRank=(p,id)=>p.career.levels[id-1]||0;
export const highestRank=p=>Math.max(...p.career.levels);
// A career milestone is shared. Switching to a less advanced school must
// neither repeat a reward nor send the player to the wrong instructor.
export function examPath(p,rank){
  if(p.path&&examState(p,p.path,rank)?.open)return p.path;
  return paths.findIndex((_,id)=>id>0&&examState(p,id,rank)?.open);
}
export const currentRank=(p,id=p.path||1)=>Math.min(lastRank,schoolRank(p,id)+1);
export const licensed=(p,id)=>!!schools[id]&&(p.career.legacy===id||schoolRank(p,id)>0);
export const pathTitle=(p,id=p.path)=>schools[id]?.titles[Math.max(0,schoolRank(p,id)-1)]||paths[0][0];
const shared=n=>45*n+30*Math.max(0,n-2);
export function careerBonus(p,weaponFamily){
  const common=shared(Math.max(...p.career.levels))+(p.career.credit||0);
  const weapon=10*schoolRank(p,[1,3,2][weaponFamily]);
  return {common,weapon,total:common+weapon};
}
export function examState(p,path,rank=currentRank(p,path)){
  const school=schools[path],row=exams[rank-1];
  if(!school||!row)return null;
  const now=rank===schoolRank(p,path)+1,passed=rank<=schoolRank(p,path);
  const [level,gate]=row;
  const open=now&&p.level>=level&&cleared(p)>=gate;
  const common=Math.max(0,shared(rank)-careerBonus(p,school.family).common);
  return {path,rank,passed,now,open,level,gate,school,common,
    name:school.weapon+'의 시험 '+rank+'단계',title:school.titles[rank-1],bonus:common+10};
}
export function careerRun(p,path,weapon){
  const state=examState(p,path);
  if(!state?.open)return null;
  const {rank,school,name,title,common,bonus}=state;
  const [instructor,scale]=exams[rank-1][path+1];
  return {kind:'career',path,rank,weapon,boss:true,name,title,target:school.mentor,bonus,common,
    hp:instructor/640,span:60,attack:scale,groups:[1],arts:masterArts(path,rank),
    portrait:school.portrait,condition:school.condition};
}
export function careerWin(p,run){
  if(run?.kind!=='career')return null;
  const state=examState(p,run.path);
  if(!state?.open||state.rank!==run.rank)return null;
  const career={...p.career,levels:p.career.levels.slice()};
  if(run.rank>Math.max(...career.levels))delete career.credit;
  career.levels[run.path-1]=run.rank;
  return {...p,path:p.path||run.path,career};
}

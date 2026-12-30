import {accessible} from './chapter-unlocks.js';
import {journeyWeek} from './journey.js';
import {challengeStats} from './challenge.js';
import {acts,enemies} from './codex.js';

// Stable portrait and save IDs. Each column of the portrait atlas is a pair.
// Keep one fighter, one trickster and one sword master active every week.
export const targets=[
  {map:4,title:'태산을 꺾은 자',skill:'파천진각',weak:'반격',cue:'금빛 순간에 반격',
    attack:'양옆에서 바위가 솟고 정면을 내려찍어요.',tip:'내려찍기 직전 반격 버튼이 금빛으로 변하면 누르세요. 먼저 누르면 실패해요.'},
  {map:6,title:'백독불침',skill:'환혼독진',weak:'독병 파괴',cue:'독병 세 개 깨기',
    attack:'독안개를 뿌리고 남은 독병으로 회복해요.',tip:'독이 퍼지기 전에 초록 독병 세 개를 각각 한 번씩 누르세요.'},
  {map:8,title:'달을 가른 자',skill:'무영월식',weak:'경공',cue:'섬광에 맞춰 경공',
    attack:'뒤를 파고들어 두 번 베고 잔영을 터뜨려요.',tip:'경공 버튼이 보랏빛으로 빛날 때 누르세요. 첫 돌진을 피하면 연격이 끊겨요.'},
  {map:2,title:'파갑의 달인',skill:'천근철벽',weak:'연속 타격',cue:'10타 후 파쇄',
    attack:'철갑을 두르고 철퇴로 낙석을 일으켜요.',tip:'철갑에 10타를 맞힌 뒤 파쇄를 누르세요. 다단 공격이 유리해요. 화상 피해는 세지 않아요.'},
  {map:3,title:'천면간파',skill:'홍련환영',weak:'진짜 가면',cue:'빛난 가면 기억하기',
    attack:'가짜 분신 둘이 번갈아 베고 본체가 덮쳐요.',tip:'세 가면 중 금빛으로 빛난 위치를 기억하세요. 빛이 꺼지면 그 가면을 누르세요.'},
  {map:7,title:'설원을 녹인 자',skill:'빙천검결',weak:'운기',cue:'운기 버튼 길게 누르기',
    attack:'양쪽부터 얼음검이 떨어지고 빙벽이 닫혀요.',tip:'운기 버튼을 놓지 말고 열기를 끝까지 채우세요. 놓으면 열기가 식어요.'}
].map((v,id)=>({...v,id,name:acts[v.map].boss,place:acts[v.map].name}));
export const auras=['금오의 불꽃','청명 빙익','자월의 비단'];
export const bountyOpen=p=>accessible(p,'asura');
export const prizeStones=2000;
const cycle=[0,7,1,6,3,4,2,5];
export function wanted(week){
  const flag=cycle[week%cycle.length];
  return [0,1,2].map(i=>i+3*((flag>>i)&1));
}
const valid=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
export function readBounty(data,time){
  const week=journeyWeek(time),same=data?.week===week;
  const titles=targets.filter(t=>Array.isArray(data?.titles)&&data.titles.includes(t.id)).map(t=>t.id);
  const clears=valid(data?.clears,100000)?data.clears:0;
  const title=titles.includes(data?.title)?data.title:null;
  const aura=valid(data?.aura,Math.min(clears-1,auras.length-1))?data.aura:null;
  const best={};
  if(same)for(const id of wanted(week)){
    const v=data.best?.[id];
    if(valid(v,45000)&&v>0&&titles.includes(id))best[id]=v;
  }
  // Existing saves receive credit for this week's completed contracts once.
  const jobs=Object.keys(best).length;
  const souls=valid(data?.souls,Number.MAX_SAFE_INTEGER)?data.souls:jobs+Number(jobs===3);
  return {week,best,titles,title,aura,clears,souls};
}
export function bountyRun(p,id,now){
  if(!bountyOpen(p)||!Number.isInteger(id))return null;
  const week=journeyWeek(now);
  if(!wanted(week).includes(id))return null;
  const t=targets[id],s=challengeStats(99);
  return {kind:'bounty',week,id,name:t.name,target:t.name,attackName:t.skill,level:t.map+1,map:t.map,boss:true,span:45,groups:[1],
    hp:s.boss*[2.24,2.36,2.34,2.12,2.28,2.19][id]/enemies[3].hp,attack:s.attack*1.06};
}
// Replay can improve a personal time but never pays twice. Refuse a result
// from a previous rotation, even if the same target appears in the new week.
export function finishBounty(p,run,elapsed,save,now){
  const s=readBounty(p.bounty,now);
  if(run?.kind!=='bounty'||run.week!==s.week||!bountyRun(p,run.id,now)||!(elapsed>0&&elapsed<=45.001))return null;
  const id=run.id,ms=Math.min(45000,Math.max(1,Math.round(elapsed*1000)));
  const first=!s.best[id],record=first||s.best[id]>ms;
  const title=!s.titles.includes(id);
  if(record)s.best[id]=ms;
  if(title)s.titles.push(id);
  const full=first&&wanted(s.week).every(k=>s.best[k]);
  const aura=full&&s.clears<auras.length?s.clears:null;
  if(full)s.clears++;
  const earned=Number(first)+Number(full);
  s.souls+=earned;
  const bonus=first?prizeStones:0;
  const stones=p.stones+bonus;
  if(!save({...p,bounty:s,stones}))return null;
  p.bounty=s;p.stones=stones;
  return {first,full,record,bonus,earned,title,aura,best:s.best[id]};
}
export function equipBounty(p,slot,id,save){
  const s=readBounty(p.bounty);
  if(!bountyOpen(p)||!['aura','title'].includes(slot))return false;
  if(id!==null&&!(slot==='title'?s.titles.includes(id):valid(id,Math.min(s.clears,auras.length)-1)))return false;
  s[slot]=id;
  const patch={bounty:s};
  if(id!=null&&p.relay?.[slot])patch.relay={...p.relay,[slot]:false};
  if(slot==='title'&&id!=null&&p.endlessSeason?.title!=null)patch.endlessSeason={...p.endlessSeason,title:null};
  if(!save({...p,...patch}))return false;
  Object.assign(p,patch);
  return true;
}

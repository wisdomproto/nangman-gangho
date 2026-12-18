// Play policies for node checks only. No currency grants, stat overrides or ad rewards.
import assert from 'node:assert/strict';
import {careerWin} from '../career.js';
import {prepareExam,openSlots,requirements} from '../progress.js';
import {Battle} from '../combat.js';
import {remaining} from '../challenge.js';
import {levelUp,spare,train,learn,studyOrder,put,draw,enhance,combine,ranks,investGrowth,advanceGrowth,best,drawCost,forgeIndex,advanceForge} from '../progress.js';
import {claim,listJobs,mainJob,dungeon,complete} from '../economy.js';
import {isSupport} from '../codex.js';

const fmt=n=>Math.round(n*10)/10;
export function fight(p,trial=null){
  const g=new Battle(p,undefined,undefined,true);
  if(trial)g.begin(true,true,trial);
  for(let i=0;i<(g.lane.span+4)*120&&g.state!=='won'&&g.state!=='lost';i++)g.tick(1/120);
  assert.ok(['won','lost'].includes(g.state));
  return {win:g.state==='won',seconds:fmt(g.lane.span-remaining(g)),hp:Math.round(g.hero.hp*100/g.status.max),left:g.total-g.kills,
    remainingBoss:g.boss?Math.max(0,Math.ceil(g.boss.hp/g.boss.max*100)):null,reason:g.reason};
}
function spendPoint(p){
  advanceGrowth(p);
  const priority=[0,1,0,3,0,4,2,1,5];
  const start=(p.level-spare(p)-1)%priority.length;
  for(let j=0;j<priority.length;j++)if(investGrowth(p,priority[(start+j)%priority.length]))return true;
  return false;
}
function training(p){
  while(levelUp(p)){}
  while(spare(p)>0)assert.ok(spendPoint(p));
  advanceGrowth(p);
  while(p.step>=ranks[p.rank+1]){p.rank++;if(p.rank===1)p.options.fill(2)}
  // The training policy earns its first job by clearing both sword tests.
  while(!p.path){
    const exam=prepareExam(p,1);
    if(!exam||!fight(p,exam).win)break;
    Object.assign(p,careerWin(p,exam));
  }
  const order=[0,1,0,3,4,2,0,1];
  let next=p.training.reduce((a,b)=>a+b,0);
  while(train(p,order[next%order.length]))next++;
}
function study(p){
  for(const id of studyOrder){
    if(!p.owned[id])learn(p,id,requirements(p,id).fund);
    while(learn(p,id)){}
  }
  const known=studyOrder.filter(id=>p.owned[id]&&!isSupport(id));
  const selected=known.slice(-openSlots(p)).reverse();
  selected.forEach((id,i)=>assert.ok(put(p,id,i)));
  for(const id of selected)if(p.insight&&learn(p,id,'insight'))break;
}
function quests(p){
  for(const section of ['daily','weekly','repeat']){
    for(const i of listJobs(p,section).keys())while(claim(p,section,i)){}
  }
}
export function grow(p,mode){
  if(mode==='idle')return;
  if(mode==='levels'){while(levelUp(p)){}return}
  training(p);
  if(mode!=='training')study(p);
  if(['summon','forge','gold','xp','trials'].includes(mode)){
    quests(p);
    while(p.stones>=10*drawCost)assert.equal(draw(p,10).length,10);
    combine(p);best(p);
  }
  if(['forge','gold','xp','trials'].includes(mode)){
    const active=forgeIndex(0,p.wear[0]),order=[active,1,active,2,active,3,1,...[0,4,5].filter(i=>i!==active)];
    let n=p.forge.reduce((a,b)=>a+b,0);
    while(true){
      if(advanceForge(p))continue;
      if(!order.some(()=>enhance(p,order[n++%order.length])))break;
    }
  }
  // Only draw on the guide's explicit request in the low-investment routes.
  for(let n=0;n<20;n++){
    if(claim(p,'main',0))continue;
    const job=mainJob(p);
    if(job.event==='draw'&&p.stones>=drawCost){draw(p,1);continue}
    break;
  }
}
export function trials(p,record,keys=['gold','xp']){
  for(const key of keys){
    while(true){
      const d=dungeon(key,p.activities.best[key]+1),result=fight(p,d);
      const amount=result.win?complete(p,key,d.level):complete(p,key,d.level-1,true);
      if(!amount)break;
      record.push({key,level:d.level-Number(!result.win),sweep:!result.win,amount});
    }
  }
}

export function followLessons(p,runs){
  // Only carry out the specific actions on the main guide. No discretionary spending.
  for(let n=0;n<80;n++){
    if(claim(p,'main',0))continue;
    const job=mainJob(p);
    switch(job.event){
      case 'level':if(!levelUp(p))return;break;
      case 'points':if(!spendPoint(p))return;break;
      case 'draw':if(!draw(p,1).length)return;break;
      case 'train':case 'attack':case 'health':if(!train(p,job.slot))return;break;
      case 'forge':if(!advanceForge(p)&&!enhance(p,job.lesson||job.slot==null?forgeIndex(0,p.wear[0]):job.slot))return;break;
      case 'wear':if(!best(p))return;break;
      case 'loadout':{
        const index=p.decks[p.preset].slice(0,openSlots(p)).indexOf(null);
        const id=studyOrder.find(i=>p.owned[i]&&!p.decks[p.preset].slice(0,openSlots(p)).includes(i));
        if(!put(p,id,index))return;
        break;
      }
      case 'mastery':
        if(!studyOrder.some(id=>p.owned[id]&&(learn(p,id)||learn(p,id,'insight'))))return;
        break;
      case 'arts':{
        const before=p.owned.filter(Boolean).length;
        for(const id of studyOrder)if(!p.owned[id]&&(learn(p,id)||learn(p,id,'materials')))break;
        if(p.owned.filter(Boolean).length===before&&!levelUp(p))return;
        break;
      }
      case 'gold':case 'xp':case 'chase':case 'mine':{
        const kind=job.event,d=dungeon(kind,p.activities.best[kind]+1);
        if(!fight(p,d).win)return;
        runs.push({key:kind,level:d.level,amount:complete(p,kind,d.level)});
        break;
      }
      default:return;
    }
  }
}

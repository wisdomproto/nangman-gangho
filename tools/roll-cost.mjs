// node --random-seed=81 tools/roll-cost.mjs [runs per level]
// Each trial starts without S grades. Lock every S, including simultaneous hits.
import {fresh,optionGrade,optionTables,roll} from '../progress.js';
import {dungeon} from '../economy.js';

const runs=Number(process.argv[2]??10000);
if(!Number.isSafeInteger(runs)||runs<1)throw new Error('Provide a positive trial count');
const budget=dungeon('gold',5).first;

for(const rank of [1,2]){
  const p=fresh(),costs=[];
  p.rank=rank;
  const initial=1_000_000_000;
  let clicks=0,total=0;
  for(let i=0;i<runs;i++){
    p.coins=initial;
    p.locks.fill(false);
    p.options.fill(2);
    p.optionLevels.fill(1);
    let left=p.locks.length;
    while(left){
      if(!roll(p))throw new Error('Option change failed');
      clicks++;
      for(let j=0;j<p.locks.length;j++){
        if(!p.locks[j]&&optionGrade(p,j)==='S'){
          p.locks[j]=true;
          left--;
        }
      }
    }
    costs.push(initial-p.coins);
    total+=initial-p.coins;
  }
  costs.sort((a,b)=>a-b);
  const percentile=q=>costs[Math.ceil(q*runs)-1];
  const rate=optionTables[rank].find(([grade])=>grade==='S')[1];
  console.log(JSON.stringify({level:rank,runs,rate,avgClicks:clicks/runs,avgGold:total/runs,
    p10:percentile(.1),p50:percentile(.5),p90:percentile(.9),p95:percentile(.95),
    budget,withinBudget:costs.filter(c=>c<=budget).length}));
}

import {readFileSync} from 'node:fs';
import {Battle} from '../combat.js';
import {books} from '../codex.js';

// Replay each chapter with the gear, training and deck from a campaign snapshot.
// Expected basic attacks include critical hits but no skills or elemental procs.
function hits(hp,{attack,crit,critPower}){
  const memo=new Map();
  const normal=Math.round(28*attack),critical=Math.round(28*attack*critPower);
  function expected(left){
    if(left<=0)return 0;
    if(!memo.has(left))memo.set(left,1+(1-crit)*expected(left-normal)+crit*expected(left-critical));
    return memo.get(left);
  }
  return +expected(hp).toFixed(2);
}
const {gates}=JSON.parse(readFileSync(process.argv[2]));
const seconds=Number(process.env.SECONDS||60);
for(let n=10;n<=100;n+=10){
  const p=gates[n];
  let seed=n;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  Date.now=()=>p.huntLoot.at;
  const g=new Battle(p);
  const pack=g.mobs;
  const hp=[pack.find(e=>e.footSoldier||e.kind===1),pack.find(e=>!e.footSoldier&&e.kind===0),pack.find(e=>e.kind===2)].map(e=>e.max);
  const casts=new Map(),results=[];
  const cast=g.cast.bind(g),damage=g.damage.bind(g);
  g.cast=(id,e)=>{
    const sample={id,kills:0};
    casts.set(id,sample);
    if(id>=0)results.push(sample);
    cast(id,e);
  };
  g.damage=(e,power,id,impact)=>{
    const live=e.hp>0;
    damage(e,power,id,impact);
    if(live&&e.hp<=0&&casts.has(id)&&!impact?.periodic)casts.get(id).kills++;
  };
  let burst=0;
  for(let i=0;i<seconds*120;i++){
    g.tick(1/120);
    burst=Math.max(burst,g.sweep?.count||0);
  }
  const top=results.sort((a,b)=>b.kills-a.kills)[0];
  console.log(n,p.level,hp.join('/'),hp.map(h=>hits(h,g.status)).join('/'),Math.round(g.kills*60/seconds),burst,books[top.id].name,top.kills,results.filter(r=>r.kills>=20).length);
}

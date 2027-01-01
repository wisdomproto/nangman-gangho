import {radiusFactor} from './awakening.js';
import {fracture} from './breakage.js';

const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
// Three curved seams leave the stamped foot together. Their common endpoint is
// sampled from the living target, then the ground pulses stay at the last mark.
function converge(g,foot,enemy,art,strike,later){
  const valid=e=>e&&e.hp>0&&!(e.seal>g.time)&&dist(foot,e)<=art.range+e.r+25;
  const mark=g.mobs.find(e=>e.boss&&e.camp===enemy?.camp&&valid(e))??enemy;
  if(!mark)return;
  const aim={x:mark.x,y:mark.y};
  const previous=[foot,foot,foot];
  const pulse=(stage,final=false)=>{
    if(valid(mark))Object.assign(aim,{x:mark.x,y:mark.y});
    if(final)fracture(g,aim.x,aim.y,212);
    const radius=art.radius*(final?.96:radiusFactor(50,'focus'));
    g.visual('eruption',aim,final?.69:.37,{size:final?330:176+stage*8,stage,under:true});
    for(const e of g.mobs)if(dist(aim,e)<=radius+e.r*.42)
      strike(e,{...aim},{last:final,sealBurst:final});
    g.sound('rupture');
    if(final&&!g.reducedMotion)g.shake=Math.max(4.6,g.shake);
  };
  for(let i=1;i<=15;i++)later(i*.04,()=>{
    if(valid(mark))Object.assign(aim,{x:mark.x,y:mark.y});
    const t=i/15,dir=Math.atan2(aim.y-foot.y,aim.x-foot.x);
    const spread=Math.sin(Math.PI*t)*Math.min(g.lane?77:137,55+dist(aim,foot)*.31);
    previous.forEach((from,j)=>{
      const bend=(j-1)*spread+Math.sin(3*Math.PI*t)*12;
      const next={x:foot.x+(aim.x-foot.x)*t-Math.sin(dir)*bend,
        y:foot.y+(aim.y-foot.y)*t+Math.cos(dir)*bend};
      g.contain(next);
      const len=dist(from,next);
      if(len>1)g.visual('seam',{x:(from.x+next.x)/2,y:(from.y+next.y)/2},.46,
        {dir:Math.atan2(next.y-from.y,next.x-from.x),len,under:true});
      previous[j]=next;
    });
    if(i===15)pulse(1);
  });
  for(let i=1;i<6;i++)later(.60+.285*i,()=>pulse(i+1));
  later(2.43,()=>pulse(7,true));
}
function erupt(g,h,a,art,strike,later,form,enemy){
  const wide=form==='sweep',count=wide?8:6,radius=art.radius*radiusFactor(50,form);
  const foot={x:h.x+(Math.cos(a)<0?-14:14),y:h.y+1};
  g.contain(foot);
  const hit=(q,r,seen,last,returning=false)=>{
    for(const e of g.mobs)if(!seen.has(e)&&dist(q,e)<=r+.42*e.r&&strike(e,q,{last,returning,foot}))seen.add(e);
  };
  const pop=(q,stage,branchIndex=0)=>{
    if(!stage||stage===2&&branchIndex%2===0)fracture(g,q.x,q.y,stage?135:208);
    g.visual('eruption',q,stage>3?.39:.52,{size:(stage===0?194:154+25*(stage>3?7-stage:stage))*(wide?1.15:1),stage,branchIndex,under:true});
  };
  pop(foot,0);hit(foot,radius,new Set(),false);
  g.sound('rupture');if(!g.reducedMotion)g.shake=Math.max(4.6,g.shake);
  if(form==='focus')return converge(g,foot,enemy,art,strike,later);
  const stages=Array.from({length:6},()=>new Set());
  const tracks=Array.from({length:count},()=>[foot]);
  function recoil(i){
    const track=tracks[i];
    // Follow the actual turns and clipped samples back to the stamped foot.
    // One shared ledger per level keeps overlapping branches from multiplying damage.
    for(let j=0;j<18;j++)later(.31+j*.061,()=>{
      const q=track[18-j],prev=track[19-j],stage=3+Math.floor(j/6);
      if(prev&&dist(q,prev)>1)g.visual('seam',{x:(q.x+prev.x)/2,y:(q.y+prev.y)/2},.46,
        {len:dist(q,prev),dir:Math.atan2(q.y-prev.y,q.x-prev.x),under:true,returning:true});
      if(j%6===0){
        pop(q,stage+1,i);hit(q,radius,stages[stage],false,true);
        if(!i)g.sound('rupture');
      }else hit(q,36,stages[stage],false,true);
    });
    later(.31+18*.061,()=>{
      const prev=track[1],len=dist(foot,prev);
      if(len>1)g.visual('seam',{x:(foot.x+prev.x)/2,y:(foot.y+prev.y)/2},.3,
        {len,dir:Math.atan2(foot.y-prev.y,foot.x-prev.x),under:true,returning:true});
    });
    if(!i)later(1.53,()=>{
      g.visual('eruption',foot,.7,{size:wide?510:444,stage:7,under:true});
      hit(foot,radius*1.65,new Set(),true);g.sound('rupture');
    });
  }
  // Deterministic curved steps. The bright end of each growing seam and
  // the damage query use exactly the same world samples, even on a narrow road.
  const branch=(i,stage,from)=>{
    const sign=(i+stage)%2?1:-1,reach=[119,254,402][stage];
    const road=g.lane&&!g.arena;
    const theta=(road?0:a)+i*(2*Math.PI/count)+sign*.104;
    const q={x:foot.x+Math.cos(theta)*reach,y:foot.y+Math.sin(theta)*reach*(road?.22:.92)};
    g.contain(q);
    let best=stage?96:53,target;
    for(const e of g.mobs){
      if(e.hp<=0||e.seal>g.time||dist(e,foot)<dist(from,foot)+20)continue;
      const d=dist(q,e);
      if(d<best){target=e;best=d}
    }
    if(target){q.x+=(target.x-q.x)*.76;q.y+=(target.y-q.y)*.76}
    const angle=Math.atan2(q.y-from.y,q.x-from.x);
    const bend=sign*Math.min(road?14:33,dist(q,from)*.23);
    let prev=from;
    for(let j=1;j<=6;j++){
      later(.05*j,()=>{
        const k=j/6,b=bend*Math.sin(k*Math.PI)*(1+.4*Math.cos(3*Math.PI*k));
        const next={x:from.x+(q.x-from.x)*k-Math.sin(angle)*b,y:from.y+(q.y-from.y)*k+Math.cos(angle)*b};
        g.contain(next);
        const len=dist(prev,next);
        if(len>1)g.visual('seam',{x:(next.x+prev.x)/2,y:(next.y+prev.y)/2},.61,
          {len,dir:Math.atan2(next.y-prev.y,next.x-prev.x),under:true});
        tracks[i].push(next);
        hit(next,32,stages[stage],false);
        prev=next;
        if(j<6)return;
        pop(next,stage+1,i);hit(next,radius,stages[stage],false);
        if(!i)g.sound('rupture');
        if(stage<2)branch(i,stage+1,next);
        else recoil(i);
      });
    }
  };
  // In the eight-way form the diagonal arms follow the first four.
  // Keep the same shared hit caps even if both fronts cross the same foe.
  for(let i=0;i<count;i++){
    if(wide&&i%2)later(.145,()=>branch(i,0,foot));
    else branch(i,0,foot);
  }
}

export {erupt};

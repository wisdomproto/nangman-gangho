import {fresh} from './progress.js';
import {trainingMatch,hz} from './training.js';
import {paint} from './render.js';
import {moonCadence,healingThreshold} from './fortune-combat.js';

// A short, isolated example of the triggering hit. Use the same cast, hurt
// and arrival checks as a real fight, without changing the current field.
export function fortuneExample(id){
  const p=fresh();
  p.step=70;p.level=80;p.damageNumbers=false;
  p.encounters.found=[id];p.encounters.done=[id];
  const match=trainingMatch(p,0,'pack'),g=match.game;
  g.trial.refill=null;g.p.auto=false;g.cooldown=Infinity;
  g.mobs.length=1;
  const target=g.mobs[0];
  const sword=id==='cave';
  Object.assign(target,{x:g.hero.x+(sword?212:100),y:g.hero.y,speed:0,hp:1e6,max:1e6});
  if(sword){
    g.moonCount=moonCadence-1;
    g.event(.36,()=>g.stance(12,target,0,.12,.1));
  }else{
    g.hero.hp=Math.floor(g.status.max*healingThreshold/100);
    g.hero.guard=0;
    g.event(.36,()=>g.hurtHero(1,target));
  }
  return match;
}

export function fortuneReel(canvas,id){
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scene=fortuneExample(id),acc=0;
  return dt=>{
    if(!canvas.isConnected||still&&scene.elapsed>0)return;
    acc+=dt;
    if(dt&&acc<1/30)return;
    if(scene.elapsed>=1.7)scene=fortuneExample(id);
    const frames=still?Math.round(.7*hz):Math.floor(acc*hz*.62);
    acc-=frames/(hz*.62);
    scene.step(frames);
    const g=scene.game;
    paint(canvas,null,g,canvas.width,canvas.height,{x:g.hero.x-(id==='cave'?92:147),y:g.hero.y-159,vw:402,vh:221});
  };
}

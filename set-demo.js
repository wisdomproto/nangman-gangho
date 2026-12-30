import {appearance} from './attire.js';
import {trainingMatch,hz} from './training.js';
import {fresh} from './progress.js';
import {paint} from './render.js';

// Only appearance crosses into this private training lane. Show the last
// attack required for activation, even if the player owns no pieces yet.
export function setScene(profile,id){
  const p=fresh();
  p.round=2;
  p.skin=profile.skin;p.ride=profile.ride;p.damageNumbers=false;
  p.wear.fill(id);
  for(const row of p.bag)row[id]=1;
  const match=trainingMatch(p,0,'pack'),g=match.game;
  g.demoLook=appearance(profile);
  const art=g.outfit.art;
  g.trial.refill=null;g.p.auto=false;g.cooldown=Infinity;
  g.mobs.length=5;
  const positions=[[94,0],[142,-36],[151,45],[209,-17],[235,42]];
  for(const [i,e] of g.mobs.entries()){
    const [x,y]=positions[i];
    Object.assign(e,{x:g.hero.x+x,y:g.hero.y+y,speed:0,hp:900,max:900});
  }
  g.hero.hp=Math.floor(.85*g.status.max);
  g.outfit.hits=art.n-1;
  g.status.crit=art.trigger==='crit'?1:0;g.setSeed=0;
  const next=()=>{g.cast(art.trigger==='cast'?12:-1,g.mobs[0]);g.cooldown=Infinity};
  g.event(.36,next);
  const view={x:g.hero.x-132,y:g.hero.y-160,vw:464,vh:240};
  return {match,draw(canvas){paint(canvas,null,g,canvas.width,canvas.height,view)}};
}
export function setDemo(canvas,p,id){
  let scene=setScene(p,id),acc=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  scene.match.game.reducedMotion=reduced;
  return dt=>{
    if(!canvas.isConnected)return;
    acc+=dt;
    if(dt&&acc<1/30)return;
    const n=Math.floor(acc*hz*.84);
    acc-=n/(hz*.84);
    if(scene.match.elapsed>=2.68){
      if(reduced)return;
      scene=setScene(p,id);
    }
    scene.match.step(n);
    scene.draw(canvas);
  };
}

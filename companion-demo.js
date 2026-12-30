import {appearance} from './attire.js';
import {trainingMatch,hz} from './training.js';
import {fresh} from './progress.js';
import {paint} from './render.js';
import {loadPartner} from './companion-sprites.js';
import {bondGoals} from './companions.js';

// The preview is a detached match. Even a locked skill goes through the real
// hit, homing, recoil and duet checks, without spending a user's resources.
export function partnerScene(profile,id,duet){
  const p=fresh();
  p.round=2;p.skin=profile.skin;p.friend=id;p.damageNumbers=false;
  p.encounters.found=['spirit'];p.encounters.done=['spirit'];
  if(duet)p.bonds[id]=bondGoals.at(-1);
  const match=trainingMatch(p,0,'pack'),g=match.game;
  g.demoLook=appearance(profile);
  g.trial.refill=null;g.partnerPreview=true;g.p.auto=false;g.cooldown=Infinity;
  const offsets=[[105,0],[162,-38],[180,33],[218,0]];
  g.mobs.length=offsets.length;
  for(const [i,e] of g.mobs.entries()){
    const [x,y]=offsets[i];
    Object.assign(e,{x:g.hero.x+x,y:g.hero.y+y,speed:0,hp:1e5,max:1e5});
  }
  g.pet.x=g.hero.x-148;g.pet.y=g.hero.y+39;
  g.pet.ready=duet?Infinity:.62;
  g.pet.duetAt=0;
  if(duet)g.event(.46,()=>{g.cast(12,g.mobs[0]);g.cooldown=Infinity});
  const view={x:g.hero.x-163,y:g.hero.y-143,vw:450,vh:219};
  return {match,draw(canvas){paint(canvas,null,g,canvas.width,canvas.height,view)}};
}
export function partnerDemo(canvas,p,id,duet){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scene=partnerScene(p,id,duet),acc=0;
  loadPartner(id);
  scene.match.game.reducedMotion=reduced;
  return dt=>{
    if(!canvas.isConnected)return;
    acc+=dt;
    if(dt&&acc<1/30)return;
    if(scene.match.elapsed>=2.62){
      if(reduced)return;
      scene=partnerScene(p,id,duet);
    }
    const steps=Math.floor(acc*hz*.81);
    acc-=steps/(hz*.81);
    scene.match.step(steps);
    scene.draw(canvas);
  };
}

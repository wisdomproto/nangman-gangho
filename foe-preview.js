import {Battle} from './combat.js';
import {laneClear} from './challenge.js';
import {fresh} from './progress.js';

// The viewer runs one real attack at a time on a disposable profile.
// Resimulate from the start on backwards seeks; never rewind a damage event.
export function foePreview(region,selection,reduced=false,sound){
  const p=fresh();
  p.auto=false;p.step=region*10+4;p.damageNumbers=false;
  const g=new Battle(p,undefined,sound,true);
  g.preview=true;g.showcase=true;g.reducedMotion=reduced;
  const boss=selection>=3,dx=boss?178:[54,164,63][selection];
  const center=360+(boss?57:dx/2);
  let foe,cast,beats,duration;
  function reset(){
    g.time=0;g.begin(true,true,null,0);g.cooldown=Infinity;g.nextEnemy=0;
    g.mobs=[];
    if(boss){
      g.lane.group=g.lane.groups.length-2;
      laneClear(g);g.lane.turn=selection-3;
      foe=g.boss;foe.camp.awake=true;
    }else foe=g.spawn({x:360+dx,y:1000},selection,false);
    Object.assign(g.hero,{x:360,guard:0,hp:100000,angle:0});
    g.status.max=g.hero.hp;
    Object.assign(foe,{x:360+dx,next:0,speed:0,angle:Math.PI,stride:0});
    g.updateFoe(foe,0);
    cast=foe.cast;foe.next=Infinity;
    beats=cast.beats??[cast.impact];
    duration=beats.at(-1)+.91;
  }
  reset();
  const jumpHeight=cast.legs?.[0]?.height??0;
  const width=jumpHeight?588:boss?536:[255,354,298][selection];
  function seek(t){
    if(t<g.time)reset();
    while(g.time+1/120<t-1e-8&&g.state==='fight')g.tick(1/120);
    if(g.time<t)g.tick(t-g.time);
    foe.moving=false;
  }
  return {g,width,center,beats,duration,seek,jumpHeight};
}

import {rares,touchRare} from './rare-events.js';
import {startFieldEvent} from './field-events.js';
import {Battle} from './combat.js';
import {laneClear} from './challenge.js';
import {fresh} from './progress.js';
import {dungeon} from './economy.js';
import {arenaAction,updateArena} from './arena.js';

function playTo(g,t,reset){
  if(t<g.time)reset();
  while(g.time+1/120<t-1e-8&&g.state==='fight')g.tick(1/120);
  if(g.time<t)g.tick(t-g.time);
}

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
    playTo(g,t,reset);
    foe.moving=false;
  }
  return {g,width,center,beats,duration,seek,jumpHeight};
}

// One isolated encounter on the real dungeon clock, including each active defence.
export function raidPreview(kind,row,{reduced=false,sound,counter=false,sweep=false}={}){
  const p=fresh();p.auto=false;p.damageNumbers=false;
  const g=new Battle(p,undefined,sound,true);
  g.preview=true;g.showcase=true;g.reducedMotion=reduced;
  const level=kind==='xp'?row+1:kind==='chase'&&row===3?5:1;
  const trial=dungeon(kind,level);
  let impact,response;
  function reset(){
    g.time=0;g.begin(true,true,trial,0);g.cooldown=Infinity;
    const a=g.arena;
    Object.assign(g.hero,{x:a.x-92,y:a.y,guard:0,hp:100000,angle:0});g.status.max=g.hero.hp;
    if(a.vault&&row===3){
      g.mobs=[];a.wave=trial.groups.length-1;updateArena(g);
    }
    if(a.chase)while(a.target.raider.row!==row&&a.wave<g.total){
      g.mobs=[];updateArena(g);
    }
    const e=g.mobs.find(e=>e.raider.row===row);
    g.mobs=[e];
    const offset=a.vault?(row===1?124:62):a.chase?144:108;
    // A slight foreground angle keeps the attacking paw in front of the vault.
    Object.assign(e,{x:a.x+offset,y:a.y+(a.vault?11:0),angle:Math.PI,wake:0,next:0,arrived:0,stride:0});
    if(a.mine){
      a.nextFall=0;updateArena(g);impact=a.rock.impact;
    }else{
      if(g.boss&&sweep)a.cast=1;
      g.updateFoe(e,0);impact=e.cast.impact;
      e.next=Infinity;
    }
    response=a.chase?.68:a.vault?.30:impact-.33;
    if(counter)g.event(response,()=>arenaAction(g));
  }
  reset();
  const width={gold:391,xp:530,chase:563,mine:499}[kind];
  return {g,width,center:1000,jumpHeight:0,beats:[counter?response:impact],duration:impact+.85,
    seek:t=>playTo(g,t,reset)};
}

export function rarePreview(kind,heading,reduced=false,sound=()=>{}){
  const p=Object.assign(fresh(),{step:2,auto:false,damageNumbers:false});
  const g=new Battle(p),spec=rares[kind],dir=heading*Math.PI/4;
  const reach=spec.reach,span=reach+spec.speed*.45;
  const x=Math.cos(dir),y=Math.sin(dir),center=960;
  const width=505+Math.abs(y)*(kind==='chest'?120:284);
  let e;
  function reset(){
    g.preview=false;g.time=0;g.begin(true);g.reducedMotion=reduced;g.showcase=true;
    g.cooldown=Infinity;g.mobs=[];g.hunt.groups=[];g.hunt.refill=Infinity;g.pet=null;
    Object.assign(g.hero,{x:center+x*reach*.5,y:1000+y*reach*.5,angle:dir+Math.PI,guard:0});
    g.sound=()=>{};startFieldEvent(g,kind);g.sound=sound;
    const v=g.hunt.event;v.next=.5;e=v.troops[0];
    Object.assign(e,{x:g.hero.x-x*span,y:g.hero.y-y*span,angle:dir,stride:0,wake:0});
    g.preview=true;
  }
  reset();
  const beats=[.5+spec.wind];
  return {g,center,width,beats,duration:beats[0]+.83,jumpHeight:0,
    seek:t=>playTo(g,t,reset),touch:(x,y)=>touchRare(g,x,y)};
}

import {Battle} from './combat.js';
import {challengeStats} from './challenge.js';
import {activeDeck,books} from './codex.js';
import {activePairs,pairs} from './links.js';
import {rivals,learnedSignature} from './rivals.js';
import {hasFortune} from './fortunes.js';

export const duration=30,targets=15,hz=120;
export const modes=['boss','pack'];
const linkTags={ice:26,sun:4,wind:40,quake:44,storm:2,meteor:36};
function source(id,impact){
  // Secondary hits sometimes use the partner's element or another technique's hit effect.
  const tag=impact?.link??impact?.burnLink;
  if(tag){
    const leader=linkTags[tag]??pairs.find(q=>q.name===tag)?.id;
    if(leader!==undefined)return 'pair:'+leader;
  }
  const key=impact?.credit??id;
  return typeof key==='string'?key:key<0?'basic':'art:'+key;
}
export function sourceName(key,p,style){
  const [kind,id]=key.split(':');
  if(kind==='art')return books[id].name;
  if(kind==='pair')return pairs.find(q=>q.id===Number(id)).name;
  return {basic:'기본 공격',signature:rivals[p.signature]?.signature,career:style?.name,moon:'잔월비검'}[kind];
}
export function targetHealth(p){
  return Math.round(challengeStats(p.step,p.round).common);
}

// The match only owns a copy of the player. It has no rewards, notifications,
// local storage access or wall-clock timers. The renderer and the worker use the same steps.
export function trainingMatch(profile,preset,mode,sound){
  const p=structuredClone(profile);
  p.auto=true;p.preset=preset;
  const boss=mode==='boss',count=boss?1:targets;
  const hp=boss?1e14:targetHealth(p);
  const report={preset,mode,total:0,kills:0,hits:0,rows:{}};
  const camp={awake:true};
  let seed=73921,spawned=0,ticks=0;
  function refill(g){
    const y=g.lane.midY;
    while(g.mobs.length<count){
      const n=spawned++,slot=n%count,rank=Math.floor(slot/5),col=slot%5;
      // The first wave faces the player. Replacements approach from both sides.
      // Always spawn toward the centre near a wall so waves never stack in a corner.
      const side=g.hero.x<412?1:g.hero.x>467?-1:n%2?1:-1;
      const offset=81+col*35+rank%2*6;
      const x=boss?484:n<count?391+col*45+rank%2*13:g.hero.x+side*offset;
      const e=g.spawn({x,y:boss?y:y+(rank-1)*71},boss?3:col===4?1:0,boss);
      Object.assign(e,{camp,hp,max:hp,next:Infinity,speed:boss?0:98+slot%4*6,
        stride:slot*.31,wake:g.time,sheet:'foes',type:e.kind});
      if(boss){e.size=108;e.r=35;g.boss=e;g.haveBoss=true}
    }
  }
  const trial={kind:'training',boss,groups:[count],span:duration,intro:0,hp:1,
    // Each formation starts on the same critical roll sequence, independent of visual randomness.
    critRoll:()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296),
    enter(g){
      Object.assign(g.lane,{left:184,end:695,halfDepth:92,finish:duration+.00001});
      Object.assign(g.hero,{x:302,y:g.lane.midY,angle:0});
      g.camera={x:417,y:g.lane.midY};g.cooldown=.05;
      refill(g);
    },
    refill:boss?null:refill,
    recordHit(id,damage,impact){
      const key=source(id,impact);
      const row=report.rows[key]??={damage:0,hits:0};
      row.damage+=damage;row.hits++;
      report.total+=damage;report.hits++;
    }
  };
  const game=new Battle(p,undefined,sound,true,trial);
  // Keep equipped arts with zero direct damage visible (defence, healing, disabled auto-cast).
  const include=key=>{report.rows[key]={damage:0,hits:0}};
  for(const id of activeDeck(p))if(id!=null)include('art:'+id);
  for(const pair of game.links)include('pair:'+pair.id);
  include('basic');
  if(game.style)include('career');
  if(learnedSignature(p,p.signature))include('signature');
  if(hasFortune(p,'cave'))include('moon');
  return {
    game,report,
    get elapsed(){return ticks/hz},
    get finished(){return ticks>=duration*hz},
    step(frames){
      const end=Math.min(duration*hz,ticks+frames);
      for(;ticks<end;ticks++)game.tick(1/hz);
      report.kills=game.kills;
      return report;
    }
  };
}

export function planMatches(p){
  const groups=new Map();
  for(let preset=0;preset<p.decks.length;preset++){
    const player={...p,preset};
    const deck=activeDeck(player);
    if(deck.every(id=>id==null))continue;
    const key=JSON.stringify([deck,activePairs(player).map(q=>q.id)]);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(preset);
  }
  return modes.flatMap(mode=>Array.from(groups.values(),presets=>({mode,presets})));
}

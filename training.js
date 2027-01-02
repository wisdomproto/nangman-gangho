import {fullSet} from './gear-arts.js';
import {gearFor,unlockedGear,setPieces} from './gear-plans.js';
import {source} from './damage-source.js';
export {sourceName} from './damage-source.js';
import {Battle} from './combat.js';
import {challengeStats} from './challenge.js';
import {artForm,chooseForm,forms,paths} from './awakening.js';
import {tier} from './masters.js';
import {activeDeck,awakeningLevel,canAwaken} from './codex.js';
import {activePairs} from './links.js';
import {learnedSignature} from './rivals.js';
import {hasFortune} from './fortunes.js';

export const duration=30,targets=15,hz=120;
export const modes=['boss','pack'];
// All three columns use identical arts, forms and links. Only this
// detached match can project a full set that is missing from the bag.
function copyFormation(profile,preset){
  const p=structuredClone(profile);
  p.decks=profile.decks.map(()=>profile.decks[preset].slice());
  p.linkedArts=profile.decks.map(()=>profile.linkedArts[preset].slice());
  p.artForms=profile.decks.map(()=>({...profile.artForms?.[preset]}));
  p.wear=gearFor(profile,preset).slice();
  p.presetGear=[null,null,null];
  p.preset=0;
  return p;
}
export function compareSets(profile,preset,choices=[],wounded=false){
  if(!profile.decks[preset]||!activeDeck({...profile,preset}).some(id=>id!=null))return null;
  const p=copyFormation(profile,preset),base=fullSet(p.wear)?.id;
  const ids=[];
  for(const id of [...choices,41,38,8,28,11]){
    if(unlockedGear(p,id)&&id!==base&&!ids.includes(id))ids.push(id);
    if(ids.length===2)break;
  }
  p.gearStudy={preset,ids,wounded};
  return p;
}
export function trainingWear(profile,i){
  const id=profile.gearStudy?.ids[i-1];
  return id!=null&&unlockedGear(profile,id)?setPieces(id):gearFor(profile,i);
}

// Compare the same loadout with the bonus off and with each path enabled.
// Only the detached preview is raised to the minimum unlock level.
export function compareForms(profile,preset,id){
  if(!paths[id]||!canAwaken(profile,id)||!profile.owned[id]||!activeDeck({...profile,preset}).includes(id))return null;
  const p=copyFormation(profile,preset);
  const pair=activePairs(p).find(q=>q.id===id||q.partner===id);
  p.autoArts[pair?.id??id]=true;
  const owned=tier(p,id);
  p.owned[id]=Math.max(p.owned[id],awakeningLevel*(awakeningLevel+1)/2);
  p.study={preset,id,level:tier(p,id),preview:owned<awakeningLevel};
  for(const [i,key] of forms.entries()){
    p.preset=i;chooseForm(p,id,key);
  }
  p.preset=0;
  return p;
}

// One loaner in all three columns isolates the form. The real profile,
// including the selected loadout, manuals and transcended arts, stays intact.
export function formLesson(p){
  const id=4;
  if(!canAwaken(p,id))return null;
  const preview=structuredClone(p);
  preview.decks[p.preset].fill(null);
  preview.decks[p.preset][0]=id;
  preview.linkedArts[p.preset]=[];
  preview.owned[id]=1;
  preview.temper=[];preview.transcended=[];
  const trial=compareForms(preview,p.preset,id);
  trial.study.lesson=true;
  return trial;
}

export function targetHealth(p){
  return Math.round(challengeStats(p.step,p.round).common);
}

// The match only owns a copy of the player. It has no rewards, notifications,
// local storage access or wall-clock timers. The renderer and the worker use the same steps.
export function trainingMatch(profile,preset,mode,sound){
  const p=structuredClone(profile);
  p.auto=true;p.preset=preset;p.wear=trainingWear(p,preset);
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
      if(boss){
        // Keep a very large health pool so an execute bonus can be tested for all 30 s.
        if(p.gearStudy?.wounded){
          e.hp=hp*.3;
          // Already below the phase threshold. An enrage transition would
          // re-enable the passive training target's attack timer.
          g.second=true;
        }
        e.size=108;e.r=35;g.boss=e;g.haveBoss=true;
      }
    }
  }
  const unawakened=p.study&&preset===0?p.study.id:null;
  const trial={kind:'training',boss,unawakened,groups:[count],span:duration,intro:0,hp:1,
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
  if(unawakened!=null)game.status.points[unawakened]=tier(p,unawakened);
  // Keep equipped arts with zero direct damage visible (defence, healing, disabled auto-cast).
  const include=key=>{report.rows[key]={damage:0,hits:0}};
  for(const id of activeDeck(p))if(id!=null&&!game.paired[id])include('art:'+id);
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
    const key=JSON.stringify([deck,trainingWear(p,preset),activePairs(player).map(q=>q.id),deck.map(id=>artForm(player,id)),!!p.study&&preset===0]);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(preset);
  }
  return modes.flatMap(mode=>Array.from(groups.values(),presets=>({mode,presets})));
}

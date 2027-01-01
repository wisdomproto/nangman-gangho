import {punchIn} from './impact-camera.js';
import {evolutionFor} from './journey-scrolls.js';
import {stepRare} from './rare-events.js';
import {linkTags} from './damage-source.js';
import {stepField,moveGuest,guestHit,lostField} from './field-events.js';
import {fall,bump,sweepBeat} from './falls.js';
import {newTrance,buildMomentum,stepTrance} from './trance.js';
import {chapterDefeated,beginDefeat,stepDefeat} from './boss-defeat.js';
import {stepCounter} from './chief-counter.js';
import {enterFury,advanceFury,furyThreshold} from './fury.js';
import {gearFor,sameGear} from './gear-plans.js';
import {syncSet,setCast,setContact,stepSpirit} from './set-combat.js';
import {travelLoadout,scrolls} from './journey.js';
import {createTravel,travelCast,travelContact,travelRetort} from './journey-combat.js';
import {sameFormation,newPhase,finishPhase,presetFor,routeOf,trackDamage} from './tactics.js';
import {summonPartner,followPartner,queueDuet} from './companion-combat.js';
import {aidFromCave,doctorPulse} from './fortune-combat.js';
import {stepSignature} from './signature.js';
import {resetStyle,followArt,fistContact,replayArt} from './discipline.js';
import {activePairs,castScale,openingLink} from './links.js';
import {relaySlow,chargeBreak,stepBreak,startFinish,stepFinish} from './guard-break.js';
import {armDodge,advanceRiposte,counterSpeed,exposure} from './riposte.js';
import {makeLane,constrain,entrance,laneClear,bossStep,resolve,remaining} from './challenge.js';
import {createBounty,bountyDodge,vulnerability,stepBounty} from './bounty-combat.js';
import {ascendedCast,stepIntruder} from './endless-powers.js';
import {advanceEndless,refillEndless,endlessKill,crowdBins,neighbors} from './endless.js';
import {arenaFoe,updateArena} from './arena.js';
import {hasTranscendence} from './transcend.js';
import {inferno} from './transcendent-combat.js';
import {sunBursts} from './nine-suns.js';
import {artForm,paths} from './awakening.js';
import {launchDragon,stepDragon} from './dragon.js';
import {castRays,linearTarget,stepRay} from './rays.js';
import {acts,awakened,arts,books,sunHits,sunStats,techniques,dashId,enemies,blinkId,seekerId} from './codex.js';
import {launchBlades,guideBlade} from './seeker.js';
import {startBlink,stepBlink} from './blink.js';
import {weaponTier} from './temper.js';
import {resonate} from './resonance.js';
import {hitMark,onContact,shatter,updateElements} from './elements.js';
import {castArt,stepArt,canPursue} from './technique-effects.js';
import {artScale,specialty,tier,meridianBurst} from './masters.js';
import {stats,examProfile,gain,rollGateGear,stageOf,assigned,activeDeck} from './progress.js';
import {react,contact,playerRecoil,displace} from './reactions.js';
import {openField,replenish,patrol,navigate,recover} from './hunt.js';
import {W,H,limit,clamp} from './terrain.js';
const TAU=2*Math.PI;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const unit=t=>clamp(t,0,1);
const random=(min,max)=>min+Math.random()*(max-min);
const around=(p,a,d)=>({x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d});
export const strikeHeight=e=>e.size*.48+(e.kind===1?8:0);
export class Battle{
  constructor(profile,notify=()=>{},sound=()=>{},challenge=false,trial=null,{live=false,retry=null}={}){
    this.live=live;
    this.p=profile;this.notify=notify;this.sound=sound;this.time=0;
    this.hero={x:W/2,y:H/2,r:17,angle:.6,stride:0,guard:0,hurt:0};
    this.camera={x:W/2,y:H/2-32};
    this.cds=Array(dashId+1).fill(0);this.pending=-1;this.fx=[];this.tickets=[];this.shake=0;
    this.combo=0;this.chain=0;this.input={x:0,y:0};this.begin(true,challenge,trial,trial?.intro,retry);
  }
  refresh(){
    const before=this.status?.max||0;
    if(this.style?.path!==this.p.path||this.style?.rank!==this.p.career.levels[this.p.path-1])resetStyle(this);
    const preset=this.live?presetFor(this.p,this.route):this.p.preset;
    // Virtual equipment never overwrites the inventory's manual selection.
    const wear=this.live?gearFor(this.p,preset):this.p.wear;
    let profile=preset===this.p.preset&&wear===this.p.wear?this.p:{...this.p,preset,wear};
    // A suggested retry belongs to one phase of one gate. A revive continues it.
    if(this.retry?.route===this.route&&this.retry.preset===preset){
      const decks=profile.decks.slice();
      decks[preset]=this.retry.deck;
      profile={...profile,decks};
    }
    this.loadout=examProfile(this.travel?travelLoadout(profile,this.trial):profile,this.trial);
    this.setLinks(activePairs(this.loadout));
    this.status=stats(this.loadout);
    if(this.relay)this.status.attack*=1+this.trial.boost/100;
    syncSet(this,this.loadout.wear);
    if(this.travel){
      const {picks}=this.travel;
      if(picks.has(8))this.status.resist*=.8;
      if(picks.has(10))this.status.cooldown*=.92;
      if(picks.has(15))this.status.crit=Math.min(1,this.status.crit+.08);
    }
    if(this.hunt&&this.pet?.id!==this.p.friend)summonPartner(this);
    if(this.phase&&this.route==='hunt'&&!sameFormation(this)){
      this.phase=newPhase(this,this.time);
      this.pending=-1;
    }
    if(this.trial?.kind==='career'){
      // The first lesson opens as early as Lv.2 with only two arts.
      // A sparring floor keeps it winnable then, without scaling the master.
      if(this.trial.rank===1)this.status.attack=Math.max(5,this.status.attack);
      if(this.trial.path===2)this.status.crit=Math.min(1,this.status.crit+.20);
      if(this.trial.path===3)this.status.cooldown*=.80;
    }
    const h=this.hero;
    // Switching armor twice must not turn a max-HP bonus into free healing.
    if(!before)h.hp=this.status.max;
    else if(before!==this.status.max&&h.hp>0){
      h.hp=Math.max(1,Math.min(this.status.max,Math.floor(h.hp*this.status.max/before)));
    }
  }
  begin(reset=false,challenge=false,trial=null,intro,retry=null){
    this.retry=challenge&&!trial?retry:null;
    this.relay=trial?.kind==='relay';
    this.trial=trial;this.bounty=createBounty(trial);this.travel=createTravel(trial);this.linkPulse=null;
    this.route=routeOf(challenge,trial);this.phase=null;this.lastReport=null;
    this.outfit=null;this.setReady=this.time;this.setSeed=739;
    this.moonCount=0;this.moonReady=0;this.nextPulse=0;this.pet=null;this.partnerReady=0;this.duetAt=0;
    this.signatureCast=null;this.signatureReady=this.time;this.nextSignatureScan=0;
    this.beatView=null;this.nextBeat=0;this.fieldSlow=0;this.nextFieldBeat=0;this.dustUntil=0;this.debutZoom=0;
    this.scars=null;
    this.hunt=null;this.lane=null;this.arena=null;this.endless=null;this.reason='';this.refresh();
    const {act,map,stage}=stageOf(this.p);
    this.info={act,map,stage,crowd:trial?0:this.p.round>1?9:map};
    resetStyle(this);this.state='fight';this.ticks=0;this.pursuit=null;this.pending=-1;
    this.hold=0;this.nextStop=0;this.hero.shieldUntil=0;this.hero.counter=null;this.hero.recoil=null;this.hero.combo=null;
    this.shake=0;this.hero.hurt=0;this.hero.state=null;this.hero.followThrough=null;this.hero.dash=null;this.hero.moving=false;
    this.hero.hp=this.status.max;
    this.hero.guard=this.time+.65;this.timer=this.time+.25;this.cooldown=this.time+.19;
    this.reactionReady={};
    this.mobs=[];this.fx=[];this.tickets=[];this.haveBoss=false;this.boss=null;this.ally=false;this.second=false;
    this.trance=newTrance();
    this.kills=0;this.combo=0;this.sweep=null;this.xpBurst=null;this.nextEnemy=this.time+.45;
    if(trial?.kind==='rival')this.info.map=trial.level-1;
    if(this.travel||this.bounty||this.relay){
      this.info.map=trial.map;this.info.act=acts[trial.map];
      this.info.stage=this.bounty||this.relay||trial.encounter==='chief'?10:1;
      this.info.crowd=trial.boss?0:3;
    }
    this.elite=challenge&&(trial?trial.kind==='xp'||!!trial.boss:stage%5===0);
    if(challenge){
      makeLane(this,intro);
      if(this.relay)this.hero.hp=Math.max(1,Math.round(this.status.max*trial.run.life));
      if(this.travel)this.hero.hp=Math.max(1,Math.round(this.status.max*Math.min(1,trial.life+(this.travel.picks.has(19)?.1:0))));
    }
    else{
      this.name='';
      this.cds.fill(0);openField(this);
    }
    summonPartner(this);
    if(this.live&&trial?.kind!=='training'){
      this.phases=[];this.phase=newPhase(this,this.elapsed());
    }
  }
  elapsed(){
    if(this.endless)return Math.max(0,(this.lane.stop??this.time)-this.lane.entry+this.lane.frozen);
    return this.lane?this.lane.span-remaining(this):this.time;
  }
  enterPack(){
    if(!this.phase||this.trial&&!this.travel)return;
    const time=this.elapsed();
    this.phases.push(finishPhase(this,time));
    if(this.boss){
      this.route='boss';
      const previous=this.phase;
      this.refresh();
      if(this.loadout.preset!==previous.preset){
        this.linkPulse=null;
        if(this.style)this.style.echo=null;
        const switched=!sameGear(previous.wear,this.loadout.wear);
        if(switched&&this.outfit)this.outfit.pulse=this.time;
        const name=switched?(this.outfit?this.outfit.art.set+' 세트':'혼합 장비'):'전환';
        this.notify('보스전 · 편성 '+(this.loadout.preset+1)+' '+name,1.45);
      }
    }
    this.phase=newPhase(this,time);
  }
  spawn(pos,kind,boss,delay=0){
    const {map,stage}=this.info,base=enemies[kind];
    const lane=this.lane?.stats;
    const scale=this.trial?.hp??(lane?lane.common/enemies[0].hp:1);
    const max=this.hunt?.health[kind]??Math.round(boss&&lane?lane.boss:base.hp*scale);
    const e={...pos,kind,boss,r:base.r,cast:null,angle:angle(pos,this.hero),stride:random(0,1),size:base.size,
      hp:max,max,hurt:0,next:this.time+delay+random(.42,1.25),wake:this.time+delay,moving:false,
      speed:base.speed*random(.90,1.09)*(1+map*.018),type:boss?(stage===5?2:3):kind,
      sheet:'foes',stun:0,recoil:null,slide:null};
    // Keep the previous fallback (and spawn RNG) while the next atlas is in flight.
    if(!boss&&map>=4&&kind===0&&Math.random()<.55){e.sheet='cast';e.type=1}
    if((!this.trial&&(!boss||stage===5))||(this.travel&&!boss))e.region=map;
    if(boss&&stage===10&&map>=3){e.sheet='cast';e.type=map===9?3:map>=7?2:1}
    this.contain(e);this.mobs.push(e);
    return e;
  }
  footSoldier(pos,delay){
    const e=this.spawn(pos,0,false,delay);
    e.footSoldier=true;e.speed*=1.28;e.size=40;e.r=12;
    if(this.lane)e.hp=e.max=Math.ceil(e.max*.38);
    else if(this.hunt)e.hp=e.max=this.hunt.health[1];
    return e;
  }
  setLinks(links){
    const old=this.paired;
    this.links=links;
    this.paired=[];
    // Joining and splitting must never reset an outstanding cooldown.
    for(const pair of links){
      const {id,partner}=pair;
      this.paired[id]=this.paired[partner]=pair;
      this.cds[id]=this.cds[partner]=Math.max(this.cds[id],this.cds[partner]);
    }
    if(this.pending>=0&&old?.[this.pending]!==this.paired[this.pending])this.pending=-1;
    const echo=this.style?.echo;
    if(echo&&old?.[echo.id]!==this.paired[echo.id])this.style.echo=null;
  }
  artDelay(id){
    return (this.paired[id]?.cd??techniques[id].cd)*this.status.cooldown*(this.time<this.endless?.raging ? .3 : 1);
  }
  // Charge, emission and recovery share one pose clock. During a release
  // neither steering nor a new automatic cast can steal the stance.
  stance(id,target,dir,wind,delay){
    const h=this.hero,at=this.time,art=techniques[id];
    const link=this.paired[id];
    const awake=!!art&&awakened(this.p,id,tier(this.p,id))&&this.trial?.unawakened!==id;
    const burst=id===26&&awake&&!link;
    const hold=burst?meridianBurst.hold:art?.hold||0;
    const transcendent=this.preview&&this.previewAscent!==undefined?
      this.previewAscent===id:hasTranscendence(this.loadout,id);
    const action=h.state={at,wind,id,a:dir,hold,target,link,burst,scale:castScale(id,this.status.points,link),transcendent,form:artForm(this.loadout,id)};
    if(id>0&&art?.category==='검법'){
      const tier=weaponTier(this.loadout);
      if(tier)this.event(wind,()=>{
        if(!action.cancelled)this.visual('edgeFlare',h,.285,{tier,dir:action.a,lift:this.p.ride===4?24:50});
      });
    }
    if(link)this.visual('linkFocus',h,wind+(id===44?.88:.28),{action,under:true});
    if(link)this.event(wind,()=>{
      if(!action.cancelled)this.linkPulse={pair:link,at:this.time};
    });
    h.followThrough=null;
    h.angle=dir;
    if(hold){
      h.moving=false;
      if(this.hunt)this.hunt.vx=this.hunt.vy=0;
      this.visual('gather',h,wind+hold,{id,action});
      this.sound('windup',id,wind);
    }
    if(art){
      this.cds[id]=at+this.artDelay(id);
      if(link)this.cds[link.partner]=this.cds[id];
      if(transcendent&&id!==50)this.visual('visage',h,wind+({4:.54,2:.55,48:.42,3:.85}[id]),
        {id,casting:action,under:true,behindCaster:true,group:this.lane?.group,ride:this.p.ride});
      if(this.endless)ascendedCast(this,action);
      const blessing=this.travel&&this.trial.picks.find(k=>scrolls[k].id===id);
      const evolved=blessing!=null&&evolutionFor(this.trial.picks,blessing);
      const title=evolved?'진화 · '+evolved.name:blessing!=null?'강호행 · '+scrolls[blessing].name:paths[id]?.[action.form]?.[0]??books[id].name;
      const star=awake?'✦ ':'';
      action.title=link?.name??(burst?title+' · 절맥':title);
      if(!this.reserveTitle?.(action)){
        this.visual('name',h,Math.max(.74,wind+.34),{txt:(this.style?.repeating?'환술 · ':'')+(action.transcendent?'초월 · ':star)+action.title,action});
      }
    }
    this.cooldown=at+wind+Math.max(hold,delay,link&&id===24?.42:0);
    setCast(this,action);
    if(this.travel)travelCast(this,action);
    followArt(this,action);
    aidFromCave(this,action);
    queueDuet(this,action);
    return action;
  }
  // A combo can outlive the .21s movement state. Keep its last pose on
  // the visual clock only. Late effects cannot steal the next cast.
  beat(action,index,facing=action.a){
    const h=this.hero;
    if(action.cancelled||h.state!==action&&h.followThrough!==action)return;
    action.beat=index;action.beatAt=this.time;action.facing=facing;
    if(!action.hold)h.followThrough=action;
  }
  castSupport(id,target){
    const h=this.hero,art=techniques[id],level=this.status.points[id];
    const dir=target===h?h.angle:angle(h,target),face=Math.cos(dir)<0?-1:1;
    const attack=artScale(id,level);
    const action=this.stance(id,target,dir,art.wind,.19);
    this.event(art.wind,()=>{
      if(action.cancelled)return;
      this.onRelease?.(action);
      this.sound('cast',id,dir);
      const pulse=(p,size,duration,row=id-5,sequence=0)=>this.visual('inner',p,duration,{row,size,face,dir,sequence});
      const heal=n=>{
        const value=Math.max(0,Math.min(n,this.status.max-h.hp));
        if(value){h.hp+=value;this.text(h,'+'+value,'heal')}
      };
      if(id===5){
        const center={x:target.x,y:target.y};
        pulse(center,art.radius*2,.78);
        let hits=0;
        for(const e of this.mobs){
          const d=dist(center,e);
          if(d>art.radius+e.r)continue;
          hits++;this.damage(e,art.power*attack,id,{origin:center});
        }
        heal(Math.min(8,hits)*(4+level));
      }else if(id===6){
        const center={x:target.x,y:target.y};
        for(let j=0;j<3;j++)this.event(j*.14,()=>{
          this.beat(action,j);
          if(j)this.sound('cast',id,dir);
          pulse(around(center,dir+Math.PI/2,(j-1)*24),art.radius*2,.32,1,j);
          this.mobs.forEach(e=>{if(dist(center,e)<=art.radius+e.r)this.damage(e,art.power*attack,id,{dir,last:j===2})});
        });
      }else if(id===7){
        const start={x:h.x,y:h.y};
        h.guard=Math.max(h.guard,this.time+.58);
        this.visual('inner',start,.53,{row:2,size:278,face:1,dir});
        for(const e of this.mobs){
          const dx=e.x-start.x,dy=e.y-start.y,c=Math.cos(dir),s=Math.sin(dir),t=dx*c+dy*s;
          if(t>=0&&t<=561&&Math.abs(dy*c-dx*s)<=art.radius+e.r)this.event(t/1000,()=>this.damage(e,art.power*attack,id,{dir}));
        }
      }else if(id===8){
        h.shieldUntil=this.time+2;
        h.guard=Math.max(h.guard,h.shieldUntil);
        this.visual('inner',h,2.12,{row:3,follow:true,size:167,face:1});
      }else{
        contact(this,h,id,0,this.p.ride===4?32:55);
        pulse(h,245,.9);heal(Math.round(this.status.max*.16));
        for(let i=0;i<dashId;i++)if(i!==id)this.cds[i]=Math.max(this.time,this.cds[i]-2);
      }
    });
  }
  hurtHero(power,source){
    const h=this.hero;
    if(h.guard>=this.time){
      const counter=h.counter;
      h.counter=null;
      if(counter&&counter.until>=this.time&&counter.strike(source)){
        this.sound('impact',29);
        h.blocked=this.time+.14;
        return;
      }
      if(h.shieldUntil>this.time&&!(h.blocked>this.time)){
        const dir=angle(h,source);
        this.sound('impact',8);
        contact(this,around(h,dir,49),8,dir,this.p.ride===4?30:48);
        h.blocked=this.time+.14;
      }
      return;
    }
    const scale=this.endless?.attack??this.trial?.attack??this.lane?.stats?.attack??
      (.59+.069*Math.min(6,this.p.step)+.045*this.p.step)*Math.pow(1.29,this.p.round-1);
    const protection=this.p.round>=2&&!this.trial&&this.p.talisman===3?.8:1;
    const damage=Math.ceil(power*scale*this.status.resist*protection);
    if(this.phase)this.phase.taken+=Math.min(h.hp,damage);
    h.hp=Math.max(0,h.hp-damage);h.guard=this.time+.31;h.hurt=this.time+.12;
    playerRecoil(this,source);this.text(h,'−'+damage,'bad',source);this.sound('hurt');
    if(this.travel&&h.hp>0)travelRetort(this,source);
    doctorPulse(this);
  }
  contain(p){
    if(this.lane)constrain(this,p);else limit(p);
  }
  event(after,fn){this.tickets.push({when:this.time+after,fn})}
  visual(type,p,duration,props={}){
    if(type==='name')this.fx=this.fx.filter(f=>f.type!=='name');
    const fx={x:p.x,y:p.y,type,duration,at:this.time,...props};
    this.fx.push(fx);return fx;
  }
  text(p,txt,style='normal',from,burst=false){
    // Keep incoming damage beside the rider, clear of the face and the skill banner.
    const player=p===this.hero,side=from?(from.x>p.x?-1:1):(p.x>this.camera.x?-1:1);
    const lift=player?(this.p.ride===4?60:91):p.size*.76+13;
    // Share the drift roll so the displayed digits never advance combat RNG.
    const roll=Math.random(),drift=roll*34-17;
    if(!player){
      // Combine rapid multi-hit numbers per victim. Distinct casts still get their own totals.
      const f=p.label;
      if(f&&!!f.suns===burst&&(style==='burn')===(f.style==='burn')&&this.time-f.recent<.19&&this.time-f.at<.5){
        f.txt=String(Number(f.txt)+Number(txt));f.duration=this.time-f.at+.47;f.recent=this.time;f.roll=roll;
        if(burst)f.suns++;
        if(style==='crit')f.style=style;
        return f;
      }
      let y=p.y-lift-(p.invaded?41:0);
      if(this.info.crowd&&!this.preview&&Math.abs(p.x-this.hero.x)<70&&Math.abs(y-this.hero.y)<110)
        y=Math.min(y,this.hero.y-(this.p.ride===4?86:112));
      p.label=this.visual('text',p,.54,{txt,style,roll,dx:drift*.34,y,recent:this.time,suns:burst?1:0,boss:p.boss});
      return p.label;
    }else this.visual('text',p,.59,{txt,style,dx:drift,x:p.x+(player?side*51:0),y:p.y-lift});
  }
  damage(e,power,type=0,impact=null){
    if(!e||e.hp<=0||this.time<e.seal)return;
    const dot=impact?.periodic,reaction=impact?.reaction;
    // Only hunting packs take the sweep bonus. Basic hits, practice targets,
    // gates and dungeon enemies keep their own damage rules.
    if(this.hunt&&e.home&&type>=0&&!dot)power*=2.2;
    if(!dot&&!impact?.partner)power*=specialty(type,e.boss);
    if(this.travel){
      const {picks}=this.travel;
      if(picks.has(9)&&e.hp<=e.max*.3)power*=1.15;
      if(picks.has(13)&&e.boss)power*=1.12;
      if(picks.has(17)&&e.hp>=e.max*.7)power*=1.15;
    }
    if(this.bounty&&e.boss)power*=vulnerability(this,dot);
    if(this.arena?.vault&&this.arena.surge>this.time)power*=this.arena.boost;
    if(e.boss&&this.arena?.broken>this.time){
      // On the training floors a parry opens the bonus window for the
      // follow-up arts. Don't amplify the opening strike itself as well.
      if(impact?.credit!=='counter'||this.trial.level>=5)power*=this.arena.exposed??1.65;
    }
    else if(this.arena?.archive&&!this.arena.open)power*=.24;
    else if(e.boss&&this.trial?.kind==='xp'&&this.trial.level>=5)power*=.72;
    if(e.bound>this.time)power*=1.45;
    if(!dot&&this.trial?.kind==='career'&&this.trial.path===1&&techniques[type]?.category==='검법')power*=1.5;
    if(e.openUntil>this.time)power*=exposure;
    const fixed=impact?.surge&&e.guest==='raid'?e.hp:e.guest==='toad'?1:impact?.finishDamage??impact?.riposte;
    const crit=!dot&&!reaction&&fixed==null&&(this.trial?.critRoll?.()??Math.random())<this.status.crit;
    const shock=!dot&&!reaction&&e.shocked>this.time;
    if(e.eliteKind===0&&e.hp>e.max*.6)power*=.55;
    if(this.p.round>=2&&!this.trial){
      if(this.p.talisman===1&&!e.boss)power*=1.18;
      if(this.p.talisman===2&&e.boss)power*=1.14;
    }
    // A manual counter or finisher shares a fixed budget across all its blows.
    let raw=fixed??Math.max(1,Math.round(power*this.status.attack*(crit?this.status.critPower:1)*(shock?1.12:1)));
    // The redirected debris has a final, heavy contact. An earlier beat of
    // this same counter can't end the fight before it. Allies still can.
    const turn=this.lane?.riposte?.reversal;
    if(turn&&e===turn.boss&&impact?.riposte!=null){
      raw=Math.min(raw,e.hp-(turn.hit<turn.rule.beats.length?1:0));
      if(raw<=0)return;
    }
    // Keep the last 12% available for the player's finishing input. All
    // damage sources, including an ongoing volley and partner, share this cap.
    if(this.relay&&e===this.boss&&this.lane.poise.reserve&&impact?.finishDamage==null){
      raw=Math.min(raw,e.hp-this.lane.poise.reserve);
      if(raw<=0)return;
    }
    if(this.arena?.archive&&!this.arena.open){
      raw=Math.min(raw,e.hp-Math.ceil(e.max*.45));
      if(raw<=0)return;
    }
    // Credit the life actually removed, before an extra hit or a kill can run.
    this.trial?.recordHit?.(type,Math.min(e.hp,raw),impact);
    if(this.phase){
      // The final chapter protects the last 34% until its second phase.
      const floor=e.boss&&!this.second&&!this.trial&&this.p.round===1&&this.info.map===9&&this.info.stage===10?e.max*.34:0;
      trackDamage(this.phase,type,Math.min(e.hp-floor,raw),impact,crit);
    }
    e.hp-=raw;e.hurt=this.time+.088;
    if(e.boss&&(fixed==null||this.lane?.poise?.reserve))chargeBreak(this,e,raw);
    if(e.camp)e.camp.awake=true;
    if(!dot&&!reaction&&impact?.finishDamage==null){
      react(this,e,type,crit,impact,strikeHeight(e));
      punchIn(this,e,type,crit,impact);
      if(!impact?.iceBreak&&!impact?.discipline){
        const id=impact?.element??type;
        onContact(this,e,id,power,impact?.link);
        if(id>=0&&impact?.setArt==null&&!impact?.partner)resonate(this,e,id,type,impact?.link);
      }
      if(impact?.setArt==null&&!impact?.discipline&&!impact?.iceBreak)fistContact(this,e,crit);
      if(!impact?.evolution&&impact?.setArt==null&&impact?.credit!=='trance'&&!(turn&&impact?.riposte!=null)){
        const lead=linkTags[impact?.link];
        this.sound(lead!=null?'linkHit':'impact',lead??type,e.x-this.hero.x);
        if(crit)this.sound('critical');
      }
    }
    // On the raid opener, sample the labels only. Every soldier still takes a real hit.
    const label=impact?.surge&&e.number%13!==0?{}:this.text(e,String(raw),dot?'burn':shock?'shock':crit?'crit':'normal',undefined,impact?.sunIndex!==undefined);
    label.mark=dot?'火':impact?.partner?'':hitMark(impact?.element??type)||(shock?'雷':'');
    if(turn&&impact?.riposte!=null)label.y=Math.min(label.y,e.y-e.size-20);
    if((type===20||type===24)&&!dot)label.y=Math.min(label.y,this.hero.y-(this.p.ride===4?89:111));
    if((type===34||type===46)&&!dot)label.y=Math.min(label.y,e.y-(type===46?106:87));
    if(type===44&&!dot&&Math.abs(e.x-this.hero.x)<90&&Math.abs(e.y-this.hero.y)<102)
      label.y=Math.min(label.y,this.hero.y-(this.p.ride===4?102:134));
    if(crit)label.critical=true;
    if(e.boss&&e.hp<=e.max*.54&&!this.second){
      this.second=true;e.next=this.time+.35;
      if(e.chief)this.lane.turn=0;
      if(e.master&&e.hp>0){
        this.lane.reprise=true;
        this.lane.repel={at:this.time,sign:this.hero.x<e.x?-1:1,offset:0};
        this.lane.spell=this.trial.target+' · 반탄강기';this.lane.bannerUntil=this.time+.75;
        this.visual('sunder',e,.65);this.shake=5;
      }else if(!this.trial&&this.p.round===1&&this.info.map===9&&this.info.stage===10){
        // Keep the second phase playable even if the first strike was a critical hit.
        e.hp=Math.max(e.hp,e.max*.34);e.cast=null;e.rush=null;e.next=this.time+2.4;e.seal=this.time+2.05;e.burn=null;e.shocked=0;
        // The story seal replaces any break already in progress.
        e.brokenUntil=0;
        this.ally=true;this.hero.guard=this.time+2.6;this.hero.hp=this.status.max;
        this.cds[4]=0;
        if(this.paired[4])this.cds[this.paired[4].partner]=0;
        this.notify('사저 소하  ·  지금이야, 연우야!',2.65);
        this.visual('sunder',e,1.1);
        this.shake=7;
      }else if(!this.arena&&(!e.chief||this.trial&&!this.relay))this.notify(this.name+' 격노!',.9);
    }
    // Check again at the next simulation boundary. Simultaneous hits, a
    // lethal finish or a successful dodge have priority over the cut-in.
    if(e.chief&&!e.fury&&(!this.trial||this.relay)&&e.hp>0&&e.hp<=e.max*furyThreshold)e.furyReady=true;
    if(this.travel&&!reaction&&impact?.setArt==null&&!impact?.partner)travelContact(this,e,type,power,impact);
    if(this.outfit&&!reaction&&fixed==null)setContact(this,e,crit,impact);
    if(e.guest)guestHit(this,e);
    if(e.hp>0)return;
    if(e.boss)this.sound('bossDown');
    // A phase change can rescue a boss. Celebrate only a confirmed defeat,
    // keeping the running total when a flurry lands the last hit.
    if(!e.ore){
      label.finishAt=this.time;
      if(label.critical)label.duration=this.time-label.at+(e.boss?.74:.68);
    }
    if(e.home)e.camp.live--;
    this.kills++;this.combo=this.time-this.chain<2.2?this.combo+1:1;this.chain=this.time;
    if(impact?.credit!=='trance')buildMomentum(this);
    // Count a short burst separately from the long-running combo.
    if(!this.preview&&(!this.trial||this.endless)&&(this.info.crowd||this.hunt)&&!e.boss){
      if(!this.sweep||this.time-this.sweep.at>.36)this.sweep={at:this.time,count:0};
      if(++this.sweep.count===10)sweepBeat(this,this.hunt?.event);
    }
    if(this.endless)endlessKill(this,impact,e);
    if(!this.preview&&!this.trial){
      // Pay every kill immediately. Group nearby hits only for the HUD.
      const xp=gain(this.p,e.boss,!this.lane);
      if(!xp)this.xpBurst=null;
      else{
        if(!this.xpBurst||this.time-this.xpBurst.at>.45)this.xpBurst={at:this.time,amount:0};
        this.xpBurst.amount+=xp;
      }
    }
    if(!this.relay)this.hero.hp=Math.min(this.status.max,this.hero.hp+this.status.heal);
    if(e.ore){
      (this.arena.shards??=[]).push({x:e.x,y:e.y,at:this.time,raider:e.raider});
      this.sound('bell');return;
    }
    if(!shatter(this,e,true))fall(this,e,type,impact,crit);
    if(!this.trial&&(!impact?.surge||e.number%7===0))this.visual('coin',e,.60,{dir:random(-1,1)});
    // In timed battles finishLane owns the victory cue, including counters.
    if(e.boss&&!this.lane)this.sound('up');
  }
  target(id,camp=null){
    const h=this.hero;
    const within=this.mobs.filter(e=>e.hp>0&&!(e.seal>this.time)&&(!camp||camp===e.camp)&&dist(h,e)<=(techniques[id]?.range||82)+e.r);
    if(id===26&&within.some(e=>e.boss))return within.find(e=>e.boss);
    if(id===4||id===51)within.sort((a,b)=>Number(b.boss)-Number(a.boss)||b.hp-a.hp||dist(h,a)-dist(h,b));
    else if((id===2||id===26)&&camp&&within.length>1){
      return linearTarget(this,id,within);
    }else if(id===1||id===15){
      // A packed wave only needs one density score per candidate.
      const r2=(techniques[id].radius*.85)**2;
      let best,most=0;
      for(const a of within){
        let hits=0;
        for(const b of within)if((a.x-b.x)**2+(a.y-b.y)**2<r2)hits++;
        if(hits>most){most=hits;best=a}
        if(most===within.length)break;
      }
      return best;
    }else within.sort((a,b)=>dist(h,a)-dist(h,b));
    return within[0];
  }
  castFirst(id,target){
    const hero=this.hero,art=techniques[id],dir=angle(hero,target);
    const {power,wind,radius}=art;
    const action=this.stance(id,target,dir,wind,id===14?.32:.21);
    if(id===17&&!action.link)this.visual('raiseFist',target,wind,{size:radius*2.2,target,action});
    const force=power*action.scale;
    const strike=(p,r,last=true)=>this.mobs.forEach(e=>{
      if(dist(p,e)<=r+e.r*.55)this.damage(e,force,id,{link:action.link?.name,origin:p,dir,last});
    });
    this.event(wind,()=>{
      if(action.cancelled)return;
      action.releaseAt=this.time;
      const p={x:target.x,y:target.y};
      const face=Math.cos(dir)<0?-1:1;
      this.onRelease?.(action);
      this.sound(action.link?'linkCast':'cast',id,dir);
      if(action.link)openingLink(this,action,{x:hero.x,y:hero.y},p,dir,force);
      if(id===12){
        if(!action.link)this.visual('sweep',hero,.295,{dir,size:radius,kind:id});
        for(const e of this.mobs){
          if(dist(hero,e)<=radius+e.r&&Math.cos(angle(hero,e)-dir)>.31)this.damage(e,force,id,{link:action.link?.name,dir});
        }
      }else if(id===13){
        const length=dist(hero,p);
        this.visual('palm',hero,Math.max(.01,length/1180),{length,dir});
        this.event(length/1180,()=>{
          this.visual('inner',p,.34,{row:0,size:radius*2.2,face,dir,kind:id});
          strike(p,radius);
        });
      }else if(id===14){
        for(let n=0;n<3;n++)this.event(.094*n,()=>{
          this.beat(action,n);
          if(target.hp>0&&dist(hero,target)<200){p.x=target.x;p.y=target.y}
          this.visual('inner',around(p,dir+Math.PI/2,13*(n-1)),n===2?.29:.155,{row:1,length:dist(hero,p),size:[109,132,175][n],face,dir,kind:id,sequence:n,paired:!!action.link});
          strike(p,radius,n===2);
        });
      }else if(id===15){
        for(let n=0;n<5;n++)this.event(.064*n,()=>{
          this.beat(action,n);
          const tilt=dir+n*TAU/5;
          const tip=around(p,tilt,radius*.42);
          this.visual('plum',tip,n===4?.41:.176,{dir:tilt,size:radius*1.27,sequence:n,from:angle(hero,tip),length:dist(hero,tip)});
          strike(tip,radius*.62,n===4);
        });
      }else if(id===16){
        hero.guard=Math.max(hero.guard,this.time+.25);
        hero.dash={x:hero.x,y:hero.y,at:this.time,a:dir,reach:Math.min(262,dist(hero,p)+32),kick:true,pierce:true};
        if(!action.link)this.visual('wind',hero,.3,{dir});
        const struck=new Set();
        for(let i=0;i<=9;i++)this.event(.025*i,()=>{
          if(!action.link&&i%3===0)this.visual('sweep',hero,.19,{dir:dir-.3,size:radius});
          for(const e of this.mobs)if(!struck.has(e)&&dist(e,hero)<=radius+e.r){
            this.damage(e,force,id,{link:action.link?.name,dir});struck.add(e);
          }
        });
      }else{
        if(action.link&&id===17)this.visual('linkForm',p,.46,{kind:'breaker',dir,size:radius*2,paired:true});
        else this.visual('crush',p,.49,{size:radius*2.2,dir});
        strike(p,radius);
      }
    });
  }
  cast(id,target){
    const pair=this.paired[id];
    if(pair){
      id=pair.id;
      if(!this.style?.repeating&&this.cds[id]>this.time)return;
    }
    if(id===2||id===26){castRays(this,id,target);return}
    if(id>=18){castArt(this,id,target);return}
    if(id>=12){this.castFirst(id,target);return}
    if(id===blinkId){startBlink(this,target);return}
    if(id===seekerId){launchBlades(this,target);return}
    if(id>=5){this.castSupport(id,target);return}
    const h=this.hero,art=arts[id],wind=art?.wind??.118;
    const origin={x:h.x,y:h.y},a=angle(h,target);
    const roaming=this.hunt&&!this.preview,wave=this.lane?.group;
    const add=Math.max(0,(this.status.points[id]||1)-1);
    const action=this.stance(id,target,a,wind,art ? .32 : .29);
    const mult=action.scale;
    if(!action.hold)this.visual('charge',origin,wind,{id,a,action:id===0?action:null});
    this.event(wind,()=>{
      if(action.cancelled||((id===3||id===4)&&wave!==this.lane?.group))return;
      if(art)this.onRelease?.(action);
      this.sound(action.link?'linkCast':'cast',id,action.a);
      const hit=(e,n,impact)=>this.damage(e,n*mult,impact?.link==='sun'?3:id,action.link?{link:action.link.name,...impact}:impact);
      if(roaming){origin.x=h.x;origin.y=h.y}
      if(id===0){
        const victim=this.aimSword(action);
        if(!victim)return;
        this.visual('cut',h,.285,{dir:action.a,power:true,
          endX:victim.x,endY:victim.y,lift:strikeHeight(victim),ride:this.p.ride});
        this.visual('taiji',victim,.445,{size:art.radius*2.1,dir:action.a});
        for(const e of this.mobs)if(dist(e,victim)<=art.radius+e.r)hit(e,e===victim?art.power:art.power*.72,{origin:victim});
      }else if(id===-1){
        const victim=target.hp>0?target:this.target(id);
        if(victim&&dist(victim,origin)<125){
          const tap=!this.reducedMotion&&!(victim.seal>this.time);
          if(tap)action.strikeAt=this.time;
          this.visual('cut',h,.225,{dir:a,tap,ride:this.p.ride,
            endX:victim.x,endY:victim.y,lift:strikeHeight(victim)});
          hit(victim,28,{dir:a,tap});
          if(this.status.points[6])this.event(.10,()=>hit(victim,19*this.status.points[6],{credit:6}));
        }else this.visual('cut',origin,.32,{dir:a});
      }else if(id===1){
        const point={x:target.x,y:target.y};
        const radius=Math.min(338,art.radius+9*add);
        for(let j=0;j<3;j++)this.event(j*.138,()=>{
          this.beat(action,j);
          this.visual('inkCut',point,j===2?.37:.24,{dir:a,radius,beat:j});
          this.mobs.forEach(e=>{if(dist(e,point)<=radius+e.r*.5)hit(e,art.power,{origin:point,last:j===2})});
        });
      }else if(id===3){
        const {radius,blastRadius,heal}=sunStats(this.status.points[id]);
        action.releaseAt=this.time;
        const sun=this.visual('sun',origin,.88,{radius,under:true,pulses:[],bursts:sunBursts(origin,radius)});
        const amount=Math.min(this.status.max-h.hp,heal);
        h.hp+=amount;if(amount)this.text(h,'+'+amount,'heal');
        this.event(sunHits[0],()=>{
          if(wave!==this.lane?.group){sun.done=true;return}
          sun.pulses.push(this.time);
          for(const e of this.mobs)if(e.hp>0&&dist(e,sun)<radius+e.r)hit(e,art.power,{origin:sun,last:false});
        });
        this.event(sunHits[1],()=>{
          if(wave!==this.lane?.group){sun.done=true;return}
          sun.pulses.push(this.time);
          // Test the positions after heat knockback. Each sun gets its own
          // hit and crit roll. Displacement starts after all nine checks.
          if(action.transcendent)inferno(this,action,sun.bursts,blastRadius,art.power*mult);
          for(const burst of sun.bursts){
            for(const e of this.mobs){
              if(e.hp<=0||dist(e,burst)>blastRadius+e.r)continue;
              hit(e,art.power,{origin:burst,sunIndex:burst.index,last:true});
            }
          }
        });
      }else{
        launchDragon(this,origin,action,hit);
      }
    });
  }
  aimSword(action){
    const h=this.hero,e=action.target;
    if(!e||e.hp<=0||dist(h,e)>=247)action.target=this.target(0);
    if(action.target)h.angle=action.a=angle(h,action.target);
    return action.target;
  }
  request(i,allowFinish=true){
    i=this.paired[i]?.id??i;
    if(this.lane?.parry||this.lane?.fury)return;
    if(this.state!=='fight'||(this.lane&&this.time<this.lane.entry))return;
    if(this.lane?.finishing)return;
    if(i===dashId&&allowFinish&&startFinish(this))return;
    if(this.cds[i]>this.time){this.notify('아직 운기 중이에요',.65);return}
    if(i===dashId){
      const h=this.hero,stick=this.input;
      const a=stick.x||stick.y?Math.atan2(stick.y,stick.x):h.angle;
      // An explicit dodge can interrupt a stationary cast. Already emitted
      // projectiles continue from their original release point.
      if(h.state?.hold||h.state?.id===blinkId||h.state?.id===22||h.state?.id===23){
        h.state.cancelled=true;
        this.fx=this.fx.filter(f=>f.action!==h.state);
        h.state=null;this.cooldown=this.time+.18;
      }
      const armed=armDodge(this);
      this.cds[dashId]=this.time+this.status.dash;
      if(h.combo)h.combo.cancelled=true;
      h.followThrough=null;
      h.dash={x:h.x,y:h.y,at:this.time,a,manual:true};
      if(armed){
        h.dash.reach=57;
        if(this.lane.dodge.path===3&&!stick.x&&!stick.y)h.dash.a=angle(this.boss,h);
      }
      h.guard=Math.max(h.guard,this.time+.45);
      if(this.bounty)bountyDodge(this);
      this.visual('wind',h,armed?.14:.31,{dir:h.dash.a});this.sound('dash');return;
    }
    if(!assigned(this.loadout,i)){this.notify('무공 메뉴에서 먼저 편성해 주세요',1.35);return}
    this.pending=i;this.until=this.time+1.8;
  }
  moveHero(dt){
    if(this.lane?.riposte&&advanceRiposte(this))return;
    const h=this.hero,old={x:h.x,y:h.y};
    const aim=this.input,controlled=!!(aim.x||aim.y);
    const roaming=this.hunt&&this.p.auto&&!controlled&&!this.preview;
    let closest,score=1e9;
    // navigate() already finds a live target for automatic field combat.
    if(!roaming||h.state?.id===54)for(const e of this.mobs){
      const d=dist(h,e)-(e===this.pursuit?18:0)+(this.arena?.vault?dist(e,this.arena.vault)*.72:0);
      if(e.hp>0&&d<score){closest=e;score=d}
    }
    this.pursuit=closest;
    if(this.hunt&&(controlled||!this.p.auto)&&this.hunt.focus){
      this.hunt.focus=null;this.hunt.prey=null;this.hunt.vx=this.hunt.vy=0;
    }
    const act=h.state;
    if(act?.id===blinkId){
      if(act.auto&&(controlled||!this.p.auto||!this.p.autoArts[blinkId]||!assigned(this.loadout,blinkId)))act.stop=true;
      stepBlink(this,act);return;
    }
    if(act&&this.time>=act.at+act.wind+(act.id===54?techniques[54].span:act.hold||.21))h.state=null;
    if(h.state?.hold){
      h.moving=false;
      if(act.leap&&!act.landedAt){
        const {start,end,span}=act.leap;
        const k=unit((this.time-act.releaseAt)/span),v=k*(1.3-.3*k);
        h.x=start.x+(end.x-start.x)*v;
        h.y=start.y+(end.y-start.y)*v;
        this.contain(h);
      }
      if((act.id===2||act.id===4||act.id===26||act.id===48)&&this.time<=act.at+act.wind){
        if(act.target.hp<=0)act.target=this.target(act.id,this.hunt?.focus)||act.target;
        if(act.target.hp>0&&dist(h,act.target)>32)h.angle=act.a=angle(h,act.target);
      }
      return;
    }
    if(h.dash){
      const d=h.dash,k=unit((this.time-d.at)/(d.span||.177));
      const advance=d.art===23?k*(.55+.45*k):1-(1-k)**2;
      Object.assign(h,around(d,d.a,(d.reach??171)*advance));h.angle=d.a;
      if(k>=1)h.dash=null;
    }else if(h.state?.id===54&&(controlled||this.p.auto&&closest)){
      const dir=controlled?Math.atan2(aim.y,aim.x):angle(h,closest);
      if(controlled||dist(h,closest)>32)Object.assign(h,around(h,dir,this.status.speed*dt*1.15));
    }else if(roaming){
      const steer=navigate(this,dt);
      if(steer){
        const pace=h.state?.id>=0?.76:1;
        h.x+=steer.x*this.status.speed*dt*pace;h.y+=steer.y*this.status.speed*dt*pace;
        if(!h.state)h.angle=Math.atan2(steer.y,steer.x);
      }
    }else if(controlled||(this.p.auto&&closest&&dist(h,closest)>(this.lane&&closest.boss?112:63+closest.r*.55))){
      const dir=controlled?Math.atan2(aim.y,aim.x):angle(h,closest);
      const v=this.status.speed*dt*(h.state?.id>=0?.39:1);
      Object.assign(h,around(h,dir,v));
      if(!h.state)h.angle=dir;
    }
    this.contain(h);
    if(h.state?.id===0&&this.time<=h.state.at+h.state.wind)this.aimSword(h.state);
    const d=dist(h,old);
    h.moving=d>.02;h.stride+=d/72;
    if(this.time>this.until)this.pending=-1;
    if(h.dash||this.cooldown>this.time||(!closest&&!roaming))return;
    if(replayArt(this))return;
    // Let a wide rank get into the portrait frame before the first ranged
    // auto-cast. Never delay manual input, a boss or a chase after a straggler.
    if(this.lane&&this.info.crowd&&this.p.auto&&!controlled&&this.pending<0&&
       this.mobs.length>12&&dist(h,closest)>490-25*this.info.crowd)return;
    const field=roaming&&this.hunt;
    const group=field?.focus;
    // Save single-target finishers for stragglers. Use a quick basic hit
    // instead of charging another volley for one weakened opponent in reach.
    const close=field?.prey&&dist(h,field.prey)<=154;
    // A normal auto pass visits each equipped slot once in formation order.
    // Out-of-range and unavailable arts don't block the next ready slot.
    const distant=field&&(!group?.live||!close);
    const options=this.p.auto?activeDeck(this.loadout).filter(id=>{
      if(id===null||this.paired[id]?.partner===id||!this.loadout.autoArts[id]||this.cds[id]>this.time||controlled&&id===blinkId)return false;
      if(!distant)return true;
      if(!group?.live||!field.prey||id!==blinkId&&id!==seekerId&&!canPursue(id))return false;
      return dist(h,field.prey)<=techniques[id].range+field.prey.r;
    }):[];
    if(!distant)options.push(-1);
    if(group?.live===1&&field.prey?.hp<=Math.round(28*this.status.attack)&&close)options.unshift(-1);
    if(this.pending>=0)options.unshift(this.pending);
    for(const i of options){
      if(i>=0&&(!assigned(this.loadout,i)||this.cds[i]>this.time))continue;
      if(i===8&&i!==this.pending&&!this.mobs.some(m=>m.cast&&!m.cast.done))continue;
      if(i===9&&i!==this.pending&&h.hp>this.status.max*.85&&this.cds.filter((d,n)=>this.paired[n]?.partner!==n&&d>this.time+2).length<2)continue;
      // -1 also represents a basic attack, never a queued manual cast.
      const manual=i>=0&&i===this.pending;
      // Get close enough for both the hero and the group to be visible.
      if(!manual&&distant&&i!==blinkId&&i!==seekerId&&!canPursue(i))continue;
      const target=manual&&(i===8||i===9)?h:this.target(i,manual?null:group);
      if(!target)continue;
      if(i===this.pending)this.pending=-1;
      this.cast(i,target);
      if(i===blinkId)h.state.auto=!manual;
      break;
    }
  }
  updateFoe(e,dt){
    if(e.intruder)return stepIntruder(this,e,dt);
    if(e.rare)return stepRare(this,e,dt);
    if(e.ore||e.bound>this.time){e.slide=null;return}
    const h=this.hero,d=dist(e,h),kind=enemies[e.kind],t=this.time;
    if(e.frozen>t||displace(this,e))return;
    if(e.guest&&moveGuest(this,e,dt))return;
    if(this.arena&&!this.arena.archive){arenaFoe(this,e,dt);return}
    if(e.home&&patrol(this,e,dt,d))return;
    if(e.chief&&d<412&&this.lane.sighted==null){
      this.lane.sighted=t;
      if(this.live&&!e.fury&&(!this.trial||this.relay))this.sound('arrival',e.chief.map);
    }
    if(this.lane&&e.camp&&!e.camp.awake){
      if(d>237&&e!==this.pursuit)return;
      e.camp.awake=true;
    }
    if(e.boss&&this.lane){bossStep(this,e,dt);return}
    const pace=e.eliteKind===1?.58:this.second&&e.boss ? .66 : 1;
    if(!e.cast&&e.hp>0&&d<=kind.range&&t>=e.next&&t>=this.nextEnemy){
      const impact=t+kind.charge*pace;
      const p=e.kind===1?{x:h.x,y:h.y}:around(e,angle(e,h),e.kind===3?43:29);
      e.cast={...p,at:t,impact,radius:e.eliteKind===2?83:[47,53,72,105][e.kind],done:false};
      e.angle=angle(e,h);this.nextEnemy=t+.15;e.next=impact+pace*(e.boss?.98:1.8);
    }
    const c=e.cast;e.moving=false;
    if(c){
      if(!c.done&&t>=c.impact){
        c.done=true;this.visual('danger',c,.34,{size:c.radius,kind:e.kind,dir:e.angle,region:e.region});
        if(dist(h,c)<c.radius+h.r*.35){
          this.hurtHero(kind.power*(e.eliteKind===2?1.7:1),e);
        }
      }
      if(t>c.impact+.24)e.cast=null;
    }else if(t>e.wake&&d>kind.range*.77){
      e.angle=angle(e,h);
      const v=e.speed*dt/pace;
      e.stride+=v/66;e.moving=true;
      Object.assign(e,around(e,e.angle,v));
    }
    this.contain(e);
  }
  separate(){
    if(this.arena?.mine)return; // Each guardian is anchored to its vein.
    // Distant patrols cannot collide with a charging pack.
    const bodies=this.hunt?.extra?this.mobs.filter(e=>!e.home||e.camp.awake):this.mobs;
    const grid=(this.endless||this.hunt&&bodies.length>56)&&crowdBins(this),near=grid&&[];
    for(let i=0;i<bodies.length;i++){
      const a=bodies[i];
      if(a.home&&!a.camp.awake)continue;
      if(grid)neighbors(grid,a,i,near);
      for(let n=-1;n<(grid?near.length:i);n++){
        const j=grid&&n>=0?near[n]:n;
        if(j<0){
          if(this.hero.state?.leap&&!this.hero.state.landedAt)continue;
          // A piercing step must pass through a body, not herd it past the second cut.
          if(this.hero.dash?.pierce)continue;
          // Pass through the striker without dragging it across the road.
          if(this.lane?.dodge?.zone.boss===a||this.lane?.riposte?.boss===a)continue;
        }
        const b=j<0?this.hero:bodies[j];
        const dx=a.x-b.x,dy=a.y-b.y,r=a.r+b.r;
        if(Math.abs(dx)>r||Math.abs(dy)>r)continue;
        const d=Math.sqrt(dx*dx+dy*dy)||.1;
        if(d>=r)continue;
        const k=(r-d)/d;
        // A carried enemy must not shove a knockback-immune boss through separation.
        const fixedA=a.frozen>this.time||a.windBrace>this.time||!!((a.master||a.chief||a.cast?.legs?.length)&&a.cast);
        const fixedB=j<0||b.frozen>this.time||b.windBrace>this.time;
        if(fixedA&&fixedB)continue;
        const frac=fixedB?1:fixedA?0:a.boss?.1:b.boss?.9:.5;
        a.x+=dx*k*frac;a.y+=dy*k*frac;
        if(j>=0){b.x-=dx*k*(1-frac);b.y-=dy*k*(1-frac);this.contain(b)}
      }
      this.contain(a);
    }
  }
  finishLane(finishing=null){
    if(this.state!=='fight')return;
    if(this.bounty?.window){
      // A lethal blow during a wind-up ends the encounter without a failed input.
      this.bounty.window=null;
      this.bounty.attempts--;
    }
    this.lane.riposte=null;this.lane.dodge=null;
    this.trance.active=null;
    this.state='clear';this.lane.stop=this.time;
    const cut=chapterDefeated(this)?beginDefeat(this,finishing,this.relay?null:rollGateGear(this.p)):null;
    this.finish=this.time+(cut?.span??.75);
    if(!cut)this.sound('up');
    if(!cut?.struck&&this.boss?.hp<=0&&!this.reducedMotion){
      const e=this.boss;
      this.visual('finisher',e,.58,{y:e.y-strikeHeight(e),dir:e.recoil?.dir??angle(this.hero,e)});
      this.hold=Math.max(this.hold,.042);
      this.shake=Math.max(this.shake,5.6);
      // No more flight simulation after victory. Let airborne dragons peel away.
      for(const f of this.fx)if(f.type==='dragon'&&f.impactAt===undefined){
        f.withdraw=true;f.impactAt=this.time;
      }
    }
  }
  tick(dt){
    if(this.state!=='fight'&&this.state!=='clear')return;
    if(this.lane?.parry){stepCounter(this,dt);return}
    if(this.lane?.finishing){stepFinish(this,dt);return}
    if(this.boss?.furyReady)enterFury(this);
    if(this.lane?.fury){advanceFury(this,dt);return}
    // Stop the poses on impact, but count elapsed time toward the active trial deadline.
    if(this.hold>1e-6){
      this.hold=Math.max(0,this.hold-dt);
      if(this.lane&&this.state==='fight'){
        this.lane.frozen+=dt;
        if(!remaining(this)){this.state='lost';this.reason='시간 초과'}
      }
      return;
    }
    if(this.relay&&this.lane.poise.reserve&&this.boss.brokenUntil>this.time&&this.state==='fight')dt*=relaySlow;
    if(this.lane?.riposte&&this.state==='fight')dt*=counterSpeed(this);
    // The winning tick has already locked the score and stopped the deadline.
    // Slow only the first part of the boss defeat, then ease back to full speed.
    if(this.state==='clear'&&this.boss?.hp<=0&&!this.reducedMotion){
      const k=unit((this.time-this.lane.stop)/.18);
      dt*=.24+.76*k*(2-k);
    }
    if(this.hunt&&!this.reducedMotion&&this.fieldSlow>this.time)dt*=.45;
    this.time+=dt;this.ticks++;
    const t=this.time;
    this.shake=Math.max(0,this.shake-dt*33);
    this.fx=this.fx.filter(f=>f.at+f.duration>t&&!f.done);
    if(this.state==='clear'){
      for(const f of this.fx)if(f.type==='dragon'&&f.impactAt!==undefined&&f.progress!==undefined)stepDragon(this,f,dt,strikeHeight);
      if(this.lane.defeat)stepDefeat(this);
      if(t>=this.finish)this.state='won';
      return;
    }
    if(this.lane){
      if(t<this.lane.entry){entrance(this,dt);followPartner(this,dt);return}
      if(!remaining(this)){this.state='lost';this.reason='시간 초과';return}
    }
    if(this.relay){
      // Run the opener before even an instant automatic/companion hit.
      if(this.live&&!this.lane.counterSeen&&!this.lane.turn){
        this.boss.next=t;
        bossStep(this,this.boss,dt);
        if(this.lane.parry)return;
      }
      const meter=this.lane.poise;
      if(meter.reserve&&this.boss.brokenUntil&&this.boss.brokenUntil<=t)meter.reserve=0;
    }
    if(this.endless)advanceEndless(this);
    if(this.bounty)stepBounty(this,dt);
    if(this.hunt&&!this.preview){stepField(this,dt);replenish(this)}
    this.moveHero(dt);
    stepSignature(this);
    followPartner(this,dt);
    for(let i=0;i<this.tickets.length;){
      if(this.tickets[i].when>t){i++;continue}
      this.tickets.splice(i,1)[0].fn();
    }
    for(const f of this.fx){
      if(f.collide)bump(this,f);
      if(!this.reducedMotion&&t>=(f.nextSmoke??f.at+.04)&&
        f.type==='seeker'){
        this.visual('mist',f,.38,{warm:false,dir:f.dir,lift:38,size:81});
        f.nextSmoke=t+.05;
      }
      if(f.type==='setShot'&&f.rig){
        stepSpirit(f,t,this.reducedMotion);
      }else if(f.type==='charge'&&this.hunt){
        f.x=this.hero.x;f.y=this.hero.y;
      }else if(f.type==='beam'){
        stepRay(this,f,strikeHeight);
      }else if(f.type==='volley'||f.type==='whirlwind'){
        f.step(t);
      }else if((f.type==='linkForm'||f.type==='linkFan')&&f.seek){
        f.seek();
      }else if(f.type==='rite'){
        stepArt(this,f);
      }else if(f.type==='seeker'){
        guideBlade(this,f,dt);
      }else if(f.type==='dragon'){
        stepDragon(this,f,dt,strikeHeight);
      }
    }
    for(const e of this.mobs)if(e.hp>0&&(e.burn||e.frozen))updateElements(this,e);
    if(this.trance.active)stepTrance(this);
    this.mobs=this.mobs.filter(e=>e.hp>0);
    if(this.lane?.poise)stepBreak(this);
    for(const e of this.mobs){
      // Stagger the patrol steps of distant sleeping groups. Aggro, active
      // movement, damage and ability timers still run on the combat clock.
      if(e.home&&!e.camp.awake&&this.hunt.extra&&
          (Math.abs(e.x-this.hero.x)>405||Math.abs(e.y-this.hero.y)>680)){
        if((this.ticks+e.patrolTick)%8===0)this.updateFoe(e,dt*8);
      }else this.updateFoe(e,dt);
    }
    if(this.endless)refillEndless(this);
    else if(this.lane)resolve(this);
    this.trial?.refill?.(this);
    if(this.ticks%2===0)this.separate();
    if(this.arena){
      updateArena(this);
      if(this.state==='lost')return;
    }
    const follow=1-Math.exp(-dt*(this.hero.state?.id===blinkId&&!this.reducedMotion?14:8));
    let aim=this.hero.x;
    if(this.hunt?.extra&&!this.reducedMotion){
      // A small horizontal lead keeps approaching packs in the narrow viewport.
      const f=this.hunt,c=this.p.auto&&!this.input.x&&!this.input.y&&f.focus;
      const lead=c?clamp((c.x-this.hero.x)*.38,-3*f.extra,3*f.extra):0;
      f.look+=(lead-f.look)*(1-Math.exp(-dt*3.5));
      aim+=f.look;
    }else if(this.endless)aim=W/2;
    else if(this.arena)aim=this.arena.x;
    else if(this.lane){
      const boss=this.boss?.hp>0&&this.boss,lead=(boss||this.pursuit)?.x??this.hero.x+230;
      // Keep the front rank in view. A rushing boss can cross behind the hero.
      const margin=boss?0:this.info.crowd*3;
      // Lead into the next pack, then let the camera settle on the melee.
      // Keep the duel framing when the target can rush behind the hero.
      const offset=boss||this.trial?clamp((lead-this.hero.x)*.49,boss?-172:65,172):
        clamp((lead-this.hero.x)*.82+margin*2,88+margin,262+margin);
      aim=Math.min(this.lane.end-130,this.hero.x+offset);
    }
    this.camera.x+=(aim-this.camera.x)*follow;
    this.camera.y+=((this.lane?this.lane.midY:this.hero.y-26)-this.camera.y)*follow;
    if(this.hero.hp<=0){
      if(!this.lane){lostField(this);recover(this);return}
      this.lane.stop=t;this.state='lost';this.reason='체력 소진';
    }else if(!this.mobs.length&&!this.endless){
      if(!this.lane)return;
      if(this.arena||laneClear(this))this.finishLane();
    }
  }
}

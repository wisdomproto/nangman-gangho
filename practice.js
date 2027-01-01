import {growthSheets} from './field-memory.js';
import {loadArt} from './actors.js';
import {floorSheet,heavyArt} from './breakage.js';
import {aspectArt} from './attire.js';
import {ascents,hasTranscendence} from './transcend.js';
import {prepareAscent} from './transcendent-art.js';
import {pairs} from './links.js';
import {previewHD} from './hd-effects.js';
import {Battle} from './combat.js';
import {impactArt} from './impact-art.js';
import {paint} from './render.js';
import {blinkId,seekerId,techniques,sunStats,isSupport} from './codex.js';
import {artScale} from './masters.js';
import {seeking,sheets,spiritSheet} from './technique-effects.js';

export const battleArt=[...growthSheets,'fall-bursts',...aspectArt,...impactArt,'frost-wing','silk-bell','sword-dance','ink-blades','tiger-leap','wingbeats','twin-spirits','body-arts','young','jade','lord','mounts','foes','cast','objects','badges','vault','arsenal','navigation','courtyard','groundA','groundB','groundC','forces','gold-dragon','dragon-hunt','dragon-palm','dragon-burst','nine-suns','solar-burst','hostile','night','snowgate','summit','bamboo','tales','fort','horizons','highways','ultimates','omens','ascension','meridians','impacts','resonance','qi','blink','seeker','slam-peak','fissure','glacier','thunder','sword-aura','whirlwind','wind-core','wind-kick','meridian-rays','prism',spiritSheet,...sheets];

// Run actual attacks in a private sparring match. Its experience, loot, skill
// timers and opponents never enter the saved campaign.
export function practice(el,p,battle,id,variant,sound=()=>{},boss=false,mode){
  const data={...p,step:battle.info.map*10,owned:p.owned.slice(),auto:false};
  const comparing=mode==='transcend'||mode==='ordinary';
  const ascended=comparing?mode==='transcend':hasTranscendence(p,id);
  const joined=mode==='link'?pairs.find(q=>q.id===id):null;
  const pairArt=previewHD(id,comparing||ascended,joined);
  if(heavyArt(id))loadArt([floorSheet(battle.info.map)]).catch(()=>{});
  // Let a cold preview start on the actual first cel. The live battle
  // clock is independent, and optional artwork can never block the menu.
  const loading=ascended?prepareAscent(id):joined?.id===44||id===38||id===39?pairArt:null;
  let waitUntil=loading?performance.now()+800:0;
  loading?.then(()=>{waitUntil=0});
  if(mode&&!comparing)data.damageNumbers=false;
  data.owned[id]=Math.max(1,data.owned[id]);
  if(isSupport(id)){
    data.preset=0;
    data.decks=[[id,...Array(7).fill(null)]];
  }
  const g=new Battle(data,undefined,sound),h=g.hero;
  if(mode)g.setLinks(joined?[joined]:[]);
  const ray=id===2||id===26,dragon=id===4,sun=id===3;
  const dir=[0,2,4,26,44,50].includes(id)?variant*Math.PI/4:0,distance=dragon?378:id===0?130:id>=12?Math.min(174,techniques[id].range-18):200;
  if(comparing)g.previewAscent=ascended?id:null;
  g.preview=true;g.reducedMotion=battle.reducedMotion;
  const center={x:980,y:mode||battle.poseOnly||sun||dragon||ray||id===44||id>=48&&id!==52?835:365};
  const dx=Math.cos(dir)*distance,dy=Math.sin(dir)*distance;
  const pursuit=[
    [[66,-29],[106,20],[150,-8]],
    [[26,-37],[92,34]],
    [[124,0]]
  ];
  const homing=[30,38,39,48,51].includes(id);
  const lineTargets=id===2?[[124,0],[247,-48],[286,56],[401,-48],[444,11],[503,98],[549,-108]]:
    [[124,0],[211,4],[297,-4],[389,0],[256,-69],[332,68]];
  // After the first shove the right-hand target sits between two
  // suns. The close target stays in the gap. Both use normal combat.
  const sunRadius=sun?sunStats(g.status.points[id]).radius:0;
  const dragonTargets=[[0,0],[67,-119],[70,111],[-318,107],[-411,-94],[-170,-125],[-143,117],[-252,-27]];
  const offsets=ray||dragon?(dragon?dragonTargets:lineTargets).map(([d,l])=>{
    const reach=dragon?d:d-distance;
    return [reach*Math.cos(dir)-l*Math.sin(dir),reach*Math.sin(dir)+l*Math.cos(dir)];
  }):sun?[[.65,.055],[.236,.469],[-.12,.16],[-.67,-.07],[-.28,-.4],[.42,-.4]]
    .map(([x,y])=>[x*sunRadius,y*sunRadius]):id===50?Array.from({length:18},(_,i)=>{
    const theta=dir+i*Math.PI/3,reach=[103,226,351][Math.floor(i/6)];
    return [Math.cos(theta)*reach-dx,Math.sin(theta)*reach*.91-dy];
  }):id===48?[
    [[48,0],[129,-78],[221,52],[207,-144],[299,-30]],
    [[29,-65],[234,34]],
    [[154,0]]
  ][variant]:id===43?[[0,0],[-89,-24],[108,43],[193,-31],[261,12]]:
    id===49?[[0,0],[147,96],[234,-89],[-96,117],[-135,-45],[53,-128]]:id===52?[[0,0],[-88,12],[16,-27]]:homing?[
    [[105,-32],[66,61],[189,33],[214,-63]],
    [[125,-59],[64,79]],
    [[145,0]]
  ][variant]:[
    [[0,0],[74,-46],[89,43]],[[0,0],[122,-44],[98,35],[-81,21],[-42,-49]],
    [[-70,0],[8,0],[86,0],[164,0]],null,[[0,0],[91,-46],[113,40],[-87,29]],
    [[0,0],[86,26],[-73,34],[0,-39]],[[0,0],[60,-15]],[[0,0],[77,10],[150,0]],
    [[160,0]],[[160,0]],
    [[-66,-17],[38,12],[122,-31],[197,0]],pursuit[variant],
    [[0,0],[-61,-52],[-43,59]],[[0,0],[46,-50],[-22,43]],[[0,0],[39,31]],
    [[0,0],[54,-37],[66,39],[-54,26],[-42,-52]],[[0,0],[-70,-23],[51,20]],
    [[0,0],[85,-30],[-67,47],[45,59]]
  ][id]||[[0,0],[66,49],[97,-74],[171,13],[230,78],[-53,-68],[-23,91]];
  const offset=dragon?207:ray?(id===2?315:234):0;
  const start={
    x:offset?center.x-Math.cos(dir)*offset:id===40?center.x-190:id===50?center.x:id===0||id===44?center.x-dx/2:id===48?center.x-144:id===blinkId?center.x-202:id===seekerId?center.x-185:
      id===1?center.x-189:id===3||id===8||id===9?center.x:center.x-136,
    y:offset?center.y-Math.sin(dir)*offset:id===0||id===44?center.y-dy/2:center.y
  };
  const framing=mode&&({12:632,14:590,16:710,17:776,22:730,24:783,27:1004,30:850,31:842,36:924,40:1020,44:1370})[id];
  const prismRoom=id===2&&(ascended||comparing);
  const size=prismRoom?950:framing?framing:sun?984:dragon?(boss?956:1066):ray?(id===2?894:698):id===41?862:id===54?782:id===28?799:id===40?794:id===50?1210:id===48?900:id===44?Math.max(822,434*el.width/el.height):id===53?991:id===51?946:id===1?895:id===49?977:id>=18?Math.max(homing?795:678,techniques[id].radius*2.67+102):id===0?574:[1,2,3,4].includes(id)?710:525;
  const vh=size*el.height/el.width;
  const lift=framing?({17:82,24:80,27:12,30:76,31:19,36:45,40:38,44:68}[id]??30):dragon?27:sun?35:ray?25:id===44?75:id===41?114:id===40?78:id===48?112:id===53||id===51?69:id===blinkId||id===seekerId?29:42;
  const box={slam:id===44,x:center.x-size/2+(id===54&&!battle.poseOnly?65:framing&&id===40?64:0),y:center.y-vh*.5-lift,vw:size,vh,solo:battle.poseOnly};
  if(prismRoom){
    // A downward shot needs room above the shoulder for the whole wheel.
    box.y-=Math.sin(dir)*77;
    box.x-=Math.cos(dir)*15;
  }
  // Rotate the sparring targets around the actor rather than rotating
  // the canvas. Pursuit and retargeting still determine the later blows.
  const turn=box.solo?(battle.poseDirection||0)*Math.PI/4:0;
  const cos=Math.cos(turn),sin=Math.sin(turn);
  let elapsed=0,remaining=0;
  function reset(){
    Object.assign(h,start,{angle:dir+turn,hp:g.status.max,state:null,dash:null,guard:0,counter:null,combo:null});
    g.fx=[];g.tickets=[];g.mobs=[];g.reactionReady={};h.followThrough=null;g.hold=0;h.shieldUntil=0;g.state='fight';g.cooldown=Infinity;
    for(const [ox,oy] of boss?[[0,0]]:offsets){
      const x=(sun?0:dx)+ox,y=(sun?0:dy)+oy;
      const e=g.spawn({x:start.x+x*cos-y*sin,y:start.y+x*sin+y*cos},boss?3:id===4?2:0,boss,5);
      e.hp=e.max=Math.round((id>=18||[1,2,3,4].includes(id)?2800:840)*g.status.attack);e.next=Infinity;
      if(boss){e.size=119;e.r=39}
      if(!boss&&seeking.has(id)){e.wake=g.time+.1;e.speed=87}
      if(boss||dragon||id>=48&&id!==52){
        // Even a late-game build with high critical damage must see the
        // second volley and the return trip. Only the sparring targets scale.
        const defense=(boss?8480:6100)*(1+g.status.crit*(g.status.critPower-1));
        e.hp=e.max=Math.ceil(defense*g.status.attack*artScale(id,g.status.points[id]));
      }
    }
    if(id===26&&!boss){
      // Two kills followed by a sturdy blocker and an untouched back row.
      for(const e of g.mobs.slice(0,2))e.hp=e.max=1;
    }
    if(id===43&&!boss){
      // Show the frost shell first, then let the following column break it.
      g.mobs[1].hp=g.mobs[1].max=Math.ceil(1.8*techniques[id].power*g.status.attack*artScale(id,g.status.points[id]));
    }
    if(sun){
      // Keep the dummies alive through the heat wave and one critical
      // explosion, so the next overlapping hit can still be observed.
      const hit=techniques[id].power*artScale(id,g.status.points[id])*g.status.attack;
      const hp=2*Math.round(hit*g.status.critPower)+1;
      for(const e of g.mobs)e.hp=e.max=Math.max(e.max,hp);
      h.hp=Math.max(1,h.hp-sunStats(g.status.points[id]).heal);
    }
    if(id===9||id===31||id===49)h.hp=Math.floor(g.status.max*.5);
    if(id===seekerId){
      // In the two-enemy setup blades 1 and 3 start on the same foe.
      // A real first hit knocks it out while the last blade is en route.
      const hp=Math.ceil(4*techniques[id].power*artScale(id,g.status.points[id])*g.status.attack*g.status.critPower);
      for(const e of g.mobs){e.wake=g.time+.18;e.speed=142;e.hp=e.max=hp}
      if(variant===1)g.mobs[0].hp=g.mobs[0].max=1;
    }
    if(id===54&&!box.solo){
      g.input.x=1;
      g.event(1.18,()=>{g.input.x=0});
    }
    if(ascended||comparing){
      // Keep both previews alive for the last hit, even on an all-crit build.
      const hits={4:5,48:82,3:7,2:12,50:13}[id]||1;
      const hp=Math.ceil(techniques[id].power*g.status.attack*artScale(id,g.status.points[id])*g.status.critPower*hits);
      for(const e of g.mobs)e.hp=e.max=Math.max(e.max,hp);
    }
    g.cds.fill(0);
    const pair=g.paired[id];
    if(pair)for(const e of g.mobs)if(e.hp>1)e.hp=e.max=Math.ceil(e.max*pair.force);
    const primary=g.mobs[0];
    g.cast(id,primary);g.cooldown=Infinity;
    if(!boss&&homing&&variant===1){
      // A simulated ally takes the first enemy out mid-flight. Real tracking
      // code decides which live enemy to turn towards and when to land.
      g.event(techniques[id].wind+.19,()=>{primary.hp=0;g.visual('fade',primary,.29,{
        actor:primary,dir:0,side:1,travel:34,lift:17})});
    }
    if([8,29].includes(id))g.event(.66,()=>g.hurtHero(20,id===29&&!boss?g.mobs.at(-1):g.mobs[0]));
    elapsed=0;
  }
  reset();
  const art=techniques[id];
  const linger=joined?.id===36?3.38:id===3?2.45:id===44?2.65:[37,45,49,50].includes(id)?art.span+1.86:1.8;
  const cycle=box.solo?art.wind+(id===blinkId?.91:id===34?.86:id===54?art.span:art.hold||.34)+.14:
    Math.max(ascended||comparing?ascents[id]?.cycle||0:0,linger,(art.span||0)+art.wind+.52);
  function play(dt){
    if(waitUntil&&performance.now()<waitUntil)dt=0;
    if(elapsed>=cycle)reset();
    remaining+=dt;
    while(remaining>=1/120){g.tick(1/120);remaining-=1/120}
    elapsed+=dt;paint(el,null,g,el.width,el.height,box);
    return elapsed;
  }
  return Object.assign(play,{cycle});
}

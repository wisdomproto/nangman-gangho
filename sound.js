// The battle score and the two mono effects banks have independent buses.
// skills.mp3 holds 1.5 s attack/contact pairs. See tools/skill_audio.py.
let audio,music,bed,mix,effects,enabled=false,withMusic=true,withEffects=true;
let loading,bank,giftCue,combatBank,sequence=0,heavyUntil=0,retryCombatAt=0;
// combat-cues.mp3 • slots 0–14 are keyed by the lead, then three
// ambushes, a critical, a boss defeat and the elite treasure flourish.
const leadSlots=[12,14,16,17,22,24,27,30,31,36,26,4,40,44,2];
function loadCombat(){
  if(combatBank||audio.currentTime<retryCombatAt)return;
  combatBank=fetch('/murim/combat-cues.mp3')
    .then(r=>{if(!r.ok)throw Error('combat audio');return r.arrayBuffer()})
    .then(raw=>audio.decodeAudioData(raw))
    .catch(()=>{combatBank=null;retryCombatAt=audio.currentTime+15;return null});
}
function loadGift(){
  return giftCue??=fetch('/murim/gift.mp3')
    .then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()})
    .then(raw=>audio.decodeAudioData(raw)).catch(()=>{giftCue=null;return null});
}
const voices=new Set(),recent=new Map();
const intervals={critical:.16,linkHit:.092,impact:.043,shatter:.092,rupture:.092};
const windup=[
  [58,[1,27,36,42,43,48,53]],       // suspended steel
  [59,[5,31,39]],              // inward pull
  [60,[3,37,44,45,49,50]],           // fire
  [61,[4,38,41,47,51]]            // low resonance
];
export function preloadCues(){
  if(!loading)loading=fetch('/murim/skills.mp3').then(r=>{
    if(!r.ok)throw Error('audio '+r.status);
    return r.arrayBuffer();
  }).catch(()=>{loading=null;return null});
  return loading;
}
// Keep the score on the music bus so a new phase never cuts off a skill sound.
const tracks={
  fury:{file:'fury',level:1.05},
  field:{file:'bamboo',level:1},pass:{file:'pass',level:1},boss:{file:'summit',level:1.14},trance:{file:'trance',level:1.14}
};
let theme='field',change=0,currentBurst,finishedBurst;
// Only the current chapter has an ambient buffer. Keep it through a gate
// transition and fade it below the music during a boss or trance.
let region=-1,air=null,riseBank,debutBank;
const intensity=[.20,.22,.26,.11,.28,.29,.14,.26,.29,.26];
function clip(file){
  return fetch('/murim/'+file+'.mp3').then(r=>{
    if(!r.ok)throw Error('missing '+file);
    return r.arrayBuffer();
  }).then(data=>audio.decodeAudioData(data));
}
// One small bank per boss. The three regions contain the entrance, the
// reversed breath and the material strike. Only the active gate is decoded.
let chapterAudio,focusBus,focusFilter;
function armChapter(id){
  if(id==null){chapterAudio=null;return}
  if(chapterAudio?.id===id&&!(audio.currentTime>chapterAudio.retry))return chapterAudio;
  const chapter={id,retry:Infinity};
  chapter.buffer=clip('turn-'+(id+1)).catch(()=>{chapter.retry=audio.currentTime+15;return null});
  return chapterAudio=chapter;
}
function submerge(t,seconds){
  for(const [control,level,restore] of [[focusBus.gain,.23,1],[focusFilter.frequency,750,21000]]){
    control.cancelScheduledValues(t);
    control.setTargetAtTime(level,t,.022);
    control.setTargetAtTime(restore,t+seconds,.052);
  }
}
function material(name,id,pan,t){
  const bank=armChapter(id),stamp=sequence;
  const rise=name==='turn',heavy=name==='reversal',echo=name==='recoil';
  const arrival=name==='arrival',accent=heavy||echo;
  if(rise)submerge(t,.46);
  if(heavy)submerge(t,.09);
  if(!echo)duck(t,true);
  bank.buffer.then(buffer=>{
    if(bank!==chapterAudio||stamp!==sequence||!enabled||!withEffects||document.hidden||audio.currentTime-t>.21)return;
    if(!buffer){
      if(heavy)sample(44,true,.56,.82,0);
      if(rise)sound('counter');
      return;
    }
    const now=audio.currentTime,src=audio.createBufferSource(),gain=audio.createGain();
    src.buffer=buffer;
    const pitch=arrival?1.17:echo?1.37:rise?1.13:1;
    const length=heavy?1.995:echo?.29:rise?.495:arrival?1.14:1.98;
    src.playbackRate.value=pitch;
    src.connect(gain);
    const volume=heavy?.98:echo?.38:rise?.59:arrival?.53:.84;
    gain.gain.setValueAtTime(volume,now);
    gain.gain.setTargetAtTime(0,now+length/pitch*(echo?.52:.79),length/pitch*.059);
    // This cue bypasses the muffled bed but still obeys the master switch,
    // effects mute, limiter, visibility changes and scene cancellation.
    if(pan&&audio.createStereoPanner){
      const p=audio.createStereoPanner();
      p.pan.value=pan*(rise?.36:-.19);gain.connect(p).connect(mix);
    }else gain.connect(mix);
    const voice={node:src,gain,priority:4};
    voices.add(voice);src.onended=()=>voices.delete(voice);
    src.start(now,accent?2.5:rise?2:0,length);
  });
}
// Independent one-shots. A muted game must still mark the actual art release.
function loadDebut(){
  return debutBank??=clip('debut').catch(()=>{debutBank=null;return null});
}
function debutCue(chest,accent){
  const at=audio.currentTime;
  loadDebut().then(buffer=>{
    if(!buffer||!enabled||!withEffects||document.hidden||audio.currentTime-at>.15)return;
    const node=audio.createBufferSource(),gain=audio.createGain();
    node.buffer=buffer;
    node.playbackRate.value=accent?.91:1;
    gain.gain.value=chest?.72:.68;
    node.connect(gain).connect(effects);
    node.start(audio.currentTime,chest?1.6:0,chest?2.3:1.4);
  });
}
function stopAir(){
  if(air?.node){
    const {node,gain}=air,t=audio.currentTime;
    gain.gain.setTargetAtTime(0,t,.085);
    node.stop(t+.46);
  }
  air=null;
}
function atmosphere(){
  if(!audio||!enabled||!withEffects||document.hidden||!intensity[region])return stopAir();
  const volume=intensity[region]*(theme==='field'?1:theme==='pass'?.68:.28);
  if(air?.id===region){
    air.volume=volume;
    air.gain?.gain.setTargetAtTime(volume,audio.currentTime,.2);
    return;
  }
  stopAir();
  const layer=air={id:region,volume};
  clip('air-'+region).then(buffer=>{
    if(air!==layer)return;
    const node=layer.node=audio.createBufferSource(),gain=layer.gain=audio.createGain();
    // 9 s crossfaded loop with quarter-second handles for MP3 decoder padding.
    node.buffer=buffer;node.loop=true;node.loopStart=.25;node.loopEnd=9.25;
    node.connect(gain).connect(effects);
    gain.gain.value=0;gain.gain.setTargetAtTime(layer.volume,audio.currentTime,.28);
    node.onended=()=>{node.disconnect();gain.disconnect()};
    node.start(audio.currentTime,.25);
  }).catch(()=>{if(air===layer)air=null});
}
function loadRise(){
  return riseBank??=clip('rise').catch(()=>{riseBank=null;return null});
}
function riseCue(kind,count){
  const at=audio.currentTime,stamp=sequence;
  loadRise().then(buffer=>{
    if(!buffer||stamp!==sequence||!enabled||!withEffects||document.hidden||audio.currentTime-at>.18)return;
    const node=audio.createBufferSource(),gain=audio.createGain();
    const end=kind==='surge',metal=kind==='polish',combo=Math.min(12,count-1);
    node.buffer=buffer;
    // When drills accelerate to 93 ms, retain the single jade attack.
    // The longer three-part chime would stack across four purchases.
    const rapid=combo>0&&!end&&!metal;
    const rate=node.playbackRate.value=end?1:metal?1.08:.93+.052*combo;
    const span=end?2.37:metal?.5:rapid?.115:.36;
    const t=audio.currentTime;
    gain.gain.value=end?.62:metal?.38:.31+combo*.011;
    gain.gain.setTargetAtTime(0,t+span/rate*(rapid?.46:.68),rapid?.009:.023);
    node.connect(gain).connect(effects);
    const voice={node,gain,priority:3};voices.add(voice);node.onended=()=>voices.delete(voice);
    node.start(t,end?1.83:metal?.71:0,span);
  });
}
function loadScore(id){
  const track=tracks[id];
  if(!track.buffer){
    if(Date.now()<track.retryAt)return Promise.resolve(null);
    track.buffer=fetch('/murim/'+track.file+'.mp3?v=jianghu-1').then(r=>{
      if(!r.ok)throw Error('score '+r.status);
      return r.arrayBuffer();
    }).then(raw=>audio.decodeAudioData(raw)).catch(()=>{track.buffer=null;track.retryAt=Date.now()+30000;return null});
  }
  return track.buffer;
}
function fadeOut(seconds){
  if(!music)return;
  const {node,gain,since,offset,id}=music,t=audio.currentTime;
  tracks[id].offset=(offset+t-since)%node.buffer.duration;
  gain.gain.cancelScheduledValues(t);
  gain.gain.setTargetAtTime(0,t,seconds/5);
  node.stop(t+seconds);
  music=null;
}
function hush(){
  change++;fadeOut(.035);silenceArts();stopAir();
}
function playScore(){
  if(!audio)return;
  if(!enabled||document.hidden){hush();return}
  const revision=++change;
  audio.resume().catch(()=>{});
  atmosphere();
  if(!withMusic||theme==='hush'){fadeOut(.12);return}
  if(music?.id===theme)return;
  const id=theme;
  loadScore(id).then(buffer=>{
    if(!buffer||revision!==change||document.hidden||!withMusic||!enabled)return;
    const track=tracks[id],node=audio.createBufferSource(),gain=audio.createGain();
    const t=audio.currentTime,offset=id==='boss'||id==='fury'||id==='trance'?0:track.offset||0;
    fadeOut(.48);
    node.loop=id!=='trance';node.buffer=buffer;node.connect(gain).connect(bed);
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(track.level,t+(id==='fury'?.025:id==='boss'?.08:.25));
    node.onended=()=>{
      node.disconnect();gain.disconnect();
      // A boss input window can freeze combat time beyond the one-shot cue.
      if(id==='trance'&&music?.node===node){finishedBurst=currentBurst;music=null}
    };
    node.start(t,offset);
    music={id,node,gain,since:t,offset};
  });
}
export function scoreFor(g){
  if(audio&&withEffects&&enabled)armChapter(g?.lane&&g.info?.stage===10&&(!g.trial||g.relay)?g.info.map:null);
  if(g?.trance?.charge>=70&&enabled&&withMusic&&audio&&!tracks.trance.buffer&&
    Date.now()>=(tracks.trance.retryAt||0))loadScore('trance');
  currentBurst=g?.state==='fight'?g.trance?.active:null;
  if(!currentBurst)finishedBurst=null;
  const cut=g?.lane?.fury;
  const next=cut?(cut.struck?'fury':'hush'):currentBurst&&currentBurst!==finishedBurst?'trance':
    !g?.lane?'field':g.boss?.fury?'fury':g.boss?'boss':'pass';
  if(g?.boss?.chief&&(!g.trial||g.relay)&&enabled&&withMusic&&audio&&!tracks.fury.buffer)loadScore('fury');
  const map=g?.info&&!g.trial&&!g.preview?g.info.map:-1;
  if(next===theme&&region===map)return;
  region=map;
  theme=next;playScore();
  if(next==='pass'&&g.elite&&enabled&&withMusic&&audio)loadScore('boss');
}
document.addEventListener('visibilitychange',playScore);
window.addEventListener('pagehide',hush);
window.addEventListener('pageshow',playScore);
export function switchAudio(p){
  enabled=p.sound;withMusic=p.music;withEffects=p.effects;
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context)return;
  if(enabled&&!audio){
    audio=new Context();
    mix=audio.createGain();
    const limiter=audio.createDynamicsCompressor();
    limiter.threshold.value=-9;limiter.knee.value=8;limiter.ratio.value=7;
    limiter.attack.value=.003;limiter.release.value=.11;mix.connect(limiter).connect(audio.destination);
    focusBus=audio.createGain();focusFilter=audio.createBiquadFilter();
    focusFilter.type='lowpass';focusFilter.Q.value=-3;focusFilter.frequency.value=21000;
    focusBus.connect(focusFilter).connect(mix);
    effects=audio.createGain();effects.connect(focusBus);
    bed=audio.createGain();bed.gain.value=.31;bed.connect(focusBus);
  }
  if(!audio)return;
  if(enabled&&withEffects){loadCombat();loadRise();loadDebut()}
  if(enabled&&withEffects&&!bank){
    loadGift();
    bank=preloadCues().then(raw=>raw&&audio.decodeAudioData(raw)).catch(()=>null);
    bank.then(data=>{if(!data){bank=null;loading=null}});
  }
  mix.gain.setTargetAtTime(enabled?1:0,audio.currentTime,.01);
  effects.gain.setTargetAtTime(withEffects?1:0,audio.currentTime,.01);
  if(!withEffects)silenceArts();
  playScore();
}
function duck(t,heavy=false){
  if(!heavy&&t<heavyUntil)return;
  if(heavy)heavyUntil=t+.32;
  bed.gain.cancelScheduledValues(t);
  bed.gain.setTargetAtTime(heavy?.135:.22,t,.026);
  bed.gain.setTargetAtTime(.31,t+(heavy?.36:.22),.16);
}
function stopVoice(v){
  v.gain.gain.setTargetAtTime(0,audio.currentTime,.009);
  v.node.stop(audio.currentTime+.04);
  voices.delete(v);
}
export function silenceArts(){
  sequence++;recent.clear();
  if(focusBus){
    const t=audio.currentTime;
    focusBus.gain.cancelScheduledValues(t);focusBus.gain.setTargetAtTime(1,t,.009);
    focusFilter.frequency.cancelScheduledValues(t);focusFilter.frequency.setTargetAtTime(21000,t,.009);
  }
  for(const v of voices)stopVoice(v);
}
function sample(id,hit,volume,pitch,pan,special=false,priority=0){
  if(special)loadCombat();
  const buffer=special?combatBank:bank;
  if(!buffer)return;
  const stamp=sequence,at=audio.currentTime;
  buffer.then(data=>{
    if(!data||stamp!==sequence||document.hidden||!enabled||!withEffects||audio.currentTime-at>.28)return;
    if(voices.size>=18){
      let victim;
      for(const v of voices){
        if(!victim||v.priority<victim.priority)victim=v;
        if(!victim.priority)break;
      }
      if(victim.priority>priority)return;
      stopVoice(victim);
    }
    const node=audio.createBufferSource(),gain=audio.createGain();
    node.buffer=data;node.playbackRate.value=pitch;
    gain.gain.value=volume;node.connect(gain);
    if(pan&&audio.createStereoPanner){
      const position=audio.createStereoPanner();position.pan.value=pan;
      gain.connect(position).connect(effects);
    }else gain.connect(effects);
    const voice={node,gain,priority};voices.add(voice);node.onended=()=>voices.delete(voice);
    if(special)node.start(audio.currentTime,2.2*id+(hit?1.67:0),hit?.48:1.63);
    else node.start(audio.currentTime,1.5*id+(hit?.934:.009),hit?.548:.91);
  });
}
function chime(t,frequencies){
  frequencies.forEach((hz,i)=>{
    const at=t+i*.072,o=audio.createOscillator(),g=audio.createGain();
    o.frequency.value=hz;g.gain.setValueAtTime(.0001,at);
    g.gain.linearRampToValueAtTime(.064,at+.006);
    g.gain.exponentialRampToValueAtTime(.0001,at+.17);
    o.connect(g).connect(effects);o.start(at);o.stop(at+.18);
  });
}
export function sound(name,id=-1,arg=0){
  if(!audio||!enabled||!withEffects||document.hidden)return;
  if(name==='debut'||name==='treasure')return debutCue(name==='treasure',id>0);
  if(name==='rise'||name==='polish'||name==='surge')return riseCue(name,Math.max(1,id));
  const t=audio.currentTime;
  if(name==='arrival'||name==='awaken'||name==='turn'||name==='reversal'||name==='recoil')return material(name,id,arg,t);
  if(name==='gift'){
    loadGift().then(data=>{
      if(!enabled||!withEffects||document.hidden||audio.currentTime-t>.5)return;
      if(!data)return sound('quest');
      const node=audio.createBufferSource(),gain=audio.createGain();
      node.buffer=data;gain.gain.value=.58;
      node.connect(gain).connect(effects);node.start();
    });
    return;
  }
  if(name==='passage'){sample(54,false,.23,.8,-.3);chime(t,[440,659,880]);return}
  if(name==='quest'){chime(t,[587,880,1175,1480]);chime(t+.32,[1175,1760]);return}
  if(name==='gate'){sample(48,true,.21,.92,0);chime(t,[880,1175,1760]);return}
  if(name==='bell'){sample(55,true,.25,.72,0);chime(t,[392,587,784,1175]);return}
  if(name==='counter'){sample(41,true,.46,1.07,0);chime(t,[784,1175,1568]);return}
  if(name==='learn'){duck(t);sample(48,true,.14,.85,0);chime(t+.08,[587,740,880,1175,1480,1760]);return}
  if(name==='goldClear'||name==='towerClear'){
    const gold=name==='goldClear';
    duck(t);sample(gold?55:48,true,.23,gold?.79:1,0);
    chime(t+.1,gold?[392,494,587,784,988,1175]:[440,659,880,988,1319,1760]);
    chime(t+.63,gold?[784,1175,1568]:[988,1319,1976]);return;
  }
  if(name==='equip'){chime(t,[784,1175]);return}
  if(name==='forge'){chime(t,[392,587]);return}
  if(name==='fail'){chime(t,[311,233,147]);return}
  if(name==='defeat'){
    duck(t);sample(48,true,.26,.62,0);
    chime(t+.16,[440,330,294]);chime(t+.47,[220,147]);return;
  }
  if(name==='salvage'){chime(t,[1175,880,587,740]);return}
  if(name==='fusion'){chime(t,[440,554,659,880]);return}
  if(name==='summon'){chime(t,[523,784,1047,1319]);return}
  if(name==='rare'){chime(t,[988,1175,1480,1976]);return}
  if(name==='up'||name==='ui'){chime(t,name==='ui'?[740,988]:[587,740,880,1175]);return}
  const key=name==='critical'?name:name+id;
  const previous=recent.get(key),interval=t-(previous?.at??-1);
  // Coalesce hits on groups. Six closely spaced sword rays share a lighter
  // release sound so that the audio stays below the rest of the battle.
  if(interval<(intervals[name]??.026))return;
  const n=previous&&interval<.48?previous.n+1:0;
  recent.set(key,{at:t,n});
  const pitch=[1,1.06,.952,1.123,.91,1.04][n%6];
  const slot=id<0?53:id===54?0:id>=52?id+10:id;
  if(name==='linkCast'||name==='linkHit'){
    const track=leadSlots.indexOf(id),hit=name==='linkHit';
    if(track<0||(!combatBank&&t<retryCombatAt))return sound(hit?'impact':'cast',id,arg);
    if(!hit)duck(t,id===44||id===4||id===40);
    sample(track,hit,hit?(n?.23:.34):.63,hit?pitch:1,hit?Math.max(-.4,Math.min(.4,arg/700)):.16*Math.cos(arg),true,hit?0:2);
    return;
  }
  if(name==='critical'){sample(18,false,.24,pitch,0,true);return}
  if(name==='bossDown'){duck(t,true);sample(19,false,.83,1,0,true,3);return}
  if(name==='rareAttack'){duck(t);sample(15+id,false,.59,1,.26*Math.cos(arg),true,2);return}
  if(name==='rareLoot'){sample(20,false,.7,1,0,true,2);return}
  if(name==='swordEnd'){
    sample(41,true,.42,1.08,0);sample(48,true,.32,.79,0);return;
  }
  if(name==='gust'){sample(40,false,.263,.95,.38*Math.cos(arg));return}
  if(name==='shatter'){sample(27,true,.23,1.29,0);return}
  if(name==='rupture'){sample(44,true,.32,.82,0);return}
  if(name==='windup'){
    const kind=windup.find(([,ids])=>ids.includes(id))?.[0]||52;
    if(arg>=.18)sample(kind,false,.20,Math.min(1.77,.32/arg),0);
    return;
  }
  if(name==='impact'){
    const gain=[2,11,32].includes(id)?.21:id<0?.14:[44,51].includes(id)?.48:id===4?.42:.31;
    sample(slot,true,gain*(n?.78:1),pitch,Math.max(-.46,Math.min(.46,arg/700)));
    return;
  }
  if(name==='cast'){
    if(id>=0)duck(t);
    const gain=id<0?.13:[10,11,2].includes(id)?.25:id===4||id>=41?.46:.38;
    sample(slot,false,gain*(n?.67:1),id===40?.82:pitch,Math.cos(arg)*.16);
    return;
  }
  if(name==='dash')sample(54,false,.32,1,0);
  if(name==='hurt')sample(57,true,.24,.92,0);
  if(name==='cut')sample(53,false,.34,.86,0);
  if(name==='boom')sample(55,true,.46,.86,0);
  if(name==='charge')sample(52,false,.28,.85,0);
}

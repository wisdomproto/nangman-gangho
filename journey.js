import {acts,activeDeck,books,enemies} from './codex.js';
import {accessible,journeyModes,experiencePatch} from './chapter-unlocks.js';
import {dayAt,freshTravelWeek,freshTravelDay,weekAt} from './economy.js';
import {rivalRun,rivals} from './rivals.js';
import {maintainPairs,pairs} from './links.js';

import {scrolls,partnerOf,completed} from './journey-scrolls.js';
export {scrolls};
export const trails=['금빛 유성','빙설 나비','홍련 불꽃','청죽 비취'];
export const paths=['유람','험로','수라'];
export const days=7;
export const journeyModeOpen=(p,mode)=>Number.isInteger(mode)&&accessible(p,journeyModes[mode]);
export const journeyOpen=p=>journeyModeOpen(p,0);
export const journeyWeek=weekAt;
export const orePrize=30;
export const journeyLimit=3;
export const legendaryChoices=[4,10,16,22,28,34];
const battleSteps=[0,2,3,5,6];
// A route step can be a rest stop. Keep the fight counter in sync with the
// five positions that can pay combat rewards, including on a resumed trip.
export const journeyBattles=battleSteps.length;
export const battlesLeft=step=>battleSteps.filter(i=>i>=step).length;
export function journeyLeg(step){
  const n=battleSteps.indexOf(step)+1;
  return n?(step===days-1?'보스전 ':'전투 ')+n+'/'+journeyBattles:'정비';
}
const multiplier=[1,2,4];
const emptyPay=()=>({coins:0,stones:0,insight:0});
const sumPay=(a,b)=>({coins:a.coins+b.coins,stones:a.stones+b.stones,insight:a.insight+b.insight});
// The boss pays a normal win plus the completion bonus. A retry on a harder
// route only upgrades the previous payment for the same leg of today's trip.
export function journeyPay(s,mode,step){
  const leg=battleSteps.indexOf(step),paid=s.daily.paid[leg]||0;
  if(leg<0||s.daily.clears>=journeyLimit||paid>mode)return emptyPay();
  const rate=multiplier[mode]-(multiplier[paid-1]||0),last=step===days-1;
  return {coins:5000*rate,stones:(40+(last?400:0))*rate,insight:last?rate:0};
}
export const tripTotal=(s,mode)=>battleSteps.reduce((sum,step)=>sumPay(sum,journeyPay(s,mode,step)),emptyPay());
export const studyCost=step=>step<4?3:5;
export const shopPotion={cost:1,heal:.6};
export const finalRest={cost:3,heal:.35};
const valid=(n,max=1e6)=>Number.isInteger(n)&&n>=0&&n<=max;
const ids=(list,max)=>Array.isArray(list)&&list.length<=max+1&&new Set(list).size===list.length&&list.every(n=>valid(n,max));
export function readJourney(data,now=Date.now()){
  const week=journeyWeek(now);
  const keep=valid(data?.week)&&data.week>=week;
  const owned=ids(data?.owned,3)?data.owned.slice():[];
  const state={...freshTravelWeek(week),daily:freshTravelDay(dayAt(now)),owned,trail:owned.includes(data?.trail)?data.trail:null,
    boxes:valid(data?.boxes)?data.boxes:Number(keep&&data.boxes===undefined&&data.claimed===true),
    iron:valid(data?.iron)?data.iron:0};
  if(!keep)return state;
  state.week=data.week;
  state.claimed=data.claimed===true;
  const daily=data.daily;
  if(Number.isSafeInteger(daily?.id)&&daily.id>=state.daily.id&&valid(daily.clears,journeyLimit)){
    state.daily.id=daily.id;state.daily.clears=daily.clears;
    state.daily.paid=state.daily.paid.map((_,i)=>valid(daily.paid?.[i],paths.length)?daily.paid[i]:0);
  }
  if(valid(data.best,days))state.best=data.best;
  if(valid(data.attempts))state.attempts=data.attempts;
  if(Array.isArray(data.times))state.times=state.times.map((_,i)=>valid(data.times[i],200000)?data.times[i]:0);
  const r=data?.run;
  if(r&&valid(r.step,days-1)&&valid(r.mode,2)&&r.life>0&&r.life<=1&&Number.isFinite(r.life)&&
    valid(r.cash,99)&&ids(r.picks,scrolls.length-1)&&valid(r.picks[0],3)&&
    r.picks.length<=r.step+(r.offer?0:1)&&
    Array.isArray(r.track)&&r.track.length===r.step&&r.track.every(i=>valid(i,1))&&
    (r.offer==null||ids(r.offer,scrolls.length-1)&&r.offer.length===3&&r.offer.every(i=>!r.picks.includes(i)))&&
    (r.lock==null||!r.offer&&valid(r.lock,1)&&isBattle(mapFor(state.week)[r.step][r.lock]))){
    state.run={step:r.step,mode:r.mode,ms:valid(r.ms,200000)?r.ms:0,life:r.life,cash:r.cash,picks:r.picks.slice(),track:r.track.slice(),
      earned:valid(r.earned?.coins)&&valid(r.earned?.stones)?{coins:r.earned.coins,stones:r.earned.stones,insight:0}:emptyPay(),
      offer:r.offer?.slice()??null,lock:r.lock??null};
  }
  return state;
}

// Identical terrain all week. Only the draft changes between expeditions.
function shuffled(list,seed){
  const a=list.slice();
  for(let i=a.length-1;i>0;i--){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const j=Math.floor(seed/4294967296*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
export function mapFor(week){
  const regions=shuffled([0,1,2,3,4,5,6,7],week*1907),final=5+week%5;
  const roads=shuffled([0,1,2,3],week*79);
  const battle=(k,i)=>{
    const map=regions[k*2+i],duel=(i+roads[k])%2===1;
    const rival=(week*7+roads[k]*3)%rivals.length;
    return {kind:duel?'duel':'raid',map,rival,cash:duel?3:2,
      name:duel?rivals[rival].name:acts[map].name,tag:duel?'고수 비무':'산채 토벌'};
  };
  const shop={kind:'shop',name:'떠돌이 상인',tag:'엽전 교환'};
  const cave={kind:'cave',name:'비밀 동굴',tag:'기연'};
  return [[battle(0,0),battle(0,1)],week%2?[cave,shop]:[shop,cave],
    [battle(1,0),battle(1,1)],[battle(2,0),battle(2,1)],week%2?[shop,cave]:[cave,shop],
    [battle(3,0),battle(3,1)],[{kind:'chief',map:final,cash:0,name:acts[final].boss,tag:'최종 결전'}]];
}
export const isBattle=n=>['raid','duel','chief'].includes(n?.kind);
export function choices(state,salt=0){
  const {run:r,week,attempts}=state;
  const pool=scrolls.map((_,i)=>i).filter(i=>!r.picks.includes(i));
  const order=shuffled(pool,week*43+attempts*829+r.step*2731+salt);
  // Teach the mechanic on the first win. At the second fork an unpaired
  // scroll gets another chance. Keep two alternatives and a borrowable art.
  const offer=order.slice(0,3);
  if(r.step===1||r.step===4){
    const mate=order.find(i=>r.picks.includes(partnerOf(i)));
    if(mate!=null){
      if(offer.includes(mate))offer.splice(offer.indexOf(mate),1);
      offer.unshift(mate);
      offer.length=3;
    }
  }
  const key=order.find(i=>scrolls[i].id!=null);
  if(key!=null&&!offer.some(i=>scrolls[i].id!=null))offer[2]=key;
  return offer;
}
// Gangho opens in the second campaign. Keep its targets independent of early
// campaign tuning. HP in millions, with a gradual ramp on the four forks.
const roadStats=[
  {raid:[.55,1.1,90],duel:[21,30,166],chief:[92,325]},
  {raid:[1.15,1.8,220],duel:[54,87,352],chief:[225,475]},
  {raid:[1.54,2.97,393],duel:[92,118,545],chief:[380,515]}
];
export function expedition(state,index){
  const {run:r,week}=state;
  if(!r||r.offer||r.lock!==index)return null;
  const node=mapFor(week)[r.step][index];
  if(!isBattle(node))return null;
  const raid=node.kind==='raid',chief=node.kind==='chief';
  const tier=roadStats[r.mode],map=node.map,progress=r.step/6;
  const rival=node.kind==='duel'?rivalRun(node.rival):null;
  const [base,gain,pressure]=tier[node.kind];
  // Health carries over from the fourth fork into the final battle.
  // Keep the raid curve, but ease the sustained damage of the last duel.
  const ramp=[.46,.76,raid?1.06:.78][r.mode];
  const [hp,attack]=chief?tier.chief:[base+progress*gain,pressure*(.68+progress*ramp)];
  const groups=raid?[16+2*r.step,20+2*r.step,24+2*r.step]:[1];
  return {...rival,kind:'journey',encounter:node.kind,week,attempt:state.attempts,step:r.step,index,
    name:node.name,target:node.name,level:r.step+1,map,mode:r.mode,boss:!raid,groups,span:chief?45:32,
    hp:1e6*hp/enemies[raid?0:3].hp,attack,
    life:r.life,picks:r.picks.slice(),cash:node.cash};
}

// Persist the entire transition, including any currency, before opening the next screen.
export function changeJourney(p,action,value,save,now){
  if(!journeyOpen(p))return false;
  const state=readJourney(p.journey,now);
  const r=state.run,stale=p.journey?.week!=null&&state.week!==p.journey.week;
  const changes={journey:state};
  let result={};
  if(stale&&action!=='open')return false;
  const finishNode=(branch,offer=null)=>{
    r.offer=offer;r.track.push(branch);r.step++;r.lock=null;
    state.best=Math.max(state.best,r.step);
  };
  if(action==='open'){
    if(!stale&&p.journey?.daily?.id===state.daily.id&&p.journey.boxes===state.boxes)return result;
  }else if(action==='unbox'){
    const {slot,id,boxes}=value??{};
    if(r||!state.boxes||boxes!==state.boxes||!valid(slot,3)||!legendaryChoices.includes(id))return false;
    changes.bag=p.bag.slice();
    changes.bag[slot]=p.bag[slot].slice();
    changes.bag[slot][id]++;
    state.boxes--;
    result={slot,id};
  }else if(action==='wear'){
    if(value===-1)state.trail=null;
    else{
      if(!valid(value,3))return false;
      if(!state.owned.includes(value)){
        if(state.iron<1)return false;
        state.iron--;state.owned.push(value);
      }
      state.trail=value;
    }
  }else if(action==='start'){
    // A trip started under an older rule can still finish on its original difficulty.
    if(r||!journeyModeOpen(p,value?.mode)||!valid(value?.art,3))return false;
    state.attempts++;
    state.run={step:0,mode:value.mode,ms:0,life:1,cash:0,earned:emptyPay(),picks:[value.art],track:[],offer:null,lock:null};
  }else if(!r)return false;
  else if(action==='abandon')state.run=null;
  else if(action==='heal'){
    if(r.step!==days-1||r.offer||r.lock!=null||r.cash<finalRest.cost||r.life>=1)return false;
    r.life=Math.min(1,r.life+finalRest.heal);r.cash-=finalRest.cost;
  }else if(action==='pick'){
    if(!r.offer?.includes(value))return false;
    r.picks.push(value);r.offer=null;
  }else if(action==='settle'){
    const {trial:d,life,won,seconds}=value??{};
    if(typeof won!=='boolean'||d?.week!==state.week||d.attempt!==state.attempts||d.step!==r.step||d.index!==r.lock||!expedition(state,d.index))return false;
    if(seconds>0&&!value.abandoned)changes.activities=experiencePatch(p,journeyModes[r.mode]);
    if(!won){state.run=null;result={lost:true,earned:r.earned}}
    else{
      if(!Number.isFinite(life)||life<=0||life>1||!Number.isFinite(seconds)||seconds<=0||seconds>d.span)return false;
      // Count just the five combat clocks, excluding intro, menus and pauses.
      r.ms+=Math.round(seconds*1000);
      const cash=mapFor(state.week)[r.step][r.lock].cash;
      const pay=journeyPay(state,r.mode,r.step),daily=state.daily;
      if(pay.coins){
        for(const key in pay)changes[key]=p[key]+pay[key];
        if(r.step===days-1){
          daily.clears++;
          daily.paid.fill(0);
        }else daily.paid[battleSteps.indexOf(r.step)]=r.mode+1;
      }
      r.earned=sumPay(r.earned,pay);
      r.cash+=cash;
      r.life=Math.min(1,life+.12);
      const branch=r.lock;finishNode(branch);
      if(r.step===days){
        const previous=state.times[r.mode];
        const record=!previous||r.ms<previous;
        if(record)state.times[r.mode]=r.ms;
        result={cleared:true,prize:!state.claimed,record,ms:r.ms,pay,earned:r.earned};
        if(!state.claimed){state.iron++;state.boxes++;changes.ore=p.ore+orePrize}
        state.claimed=true;state.run=null;
      }else{
        r.offer=choices(state);
        result={cash,pay,earned:r.earned};
        // Save the first explanation with the reward, never on a failed write.
        if(cash>0&&p.showHints&&!p.journeyCashTaught){
          changes.journeyCashTaught=true;
          result.showCashTip=true;
        }
      }
    }
  }else{
    if(r.offer||r.lock!=null||!valid(value,1))return false;
    const node=mapFor(state.week)[r.step][value];
    if(!node)return false;
    if(action==='enter'&&isBattle(node))r.lock=value;
    else if(node.kind==='shop'||node.kind==='cave'){
      const shop=node.kind==='shop';
      if(action==='rest'){
        if(shop&&(r.cash<shopPotion.cost||r.life>=1))return false;
        const heal=shop?shopPotion.heal:.32;
        if(shop)r.cash-=shopPotion.cost;
        r.life=Math.min(1,r.life+heal);
        finishNode(value);
      }else if(action==='study'){
        if(shop?r.cash<studyCost(r.step):r.life<=.18)return false;
        if(shop)r.cash-=studyCost(r.step);else r.life-=.18;
        finishNode(value,choices(state,shop?59:131));
      }else return false;
    }else return false;
  }
  if(!save({...p,...changes}))return false;
  Object.assign(p,changes);
  return result;
}

// Borrow scrolls only in the temporary profile. Existing combinations stay
// together wherever their two members still fit. Stored decks are never edited.
export function travelLoadout(p,d){
  const ids=d.picks.map(i=>scrolls[i].id).filter(id=>id!=null);
  const original=activeDeck(p);
  const row=[...ids,...original.filter(id=>id!=null&&!ids.includes(id))].slice(0,original.length);
  const q={...p,decks:p.decks.slice(),owned:p.owned.slice(),linkedArts:p.linkedArts.slice(),autoArts:p.autoArts.slice()};
  q.decks[p.preset]=[...row,...Array(8-row.length).fill(null)];
  for(const id of ids){
    q.owned[id]=Math.max(1,q.owned[id]);q.autoArts[id]=true;
  }
  // A normal link can take over a borrowed cast (especially 40 + 48).
  // Give that slot back to the evolved art in this temporary preset only.
  const grown=completed(d.picks).flatMap(pair=>[scrolls[pair.a].id,scrolls[pair.b].id]).filter(id=>id!=null);
  if(grown.length)q.linkedArts[p.preset]=(q.linkedArts[p.preset]||[]).filter(id=>{
    const pair=pairs.find(link=>link.id===id);
    return pair&&!grown.includes(pair.id)&&!grown.includes(pair.partner);
  });
  maintainPairs(q);
  return q;
}
export const scrollName=k=>scrolls[k].id!=null?books[scrolls[k].id].name:scrolls[k].name;

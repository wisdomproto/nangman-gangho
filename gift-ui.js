import {giftState,giftPage,readyGifts,calendar,gifts,startBounty,takeGifts} from './gifts.js';
import {dayAt,available} from './economy.js';
import {rewardCards} from './menus.js';
import {adSource} from './rewarded.js';

const fmt=n=>n.toLocaleString('ko-KR');
const names={stones:'소환석',ore:'강화석',coins:'금화',xp:'경험치',insight:'공용 비급'};
const items=loot=>Object.entries(loot).map(([kind,qty])=>({kind,qty}));
const icons={stones:'crystal',coins:'glyph g13',ore:'drop ore',xp:'drop experience',insight:'lotusPoint'};
const labels={rookie:'신입 협객 7일 선물',weekly:'하루 한 번 · 7일마다 반복',away:'떠나 있던 시간의 몫',mail:'강호에서 온 편지',tasks:'과제를 완수하고 추가 선물을 받으세요',wanted:'제한 시간 안에 적을 처치하세요'};
const clock=ms=>[Math.floor(ms/60000),Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':');
const button=(op,text,cls='green')=>`<button class="go ${cls}" data-do="gift:${op}">${text}</button>`;
const mini=loot=>items(loot).map(({kind,qty})=>`<span class="miniLoot" aria-label="${names[kind]} ${fmt(qty)}"><i class="${icons[kind]}"></i>${fmt(qty)}</span>`).join('');
function days(rows,received=0){
  return '<div class="giftDays">'+rows.map((r,i)=>`<div class="${received===i+1?'justPaid ':''}${r.done?'stamped':r.ready?'today':''}">
    <span>${r.label}</span>${mini(r.loot)}${r.done?'<b>✓</b>':r.ready?'<em>오늘</em>':''}</div>`).join('')+'</div>';
}
function line(r){
  return `<div class="giftLine ${r.done?'paid':''}"><div>${r.label}<small>${r.detail}</small></div>
    <div>${r.done?'✓ 수령 완료':mini(r.loot)}${r.ready?'<small>받기 가능</small>':''}</div></div>`;
}
export function createGifts({p,show,close,refresh,sound,say,events,view}){
  const badge=view.querySelector('#gifts'),system=view.querySelector('#system'),battle=view.querySelector('#battle');
  let queue=[],after=null,page='',tab=0,last='',receipt=false;
  function open(title,body){
    system.inert=battle.inert=true;
    show('gifts',title,body);
    view.querySelector('#content button.green')?.focus({preventScroll:true});
  }
  function finish(){
    receipt=false;page='';queue=[];
    system.inert=battle.inert=false;
    const done=after||close;after=null;done();
  }
  function advance(){
    const next=queue.shift();
    if(!next)return finish();
    if(!giftPage(p,next).some(r=>r.ready))return advance();
    detail(next);
  }
  function welcome(cb){
    queue=readyGifts(p);after=cb;advance();
  }
  function home(){
    last='';page='';const ready=readyGifts(p),w=p.gifts.wanted;
    open('강호 선물',`<div class="giftHall">찬란한 강호의 하루</div><div class="giftLinks">`+
      Object.entries(gifts).map(([id,name])=>{
        const status=ready.includes(id)?'받기 ›':id==='wanted'?(w.end>Date.now()?'진행 중':w.end?'종료':'시작하기 ›'):'보기 ›';
        return `<button data-do="gift:open:${id}" class="${ready.includes(id)?'available notify':''}">${name}<b>${status}</b></button>`;
      }).join('')+'</div><p class="giftNote">매일 한국 시간 자정에 새 하루가 시작돼요.</p>');
  }
  function detail(key,dayIndex,loot=null){
    const now=Date.now(),g=giftState(p,now),rows=giftPage(p,key,now),w=g.wanted;
    const ready=rows.filter(r=>r.ready);
    let body='',note='',extra='';
    page=key;
    const next=button('back',after&&queue.length?'다음 선물 ›':'확인');
    if(calendar[key]){
      const received=loot?1+(g[key]-1)%calendar[key].length:0;
      const reward=items(loot||ready[0]?.loot||{}).map(({kind,qty})=>names[kind]+' '+(loot?'+':'')+fmt(qty)).join(' · ');
      const caption=loot?`<span class="giftDayReceipt" role="status">${received}일차 수령 완료 <strong>${reward}</strong></span>`:labels[key];
      const controls=ready.length?
        button('back',after?'나중에':'선물 목록','giftLater')+button('claim',reward+' 받기'):next;
      return open(gifts[key],`<div class="giftHall ${key}">${caption}</div>${days(rows,received)}
        <div class="giftControls">${controls}</div>`);
    }
    if(key==='tasks'){
      const unlocked=Math.min(4,dayAt(now)-g.first);
      const first=rows.slice(0,15).findIndex(r=>r.ready);
      tab=dayIndex??(first<0?unlocked:Math.floor(first/3));
      body='<div class="giftTabs">'+Array.from({length:5},(_,i)=>`<button ${loot?'disabled':''} data-do="gift:tab:${i}" aria-pressed="${tab===i}" class="${rows.slice(i*3,i*3+3).some(r=>r.ready)?'notify':''}">${i+1}일</button>`).join('')+'</div>'+
        (tab>unlocked?'<p class="giftNote">아직 열리지 않은 과제예요.</p>':'')+
        rows.slice(tab*3,tab*3+3).map(line).join('')+
        '<div class="giftMilestones">'+rows.slice(15).map(r=>`<div>${r.label}${r.done?'<b>✓ 완료</b>':mini(r.loot)}</div>`).join('')+'</div>';
      note='하루에 한 장씩 열려요. 완료한 과제와 누적 보상을 함께 받아요.';
    }else if(key==='wanted'){
      body=rows.map(line).join('');
      if(!w.end)extra=button('start','현상수배 시작');
      if(ready.length&&available(p,'bounty')&&adSource('bounty')!=='off')extra=button('ad','▶ 광고 2배','');
      note=w.end?`<b id="wantedClock">${w.end>now?clock(w.end-now)+' 남음':'오늘 의뢰 종료'}</b> · 자정 전까지 수령하세요.`:
        '하루 한 번 · 시작 후 30분 동안 처치한 적을 세요. 자정에 종료돼요.';
    }else if(key==='away'){
      body=rows.length?rewardCards(items(g.away)):'';
      note=(rows.length?rows[0].label+' · ':'')+'1분 이상 자리를 비우면 전리품의 시간 보너스를 따로 받아요. 최대 12시간까지 쌓여요.';
    }else{
      body=rows.map(line).join('');
      note='첫 관문과 첫 전장을 돌파하면 새 편지가 도착해요.';
    }
    if(loot){
      const sparks=Array.from({length:18},(_,i)=>`<i style="--angle:${i*20}deg;--range:${82+i%4*20}px;--delay:${i%5*36}ms"></i>`).join('');
      open(gifts[key],`<div class="giftHall ${key}">${labels[key]}</div>${body}
        <div class="giftReveal receipt" role="status"><div class="giftRays"></div>${sparks}
          <strong>보상 수령 완료</strong>${rewardCards(items(loot))}</div>
        <div class="giftControls">${next}</div>`);
      const c=view.querySelector('#content');
      if(c)c.scrollTop=c.scrollHeight;
      return;
    }
    const controls=(ready.length?button('claim',ready.length>1?'모두 받기 · '+ready.length:'받기'):'')+extra;
    open(gifts[key],`<div class="giftHall ${key}">${labels[key]}</div>${body}<p class="giftNote">${note}</p>
      <div class="giftControls">${controls}</div>
      <button class="giftBack" data-do="gift:back">${after?'나중에 받기'+(queue.length?' · 다음 선물 ›':''):'‹ 선물 목록'}</button>`);
  }
  function dismiss(){
    if(receipt)return endReceipt();
    if(after)return advance();
    if(page)return home();
    finish();
  }
  function endReceipt(){
    receipt=false;
    if(after)advance();else home();
  }
  function celebrate(loot){
    receipt=true;last='';refresh();sound('gift');
    detail(page,tab,loot);
  }
  function command(key){
    const [,op,arg]=key.split(':');
    if(op==='back')return dismiss();
    if(receipt)return;
    if(op==='open')return detail(arg);
    if(op==='tab')return detail('tasks',Number(arg));
    if(op==='start'){
      last='';
      if(!startBounty(p))return say('시작할 수 없어요. 저장 공간을 확인해 주세요.');
      sound('gate');return finish();
    }
    if(op==='ad'&&page==='wanted'){
      let loot;
      return events.watch('bounty',{
        pay:next=>!!(loot=takeGifts(next,'wanted',Date.now(),true)),
        back:message=>{detail('wanted');say(message)},success:()=>celebrate(loot)
      });
    }
    if(op!=='claim')return;
    const loot=takeGifts(p,page);
    if(loot===false)return say('저장하지 못했어요. 선물은 그대로 남아 있어요.');
    if(!loot)return detail(page);
    celebrate(loot);
  }
  let kills=-1,draws=-1,step=-1;
  function tick(){
    const now=Date.now(),token=Math.floor(now/1000);
    if(last===token&&kills===p.kills&&draws===p.draws&&step===p.step)return;
    last=token;kills=p.kills;draws=p.draws;step=p.step;
    const ready=readyGifts(p,now),w=p.gifts.wanted;
    const count=String(ready.length);
    if(badge.dataset.ready!==count){
      badge.dataset.ready=count;
      badge.classList.toggle('notify',ready.length>0);
      badge.setAttribute('aria-label',ready.length?'선물 · 수령 가능 '+count+'종':'선물');
    }
    const label=badge.querySelector('span'),text=w.end>now?clock(w.end-now):'선물';
    if(label.textContent!==text)label.textContent=text;
    const counter=view.querySelector('#wantedClock');
    if(counter)counter.textContent=w.end>now?clock(w.end-now)+' 남음':'오늘 의뢰 종료';
  }
  return {tick,home,welcome,dismiss,command};
}

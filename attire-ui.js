import {rider,avatar,shadow,loadArt,loadForms} from './actors.js';
import {appearance,collection,originals,jobLook,liveLook,robes,autoLook,unlockedLook,lookNote} from './attire.js';
import {titles,ranks} from './progress.js';
import {riposteMotion} from './choreography.js';

const paths=[...robes.map(r=>r.school),'기본'];
const turn=Math.PI/4;
const outfitButton=(key,content,on,label='')=>`<button data-fit="${key}" aria-pressed="${on}" ${label?'aria-label="'+label+'"':''}>${content}</button>`;
export function unlockText(p,look){
  const need=[];
  if(look.path>0&&!unlockedLook(p,jobLook(look.path,0)))need.push(look.school+' 1단 시험 승리');
  if(look.rank>p.rank){
    const stage=ranks[look.rank]-1;
    need.push((Math.floor(stage/10)+1)+'-'+(stage%10+1)+' 이후 '+titles[look.rank]+' 돌파');
  }
  return need.join(' · ');
}

export function drawFitting(canvas,look,time,dir,mode,quiet=false){
  const c=canvas.getContext('2d'),a=turn*dir;
  const t=quiet?0:Math.max(0,time),run=mode===1;
  let motion=null;
  if(mode===2){
    // Slow the actual counter track, including the lean and recovery.
    const age=quiet?.22:(t*.56)%1.22;
    if(age<.58)motion=riposteMotion({at:0,path:Math.max(0,look.path),face:a,
      from:{x:0,y:0},end:{x:Math.cos(a),y:Math.sin(a)}},age);
  }
  c.clearRect(0,0,canvas.width,canvas.height);c.save();
  c.imageSmoothingQuality='high';
  c.translate(canvas.width/2,canvas.height*.855);
  const scale=canvas.height/(mode===2?132:look.rank>=5?123:109);
  c.scale(scale,scale);shadow(c,0,3,30);
  rider(c,look,4,t,a,run?t*1.75:0,run,motion,quiet);
  c.restore();
}

// The title screen and the in-game profile share the same preview and locks.
// Neither previewing an outfit nor changing its viewing angle mutates a save.
export function fittingRoom(root,p,onWear,start=false){
  const room=root.querySelector('.wardrobe'),bar=root.querySelector('.wearActions');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let selected=appearance(p),angle=1,mode=0,canvas,last=-1,epoch=0;
  function paint(now){
    if(!canvas?.isConnected||now>=last&&now-last<1/30)return;
    last=now;drawFitting(canvas,selected,now-epoch,angle,mode,reduced.matches);
  }
  function render(){
    const page=selected.path,classic=page<0,path=classic?4:page,worn=appearance(p);
    const looks=classic?originals:collection.slice(page*7,page*7+7);
    const open=unlockedLook(p,selected),fixed=p.look!==autoLook;
    const active=worn===selected;
    const cards=looks.map(look=>{
      const locked=!unlockedLook(p,look),name=classic?look.name:titles[look.rank];
      const pin=locked?'<i class="sealed"></i>':look===worn?'<i class="dressed">✓</i>':'';
      return outfitButton('item:'+look.id,`<canvas width="220" height="210" data-robe="${look.id}" class="${locked?'dim':''}"></canvas>${pin}<span>${name}</span>`,look===selected,name+' · '+look.name+(locked?' · 잠김':look===worn?' · 착용 중':''));
    }).join('');
    const why=unlockText(p,selected);
    room.dataset.path=path;
    room.style.setProperty('--glow',selected.ink);
    room.innerHTML=`<div class="wardPaths">${paths.map((name,i)=>outfitButton('path:'+i,name,path===i)).join('')}</div>
      <div class="silkSky">
        <div class="silkName"><span>${selected.name}</span><small>${!open?'미리보기':active?(start?'선택 중':'착용 중'):'보유'}</small></div>
        <canvas width="700" height="460" class="robeScene"></canvas>
        ${outfitButton('turn:-1','‹',false,'왼쪽으로 회전')}${outfitButton('turn:1','›',false,'오른쪽으로 회전')}
        <div class="silkModes">${['대기','이동','무공'].map((s,i)=>outfitButton('mode:'+i,s,i===mode)).join('')}</div>
      </div>
      <div class="silkHint${open?'':' locked'}" role="status">${why||lookNote(selected)}</div>
      <div class="silkList${classic?' classic':''}">${cards}</div>`;
    const follow=liveLook(p);
    bar.innerHTML=`<button data-fit="auto" class="go secondary" ${!fixed&&active?'disabled':''}>
      ${!fixed?(active?'자동 착용 중':'현재 모습'):'자동 착용'}<small>${!fixed&&active?'전직·돌파 시 변경':follow.name}</small></button>
      <button data-fit="wear" class="go green" ${!open||!start&&active&&fixed?'disabled':''}>
      ${!open?'미획득':start?'이대로 출발':active&&fixed?'고정 중':'외형 고정'}</button>`;
    canvas=room.querySelector('.robeScene');
    for(const card of room.querySelectorAll('[data-robe]'))avatar(card,collection[+card.dataset.robe],4,.36);
    epoch=performance.now()/1000;last=-1;paint(epoch);
    if(mode===2){
      const current=canvas;
      Promise.all([loadForms(selected.skin),loadArt(['dragon-palm'])]).then(()=>{
        if(canvas===current){epoch=performance.now()/1000;last=-1;paint(epoch)}
      }).catch(()=>{if(canvas===current)room.querySelector('.silkHint').textContent='무공을 다시 눌러 동작을 불러오세요.'});
    }
  }
  function change(e){
    const key=e.target.closest('[data-fit]')?.dataset.fit;
    if(!key)return;
    const [op,id]=key.split(':'),i=Number(id);
    if(op==='item')selected=collection[i];
    if(op==='path')selected=i===4?originals[appearance(p).skin]:jobLook(i,selected.path<0?p.rank:selected.rank);
    if(start&&(op==='item'||op==='path')&&unlockedLook(p,selected)&&selected!==appearance(p)){
      onWear(selected.id,false);
    }
    if(op==='turn')angle=(angle+8+i)%8;
    if(op==='mode')mode=i;
    if(op==='auto'){
      selected=liveLook(p);
      if(p.look!==autoLook&&!onWear(autoLook))return;
    }
    if(op==='wear'){
      if(!unlockedLook(p,selected))return;
      const id=start&&selected===appearance(p)?p.look:selected.id;
      if(!onWear(id,true)||start)return;
    }
    render();
  }
  room.onclick=bar.onclick=change;
  render();
  return paint;
}
export const fittingBody='<div class="wardrobe"></div>';
export const fittingBar='<div class="wearActions"></div>';

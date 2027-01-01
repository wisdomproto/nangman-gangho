import {atlas,loadArt,releaseArt} from './actors.js';
import {activeDeck,books,techniques,grades,gearGrade} from './codex.js';
import {equipment} from './battle-stats.js';
import {gearIcon} from './gear-plans-ui.js';
import {debutArt,treasureArt} from './debut-art.js';

const skillSheets=['debut-ink','debut-spirit','debut-burst'];
const chestSheets=['debut-chest','debut-burst','debut-glints'];
const crown='debut-crown';
const mythicSheets=[...chestSheets,crown];
const keyFor=(id,link)=>link?'link:'+link.id:'art:'+id;

// The normal and combined versions are independent discoveries, even when
// the player tapped the partner. Do not consume a discovery during practice.
export function discover(g,action){
  const {id,link,title}=action;
  if(!g.live||g.preview||g.state!=='fight'||action.cancelled||!books[id])return;
  const key=keyFor(id,link);
  if(g.p.debuts[key])return;
  g.p.debuts[key]=true;
  action.debut=true;
  const name=link?.name??title??books[id].name;
  return {name,combo:!!link,glyph:!link&&name===books[id].name?techniques[id].glyph:null};
}

// Commit notifications only. A pending comparison and an auto-sale do not
// add an item to the bag. A batch gets one reveal for its highest grade.
export function prizeFor(items){
  const rare=items.filter(r=>(!r.kind||r.kind==='gear')&&(!r.action||r.action==='keep'||r.action==='equip')&&
    equipment[r.slot]?.[r.id]&&gearGrade(r.id)>=4);
  if(!rare.length)return;
  const {slot,id}=rare.reduce((a,b)=>gearGrade(a.id)>=gearGrade(b.id)?a:b);
  const grade=gearGrade(id),more=rare.reduce((n,r)=>n+(r.qty??1),0)-1;
  return {name:equipment[slot][id],slot,id,grade:grades[grade],mythic:grade===5,
    extra:more?'외 전설 이상 장비 '+more+'개':''};
}

export function createDebuts({view,p,save,sound,game,visible,frame}){
  let current,releaseTimer,fonts;
  // Do not permanently pin five full resolution atlases on a hunting phone.
  function cool(){
    clearTimeout(releaseTimer);
    releaseTimer=setTimeout(()=>{
      if(!current)releaseArt([...skillSheets,...chestSheets,crown]);
    },15000);
  }
  function warm(keys){
    if(document.fonts)fonts??=Promise.allSettled([document.fonts.load('84px Brush','청풍일섬'),document.fonts.load('56px Seal','降龍十八掌')]);
    cool();
    return loadArt(keys).catch(()=>{});
  }
  function prepare(profile,links){
    if(!skillSheets.every(k=>atlas[k])&&activeDeck(profile).some(id=>id!=null&&!p.debuts[keyFor(id,links.find(q=>q.id===id||q.partner===id))])){
      warm(skillSheets);
    }
  }
  function previewPrize(items){
    const prize=prizeFor(items);
    if(prize)warm(prize.mythic?mythicSheets:chestSheets);
  }
  function windup({id,link}){
    if(p.debuts[keyFor(id,link)]||current?.gear||document.hidden||!visible())return false;
    // Reserve the title so the ordinary name tag doesn't flash before it.
    // Cancellation still leaves the discovery available on the next cast.
    if(!skillSheets.every(k=>atlas[k]))warm(skillSheets);
    return true;
  }
  function clear(){
    if(!current)return;
    current.game.debutZoom=0;
    current.layer.remove();
    current.canvas.width=current.canvas.height=1;
    current=null;
    cool();
  }
  function mount(data,gear){
    clear();
    const g=game(),layer=document.createElement(gear?'button':'div'),canvas=document.createElement('canvas');
    layer.className=gear?'debutStage treasureStage':'debutStage skillStage';
    layer.style.opacity=gear?'1':'0';
    layer.setAttribute('aria-label',gear?data.grade+' '+data.name+' 획득 · 건너뛰기':data.name+' 첫 발동');
    layer.append(canvas);
    let icon;
    if(gear){
      layer.type='button';
      layer.classList.toggle('mythic',data.mythic);
      layer.insertAdjacentHTML('beforeend',gearIcon(data.slot,data.id));
      icon=layer.lastElementChild;
      layer.onclick=()=>{if(current?.layer===layer)clear()};
    }else layer.setAttribute('role','status');
    view.append(layer);
    const entry=current={game:g,scene:g.info,data,gear,layer,icon,canvas,at:performance.now(),ctx:canvas.getContext('2d')};
    const keys=gear?data.mythic?mythicSheets:chestSheets:skillSheets;
    const missing=keys.some(k=>!atlas[k]);
    if(missing)warm(keys).then(()=>{entry.loaded=true});
    else entry.loaded=true;
    if(!gear&&!g.reducedMotion&&g.hunt)g.fieldSlow=Math.max(g.fieldSlow,g.time+.143);
  }
  function release(action){
    const g=game();
    if(!g||current?.gear||document.hidden||!visible())return;
    const data=discover(g,action);
    if(!data)return;
    save(p);
    mount(data,false);
  }
  function acquired(items){
    const data=prizeFor(items);
    if(!data||!game())return false;
    mount(data,true);
    return true;
  }
  // The effect clock is separate from the actor clock and the challenge
  // deadline. The only slowdown uses the existing free-field impact timer.
  function tick(now){
    if(!current)return;
    const {layer,canvas,ctx:c,icon,game:g,data,gear,scene}=current;
    if(g!==game()||!gear&&(scene!==g.info||!visible()||g.state!=='fight'||g.lane?.finishing||g.lane?.parry||g.lane?.fury))return clear();
    if(document.hidden){current.last=0;return}
    if(current.age==null){
      if(!current.loaded&&now-current.at<(gear?720:90))return;
      current.age=0;
      sound(gear?'treasure':'debut',Number(gear?data.mythic:data.combo));
    }
    const still=g.reducedMotion;
    const age=current.age+=current.last?Math.max(0,Math.min(.1,(now-current.last)/1000)):0;
    current.last=now;
    const duration=gear?(data.mythic?2.5:2.18):data.combo?1.28:1.05;
    if(age>=duration)return clear();
    layer.style.opacity=Math.min(1,(duration-age)/.19);
    const {w,h,scale,box}=frame();
    // Only allocate the band we paint. Keep the HUD/loot icon at native
    // resolution and the canvas independent of field resolution scaling.
    const ratio=Math.min(2.4,Math.max(1,scale*devicePixelRatio),1080/w);
    const band=gear?Math.min(790,h):h*.72;
    const width=Math.round(w*ratio),height=Math.round(band*ratio);
    if(canvas.width!==width||canvas.height!==height){
      canvas.width=width;canvas.height=height;
      canvas.style.height=band+'px';
      canvas.style.top=(h-band)/2+'px';
    }
    c.setTransform(width/w,0,0,height/band,0,0);
    c.clearRect(0,0,w,band);
    c.imageSmoothingQuality='medium';
    c.save();
    c.translate(w/2,band/2);
    if(gear){
      const fit=Math.min(w/540,h/690,1.12);
      c.scale(fit,fit);
      icon.style.scale=fit;
      treasureArt(c,data,age,still,icon);
    }else{
      const k=Math.min(1,age/.125)*Math.min(1,Math.max(0,(.52-age)/.35));
      g.debutZoom=still||g.arena||g.trance?.active?0:k*k*(3-2*k)*(data.combo?.12:.088);
      const {x,y,vw,vh}=box();
      const fit=Math.min(w/540,h/830,1.12);
      const hero={x:((g.hero.x-x)/vw-.5)*w/fit,y:((g.hero.y-y-32)/vh-.5)*h/fit};
      c.scale(fit,fit);
      debutArt(c,data,age,still,hero,Math.min(-141,-h*.178/fit));
    }
    c.restore();
  }
  return {windup,release,acquired,prepare,previewPrize,tick,clear,get treasure(){return !!current?.gear}};
}

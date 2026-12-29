import {gearGrade,gearSeries} from './codex.js';
import {gearArts,firstRelic,isRelic,fullSet,setOwned,crest} from './gear-arts.js';
import {unlockedGear} from './gear-plans.js';

export const jewel=i=>`<span class="glyph jewel${i===12?' ore':''}" style="--x:${i%6*20}%;--y:${[55.4,75.6,97.9][Math.floor(i/6)]}%"></span>`;
export const gearIcon=(s,id)=>{
  if(isRelic(id))return `<span class="glyph relicArt" style="--cx:${(id-firstRelic)*20}%;--cy:${(s+1)*20}%"></span>`;
  const line=gearSeries(id),grade=gearGrade(id);
  if(line)return `<span class="glyph gearArt ${['','blade','fist','crane','tiger','lotus'][line]}" style="background-position:${grade*20}% ${s*100/3}%"></span>`;
  return s===3?jewel(grade):`<span class="glyph arsenal" style="background-position:${grade*20}% ${s*50}%"></span>`;
};

export const wearName=wear=>fullSet(wear)?.set??'혼합';
export const gearStrip=wear=>'<span class="planItems">'+wear.map((id,s)=>gearIcon(s,id)).join('')+'</span>';
export function gearTag(wear){
  const art=fullSet(wear);
  return `<span class="gearTag">${art?crest(art.id):'<i class="mixSeal" aria-hidden="true">◆</i>'}${wearName(wear)}</span>`;
}

// Share the seals and order between the real selector and a training preview.
// Only the training hall offers incomplete sets.
export function setShelf(p,{current,trial=false,exclude=[]}){
  const rows=gearArts.filter(a=>unlockedGear(p,a.id)).map(a=>({...a,n:setOwned(p,a.id)}))
    .filter(a=>trial||a.n===4)
    .sort((a,b)=>Number(isRelic(b.id))-Number(isRelic(a.id))||gearGrade(b.id)-gearGrade(a.id)||b.n-a.n);
  return `<div class="planShelf">${rows.map(a=>{
    const id=a.id,blocked=exclude.includes(id);
    const mark=blocked?'비교 중':a.n===4?'보유':a.n+'/4';
    return `<button class="planTile grade${gearGrade(id)}" style="--qi:${a.color}"
      ${trial?'data-hall="candidate-'+id+'"':'data-bind-set="'+id+'"'} aria-pressed="${current===id}" ${blocked?'disabled':''}
      aria-label="${a.set} 세트 · ${a.name} · ${mark}">
      ${crest(id)}<span><b>${a.set}<small>${current===id?'선택':mark}</small></b><em>${a.name}</em></span>
    </button>`;
  }).join('')}</div>`;
}

import {artForm,forms,formLabels,hasPath,paths} from './awakening.js';
import {requirement} from './chapter-unlocks.js';
import {awakeningLevel,canAwaken} from './codex.js';

export function formNote(id,key,art){
  const title=paths[id]?.[key]?.[0]??art.style;
  let note=art.note;
  if(key!=='base'){
    if(id===4)note='용 세 마리가 세 번씩 덮쳐요. 첫 직격 뒤 여덟 번은 위력의 25%로 때려요.';
    if(id===48)note='비검 36자루와 대검 12자루가 날아가요. 대검은 두목에게 50% 더 강해요.';
    if(id===50)note=key==='focus'?'발 구르기부터 마지막 폭발까지 최대 8타예요. 두목이 없으면 지목한 적을 노려요.':
      '불길이 돌아오며 적을 발밑으로 끌어들인 뒤 마지막 폭발로 띄워요.';
  }
  return (title?`<b class="artStyle">${title}</b> · `:'')+note;
}

export function formBadge(p,id){
  const key=artForm(p,id);
  return key==='base'?'':`<span class="formBadge ${key}">${formLabels[forms.indexOf(key)]}</span>`;
}
export function formPicker(p,id,trial=false){
  if(!paths[id])return '';
  if(!hasPath(p,id))return trial?'':`<div class="formLock">${canAwaken(p,id)?'':requirement('awakening')+' · '}Lv.${awakeningLevel} 각성 · 전투 효과 +1단계 및 집중·광역 선택</div>`;
  const current=artForm(p,id);
  const options=forms.map((key,i)=>{
    const attr=trial?`data-hall="form-${i}"`:`data-menu="artForm:${id}:${i}"`;
    return `<button ${attr} class="${key}" aria-pressed="${key===current}">${formLabels[i]}
      <small>${paths[id][key]?.[0]??'기존 무공'}</small></button>`;
  }).join('');
  const note=paths[id][current]?.[1]??'기존 공격 방식과 각성 보너스를 유지해요.';
  return `<div class="formPicker">
    ${trial?'':`<div><strong>✦ 각성 · 전투 효과 +1단계</strong>편성 ${p.preset+1} · 초식 선택</div>`}
    <div class="formButtons">${options}</div>
    ${trial?'':`<p>${note}</p>`}
  </div>`;
}

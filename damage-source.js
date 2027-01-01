import {evolutionByKey} from './journey-scrolls.js';
import {gearArts} from './gear-arts.js';
import {scrolls} from './journey.js';
import {pairs} from './links.js';
import {books} from './codex.js';
import {rivals} from './rivals.js';
import {reversals} from './reversal.js';

import {friends,partners} from './companions.js';

export const linkTags={ice:26,sun:4,wind:40,quake:44,storm:2,meteor:36,
  ...Object.fromEntries(pairs.map(q=>[q.name,q.id]))};
export function source(id,impact){
  // Secondary hits sometimes use the partner's element or another technique's hit effect.
  const tag=impact?.link??impact?.burnLink;
  if(tag){
    const leader=linkTags[tag];
    if(leader!==undefined)return 'pair:'+leader;
  }
  const key=impact?.credit??id;
  return typeof key==='string'?key:key<0?'basic':'art:'+key;
}
export function sourceName(key,p,style){
  const [kind,id]=key.split(':');
  if(kind==='reversal')return '환경 반격 · '+reversals[id].name;
  if(kind==='friend')return friends[id][0]+' · '+partners[id].art;
  if(kind==='duet')return '합격기 · '+partners[id].team;
  if(kind==='set')return gearArts[id].name;
  if(kind==='evolution')return evolutionByKey[id].name;
  if(kind==='journey')return scrolls[id].name;
  if(kind==='art')return books[id].name;
  if(kind==='pair')return pairs.find(q=>q.id===Number(id)).name;
  return {weather:'천지이변',trance:'무아지경',basic:'기본 공격',counter:'던전 특기',riposte:'완벽 회피 · 반격',finisher:'마무리 일격',tempest:'폭풍진',ascend:'초월검기',signature:rivals[p.signature]?.signature,career:style?.name,moon:'잔월비검'}[kind];
}

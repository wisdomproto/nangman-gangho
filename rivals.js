// Each entry supplies the signature's movement, additional contact sequence,
// and the two techniques that alternate with it. Index is the save identity.
import {cleared} from './career.js';
import {accessible,experiencePatch} from './chapter-unlocks.js';
import {hasFortune,fortuneBookOpen} from './fortunes.js';
import {chapterStats} from './challenge.js';
import {masterArts} from './duel.js';
export const volumes=['꽃비 내리는 길','등불 나루','안개 협곡','연화루','천등사','청죽림','철벽관','적운봉','금월궁','천외천'];
const roster=[
 ['연비','꽃비검','cut','plum','꽃',1,'return','rain'],
 ['강묵','금강쇄','punch','gold','산',2,'drop','dash'],
 ['류현','쌍류지','beam','ice','파',1,'storm','ridge'],
 ['소담','죽림청음','shade','jade','음',3,'echo','storm'],
 ['진응','매발톱','dash','gold','조',2,'punch','beast'],
 ['설린','월하쌍도','return','violet','월',3,'cross','dash'],
 ['유진도','북두유성검','cage','ice','별',1,'cut','return'],
 ['자영','오흔마조','echo','violet','조',3,'dash','shade'],
 ['설아','한천빙침','rain','ice','침',1,'ridge','storm'],
 ['윤하','자등십자검','cross','plum','꽃',3,'cut','echo'],
 ['단유','적선회풍','return','fire','풍',2,'blast','dash'],
 ['초연','벽옥타구','drop','jade','산',1,'return','ridge'],
 ['화진','만등지','beam','fire','별',2,'blast','meteor'],
 ['무진','철산붕','ridge','gold','산',2,'punch','drop'],
 ['금란','유성회마창','dash','gold','침',2,'return','ridge'],
 ['죽옹','취죽연환','ridge','jade','풍',1,'dash','rain'],
 ['홍야','매영분신','eclipse','plum','월',3,'echo','cross'],
 ['사월','자전사무','storm','violet','파',3,'shade','beast'],
 ['백강','단악중검','drop','ice','별',1,'cage','cut'],
 ['용화','삼룡합장','beast','gold','룡',2,'beam','punch'],
 ['철륜','금륜귀환','cross','gold','풍',3,'return','storm'],
 ['도화','취검구절','rain','plum','조',1,'return','dash'],
 ['한적','염룡진천','inferno','fire','룡',2,'dash','blast'],
 ['해란','구일낙성','meteor','fire','별',2,'beam','inferno'],
 ['채령','공작쌍선','echo','plum','침',3,'storm','eclipse'],
 ['엽무','일엽천검','winter','jade','침',1,'cage','return'],
 ['월궁주','월식천뢰','storm','gold','월',3,'echo','cross'],
 ['청후','창해무량','winter','ice','파',1,'beast','ridge'],
 ['무허','음양귀일','shade','jade','룡',3,'storm','return'],
 ['적련제','천라혈검','eclipse','fire','별',3,'cross','echo']
];
const arts=[1,2,3].flatMap(path=>masterArts(path,9));
export const rivals=roster.map(([name,signature,style,tint,pattern,path,...moves],id)=>{
  const chapter=Math.floor(id/3);
  const school=masterArts(path,9);
  const art=s=>school.find(a=>a.style===s)??arts.find(a=>a.style===s);
  const special={...art(style),name:signature,pattern};
  const deck=moves.slice(0,chapter<2?1:2).map(art);
  if(chapter>=6)deck.push(masterArts(path,9)[chapter===9?9:7]);
  const unique=deck.filter((a,i)=>a.style!==style&&deck.findIndex(b=>b.style===a.style)===i);
  return {id,name,chapter,path,tint,signature,arts:[...unique,special]};
});
// The roster order is permanent. Older victories unlock their techniques too.
export const rivalsOpen=p=>accessible(p,'rivals');
// Before the chapter split a player could already have earned a technique in chapter 6.
export const signaturesOpen=p=>rivalsOpen(p)||(cleared(p)>=50&&p.rivalWins>0);
export const learnedSignature=(p,id)=>Number.isInteger(id)&&!!rivals[id]&&id<p.rivalWins&&signaturesOpen(p);
export const forms=Object.freeze({base:'기본',focus:'일점집중',spread:'분산타격',pursuit:'추혼식'});
export const canUseForm=(p,form)=>typeof form==='string'&&Object.hasOwn(forms,form)&&(form!=='pursuit'||hasFortune(p,'hermit'));
export function signatureForm(p,id){
  const choice=p.signatureForms?.[id];
  return learnedSignature(p,id)&&canUseForm(p,choice)?choice:'base';
}
// An encounter only changes a technique's targeting. No quest, loot or XP hooks.
export function chooseForm(p,id,form,save){
  if(!learnedSignature(p,id)||!canUseForm(p,form))return false;
  const signatureForms={...p.signatureForms,[id]:form};
  if(!save({...p,signatureForms}))return false;
  p.signatureForms=signatureForms;
  return true;
}
export function equipSignature(p,id,save){
  if(id!==null&&!learnedSignature(p,id))return false;
  const activities=id==null?p.activities:experiencePatch(p,'rivals');
  if(!save({...p,signature:id,activities}))return false;
  Object.assign(p,{signature:id,activities});
  return true;
}
export function rivalRun(id){
  const r=rivals[id];
  if(!r)return null;
  const level=r.chapter+1;
  const curve=[390000,620000,980000,1650000,2850000,5250000,10000000,20000000,42000000,85000000,170000000];
  const base=curve[r.chapter],hp=Math.round(base*(curve[level]/base)**((id%3)/3));
  return {kind:'rival',rival:id,path:r.path,tint:r.tint,portrait:1,rank:level,level,name:volumes[r.chapter],target:r.name,
    groups:[1],span:45,boss:true,hp:hp/640,
    attack:12*1.25**(id/3),arts:r.arts};
}
// A private lesson has its own clear flag. It must never count as a roster victory.
export function hermitLesson(p){
  if(!fortuneBookOpen(p)||!p.encounters.found.includes('hermit')||hasFortune(p,'hermit'))return null;
  const run=rivalRun(28);
  // Scale to a fraction of the last completed chapter, never to equipped gear.
  const previous=Math.min(99,Math.floor(cleared(p)/10)*10-1);
  const stats=chapterStats(previous);
  return {...run,fortune:'hermit',name:'기연 · 구름 위의 비무',target:'무허',level:8,rank:3,
    hp:Math.round(stats.boss*.42)/640,attack:stats.attack*.92,span:45,arts:[run.arts[0],run.arts.at(-1)]};
}
export function prize(id){
  return {stones:300+100*rivals[id].chapter,insight:id%3===2?2:0};
}
export function settleRival(p,id,save){
  if(!rivalsOpen(p)||!rivals[id]||id!==(p.rivalWins??0))return false;
  const {stones,insight}=prize(id);
  const next={...p,rivalWins:id+1,stones:p.stones+stones,insight:p.insight+insight};
  if(!save(next))return false;
  Object.assign(p,next);
  return true;
}

import {cleared} from './career.js';
import {hasFortune,spiritFriend} from './fortunes.js';

// Saved slot IDs are stable. New companions are appended after the spirit.
export const friends=[
  ['홀로 여행','혼자서도 씩씩하게',0],
  ['너굴이','공격력 +5%',1],
  ['부엉이','재사용 가속 +8%',5],
  ['산돼지','체력 +15%',10],
  ['소하 사저','피해 감소 +8%p',60],
  ['비취룡 소옥','공격력 +2% · 체력 +5%',null],
  ['설산창객 백린','치명타 확률 +4%p',80]
];
export const partners=[null,
  {key:'wild',burst:'jade',size:43,color:'#79ffe5',icon:24,delay:4.2,sound:14,
    art:'분신연참',team:'월영난무',tip:'분신 둘과 함께 적의 양옆을 베어요.',duet:'다섯 분신이 포위하고 연우의 검기가 적진을 가로질러요.'},
  {key:'sky',burst:'gold',size:39,color:'#ffe183',icon:39,delay:4.6,sound:48,
    art:'금우비도',team:'천우성진',tip:'깃털 넷이 적을 추적해 주변까지 타격해요.',duet:'연우와 함께 쏜 깃털 열 개가 남은 적을 끝까지 따라가요.'},
  {key:'wild',burst:'fire',size:51,color:'#ffca81',icon:29,delay:5.1,sound:44,
    art:'철산돌진',team:'파산진천',tip:'돌진해 적을 한곳으로 몰아 망치를 내려쳐요.',duet:'몰아놓은 적에게 연우가 세 줄기 지진을 일으켜요.'},
  {key:'sky',burst:'plum',size:64,color:'#ffaadb',icon:27,delay:4.5,sound:21,
    art:'낙영쾌검',team:'비화쌍검',tip:'적을 두 번 가로지르며 꽃잎 검기를 날려요.',duet:'두 사람의 검기가 교차한 자리에 매화가 폭발해요.'},
  {key:'jade',burst:'jade',size:41,color:'#85fff2',icon:3,delay:5,sound:4,
    art:'비취용식',team:'창룡승천',tip:'비취빛 숨결로 네 번 휩쓸고 마지막에 적을 밀어내요.',duet:'연우의 검기와 합쳐진 숨결이 청룡이 되어 적진을 관통해요.'},
  {key:'jade',burst:'ice',size:66,color:'#afe2ff',icon:31,delay:4.8,sound:43,
    art:'설화삼창',team:'빙천일섬',tip:'얼음 창을 세 번 뻗어 일직선의 적을 꿰뚫어요.',duet:'다섯 창끝이 모인 자리에 연우가 거대한 빙창을 꽂아요.'}
];
export function friendAvailable(p,id){
  if(id===0)return true;
  if(id===spiritFriend)return hasFortune(p,'spirit');
  return Number.isInteger(id)&&!!friends[id]&&cleared(p)>=friends[id][2];
}
// Late formations have up to eight attacks. Grow together with the hero
// after the first chapter without letting later rounds scale indefinitely.
export const partnerPower=(p,id)=>(1+Math.min(9,Math.max(0,p.level-10)*.05))*(1+(bondLevel(p,id)-1)*.08);
export const bondGoals=[0,8,24,55,100],maxBond=bondGoals.length;
export const bondLevel=(p,id)=>bondGoals.filter(n=>n<=(p.bonds?.[id]||0)).length;
export const partnerNotice=p=>partners.some((mate,id)=>mate&&!(p.metFriends&(1<<id))&&friendAvailable(p,id));
export function restoreBonds(p){
  p.bonds=partners.map((mate,i)=>{
    const n=p.bonds?.[i];
    return mate&&Number.isInteger(n)&&n>0&&friendAvailable(p,i)?Math.min(bondGoals.at(-1),n):0;
  });
  p.metFriends=Number.isInteger(p.metFriends)?p.metFriends&((1<<partners.length)-2):0;
}
export function choosePartner(p,id){
  if(!friendAvailable(p,id))return false;
  p.friend=id;
  if(id)p.metFriends|=1<<id;
  if(id>1&&p.activities)p.activities.learned={...p.activities.learned,companion:true};
  return true;
}
export const partnerKeys=partners.flatMap((mate,i)=>mate?['friend:'+i,'duet:'+i]:[]);

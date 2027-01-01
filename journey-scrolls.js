// Indices are stored in a saved route and in its pending three-way offer.
// Append new books here; never reorder the first nine.
export const scrolls=[
  {id:4,name:'구룡출해',text:'세 번의 파도에 용 아홉 마리가 솟아올라 적을 추적해요.'},
  {id:26,name:'삼광분맥',text:'처치한 적에게서 세 갈래 광선이 갈라져요. 고수에게는 세 줄기가 되돌아와요.'},
  {id:48,name:'검우환생',text:'쓰러진 적에게서 검이 솟아 다음 적을 쫓아요. 고수에게는 여섯 타마다 검이 생겨요.'},
  {id:43,name:'빙련쇄혼',text:'얼어붙은 적이 깨지면 얼음꽃이 피고 주변까지 얼려요. 고수에게도 얼음꽃이 터져요.'},
  {icon:42,name:'천뢰인',text:'여섯 타마다 벼락이 떨어져 주변 적을 쳐요. 재사용 0.19초.'},
  {icon:3,name:'일륜화옥',text:'무공을 두 번 쓸 때마다 적 주위에 태양 세 개가 솟아 폭발해요.'},
  {icon:18,name:'월영쌍참',text:'무공을 세 번 쓸 때마다 달빛 검기 두 줄기가 적을 교차해 베어요.'},
  {icon:9,name:'홍련회생',text:'열두 타마다 연꽃으로 공격하고 체력을 6% 회복해요. 재사용 1.8초.'},
  {icon:29,name:'반탄금강',text:'받는 피해가 20% 줄고, 피격 시 지면이 갈라져요. 재사용 1.4초.'},
  {icon:17,name:'파산경',text:'체력이 30% 이하인 적에게 주는 피해가 15% 늘어요.'},
  {icon:40,name:'추풍결',text:'무공의 재사용 시간이 8% 짧아져요.'},
  {icon:32,name:'낙뢰부',text:'무공을 네 번 쓸 때마다 적의 머리 위에 뇌창을 떨어뜨려요.'},
  {icon:37,name:'화운결',text:'무공을 네 번 쓸 때마다 타오르는 운석을 떨어뜨려요.'},
  {icon:38,name:'파군진',text:'두목과 비무 고수에게 주는 피해가 12% 늘어요.'},
  {icon:31,name:'흑월인',text:'열 타마다 적의 등 뒤에서 검은 달이 솟아올라 베어요.'},
  {icon:10,name:'추혼결',text:'치명타 확률이 8%p 올라요.'},
  {icon:33,name:'청죽침',text:'여덟 타마다 적에게 비취색 침을 날려요.'},
  {icon:13,name:'청죽심법',text:'체력이 70% 이상인 적에게 주는 피해가 15% 늘어요.'},
  {icon:36,name:'칠성인',text:'무공을 세 번 쓸 때마다 별빛 한 줄기가 적을 꿰뚫어요.'},
  {icon:5,name:'장생결',text:'전투에 들어설 때 최대 체력의 10%를 회복해요.'}
];

// A book belongs to exactly one pair. The result follows from the picks,
// even after a reload, and is never added to the permanent martial arts.
export const evolutions=[
  {a:0,b:4,key:'thunder',name:'뇌룡천강',color:'#87ecff',text:'아홉 용이 번개를 두르고 물어뜯은 적에서 주변으로 연쇄 감전을 일으켜요.'},
  {a:1,b:5,key:'sun',name:'태양절맥',color:'#ffbc57',text:'관통한 적과 되돌아온 광선 끝에서 작은 태양이 터져요. 겹치면 여러 번 맞아요.'},
  {a:2,b:3,key:'frost',name:'빙백검우',color:'#97f6ff',text:'얼음꽃이 깨지면 얼음검 일곱 자루가 적들을 나눠 쫓아요. 혼자 남은 고수에게는 모두 꽂혀요.'},
  {a:6,b:7,key:'lotus',name:'홍련월무',color:'#ff99ba',text:'달빛 검기가 적을 모은 자리에 붉은 연꽃이 피고, 명중하면 체력을 4% 더 회복해요.'},
  {a:8,b:9,key:'earth',name:'금강지진',color:'#ffe178',text:'피격 시 반격의 균열이 공격자를 향해 뻗으며 세 번 연달아 터져요.'},
  {a:10,b:11,key:'wind',name:'풍뢰선풍',color:'#7bffcf',text:'뇌창이 꽂힌 자리에 회오리가 생겨 적을 끌어당기고 벼락이 내리쳐요.'},
  {a:12,b:13,key:'meteor',name:'유성화우',color:'#ff976c',text:'운석 다섯 개가 적을 나눠 덮쳐요. 적이 하나면 한 곳에 집중돼요.'},
  {a:14,b:15,key:'shadow',name:'묵영십자',color:'#dda7ff',text:'검은 달이 넷으로 갈라지고 네 방향에서 급습해 십자로 베어요.'},
  {a:16,b:17,key:'jade',name:'청죽검림',color:'#a3ff93',text:'침이 꽂힌 곳에서 다섯 줄기 죽검이 차례로 솟아 적진을 갈라요.'},
  {a:18,b:19,key:'stars',name:'칠성천쇄',color:'#ffdf93',text:'일곱 별이 적을 에워싼 뒤 한 점으로 쏟아져요. 명중하면 체력을 4% 회복해요.'}
];
export const partnerOf=i=>{
  const pair=pairOf[i];
  return pair.a===i?pair.b:pair.a;
};
export const pairOf=scrolls.map((_,i)=>evolutions.find(p=>p.a===i||p.b===i));
export const completed=picks=>evolutions.filter(q=>picks.includes(q.a)&&picks.includes(q.b));
export const evolutionFor=(picks,i)=>picks.includes(i)&&picks.includes(partnerOf(i))?pairOf[i]:null;
export const evolvedKey=q=>'evolution:'+q.key;
export const evolutionByKey=Object.fromEntries(evolutions.map(q=>[q.key,q]));

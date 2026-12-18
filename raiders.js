// Atlas order is permanent: four actors (8 poses) and four matching 6-frame skills per court.
export function raidFiles(kind){
  const files=['raiders-'+kind,'raid-arts-'+kind];
  if(kind==='xp')files.push('jade-dive','stance-tower');
  if(kind==='gold'||kind==='chase')files.push('stance-'+kind);
  return files;
}
function roster(kind,rows){
  const [sheet,art]=raidFiles(kind);
  return rows.map(([name,skill,height,color,cue,hint],row)=>({kind,sheet,art,row,name,skill,height,color,cue,hint}));
}
export const raiders={
  gold:roster('gold',[
    ['금니 생쥐','홍금참',177,'#ff6c29',0,'금고에 바짝 붙어 붉은 비단을 단 단검으로 베어요.'],
    ['엽전 고양이','비전표',191,'#ffc439',11,'멀리서 회전하는 엽전을 날려 금고를 노려요.'],
    ['철퇴 멧돼지','금추격',192,'#ff9423',17,'황금 망치를 치켜들었다가 금고를 내려쳐요.'],
    ['금사자 두목','사자후권',195,'#ffb82d',4,'마지막 공세에 나타나 사자 형상의 권기를 쏟아내요.']
  ]),
  xp:roster('xp',[
    ['설산 검객','빙천낙검',210,'#59ceff',37,'머리 위에서 떨어진 검이 얼음 칼날을 솟구치게 해요.'],
    ['홍매선녀','화접선무',204,'#ff70a7',15,'비단 부채가 활짝 펴지며 꽃잎이 소용돌이쳐요.'],
    ['금강권승','불광대수인',209,'#ff9326',7,'손을 뻗어 금빛 손바닥과 불꽃을 터뜨려요.'],
    ['벽옥선사','청봉뇌정',216,'#35ffb0',42,'옥빛 봉황이 선회한 뒤 급강하하면 벼락이 내리쳐요.']
  ]),
  chase:roster('chase',[
    ['적미호','화연탄',203,'#ff6439',46,'질주 직전에 던진 연막탄이 포물선을 그리며 터져요.'],
    ['자건비적','자영표',195,'#bf78ff',11,'보라색 표창을 회전시켜 처음 겨눈 곳으로 쏴요.'],
    ['흑익도','청우비도',196,'#26d4f0',35,'세 갈래 깃털 비도가 한꺼번에 날아들어요.'],
    ['설표 채주','혈조륜',204,'#ff315b',53,'5층마다 마지막에 나타나 갈고리 칼날로 세 줄을 그어요.']
  ]),
  mine:roster('mine',[
    ['청정석 수호령','청정 낙석',193,'#32ecf8',37,'푸른 결정이 떨어진 자리에 수정 가시가 솟아요.'],
    ['자수정 수호령','자전 낙석',191,'#d574ff',42,'번개를 머금은 자수정이 보랏빛 파편으로 부서져요.'],
    ['화강석 수호령','용암 낙석',186,'#ff6125',44,'뜨거운 용암이 바위 틈을 뚫고 분출해요.'],
    ['황철석 수호령','황철 낙석',202,'#ffb52f',17,'금속 덩어리가 땅에 부딪혀 황금빛 쇳조각이 튀어요.']
  ])
};

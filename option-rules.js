export const optionFee=p=>40+20*p.locks.filter(Boolean).length;
// Per unlocked line. Lower S odds shift only to D, preserving A–C odds
// and all value ranges. Kept rows retain their original option level.
export const optionLevel=p=>p.rank>=2?2:1;
export const optionTables={
  1:[['S',0.1,9,10],['A',5,7,8],['B',30,5,6],['C',30,3,4],['D',34.9,2,2]],
  2:[['S',0.2,11,12],['A',15,9,10],['B',30,7,8],['C',25,5,6],['D',29.8,3,4]]
};
export const optionGrade=(p,i)=>optionTables[p.optionLevels[i]].find(([, ,min])=>p.options[i]>=min)?.[0]||'D';

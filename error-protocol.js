// The client outbox and the write-only endpoint accept the same closed format.
// No free text, stack arguments, URLs, save objects, or persistent player identifiers.
export const reportModes=['boot','title','loading','passage','field','gate','gold','xp','chase','mine','archive',
  'career','rival','journey','bounty','relay','endless','training','other'];
export const reportMenus=['','character','profile','book','gear','shop','jobs','menu','reset','records','dungeons',
  'gifts','prologue','story','defeat','victory','pause','offer','hunt','entry','trialClear','trialInfo','chapterOrder',
  'journal','rivals','rivalEnd','signatures','journey','travelQuit','bounty','relay','relayQuit','relayRetry','relayWait',
  'sparring','endless','endlessQuit','endlessScore','atlas','watch','world','dress','encounter','fortune','other'];
export const errorTypes=['Error','TypeError','ReferenceError','SyntaxError','RangeError','URIError','EvalError',
  'AggregateError','DataCloneError','InvalidStateError','IndexSizeError','EncodingError','NetworkError','NotAllowedError',
  'QuotaExceededError','AbortError','NotSupportedError','TimeoutError','SecurityError','Unknown'];
const kinds=['exception','rejection','resource','loading','worker','storage','canvas'];
const reasons=['unknown','undefined-read','null-read','not-callable','not-defined','stack-limit','import',
  'fetch','decode','missing','context-lost','damaged','recovered','version','storage','write','mirror'];
const limits={round:100000,chapter:10,stage:10,level:1000000,floor:1000000,wave:1000000,boss:2,
  enemies:10000,skill:999,partner:999};
const exact=(obj,keys)=>!!obj&&typeof obj==='object'&&!Array.isArray(obj)&&
  Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
const numberIn=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
export function validReport(r){
  if(!exact(r,['id','version','at','kind','type','reason','file','trace','scene'])||
    typeof r.id!=='string'||!/^[a-f0-9]{32}$/.test(r.id)||
    typeof r.version!=='string'||!/^(?:local|[a-f0-9]{7,40})$/.test(r.version)||
    !numberIn(r.at,8640000000000000)||!r.at||!kinds.includes(r.kind)||
    !errorTypes.includes(r.type)||!reasons.includes(r.reason)||
    typeof r.file!=='string'||r.file!==''&&!/^[a-z0-9_-]{1,64}\.(js|css|webp|ttf|mp3|mp4)$/.test(r.file)||
    !Array.isArray(r.trace)||r.trace.length>4||
    !r.trace.every(s=>typeof s==='string'&&/^[a-z0-9_-]{1,64}\.js:\d{1,7}:\d{1,7}$/.test(s)))return false;
  const scene=r.scene;
  return exact(scene,['mode','menu',...Object.keys(limits)])&&reportModes.includes(scene.mode)&&
    reportMenus.includes(scene.menu)&&(scene.skill!==null||scene.partner===null)&&
    Object.entries(limits).every(([key,limit])=>
      ((key==='skill'||key==='partner')&&scene[key]===null)||numberIn(scene[key],limit));
}

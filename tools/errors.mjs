// Read a private local inbox or an export of R2's errors/ prefix. Never serve it over HTTP.
import {homedir} from 'node:os';
import {join,resolve} from 'node:path';
import {lstat,readdir,readFile} from 'node:fs/promises';
import {validReport} from '../error-protocol.js';
import {books} from '../codex.js';
import {pairs} from '../links.js';

const path=process.argv[2]?resolve(process.argv[2]):join(homedir(),'.nangman-gangho','errors');
const modes={boot:'초기화',title:'시작 화면',loading:'로딩',passage:'장면 전환',field:'기본 전장',gate:'관문',
  gold:'황금전',xp:'연무탑',chase:'흑풍채',mine:'천철광산',archive:'장경각',career:'전직',
  rival:'비무첩',journey:'강호행',bounty:'추적전',relay:'연속전',endless:'무한 연무대',training:'수련장'};
function location(s){
  const pair=pairs.find(p=>p.id===s.skill&&p.partner===s.partner);
  const skill=id=>books[id]?.name||'#'+id;
  return [s.round&&s.round+'회차',s.chapter&&s.chapter+'-'+s.stage,s.level&&'Lv.'+s.level,
    modes[s.mode]||s.mode,s.floor&&s.floor+'단계',s.wave&&s.wave+'무리',s.boss&&'보스 '+s.boss+'페이즈',
    s.enemies&&'적 '+s.enemies,s.menu&&'창 '+s.menu,
    s.skill!==null&&(pair?.name||skill(s.skill)+(s.partner===null?'':' + '+skill(s.partner)))].filter(Boolean).join(' · ');
}

const ids=new Set(),groups=new Map();
let invalid=0;
async function read(file,root=false){
  const stat=await lstat(file);
  if(stat.isDirectory()&&root){
    for(const entry of await readdir(file,{withFileTypes:true})){
      if(entry.isFile()&&entry.name.endsWith('.json'))await read(join(file,entry.name));
      if(entry.isDirectory()&&/^(?:local|[a-f0-9]{7,40})$/.test(entry.name))await read(join(file,entry.name),true);
    }
    return;
  }
  if(!stat.isFile()||stat.size>4096){invalid++;return}
  let data;
  try{data=JSON.parse(await readFile(file,'utf8'))}catch{invalid++;return}
  const {received,...r}=data||{};
  if(!validReport(r)){invalid++;return}
  if(ids.has(r.id))return;
  ids.add(r.id);
  const key=[r.version,r.kind,r.type,r.reason,r.file,r.trace[0]].join('/');
  const group=groups.get(key)||{count:0};
  group.count++;
  const time=typeof received==='string'&&Number.isFinite(Date.parse(received))?Date.parse(received):r.at;
  if(!group.r||time>group.time)Object.assign(group,{time,r});
  groups.set(key,group);
}
try{await read(path,true)}catch(e){
  if(process.argv[2]||e.code!=='ENOENT')throw e;
}
console.log('오류 '+ids.size+'건 · '+groups.size+'종류'+(invalid?' · 제외 '+invalid+'건':''));
for(const {count,r,time} of [...groups.values()].sort((a,b)=>b.count-a.count||b.time-a.time)){
  console.log('['+count+'건] '+r.version.slice(0,10)+' · '+r.kind+' · '+r.type+' · '+r.reason+' · '+(r.file||'위치 미상'));
  console.log('  최근 '+new Date(time).toISOString()+' · '+location(r.scene));
  if(r.trace.length)console.log('  '+r.trace.join(' ← '));
}

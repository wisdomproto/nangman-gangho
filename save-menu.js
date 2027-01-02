import {saveData,replaceProgress} from './progress.js';
import {fileLimit,NewerSave} from './save-data.js';

const stamp=at=>new Intl.DateTimeFormat('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(at);
const fmt=n=>n.toLocaleString('ko-KR');
const gate=p=>p.round+'회차 · '+(Math.floor(p.step/10)+1)+'-'+(p.step%10+1)+(p.won?' 돌파':'');
const button=(key,text,cls='')=>'<button type="button" data-do="record:'+key+'" class="go '+cls+'">'+text+'</button>';
const copy=text=>'<p class="recordCopy">'+text+'</p>';
const alert='<div role="alert" class="recordError" hidden></div>';
function card(p,label,at,active=false){
  return '<div class="recordCard'+(active?' incoming':'')+'"><small>'+label+'</small>'+
    '<strong>연우 <b>Lv.'+p.level+'</b></strong><span>'+gate(p)+'</span>'+
    '<span class="funds"><i class="drop gold" role="img" aria-label="금화"></i>'+fmt(p.coins)+'</span>'+
    '<span class="funds"><i class="drop crystal" role="img" aria-label="소환석"></i>'+fmt(p.stones)+'</span>'+
    (at?'<time>'+stamp(at)+'</time>':'')+'</div>';
}

export function createSaveMenu({p,show,content,setMenuOpen,gameMenu,close,askReset,reload}){
  let selected=null,history=[],screen='',session=0;
  function render(view,title,body,closeable=true){
    screen=view;session++;
    show('records',title,'<div class="records">'+body+alert+'</div>',closeable);
    setMenuOpen(true);
    const focus=content.querySelector('[data-do="record:cancel"],[data-do="record:continue"]')||content.querySelector('button');
    focus?.focus({preventScroll:true});
  }
  function error(text){
    const el=content.querySelector('.recordError');
    if(!el)return;
    el.textContent=text;el.hidden=false;el.scrollIntoView({block:'nearest'});
  }
  function rows(blocked){
    if(!history.length)return '';
    const list=history.map((entry,i)=>{
      const title=entry.pinned?'교체 직전':!blocked&&entry.at===saveData.at?'최신 백업':'이전 백업';
      return '<button data-do="record:pick:'+i+'" class="saveRow"><span><strong>'+title+'</strong>'+
        '<time>'+stamp(entry.at)+'</time></span><span>Lv.'+entry.player.level+
        '<small>'+gate(entry.player)+'</small></span><b>›</b></button>';
    });
    return '<div class="recordHeading">이 기기의 백업 <small>선택 후 확인</small></div>'+list.join('');
  }
  function open(){
    selected=null;
    const {blocked,degraded,failed,canExport}=saveData.status;
    if(blocked&&blocked!=='damaged'){
      const [title,text]={
        changed:['다른 창에서 기록 변경','기록이 겹치지 않도록 이 창의 저장을 멈췄어요. 다른 창을 닫고 최신 기록을 불러오세요.'],
        storage:['저장소를 열 수 없어요','기록을 보호하기 위해 저장을 멈췄어요. 브라우저의 사이트 데이터 허용 여부와 남은 공간을 확인해 주세요.'],
        version:['새 버전의 저장 기록','현재 버전에서는 이 기록을 열 수 없어요. 게임을 업데이트한 뒤 다시 시도해 주세요.']
      }[blocked];
      render('locked',title,copy(text)+(canExport?
        card(p,'이 창에 남은 기록')+button('export','이 기록을 파일로 저장')+'<span class="recordResult" role="status"></span>':'')+
        button('reload','다시 불러오기','green'),false);
      return;
    }
    const damaged=blocked==='damaged';
    history=saveData.backups();
    const top=damaged?copy('진행 기록과 자동 백업을 읽지 못해 저장을 멈췄어요. '+(history.length?'아래의 교체 직전 기록이나 저장 파일로 복구할 수 있어요.':'따로 보관한 파일이나 다른 기기에서 저장한 파일을 불러오세요.')):
      '<div class="saveSummary"><strong>연우 <b>Lv.'+p.level+'</b></strong><span>'+gate(p)+'</span></div>';
    const state=damaged?'':failed||degraded?copy((failed?'진행을 저장하지 못했어요.':'자동 백업을 만들지 못했어요.')+' 파일을 저장한 뒤 기기 여유 공간을 확인해 주세요.'):
      '<div class="saveHint">자동 백업 · 최근 2개 보관</div>';
    render('list',damaged?'저장 기록 복구':'저장 관리',top+state+
      '<div class="transfer"><div class="recordHeading">기기 이전</div>'+
      copy('저장한 파일을 새 기기로 옮긴 뒤, 새 기기의 저장 관리에서 불러오세요.')+
      '<div class="foot">'+(damaged?'':button('export','파일 저장'))+button('import','파일 불러오기','green')+'</div>'+
      '<input id="saveFile" type="file" accept=".json,application/json" hidden>'+
      '<span class="recordResult" role="status"></span></div>'+rows(damaged)+
      (damaged?button('reset','기록 초기화','secondary'):copy('사이트 데이터를 지우면 자동 백업도 사라져요. 파일은 따로 보관하세요.'))+
      (damaged?'':button('back','메뉴로','secondary')),!damaged);
    content.querySelector('#saveFile').onchange=chooseFile;
  }
  function preview(item,file=false){
    const hasSave=!saveData.status.blocked;
    const same=hasSave&&JSON.stringify(p)===JSON.stringify(item.player);
    selected=same?null:item;
    render('preview',file?'기록을 가져올까요?':'기록을 복원할까요?',
      '<div class="recordPair">'+(hasSave?card(p,'현재 기록'):'')+
      card(item.player,file?'가져올 기록':'복원할 기록',item.at,true)+'</div>'+
      (same?copy('현재 기록과 같아요. 기존 백업을 그대로 유지해요.')+button('cancel','돌아가기','secondary'):
        copy(hasSave?'진행 중인 전투가 종료돼요. 현재 기록은 ‘교체 직전’에 남고, 이전 백업은 지워져요.':'선택한 기록으로 게임을 다시 시작해요.')+
        '<div class="foot">'+button('cancel','취소','secondary')+button('apply',file?'가져오기':'복원하기','green')+'</div>'));
  }
  async function chooseFile(e){
    const input=e.target,file=input.files?.[0],id=session;
    input.value='';
    if(!file)return;
    if(!file.size||file.size>fileLimit)return error('비어 있거나 너무 큰 파일이에요. 1MB 이하의 저장 파일을 선택하세요.');
    try{
      const raw=await file.text();
      if(id!==session||!input.isConnected)return;
      preview(saveData.preview(raw),true);
    }catch(e){
      if(id===session&&input.isConnected)error(e instanceof NewerSave?'더 최신 버전의 파일이에요. 게임을 업데이트한 뒤 다시 시도해 주세요.':
        '낭만강호 저장 파일이 아니거나 손상된 파일이에요. 현재 기록은 그대로예요.');
    }
  }
  function download(){
    const raw=saveData.export(p);
    if(!raw)return error('저장 파일을 만들지 못했어요. 현재 기록을 확인해 주세요.');
    try{
      const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
      const link=document.createElement('a');
      link.href=url;
      link.download='nangman-gangho-Lv'+p.level+'-'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'.json';
      document.body.append(link);
      try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
    }catch{return error('파일을 저장할 수 없어요. 브라우저의 다운로드 설정을 확인해 주세요.')}
    content.querySelector('.recordError').hidden=true;
    content.querySelector('.recordResult').textContent='다운로드한 파일을 확인하세요. 원래 기기의 기록은 유지돼요.';
  }
  function command(key,n){
    if(key==='open')return open();
    if(key==='reload')return reload();
    if(key==='continue')return close();
    if(key==='back')return gameMenu();
    if(key==='cancel')return open();
    if(key==='reset')return askReset();
    if(key==='export')return download();
    if(key==='import')return content.querySelector('#saveFile').click();
    if(key==='pick'&&history[n])return preview(history[n]);
    if(key==='apply'&&selected){
      if(!replaceProgress(p,selected.raw)){
        error('기록을 바꾸지 못했어요. 저장 공간과 파일을 확인한 뒤 다시 시도하세요.');return;
      }
      selected=null;reload();
    }
  }
  function startup(){
    const {blocked,notice,at}=saveData.status;
    if(blocked)return open();
    if(notice==='recovered'){
      render('recovered','자동 복구 완료',card(p,'복구한 기록',at,true)+
        copy('저장 기록을 읽을 수 없어 가장 최근의 정상 백업을 불러왔어요.')+button('continue','확인','green'));
    }
  }
  function back(){
    if(screen==='preview')return open();
    if(screen==='recovered')return close();
    if(!saveData.status.blocked)gameMenu();
  }
  return {open,command,back,startup};
}

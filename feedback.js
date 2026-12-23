export function setupFeedback(context){
  const byId=id=>document.getElementById(id);
  const note=byId('note'),text=byId('noteText'),send=byId('noteSend');
  const status=byId('noteStatus'),close=byId('noteClose');
  const version=document.querySelector('meta[name="revision"]')?.content||'local';
  let scene='',pending=null,busy=false;
  byId('feedback').onclick=()=>{
    const current=context();
    if(!current||note.open)return;
    if(!text.value.trim())scene=current.slice(0,120);
    byId('noteScene').textContent=scene+' · '+version.slice(0,7);
    status.textContent='';
    note.showModal();
  };
  note.onkeydown=e=>e.stopPropagation();
  note.oncancel=e=>{if(busy)e.preventDefault()};
  close.onclick=()=>note.close();
  text.oninput=()=>{
    send.disabled=busy||!text.value.trim();
    status.textContent='';
  };
  byId('noteForm').onsubmit=async e=>{
    e.preventDefault();
    const message=text.value.trim();
    if(!message||busy)return;
    if(pending?.message!==message||pending.scene!==scene){
      const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
      pending={message,scene,version,id};
    }
    busy=send.disabled=close.disabled=text.readOnly=true;
    status.textContent='전송 중…';
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),10000);
    try{
      const res=await fetch('/murim/api/feedback',{method:'POST',signal:abort.signal,
        headers:{'Content-Type':'application/json'},body:JSON.stringify(pending)});
      if(res.status!==201&&res.status!==204){
        status.textContent=res.status===429?'잠시 후 다시 보내 주세요.':'저장하지 못했어요. 다시 보내 주세요.';
        return;
      }
      pending=null;text.value='';
      status.textContent='✓ 의견을 서버에 저장했어요!';
      await new Promise(resolve=>setTimeout(resolve,950));
      note.close();
    }catch{status.textContent='연결을 확인하고 다시 보내 주세요.'}
    finally{
      clearTimeout(timer);
      busy=close.disabled=text.readOnly=false;send.disabled=!text.value.trim();
    }
  };
  return note;
}

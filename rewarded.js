// Host provides consent-aware GPT bootstrap and a placement per reward.
// Local runs are always isolated from the ad network.
export const isLocalTest=(host=window)=>['localhost','127.0.0.1','[::1]'].includes(host.location.hostname);
export function adSource(id,host=window){
  if(isLocalTest(host)||host.location.hostname==='nangman-gangho.pages.dev'&&!host.ganghoAdUnits)return 'test';
  return host.ganghoAdUnits?.[id]&&host.googletag?.apiReady?'gpt':'off';
}
export function presentRewarded(id,{progress,grant,finish,video},host=window){
  let ended=false,granted=false,visible=false,slot,service,timeout,cleanup;
  const listeners=[];
  function give(){
    if(ended||granted)return;
    granted=grant();
    if(!granted)end('expired');
  }
  function end(status){
    if(ended)return;
    ended=true;
    clearTimeout(timeout);
    cleanup?.();
    for(const [event,fn] of listeners)service.removeEventListener(event,fn);
    if(slot)host.googletag.destroySlots([slot]);
    finish(granted?'granted':status);
  }
  function listen(event,handler){
    const fn=e=>{if(!ended&&e.slot===slot)handler(e)};
    service.addEventListener(event,fn);
    listeners.push([event,fn]);
  }
  const cancel=()=>{if(!visible)end('skipped')};
  const source=adSource(id,host);
  if(source==='test'){
    if(!video){end('unavailable');return cancel}
    const doc=host.document;
    const fail=()=>end('unavailable');
    function play(){
      if(doc.hidden){video.pause();return}
      video.play().catch(e=>{
        if(ended||doc.hidden||e.name==='AbortError')return;
        if(!video.muted&&e.name==='NotAllowedError'){video.muted=true;play()}
        else fail();
      });
    }
    function update(){
      if(Number.isFinite(video.duration)&&video.duration>0)
        progress(video.currentTime/video.duration,Math.ceil(video.duration-video.currentTime));
    }
    function complete(){
      if(doc.hidden||!video.ended||video.currentTime<video.duration-.1)return fail();
      give();end('granted');
    }
    const events={timeupdate:update,loadedmetadata:update,ended:complete,error:fail};
    for(const [name,fn] of Object.entries(events))video.addEventListener(name,fn);
    doc.addEventListener('visibilitychange',play);
    cleanup=()=>{
      doc.removeEventListener('visibilitychange',play);
      for(const [name,fn] of Object.entries(events))video.removeEventListener(name,fn);
      video.pause();
    };
    video.src='/murim/media/cloud-stable.mp4';
    play();
  }else if(source==='gpt'){
    try{
      const tag=host.googletag;
      slot=tag.defineOutOfPageSlot(host.ganghoAdUnits[id],tag.enums.OutOfPageFormat.REWARDED);
      if(!slot){end('unavailable');return cancel}
      service=tag.pubads();
      slot.addService(service);
      listen('slotRenderEnded',e=>{if(e.isEmpty)end('unavailable')});
      listen('rewardedSlotReady',e=>{
        if(visible)return;
        clearTimeout(timeout);
        try{
          visible=true;
          if(e.makeRewardedVisible()===false)end('unavailable');
        }catch{end('unavailable')}
      });
      listen('rewardedSlotGranted',()=>{if(visible)give()});
      listen('rewardedSlotClosed',()=>end('skipped'));
      timeout=setTimeout(()=>end('unavailable'),14000);
      tag.display(slot);
    }catch{end('unavailable')}
  }else end('unavailable');
  return cancel;
}

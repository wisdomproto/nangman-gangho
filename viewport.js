// Size the title before the combat modules finish loading. Reuse the same
// measurements for input, overlays and the canvas on every resize.
export const touchScreen=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0;
export const installed=matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches||navigator.standalone;
export const appMode=installed||new URLSearchParams(location.search).get('app')==='1';
const screenEl=document.getElementById('screen'),view=document.getElementById('view');
document.body.classList.toggle('appMode',!!(appMode||touchScreen));
let current;
export function fitViewport(){
  // Only desktop previews need the fixed 390:844 phone frame.
  const vp=window.visualViewport;
  const useVisual=vp&&Math.abs(vp.scale-1)<.01;
  const width=useVisual?vp.width:innerWidth,vh=useVisual?vp.height:innerHeight;
  if(!width||!vh)return;
  const frame=width>=vh;
  const vw=frame?Math.min(width,Math.round(vh*390/844)):width;
  const css=getComputedStyle(document.documentElement);
  const edges=['top','right','bottom','left'];
  const inset=edges.map(side=>parseFloat(css.getPropertyValue('--inset-'+side))||0);
  const [top,right,bottom,left]=inset;
  const usableW=vw-left-right,usableH=vh-top-bottom;
  if(usableW<=0||usableH<=0)return;
  const layout=[width,vw,vh,devicePixelRatio,...inset].join('/');
  if(current?.layout===layout)return current;
  document.body.classList.toggle('framed',vw<width);
  const scale=Math.min(usableW/526,usableH/821);
  const w=vw/scale,h=vh/scale;
  const uiHeight=usableH/scale;
  edges.forEach((side,i)=>view.style.setProperty('--edge-'+side,inset[i]/scale+'px'));
  view.classList.toggle('compact',uiHeight<1000);
  view.classList.toggle('short',uiHeight<900);
  Object.assign(screenEl.style,{width:vw+'px',height:vh+'px',left:Math.floor((width-vw)/2)+'px'});
  Object.assign(view.style,{width:w+'px',height:h+'px',transform:'scale('+scale+')'});
  view.style.setProperty('--tap',Math.ceil(44/scale)+'px');
  view.style.setProperty('--logo',uiHeight*.26+'px');
  view.style.setProperty('--fall',h*1.3+'px');
  view.style.setProperty('--mapSize',Math.max(190,(uiHeight*.88-206)*5/6)+'px');
  screenEl.hidden=false;
  current={layout,w,h,scale,cssW:vw,cssH:vh,edgeBottom:bottom/scale};
  return current;
}
fitViewport();

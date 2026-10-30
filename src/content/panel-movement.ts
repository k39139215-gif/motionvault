export type PanelPosition={x:number;y:number};
type Options={initial?:PanelPosition;onChange?:(position:PanelPosition)=>void};

/** Move only our overlay, using pointer capture so page drag handlers never receive the gesture. */
export function makePanelMovable(panel:HTMLElement,handle:HTMLElement,options:Options={}){
  let position:PanelPosition={x:0,y:18},drag:{id:number;x:number;y:number;origin:PanelPosition}|undefined,closed=false;
  function place(next:PanelPosition){
    if(closed)return;
    const r=panel.getBoundingClientRect();
    position={x:Math.max(8,Math.min(Math.max(8,window.innerWidth-r.width-8),next.x)),y:Math.max(8,Math.min(Math.max(8,window.innerHeight-r.height-8),next.y))};
    panel.style.left=`${position.x}px`;panel.style.top=`${position.y}px`;panel.style.right='auto';
    options.onChange?.({...position});
  }
  function dock(side:'left'|'right'){const r=panel.getBoundingClientRect();place({x:side==='left'?18:window.innerWidth-r.width-18,y:18});}
  function down(e:PointerEvent){
    if(e.button!==0)return;
    e.preventDefault();e.stopPropagation();drag={id:e.pointerId,x:e.clientX,y:e.clientY,origin:{...position}};
    handle.setPointerCapture(e.pointerId);handle.setAttribute('data-dragging','true');
  }
  function move(e:PointerEvent){
    if(!drag||e.pointerId!==drag.id)return;
    e.preventDefault();e.stopPropagation();place({x:drag.origin.x+e.clientX-drag.x,y:drag.origin.y+e.clientY-drag.y});
  }
  function up(){
    const id=drag?.id;drag=undefined;handle.removeAttribute('data-dragging');
    if(id!==undefined&&handle.hasPointerCapture(id))handle.releasePointerCapture(id);
  }
  function key(e:KeyboardEvent){
    const directions:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    const vector=directions[e.key];if(!vector)return;
    e.preventDefault();e.stopPropagation();const step=e.shiftKey?80:20;place({x:position.x+vector[0]*step,y:position.y+vector[1]*step});
  }
  const resize=()=>place(position);
  handle.addEventListener('pointerdown',down);handle.addEventListener('pointermove',move);
  handle.addEventListener('pointerup',up);handle.addEventListener('pointercancel',up);handle.addEventListener('lostpointercapture',up);handle.addEventListener('keydown',key);
  window.addEventListener('resize',resize);
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):undefined;observer?.observe(panel);
  if(options.initial&&Number.isFinite(options.initial.x)&&Number.isFinite(options.initial.y))place(options.initial);else dock('right');
  return {dock,cleanup(){if(closed)return;up();closed=true;observer?.disconnect();window.removeEventListener('resize',resize);handle.removeEventListener('pointerdown',down);handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',up);handle.removeEventListener('pointercancel',up);handle.removeEventListener('lostpointercapture',up);handle.removeEventListener('keydown',key);}};
}

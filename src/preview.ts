import {motionSchema} from './core/motion-schema';
import {mountRecordedHover} from './core/hover-recording';
let stopHover=()=>{};
window.addEventListener('message',e=>{
  if(e.source!==parent||e.data?.type!=='MOTION_PREVIEW')return;
  const parsed=motionSchema.safeParse(e.data.pkg);if(!parsed.success)return;
  const pkg=parsed.data,host=document.querySelector('#capture')!;
  stopHover();
  const shadow=host.shadowRoot||host.attachShadow({mode:'open'});shadow.replaceChildren();
  const style=document.createElement('style');style.textContent=pkg.css;
  document.querySelector('#motion-fonts')?.remove();const fonts=document.createElement('style');fonts.id='motion-fonts';fonts.textContent=(pkg.css.match(/@font-face\{[^}]+\}/g)||[]).join('\n');document.head.append(fonts);
  const template=document.createElement('template');template.innerHTML=pkg.html;
  shadow.append(style,template.content.cloneNode(true));
  stopHover=(pkg.hoverRecording||pkg.clickRecording)?mountRecordedHover(shadow):()=>{};
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches)for(const a of pkg.animations){try{shadow.querySelector(`[data-sf-motion="${a.target}"]`)?.animate(a.keyframes as Keyframe[],{...a.timing,iterations:a.timing.iterations==='Infinity'?Infinity:a.timing.iterations});}catch{}}
  shadow.addEventListener('click',e=>{e.preventDefault();});
});

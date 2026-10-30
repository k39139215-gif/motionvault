import type { MotionPackage } from './motion-schema';
import {mountRecordedHover} from './hover-recording';
const json=(v:unknown)=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
const csp="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; media-src data:; connect-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'";
export function motionPreviewDocument(pkg:MotionPackage):string {
  const data=json(pkg);
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="${csp}"><style>html,body{margin:0;min-height:100%;background:#080b0b}body{display:grid;place-items:center;min-height:100vh;padding:24px;box-sizing:border-box}#capture{display:block}</style></head><body><div id="capture"></div><script>
const p=${data};const host=document.getElementById('capture');const shadow=host.attachShadow({mode:'open'});const fonts=document.createElement('style');fonts.textContent=(p.css.match(/@font-face\\{[^}]+\\}/g)||[]).join('\\n');document.head.append(fonts);const style=document.createElement('style');style.textContent=p.css;const template=document.createElement('template');template.innerHTML=p.html;shadow.append(style,template.content.cloneNode(true));
if(!matchMedia('(prefers-reduced-motion:reduce)').matches){for(const a of p.animations){try{shadow.querySelector('[data-sf-motion="'+a.target+'"]').animate(a.keyframes,{...a.timing,iterations:a.timing.iterations==='Infinity'?Infinity:a.timing.iterations});}catch{}}}
if(p.hoverRecording||p.clickRecording)(${mountRecordedHover.toString()})(shadow);
shadow.addEventListener('click',e=>{if(e.composedPath().some(n=>n.tagName==='A'))e.preventDefault();});
</script></body></html>`;
}
export function motionReactSource(pkg:MotionPackage):string {
  return `"use client";\nimport {useEffect,useRef} from 'react';\nconst capture=${json(pkg)};\nexport default function SavedMotion({className,style,onClick}){\n const host=useRef(null);\n useEffect(()=>{const s=host.current.shadowRoot||host.current.attachShadow({mode:'open'});s.replaceChildren();const fonts=document.createElement('style');fonts.textContent=(capture.css.match(/@font-face\\{[^}]+\\}/g)||[]).join('\\n');document.head.append(fonts);const css=document.createElement('style');css.textContent=capture.css;const template=document.createElement('template');template.innerHTML=capture.html;s.append(css,template.content.cloneNode(true));const stopHover=(capture.hoverRecording||capture.clickRecording)?(${mountRecordedHover.toString()})(s):()=>{};const animations=[];if(!matchMedia('(prefers-reduced-motion:reduce)').matches)for(const a of capture.animations){const el=s.querySelector('[data-sf-motion="'+a.target+'"]');if(el)animations.push(el.animate(a.keyframes,{...a.timing,iterations:a.timing.iterations==='Infinity'?Infinity:a.timing.iterations}));}return()=>{stopHover();animations.forEach(a=>a.cancel());fonts.remove();s.replaceChildren();};},[]);\n return <div ref={host} className={className} style={style} onClick={onClick}/>;\n}\n`;
}
export function motionReadme(pkg:MotionPackage):string {
  return `# ${pkg.name}\n\nSource: ${pkg.source}\nCaptured: ${pkg.capturedAt}\n\nOpen index.html to preview. ${pkg.intent==='click'?'Click the captured component to replay; toggle recordings alternate first/second click.':'Hover the captured component normally.'} Put SavedMotion.jsx in a React app and render <SavedMotion />. Original DOM text and SVG remain editable inside the component data; CSS is isolated in a shadow root. styles.css and markup.html are also supplied separately.\n\nCapture mode: ${pkg.fidelity}. ${pkg.clickRecording?'Observed click recording: click replay is wired in index.html and SavedMotion.jsx. ':''}${pkg.hoverRecording?'Observed hover recording: sampled enter/leave replay is wired in index.html and SavedMotion.jsx. Raw markup/CSS alone needs the supplied replay runtime.':''} This describes extraction coverage, NOT a measured accuracy score. Compare with the source at ${pkg.viewport?.width}x${pkg.viewport?.height}.\n\nCSS hover/focus rules, keyframes and responsive rules are preserved when readable. Running Web Animations replay on mount, not with their original app trigger. GSAP/rAF, canvas/WebGL, Lottie state machines, and application handlers are not recovered. Hidden states that were never loaded cannot be inferred.\n\nAll navigation URLs and original scripts are removed. Connect your own actions with onClick. No private storage, cookies or password fields are read. Visible selected content can still be sensitive; review before sharing. Source/asset licenses still apply.\n\n## Capture warnings\n${pkg.warnings.map(w=>'- '+w).join('\n')}\n\nAssets: ${pkg.assets.filter(a=>a.status==='embedded').length} embedded; ${pkg.assets.filter(a=>a.status!=='embedded').length} unavailable/skipped. Preview is network-isolated; unavailable assets remain listed in capture.json.\n`;
}
/** Small, uncompressed ZIP writer (UTF-8 filenames). Avoids a new runtime dependency. */
export function motionZip(files:Record<string,string>):Uint8Array {
  const enc=new TextEncoder(),parts:Uint8Array[]=[],central:Uint8Array[]=[];let offset=0;
  const crc=(bytes:Uint8Array)=>{let c=0xffffffff;for(const b of bytes){c^=b;for(let n=0;n<8;n++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;};
  for(const [name,text] of Object.entries(files)){
    const filename=enc.encode(name),data=enc.encode(text),sum=crc(data);
    const local=new Uint8Array(30+filename.length),lv=new DataView(local.buffer);
    lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x800,true);lv.setUint32(14,sum,true);lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);lv.setUint16(26,filename.length,true);local.set(filename,30);
    const dir=new Uint8Array(46+filename.length),dv=new DataView(dir.buffer);dv.setUint32(0,0x02014b50,true);dv.setUint16(4,20,true);dv.setUint16(6,20,true);dv.setUint16(8,0x800,true);dv.setUint32(16,sum,true);dv.setUint32(20,data.length,true);dv.setUint32(24,data.length,true);dv.setUint16(28,filename.length,true);dv.setUint32(42,offset,true);dir.set(filename,46);
    parts.push(local,data);central.push(dir);offset+=local.length+data.length;
  }
  const size=central.reduce((n,p)=>n+p.length,0),end=new Uint8Array(22),ev=new DataView(end.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,central.length,true);ev.setUint16(10,central.length,true);ev.setUint32(12,size,true);ev.setUint32(16,offset,true);
  const result=new Uint8Array(offset+size+end.length);let at=0;for(const p of [...parts,...central,end]){result.set(p,at);at+=p.length;}return result;
}
export function motionFiles(pkg:MotionPackage):Record<string,string>{return{'index.html':motionPreviewDocument(pkg),'SavedMotion.jsx':motionReactSource(pkg),'styles.css':pkg.css,'markup.html':pkg.html,'capture.json':JSON.stringify(pkg,null,2),'README.md':motionReadme(pkg)};}



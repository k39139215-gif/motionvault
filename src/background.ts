import {motionSchema} from './core/motion-schema';
import {embedMotionAssets} from './core/motion-assets';
import {motionAssetUrl} from './core/motion-safety';
import {saveMotionPackage,deleteMotionPackage,renameMotionPackage,updateMotionPackage} from './library-store';

async function asset(url:string){
  const parsed=new URL(url);
  if(!['https:','http:'].includes(parsed.protocol)||parsed.username||parsed.password)return;
  if(!await chrome.permissions.contains({origins:[parsed.origin+'/*']}))return;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),4500);
  try{
    const response=await fetch(url,{credentials:'omit',redirect:'error',signal:controller.signal});
    if(!response.ok||Number(response.headers.get('content-length'))>1_500_000)return;
    const mime=(response.headers.get('content-type')||'').split(';')[0]!;
    if(!/^(image\/(png|jpeg|webp|gif|avif|svg\+xml)|font\/(woff2?|ttf|otf)|application\/(font-woff|x-font-woff))$/.test(mime))return;
    const reader=response.body?.getReader();if(!reader)return;
    const parts:Uint8Array[]= [];let size=0;
    while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>1_500_000){await reader.cancel();return;}parts.push(value);}
    const bytes=new Uint8Array(size);let at=0;for(const p of parts){bytes.set(p,at);at+=p.length;}
    let text='';for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.subarray(i,i+8192));
    const normalized=mime.startsWith('application/')?'font/woff':mime;
    const dataUrl=motionAssetUrl(`data:${normalized};base64,${btoa(text)}`,url);
    return dataUrl?{dataUrl,bytes:size}:undefined;
  }finally{clearTimeout(timer);}
}
chrome.runtime.onMessage.addListener((raw:unknown,sender,sendResponse)=>{
  if(!raw||typeof raw!=='object'||sender.id!==chrome.runtime.id)return false;
  const message=raw as {type?:string;tabId?:number;pkg?:unknown};
  if(message.type==='DELETE_MOTION'||message.type==='RENAME_MOTION'){
    if(!sender.url?.startsWith(chrome.runtime.getURL('')))return false;
    const {id,name}=raw as {id?:string;name?:string};if(!id||!/^[a-f\d-]{36}$/.test(id))return false;
    void(message.type==='DELETE_MOTION'?deleteMotionPackage(chrome.storage.local,id):renameMotionPackage(chrome.storage.local,id,typeof name==='string'?name:''))
      .then(()=>sendResponse({ok:true}),e=>sendResponse({ok:false,error:String(e.message||e)}));return true;
  }
  if(message.type==='START_MOTION'){
    if(!sender.url?.startsWith(chrome.runtime.getURL(''))||!Number.isInteger(message.tabId))return false;
    const owner='motion-owner-'+message.tabId;
    void(async()=>{
      const tab=await chrome.tabs.get(message.tabId!);
      if(!/^https?:/.test(tab.url||''))throw new Error('Open an HTTP(S) website first.');
      await chrome.storage.session.set({[owner]:{url:tab.url,started:Date.now()},motionPickerDiagnostic:{stage:'injecting',tabId:tab.id,at:Date.now()}});
      await chrome.scripting.executeScript({target:{tabId:tab.id!},files:['motion-picker.js']});
      const results=await chrome.scripting.executeScript({target:{tabId:tab.id!},func:async()=>{
        const api=(globalThis as unknown as {MotionVaultPicker?:{launchMotionPicker:()=>Promise<{ready:boolean;error?:string;version?:string}>}}).MotionVaultPicker;
        if(!api?.launchMotionPicker)return {ready:false,error:'Picker bundle did not initialize. Reload MotionVault and refresh this website.'};
        return api.launchMotionPicker();
      }});
      const report=results.find(x=>x.frameId===0)?.result;
      if(!report?.ready)throw new Error(report?.error||'Picker is not visible. Refresh this website, then try Select animation again.');
      await chrome.storage.session.set({motionPickerDiagnostic:{stage:'ready',tabId:tab.id,version:report.version,at:Date.now()}});
      sendResponse({ok:true,pickerReady:true});
    })().catch(async e=>{
      const error=String(e.message||e);
      await chrome.storage.session.remove(owner).catch(()=>{});
      await chrome.storage.session.set({motionPickerDiagnostic:{stage:'failed',tabId:message.tabId,at:Date.now(),error:error.slice(0,1200)}}).catch(()=>{});
      sendResponse({ok:false,error});
    });return true;
  }
  if(message.type==='EMBED_MOTION_ASSETS'){
    if(!sender.url?.startsWith(chrome.runtime.getURL('')))return false;
    const id=(raw as {id?:string}).id;if(!id||!/^[a-f\d-]{36}$/.test(id))return false;
    void updateMotionPackage(chrome.storage.local,id,pkg=>embedMotionAssets(pkg,asset)).then(()=>sendResponse({ok:true}),e=>sendResponse({ok:false,error:String(e.message||e)}));return true;
  }
  if(message.type==='SAVE_MOTION'){
    if(sender.frameId!==0||!sender.tab?.id)return false;
    void(async()=>{const key='motion-owner-'+sender.tab!.id;const own=(await chrome.storage.session.get(key))[key] as {url:string;started:number}|undefined;if(!own||Date.now()-own.started>30*60_000||new URL(sender.url!).origin!==new URL(own.url).origin)throw new Error('Open Save animation from the extension again.');
      const pkg=motionSchema.parse(message.pkg);if(new URL(pkg.source).origin!==new URL(sender.url!).origin)throw new Error('Source does not match selected tab.');
      const embedded=motionSchema.parse(await embedMotionAssets(pkg,asset));
      const id=await saveMotionPackage(chrome.storage.local,embedded);
      await chrome.storage.session.remove(key);await chrome.tabs.create({url:chrome.runtime.getURL('library.html?id='+id)});sendResponse({ok:true,id});
    })().catch(e=>sendResponse({ok:false,error:String(e.message||e)}));return true;
  }
  return false;
});



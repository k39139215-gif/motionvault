import {useEffect,useMemo,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {motionSchema,type MotionPackage} from '../core/motion-schema';
import {motionFiles,motionPreviewDocument,motionZip} from '../core/motion-export';
import type {LibraryEntry} from '../library-store';
import {SavedMotionList,hostname} from './saved-motion-list';
import './style.css';

const isExtension=typeof chrome!=='undefined'&&Boolean(chrome.storage?.local);
function download(name:string,content:string|Uint8Array,mime:string){
  const blob=new Blob([typeof content==='string'?content:new Uint8Array(content).buffer],{type:mime});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function App(){
  const [pkg,setPackage]=useState<MotionPackage>();
  const [entries,setEntries]=useState<LibraryEntry[]>([]);
  const [id,setId]=useState(new URLSearchParams(location.search).get('id')||'');
  const [error,setError]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
  const [replay,setReplay]=useState(0),[revision,setRevision]=useState(0),[search,setSearch]=useState('');
  const [name,setName]=useState(''),[confirmDelete,setConfirmDelete]=useState(false);
  const [size,setSize]=useState<'source'|'fit'|'mobile'>('source');
  useEffect(()=>{
    let cancelled=false;setLoading(true);setError('');setPackage(undefined);setConfirmDelete(false);
    void(async()=>{
      if(isExtension){
        const index=await chrome.storage.local.get(['motionLibrary','latestMotion']);
        if(cancelled)return;
        const list=Array.isArray(index.motionLibrary)?index.motionLibrary as LibraryEntry[]:[];
        setEntries(list);
        const selected=id||(typeof index.latestMotion==='string'?index.latestMotion:'')||list[0]?.id;
        if(!selected){setLoading(false);return;}
        if(!id){setId(selected);return;}
        const data=await chrome.storage.local.get('motion-'+selected);
        if(cancelled)return;
        const parsed=motionSchema.parse(data['motion-'+selected]);setPackage(parsed);setName(parsed.name);
      }else{
        const response=await fetch('/capture.json');if(!response.ok)throw new Error('Demo capture could not be loaded.');
        const parsed=motionSchema.parse(await response.json());if(cancelled)return;setPackage(parsed);setName(parsed.name);
      }
      setLoading(false);
    })().catch(e=>{if(!cancelled){setError(e instanceof Error?e.message:String(e));setLoading(false);}});
    return()=>{cancelled=true;};
  },[id,revision]);
  const srcDoc=useMemo(()=>pkg&&!isExtension?motionPreviewDocument(pkg):undefined,[pkg]);
  const visibleEntries=useMemo(()=>entries.filter(e=>(e.name+' '+hostname(e.source)).toLowerCase().includes(search.toLowerCase())),[entries,search]);
  async function run(task:()=>Promise<void>){setBusy(true);setError('');try{await task();}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}}
  async function message(type:string,extra:Record<string,unknown>={}){const reply=await chrome.runtime.sendMessage({type,id,...extra});if(!reply?.ok)throw new Error(reply?.error||'Operation failed.');}
  async function embed(){if(!pkg)return;await run(async()=>{
    const origins=[...new Set(pkg.assets.filter(a=>a.status!=='embedded').map(a=>new URL(a.url)).filter(u=>/^https?:$/.test(u.protocol)).map(u=>u.origin+'/*'))];
    if(!origins.length)return;
    if(!await chrome.permissions.request({origins}))throw new Error('Asset access was not granted. Your capture is still saved.');
    await message('EMBED_MOTION_ASSETS');setRevision(x=>x+1);
  });}
  const previewWidth=size==='fit'?'100%':size==='mobile'?390:pkg?.viewport?.width||1280;
  const previewHeight=size==='mobile'?844:pkg?.viewport?.height||720;
  return <main>
    <header><a href="library.html" className="brand">◈ MotionVault <span>LIBRARY</span></a><span className="privacy">LOCAL LIBRARY · NO CLOUD UPLOAD</span></header>
    <div className="layout">
      <aside>
        <p className="eyebrow">YOUR COLLECTION</p><h2>Saved motions <small>{entries.length}/100</small></h2>
        <p className="muted">Open a website → extension → Select animation → choose a component.</p>
        <label className="search">Search collection<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Name or website"/></label>
        <SavedMotionList entries={visibleEntries} selectedId={id} busy={busy} onSelect={setId}/>
        {search&&!visibleEntries.length&&<p className="muted">No matching captures.</p>}
        <p className="muted">Up to 100 captures. Saved items are never automatically deleted. Download ZIP backups before removing the extension.</p>
      </aside>
      <section className="workspace" aria-busy={busy||loading}>
        {error&&<p role="alert" className="error">{error}</p>}
        {loading?<p role="status">Loading saved motion…</p>:pkg?<>
          <p className="eyebrow">SOURCE MOTION CAPTURE</p><h1>{pkg.name}</h1><p className="source">{pkg.source}</p>
          <div className="badges"><span>{pkg.clickRecording?'Recorded click · sampled reconstruction':pkg.hoverRecording?'Recorded hover · sampled reconstruction':pkg.fidelity==='source-css'?'CSS source captured':'Partial capture — review warnings'}</span>{pkg.intent&&<span>Selected: {pkg.intent==='hover'?'Hover':pkg.intent==='click'?'Click':'Loop'}</span>}{pkg.clickRecording?<span>{pkg.clickRecording.tracks} observed tracks · {pkg.clickRecording.overlays} panels · {pkg.clickRecording.playback}</span>:pkg.hoverRecording?<span>{pkg.hoverRecording.tracks} observed tracks · {pkg.hoverRecording.tooltips} tooltips · {pkg.hoverRecording.menus||0} menus · {pkg.hoverRecording.popups||0} popups</span>:<span>{pkg.stats.hoverRules} hover rules</span>}<span>{pkg.stats.keyframes} keyframes</span><span>{pkg.assets.filter(a=>a.status==='embedded').length} embedded assets</span></div>
          <div className="preview-title"><span>{pkg.intent==='click'?'CLICK TO REPLAY · '+(pkg.clickRecording?.playback==='toggle'?'CLICK AGAIN TO CLOSE':'REPEAT ON CLICK'):pkg.intent==='loop'?'WATCH PLAYBACK · RESTART TO REPLAY':'MOVE POINTER ON AND OFF TO TEST'}</span><div className="preview-controls"><label>Viewport <select value={size} onChange={e=>setSize(e.target.value as typeof size)}><option value="source">Source · {pkg.viewport?.width||1280} × {pkg.viewport?.height||720}</option><option value="fit">Fit panel</option><option value="mobile">Mobile · 390 × 844</option></select></label><button onClick={()=>setReplay(x=>x+1)}>Restart ↺</button></div></div>
          <div className="preview-scroll"><iframe title="Saved animation preview" key={`${id}:${replay}:${revision}`} sandbox="allow-scripts" src={isExtension?'preview.html':undefined} srcDoc={srcDoc} onLoad={e=>{if(isExtension)e.currentTarget.contentWindow?.postMessage({type:'MOTION_PREVIEW',pkg},'*');}} style={{width:previewWidth,height:previewHeight}}/></div>
          <div className="actions"><button className="primary" onClick={()=>download('motionvault-motion.zip',motionZip(motionFiles(pkg)),'application/zip')}>Download React + HTML ZIP ↗</button><button onClick={()=>download('motionvault-motion.json',JSON.stringify(pkg,null,2),'application/json')}>Save package JSON</button><button onClick={()=>download('motion-preview.html',motionPreviewDocument(pkg),'text/html')}>Save standalone preview</button></div>
          <p className="muted">Preview blocks network requests and navigation. Source size preserves the captured viewport; scroll the panel to inspect it. “CSS source captured” describes coverage, not measured accuracy. Mobile mode only replays CSS that was available during capture.</p>
          {isExtension&&<details><summary>Manage this capture</summary><form className="rename" onSubmit={e=>{e.preventDefault();void run(async()=>{await message('RENAME_MOTION',{name});setRevision(x=>x+1);});}}><label>Name<input value={name} maxLength={160} required onChange={e=>setName(e.target.value)}/></label><button disabled={busy||!name.trim()}>Save name</button></form>{confirmDelete?<div className="delete-confirm" role="group" aria-label="Confirm deletion"><p>Delete this saved capture? Download its ZIP first if you need a backup.</p><button className="danger" disabled={busy} onClick={()=>void run(async()=>{await message('DELETE_MOTION');setId('');setRevision(x=>x+1);})}>Delete capture</button><button disabled={busy} onClick={()=>setConfirmDelete(false)}>Keep capture</button></div>:<button className="danger" disabled={busy} onClick={()=>setConfirmDelete(true)}>Delete…</button>}</details>}
          <details open><summary>Capture report & limitations</summary><ul>{pkg.warnings.map((w,i)=><li key={i}>{w}</li>)}</ul></details>
          {pkg.assets.length>0&&<details><summary>Assets · {pkg.assets.filter(a=>a.status!=='embedded').length} need attention</summary>{pkg.assets.map((a,i)=><p className="asset" key={a.url+i}><b>{a.status}</b> {a.url}</p>)}{isExtension&&pkg.assets.some(a=>a.status!=='embedded')&&<><button disabled={busy} onClick={()=>void embed()}>{busy?'Embedding…':'Allow missing asset domains & embed'}</button><p className="muted">One grouped permission for the listed asset origins. Downloads omit credentials. Skip this if you will replace the assets yourself.</p></>}</details>}
          <details><summary>Use in React</summary><pre>{`import SavedMotion from './SavedMotion';\n\n<SavedMotion onClick={() => { /* your action */ }} />`}</pre><p>Extract the ZIP. The component includes CSS, text, SVG and embedded assets. Edit the capture data in SavedMotion.jsx, or adapt markup.html and styles.css. Original website JavaScript is not included.</p></details>
        </>:!error&&<div className="empty"><p className="eyebrow">BUILD YOUR MOTION LIBRARY</p><h1>Save the small<br/>details that move.</h1><p>Select a hover button, animated card or CSS section. Preview it here and export React and HTML.</p><p className="muted">CSS and running Web Animations are supported within their reported limits. GSAP, canvas/WebGL and app logic require reconstruction or the original permitted asset.</p></div>}
      </section>
    </div>
  </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);

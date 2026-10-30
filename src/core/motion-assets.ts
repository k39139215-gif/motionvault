import type {MotionPackage} from './motion-schema';
export type MotionAssetReader=(url:string)=>Promise<{dataUrl:string;bytes:number}|undefined>;
/** Download only URLs already referenced by the captured component, with strict aggregate bounds. */
export async function embedMotionAssets(pkg:MotionPackage,read:MotionAssetReader):Promise<MotionPackage>{
  const urls=new Set<string>();
  for(const hit of pkg.css.matchAll(/url\("(https?:\/\/[^"<>]+)"\)/g))urls.add(hit[1]!);
  for(const hit of pkg.html.matchAll(/(?:src|href)="(https?:\/\/[^"<>]+)"/g))urls.add(hit[1]!.replace(/&amp;/g,'&'));
  const result:MotionPackage={...pkg,assets:pkg.assets.filter(a=>a.status==='embedded'),warnings:pkg.warnings.filter(w=>!w.startsWith('Some source assets')&&!w.startsWith('Asset limit reached:'))};let bytes=result.assets.reduce((n,a)=>n+a.bytes,0);
  const list=[...urls];
  const slots=Math.max(0,100-result.assets.length),limit=Math.min(list.length,slots);
  if(list.length>24||list.length>slots){result.warnings.push('Asset limit reached: up to 24 fetches and 100 total asset records per capture. Remaining references need replacement.');result.fidelity='partial';}
  for(let i=0;i<limit;i+=4){await Promise.all(list.slice(i,Math.min(i+4,limit)).map(async (url,index)=>{
    if(i+index>=24||bytes>4_000_000){result.assets.push({url,status:'skipped',bytes:0});return;}
    const asset=await read(url).catch(()=>undefined);
    if(!asset||bytes+asset.bytes>4_000_000){result.assets.push({url,status:'unavailable',bytes:0});return;}
    bytes+=asset.bytes;
    result.css=result.css.split(`url("${url}")`).join(`url("${asset.dataUrl}")`);
    result.html=result.html.split(`="${url.replace(/&/g,'&amp;')}"`).join(`="${asset.dataUrl}"`);
    result.assets.push({url,status:'embedded',bytes:asset.bytes});
  }));}
  if(result.assets.some(a=>a.status!=='embedded')){result.fidelity='partial';result.warnings.push('Some source assets could not be embedded. Preview blocks external network requests; check the asset list.');}
  return result;
}


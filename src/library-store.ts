import {motionSchema,type MotionPackage} from './core/motion-schema';
export type LibraryEntry={id:string;name:string;source:string;date:string};
type Storage={get:(keys:string|string[])=>Promise<Record<string,unknown>>;set:(data:Record<string,unknown>)=>Promise<void>;remove:(keys:string|string[])=>Promise<void>};
let tail:Promise<unknown>=Promise.resolve();
function exclusive<T>(task:()=>Promise<T>):Promise<T>{const result=tail.then(task,task);tail=result.catch(()=>{});return result;}
export async function saveMotionPackage(store:Storage,pkg:MotionPackage):Promise<string>{return exclusive(async()=>{
  const previous=((await store.get('motionLibrary')).motionLibrary||[]) as LibraryEntry[];
  if(previous.length>=100)throw new Error('Your library contains 100 captures. Download and delete a capture before adding another. Existing saves are preserved.');
  const id=crypto.randomUUID();const entry={id,name:pkg.name,source:pkg.source,date:pkg.capturedAt};
  await store.set({['motion-'+id]:pkg,motionLibrary:[entry,...previous],latestMotion:id});return id;
});}
export async function deleteMotionPackage(store:Storage,id:string):Promise<void>{return exclusive(async()=>{
  const data=await store.get(['motionLibrary','latestMotion']);const entries=((data.motionLibrary||[]) as LibraryEntry[]).filter(x=>x.id!==id);
  await store.set({motionLibrary:entries,...(data.latestMotion===id?{latestMotion:entries[0]?.id||''}:{})});await store.remove('motion-'+id);
});}
export async function renameMotionPackage(store:Storage,id:string,name:string):Promise<void>{return exclusive(async()=>{
  const key='motion-'+id,data=await store.get([key,'motionLibrary']);const pkg=motionSchema.parse(data[key]);
  const clean=name.trim().slice(0,160);if(!clean)throw new Error('Enter a name.');
  const entries=((data.motionLibrary||[]) as LibraryEntry[]).map(x=>x.id===id?{...x,name:clean}:x);
  await store.set({[key]:{...pkg,name:clean},motionLibrary:entries});
});}
export async function updateMotionPackage(store:Storage,id:string,update:(pkg:MotionPackage)=>Promise<MotionPackage>):Promise<void>{return exclusive(async()=>{
  const key='motion-'+id,pkg=motionSchema.parse((await store.get(key))[key]);
  const next=motionSchema.parse(await update(pkg));
  await store.set({[key]:next});
});}

import type {LibraryEntry} from '../library-store';

export function hostname(source:string){try{return new URL(source).hostname;}catch{return 'Saved source';}}

type Props={entries:LibraryEntry[];selectedId:string;busy:boolean;onSelect:(id:string)=>void};
export function SavedMotionList({entries,selectedId,busy,onSelect}:Props){
  return <nav className="motion-list" aria-label="Saved animations">{entries.map(entry=>
    <button key={entry.id} disabled={busy} className={selectedId===entry.id?'selected':''}
      aria-current={selectedId===entry.id?'true':undefined} title={entry.name} onClick={()=>onSelect(entry.id)}>
      <strong>{entry.name}</strong><small title={hostname(entry.source)}>{hostname(entry.source)}</small>
    </button>
  )}</nav>;
}

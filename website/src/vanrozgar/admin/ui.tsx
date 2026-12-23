/* The pieces every admin page is built from. Nothing here is a second version of something the
   seller or buyer side already has: the loading, error, empty, chip and money pieces are imported
   from seller/ui.tsx and passed straight through. */
import {ReactNode,useCallback,useEffect,useMemo,useState} from 'react';
import {useApp} from '../store';
import {adminApi} from './api';
import {MENU} from './config';
import type {AdminUser,PrivateField} from './types';
import {Chip,Empty,ErrBox,Loading,go,rs,useAction,useAsync,when} from '../seller/ui';
import {nowMs} from '../clock';
import './admin.css';

export {Chip,Empty,ErrBox,Loading,go,rs,useAction,useAsync,when};

/* Date and time together: the admin needs the hour, not only the day. */
export const at=(s?:string)=>s?new Date(s).toLocaleString('en-IN',
  {day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}):'';

/* How long is left, or how long it is overdue. The admin needs both. */
export function countdown(iso?:string):{text:string,late:boolean}{
  if(!iso)return {text:'',late:false};
  const ms=new Date(iso).getTime()-nowMs();
  const late=ms<=0;
  const abs=Math.abs(ms);
  const d=Math.floor(abs/864e5),h=Math.floor(abs/36e5)%24,m=Math.floor(abs/6e4)%60;
  const amount=d>=1?`${d} day${d>1?'s':''}`:h>=1?`${h} hour${h>1?'s':''}`:`${Math.max(1,m)} minutes`;
  return {text:late?`${amount} overdue`:`${amount} left`,late};
}

/* Who is signed in. */
export function useAdmin(){
  const [me,setMe]=useState<AdminUser|null>(null),[ready,setReady]=useState(false);
  const load=useCallback(()=>{let on=true;
    adminApi.me().then(a=>{if(on)setMe(a)}).finally(()=>{if(on)setReady(true)});
    return()=>{on=false}},[]);
  useEffect(()=>load(),[load]);
  return {me,ready,reload:load,setMe};
}

/* Every admin page sits inside this. It also does the login guard.
   The guard is for the team's convenience only: the backend checks the admin role on every call. */
export function AdminPage({tab,title,sub,actions,children}:
  {tab:string,title:string,sub?:string,actions?:ReactNode,children:ReactNode}){
  const app=useApp();
  const {me,ready}=useAdmin();
  const {data:dash}=useAsync(()=>adminApi.dashboard(),[]);
  if(!ready)return <Loading what="Opening the admin pages"/>;
  /* Two checks: the admin session, and the role this page is holding. Both are only for the
     team's convenience. Nothing here is security: the backend checks the admin role on every
     call, and the admin email and password are compared on the server, never in this bundle. */
  if(!me||app.role!=='admin'){
    /* Not signed in as the team: send them to the one login page the whole site uses. */
    if(location.hash!=='#/login')go('#/login');
    return <Loading what="Taking you to the login"/>;
  }
  const countOf=(link:string)=>dash?.alerts.find(a=>a.link==='#/admin/'+link)?.count||0;
  const badge=(k:string)=>k==='sellers'?(dash?.alerts.find(a=>a.kind==='sellers_waiting')?.count||0)
    :k==='products'?(dash?.alerts.find(a=>a.kind==='products_waiting')?.count||0)
    :k==='returns'?(dash?.alerts.find(a=>a.kind==='returns_open')?.count||0)
    :k==='tickets'?(dash?.alerts.find(a=>a.kind==='tickets_open')?.count||0)
    :countOf(k);
  const waiting=(dash?.alerts||[]).filter(a=>a.count>0).length;
  return <div className="adx">
    <aside className="adx-side">
      <div className="adx-me">
        <div className="adx-av" aria-hidden="true">{(me.name||'A').trim().charAt(0).toUpperCase()}</div>
        <b>{me.name}</b><span>{me.loginId}</span>
      </div>
      <div className="adx-nav" role="navigation" aria-label="Admin pages">
        {MENU.map(([k,t,i])=>{const n=badge(k);
          return <a key={k} className={k===tab?'on':''} href={'#/admin'+(k?'/'+k:'')}>
            <i className={`ti ti-${i}`} aria-hidden="true"></i><span>{t}</span>{n>0&&<em>{n}</em>}</a>;})}
      </div>
      <div className="adx-foot">
        <span className="adx-cap">Needs attention</span>
        <div className="adx-pulse"><b>{waiting}</b><span>{waiting===1?'list':'lists'} waiting</span></div>
        <a href="#/" className="adx-shop"><i className="ti ti-external-link" aria-hidden="true"></i>See the shop</a>
      </div>
      <div className="adx-dots" aria-hidden="true"></div>
    </aside>
    <main className="adx-main">
      <div className="adx-head">
        <div><h2>{title}</h2>{sub&&<div className="sub">{sub}</div>}</div>
        <div className="row" style={{gap:8}}>{actions}
          <button type="button" className="adx-pill" onClick={async()=>{await adminApi.logout();app.setRole('out');app.setUser({});go('#/login')}}>
            <i className="ti ti-logout" aria-hidden="true"></i> Log out</button></div>
      </div>
      {children}
    </main>
  </div>;
}

/* ---------- confirmation step ---------- */
/* Every refund, payout, block or reject goes through this. Some of them must carry a reason,
   and then the button stays switched off until one is written. */
export type AskProps={
  title:string,
  body?:ReactNode,
  confirm:string,
  danger?:boolean,
  /* 'required' makes the reason compulsory, 'optional' offers it, undefined asks for none. */
  reason?:'required'|'optional',
  reasonLabel?:string,
  onYes:(reason:string)=>Promise<unknown>,
  onClose:()=>void,
};
export function Ask({title,body,confirm,danger,reason,reasonLabel,onYes,onClose}:AskProps){
  const [text,setText]=useState('');
  const act=useAction();
  const blocked=reason==='required'&&!text.trim();
  useEffect(()=>{
    const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()};
    window.addEventListener('keydown',esc);return()=>window.removeEventListener('keydown',esc);
  },[onClose]);
  return <div className="ad-ask" role="dialog" aria-modal="true" aria-label={title} onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
    <div className="ad-ask-in">
      <h3>{title}</h3>
      {body&&<p>{body}</p>}
      {reason&&<>
        <label htmlFor="ad-reason">{reasonLabel||'Reason'}{reason==='required'?' (needed)':' (if you want)'}</label>
        <textarea id="ad-reason" value={text} onChange={e=>setText(e.target.value)}
          placeholder={reason==='required'?'The other side is shown this, so write it plainly.':''}/>
      </>}
      {act.err&&<ErrBox msg={act.err}/>}
      <div className="ad-acts">
        <button type="button" className="b1" disabled={blocked||act.busy}
          style={danger?{background:'var(--danger)'}:undefined}
          onClick={()=>act.run(()=>onYes(text.trim()),()=>onClose())}>
          {act.busy?'Working...':confirm}</button>
        <button type="button" className="b2" onClick={onClose} disabled={act.busy}>Cancel</button>
      </div>
    </div>
  </div>;
}

/* Opens the confirmation step from anywhere: const ask=useAsk(); ask.open({...}) */
export function useAsk(){
  const [p,setP]=useState<Omit<AskProps,'onClose'>|null>(null);
  const node=p?<Ask {...p} onClose={()=>setP(null)}/>:null;
  return {node,open:(x:Omit<AskProps,'onClose'>)=>setP(x),close:()=>setP(null)};
}

/* ---------- table with search, filters, sorting and pages ---------- */
export type Col<T>={
  key:string,
  head:string,
  /* Leave out to make the column unsortable. */
  sort?:(a:T,b:T)=>number,
  cell:(row:T)=>ReactNode,
  width?:string,
};
export type Filter<T>={
  key:string,
  label:string,
  options:[string,string][],
  test:(row:T,value:string)=>boolean,
};
export function Table<T>({rows,cols,search,filters,empty,pageSize=15,right}:{
  rows:T[],
  cols:Col<T>[],
  /* The text every row is searched in. */
  search:(row:T)=>string,
  filters?:Filter<T>[],
  empty:ReactNode,
  pageSize?:number,
  right?:ReactNode,
}){
  const [q,setQ]=useState('');
  const [pick,setPick]=useState<Record<string,string>>({});
  const [sort,setSort]=useState<{key:string,dir:1|-1}|null>(null);
  const [page,setPage]=useState(0);
  useEffect(()=>{setPage(0)},[q,pick,sort]);

  const shown=useMemo(()=>{
    const needle=q.trim().toLowerCase();
    let out=rows.filter(r=>{
      if(needle&&!search(r).toLowerCase().includes(needle))return false;
      for(const f of filters||[]){const v=pick[f.key];if(v&&!f.test(r,v))return false}
      return true;
    });
    if(sort){
      const col=cols.find(c=>c.key===sort.key);
      if(col?.sort)out=[...out].sort((a,b)=>col.sort!(a,b)*sort.dir);
    }
    return out;
  },[rows,q,pick,sort,cols,filters,search]);

  const pages=Math.max(1,Math.ceil(shown.length/pageSize));
  const here=Math.min(page,pages-1);
  const slice=shown.slice(here*pageSize,here*pageSize+pageSize);

  return <>
    <div className="ad-tools">
      <input type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search" aria-label="Search this list"/>
      {(filters||[]).map(f=>
        <select key={f.key} aria-label={f.label} value={pick[f.key]||''}
          onChange={e=>setPick(p=>({...p,[f.key]:e.target.value}))}>
          <option value="">{f.label}: all</option>
          {f.options.map(([v,t])=><option key={v} value={v}>{t}</option>)}
        </select>)}
      {right}
      <span className="lc" style={{fontSize:13,marginLeft:'auto'}}>{shown.length} of {rows.length}</span>
    </div>
    {!shown.length?<>{empty}</>:<div className="ad-wrap">
      <table className="ad-t">
        <thead><tr>{cols.map(c=><th key={c.key} style={c.width?{width:c.width}:undefined}>
          {c.sort
            ?<button type="button" onClick={()=>setSort(s=>s?.key===c.key?{key:c.key,dir:s.dir===1?-1:1}:{key:c.key,dir:1})}>
              {c.head}<i className={`ti ti-${sort?.key===c.key?(sort.dir===1?'arrow-up':'arrow-down'):'arrows-sort'}`}></i></button>
            :c.head}
        </th>)}</tr></thead>
        <tbody>{slice.map((r,i)=><tr key={i}>{cols.map(c=><td key={c.key}>{c.cell(r)}</td>)}</tr>)}</tbody>
      </table>
      {pages>1&&<div className="ad-pager">
        <button type="button" className="b2" disabled={here===0} onClick={()=>setPage(here-1)}>Back</button>
        <span>Page {here+1} of {pages}</span>
        <button type="button" className="b2" disabled={here>=pages-1} onClick={()=>setPage(here+1)}>Next</button>
      </div>}
    </div>}
  </>;
}

/* ---------- a detail that stays hidden until the admin asks (Section 3.10) ---------- */
/* Opening one records which team member saw it and when. */
export function Private({sellerId,field,label}:{sellerId:string,field:PrivateField,label:string}){
  const [value,setValue]=useState('');
  const [err,setErr]=useState('');
  const [busy,setBusy]=useState(false);
  const show=async()=>{
    setBusy(true);setErr('');
    try{const r=await adminApi.revealPrivate(sellerId,field);setValue(r.value)}
    catch(e:any){setErr(e?.message||'That could not be opened.')}
    finally{setBusy(false)}
  };
  if(value)return <span className="ad-private"><b>{value}</b>
    <span className="lc" style={{fontSize:12}}>Your name and the time were recorded.</span></span>;
  return <span className="ad-private">
    <span className="dots">••••••••</span>
    <button type="button" className="b2" onClick={show} disabled={busy}>
      {busy?'Opening...':'Show '+label}</button>
    {err&&<span className="lc" style={{color:'var(--danger)'}}>{err}</span>}
  </span>;
}

/* ---------- photos side by side, with zoom ---------- */
export function Shots({items}:{items:{url:string,caption:string,note?:string}[]}){
  const [big,setBig]=useState('');
  if(!items.length)return <div className="lc">No photos.</div>;
  return <>
    <div className="ad-shots">
      {items.map((s,i)=><div key={i} className="ad-shot">
        <button type="button" onClick={()=>setBig(s.url)} aria-label={`See ${s.caption} larger`}>
          <img src={s.url} alt={s.caption}/></button>
        <div className="cap"><span>{s.caption}</span>{s.note&&<span>{s.note}</span>}</div>
      </div>)}
    </div>
    {big&&<div className="ad-zoom" role="dialog" aria-label="Photo" onClick={()=>setBig('')}>
      <button type="button" className="b2 close" onClick={()=>setBig('')}>Close</button>
      <img src={big} alt="Larger view"/>
    </div>}
  </>;
}

/* A small toast after an admin action, using the site's own toast. */
export function useToast(){const a=useApp();return a.toast}

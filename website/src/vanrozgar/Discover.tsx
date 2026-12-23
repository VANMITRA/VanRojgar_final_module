import {useState} from 'react';
import {goLogin} from './auth/back';
import {Pic} from './helpers';
import {communityOf} from './products';
import {useCatalogue} from './catalogue';
import {artisanStories,buyerApi} from './buyer/api';
import {Empty,ErrBox,Loading,useAction,useAsync,useBuyer,when} from './buyer/ui';

const go=(h:string)=>{location.hash=h};

/* #/communities — every artisan community whose work is on sale. Only names sellers gave us. */
export function AllCommunities(){
  const {all}=useCatalogue();
  const names=[...new Set(all.map(p=>communityOf(p)).filter(Boolean) as string[])];
  return <div style={{padding:'20px 0 0'}}>
    <h1>Communities</h1>
    <div className="sub">The artisan communities whose work is on VanRozgar. A community is shown only
      where the seller told us, so this list is short on purpose.</div>
    {!names.length
      ?<Empty icon="users" title="No community has been named yet"
        action={<button className="b1" onClick={()=>go('#/resources')}>Open the shop</button>}/>
      :<div className="com-grid">{names.map(n=>{
        const mine=all.filter(p=>communityOf(p)===n);
        return <button key={n} type="button" className="com" onClick={()=>go('#/community/'+encodeURIComponent(n))}>
          <div className="ph"><Pic src={mine[0]?.images[0]} alt={`Work by the ${n} community`}/></div>
          <b>{n}</b><span>{`${mine.length} ${mine.length===1?'product':'products'}`}</span></button>;})}
      </div>}
  </div>;
}

/* #/stories — only what sellers wrote about themselves. Nothing is written for them. */
export function ArtisanStories(){
  const list=artisanStories();
  return <div style={{padding:'20px 0 0'}}>
    <h1>Artisan stories</h1>
    <div className="sub">In the words of the people who make the work.</div>
    {!list.length
      ?<Empty icon="quote" title="No story has been written yet"
        text="Sellers write their own story from their profile. Nothing here is written for them, so this page stays empty until one does."
        action={<button className="b1" onClick={()=>go('#/communities')}>See the communities</button>}/>
      :<div className="com-grid" style={{gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))'}}>
        {list.map(s=><div key={s.id} className="story">
          <q>{s.story}</q>
          <div className="who"><b>{s.name}</b>{[s.craft,s.place].filter(Boolean).join(' \u00b7 ')}</div>
          <button type="button" className="b2" onClick={()=>go('#/seller/'+s.id)}>See their work</button>
        </div>)}</div>}
  </div>;
}

/* #/notifications — what the team has told this buyer. */
export function Notifications(){
  const {me,ready}=useBuyer();
  const {data,err,busy,reload}=useAsync(()=>buyerApi.notifications(),[]);
  const act=useAction();
  if(!ready)return <Loading/>;
  if(!me)return <div style={{padding:'20px 0'}}><Empty icon="lock" title="Please log in to see your updates"
    action={<button className="b1" onClick={()=>goLogin()}>Log in</button>}/></div>;
  return <div style={{padding:'20px 0 0'}}>
    <div className="row" style={{justifyContent:'space-between'}}>
      <h1>Notifications</h1>
      {!!data?.length&&<button className="b2" disabled={act.busy}
        onClick={()=>act.run(()=>buyerApi.markNotificationsRead(),()=>reload())}>Mark all as read</button>}
    </div>
    {busy?<Loading what="Loading your updates"/>
    :err?<ErrBox msg={err} retry={reload}/>
    :!data?.length?<Empty icon="bell" title="Nothing to tell you yet"
      text="Order steps, returns and answers from the team show up here."
      action={<button className="b1" onClick={()=>go('#/orders')}>My orders</button>}/>
    :<div className="by-box">{data.map((n:any)=>
      <div key={n.id} className="sl-it" style={{opacity:n.read?.7:1}}>
        <div className="m"><b>{n.text}</b><span>{when(n.at)}</span></div>
        {n.link&&<button type="button" className="b2" onClick={()=>go(n.link)}>Open</button>}
      </div>)}</div>}
  </div>;
}

const REASONS=['The photos are not of this product','It is not handmade','The description is wrong',
  'The price looks wrong','It should not be sold here','Something else'];

/* #/report/<slug> — tell the team about a product. Nothing leaves the shop automatically. */
export function ReportProduct({slug}:{slug:string}){
  const {me,ready}=useBuyer();
  const {map}=useCatalogue();
  const p=map[slug];
  const [reason,setReason]=useState(REASONS[0]),[note,setNote]=useState('');
  const [done,setDone]=useState(false);
  const act=useAction();
  if(!ready)return <Loading/>;
  if(!p)return <div style={{padding:'20px 0'}}><Empty icon="search" title="We could not find this product"
    action={<button className="b1" onClick={()=>go('#/resources')}>Back to the shop</button>}/></div>;
  if(!me)return <div style={{padding:'20px 0'}}><Empty icon="lock" title="Please log in to report a product"
    action={<button className="b1" onClick={()=>goLogin()}>Log in</button>}/></div>;
  if(done)return <div style={{padding:'20px 0'}}><Empty icon="circle-check" title="Thank you, the team will look at it"
    text="We check every report by hand. The product stays on the shop until we have looked."
    action={<button className="b1" onClick={()=>go('#/product/'+slug)}>Back to the product</button>}/></div>;
  return <div style={{padding:'20px 0 0',maxWidth:640}}>
    <h1>Report this product</h1>
    <div className="sub">{p.name}</div>
    <div className="by-box"><div className="sl-f">
      <div><label htmlFor="reason">What is wrong?</label>
        <select id="reason" value={reason} onChange={e=>setReason(e.target.value)}>
          {REASONS.map(r=><option key={r} value={r}>{r}</option>)}</select></div>
      <div><label htmlFor="note">Tell us more (not required)</label>
        <textarea id="note" value={note} onChange={e=>setNote(e.target.value)}/></div>
      {act.err&&<ErrBox msg={act.err}/>}
      <button className="b1" disabled={act.busy}
        onClick={()=>act.run(()=>buyerApi.reportProduct({slug,reason,note:note.trim()||undefined}),()=>setDone(true))}>
        {act.busy?'Sending...':'Send the report'}</button>
      <div className="sl-help">A report only tells the team. A person decides, never the computer.</div>
    </div></div>
  </div>;
}

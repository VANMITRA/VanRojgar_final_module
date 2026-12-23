import {useState} from 'react';
import {goLogin} from './auth/back';
import {Pic} from './helpers';
import {communityOf} from './products';
import {COMMUNITY_INFO,COMMUNITY_INTRO} from './communities';
import {useCatalogue} from './catalogue';
import {artisanStories,buyerApi} from './buyer/api';
import {Empty,ErrBox,Loading,useAction,useAsync,useBuyer,when} from './buyer/ui';

const go=(h:string)=>{location.hash=h};

/* #/communities — an introduction, then one wide section per community, picture and text
   taking turns left and right. */
export function AllCommunities(){
  const {all}=useCatalogue();
  const names=[...new Set(all.map(p=>communityOf(p)).filter(Boolean) as string[])];
  return <div style={{padding:'20px 0 0'}}>
    <h1>Communities</h1>
    <div className="cm-intro">{COMMUNITY_INTRO.map(t=><p key={t}>{t}</p>)}</div>
    {!names.length
      ?<Empty icon="users" title="No community has been named yet"
        action={<button className="b1" onClick={()=>go('#/shop')}>Open the shop</button>}/>
      :<div className="cm-list">{names.map((n,i)=>{
        const mine=all.filter(p=>communityOf(p)===n);
        const open=()=>go('#/communities/'+encodeURIComponent(n));
        return <section key={n} className={`cm-row${i%2?' flip':''}`}>
          <div className="cm-ph" onClick={open} role="link" tabIndex={0}
            onKeyDown={e=>{if(e.key==='Enter')open()}}><Pic src={mine[0]?.images[0]} alt={`Work by the ${n} community`}/></div>
          <div className="cm-card"><h2>The {n} community</h2>
            <p>{COMMUNITY_INFO[n]?.short||''}</p>
            <span className="lc">{`${mine.length} ${mine.length===1?'product':'products'} on VanRozgar`}</span>
            <div><button className="b1" onClick={open}>Read their story</button></div></div>
        </section>;})}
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
          <button type="button" className="b2" onClick={()=>go('#/shop/seller/'+s.id)}>See their work</button>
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
      action={<button className="b1" onClick={()=>go('#/profile/orders')}>My orders</button>}/>
    :<div className="by-box">{data.map((n:any)=>
      <div key={n.id} className="sl-it" style={{opacity:n.read?.7:1}}>
        <div className="m"><b>{n.text}</b><span>{when(n.at)}</span></div>
        {n.link&&<button type="button" className="b2" onClick={()=>go(n.link)}>Open</button>}
      </div>)}</div>}
  </div>;
}

const REASONS=['The photos are not of this product','It is not handmade','The description is wrong',
  'The price looks wrong','It should not be sold here','Damaged or wrong item received','Other'];

/* #/report/<slug> — the one report page. The product page and every other link lead here.
   The Order ID and "Tell us more" are both compulsory; "Other" opens its own text box. */
export function ReportProduct({slug}:{slug:string}){
  const {me,ready}=useBuyer();
  const {map}=useCatalogue();
  const p=map[slug];
  const [reason,setReason]=useState(REASONS[0]),[other,setOther]=useState('');
  const [orderId,setOrderId]=useState(''),[note,setNote]=useState(''),[e,setE]=useState('');
  const [done,setDone]=useState(false);
  const act=useAction();
  if(!ready)return <Loading/>;
  if(!p)return <div style={{padding:'20px 0'}}><Empty icon="search" title="We could not find this product"
    action={<button className="b1" onClick={()=>go('#/shop')}>Back to the shop</button>}/></div>;
  if(!me)return <div style={{padding:'20px 0'}}><Empty icon="lock" title="Please log in to report a product"
    action={<button className="b1" onClick={()=>goLogin()}>Log in</button>}/></div>;
  if(done)return <div style={{padding:'20px 0'}}><Empty icon="circle-check" title="Thank you, the team will look at it"
    text="We check every report by hand."
    action={<button className="b1" onClick={()=>go('#/shop/product/'+slug)}>Back to the product</button>}/></div>;
  const send=()=>{
    if(reason==='Other'&&!other.trim()){setE('Please describe the issue.');return}
    if(!orderId.trim()){setE('Please enter the Order ID.');return}
    if(!note.trim()){setE('Please tell us more about the problem.');return}
    setE('');
    const why=reason==='Other'?`Other: ${other.trim()}`:reason;
    act.run(()=>buyerApi.reportProduct({slug,reason:why,note:`Order ID: ${orderId.trim()}\n${note.trim()}`}),()=>setDone(true));
  };
  return <div style={{padding:'20px 0 0',maxWidth:720}}>
    <h1>Report this product</h1>
    <div className="sub">{p.name}</div>
    <div className="by-box"><h3>What is it about?</h3>
      <div className="by-chips">{REASONS.map(r=>
        <button key={r} type="button" className={`fc${reason===r?' on':''}`} aria-pressed={reason===r}
          onClick={()=>{setReason(r);setE('')}}>{r}</button>)}</div>
      {reason==='Other'&&<div className="sl-f" style={{marginTop:10}}>
        <div><label htmlFor="other">Describe your issue *</label>
          <textarea id="other" value={other} onChange={ev=>{setOther(ev.target.value);setE('')}}/></div></div>}
    </div>
    <div className="by-box"><div className="sl-f">
      <div><label htmlFor="orderid">Order ID *</label>
        <input id="orderid" value={orderId} placeholder="For example ORD-1001" onChange={ev=>{setOrderId(ev.target.value);setE('')}}/></div>
      <div><label htmlFor="note">Tell us more *</label>
        <textarea id="note" value={note} onChange={ev=>{setNote(ev.target.value);setE('')}}/></div>
      {e&&<div className="sl-e" role="alert">{e}</div>}
      {act.err&&<ErrBox msg={act.err}/>}
      <button className="b1" disabled={act.busy} onClick={send}>{act.busy?'Sending...':'Send the report'}</button>
    </div></div>
  </div>;
}

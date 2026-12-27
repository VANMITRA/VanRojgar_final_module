import {useState} from 'react';
import {goLogin} from './auth/back';
import {Foot} from './helpers';
import {buyerApi} from './buyer/api';
import {RETURN_REASONS,CANCEL_HOURS,DAMAGE_HOURS,RETURN_DAYS,NOT_A_REASON} from './buyer/config';
import {Chip,Empty,ErrBox,Loading,NeedHelp,PhotoPick,Stars,rs,timeLeft,useAction,useAsync,useBuyer,when} from './buyer/ui';
import type {Order,ReturnReason} from './seller/types';

/* Received: it reached the buyer. Everything else that is not cancelled is still in process. */
const DONE=['delivered','completed','return_asked','refunded'];
const RAIL=['Order placed','Order picked up','On the way','Delivered'];
const railAt=(st:string)=>st==='picked_up'?1:st==='on_the_way'?2:['delivered','completed','return_asked','refunded'].includes(st)?3:0;

/* The railway track: a tick on every stop passed, a glowing marker on the current one. */
function Rail({o}:{o:{status:string}}){
  const at=railAt(o.status);
  return <div className="rail" style={{'--p':`${at/(RAIL.length-1)*100}%`} as any}>
    <div className="rail-line"><div className="rail-fill"></div></div>
    {RAIL.map((t,i)=><div key={t} className={`rail-stop${i<at||at===3?' done':''}${i===at?' now':''}`}>
      <span className="rail-dot">{(i<at||at===3)?<i className="ti ti-check"></i>:i===at?<i className="ti ti-truck"></i>:null}</span>
      <b>{t}</b></div>)}
  </div>;
}

export function MyOrders(){
  const {me,ready}=useBuyer();
  const {data,err,busy,reload}=useAsync(()=>buyerApi.orders(),[]);
  if(!ready||busy)return <Loading what="Loading your orders"/>;
  if(!me)return <div style={{padding:'20px 0'}}><Empty icon="lock" title="Please log in to see your orders"
    action={<button className="b1" onClick={()=>goLogin()}>Log in</button>}/><Foot/></div>;
  if(err)return <ErrBox msg={err} retry={reload}/>;
  const os=data||[];
  return <div style={{padding:'20px 0 0'}}>
    <h1 style={{fontSize:26}}>My orders</h1>
    {!os.length?<Empty icon="receipt" title="You have not ordered anything yet"
      action={<button className="b1" onClick={()=>{location.hash='#/shop'}}>Browse products</button>}/>
    :<>{[['In-process orders',os.filter(o=>!DONE.includes(o.status)&&o.status!=='cancelled')],['Received orders',os.filter(o=>DONE.includes(o.status))],
      ...(os.some(o=>o.status==='cancelled')?[['Cancelled orders',os.filter(o=>o.status==='cancelled')]]:[])]
      .map(([title,list])=><div key={title as string} className="by-box"><h3>{title as string}</h3>
      {!(list as typeof os).length?<div className="sub">No orders here.</div>:(list as typeof os).map(o=><div key={o.id} className="sl-it">
      {o.items[0]?.photoUrl&&<img src={o.items[0].photoUrl} alt=""/>}
      <div className="m"><b>{o.items.map(i=>i.productName).join(', ')}</b>
        <span>{o.id} &middot; {when(o.placedAt)} &middot; {rs(o.totals.buyerPrice)}</span>
        <div style={{marginTop:4}}><Chip s={o.status}/></div>
        {buyerApi.canCancel(o)&&<div className="sl-help">You can cancel for {timeLeft(new Date(new Date(o.placedAt).getTime()+CANCEL_HOURS*3600e3).toISOString())}</div>}
      </div>
      <div className="sl-acts"><button className="b1" onClick={()=>{location.hash='#/profile/orders/'+o.id}}>Open</button></div>
    </div>)}</div>)}</>}
    <NeedHelp/><Foot/>
  </div>;
}

export function OrderDetail({id}:{id:string}){
  const {data,err,busy,reload,setData}=useAsync(()=>buyerApi.order(id),[id]);
  const act=useAction();
  const [tab,setTab]=useState<''|'return'|'review'>('');
  if(busy)return <Loading what="Opening your order"/>;
  if(err)return <ErrBox msg={err} retry={reload}/>;
  const o=data!;
  const canCancel=buyerApi.canCancel(o);
  const cancelBy=new Date(new Date(o.placedAt).getTime()+CANCEL_HOURS*3600e3).toISOString();
  const rw=buyerApi.returnWindow(o);
  const food=buyerApi.isFood(o);

  return <div style={{padding:'20px 0 0'}}>
    <button type="button" className="b2" style={{marginBottom:10}} onClick={()=>{location.hash='#/profile/orders'}}>&lsaquo; My orders</button>
    <div className="by-two">
      <div>
        <div className="by-box">
          <div className="row" style={{justifyContent:'space-between',flexWrap:'wrap',gap:8}}>
            <div><b style={{fontSize:17}}>{o.id}</b><div className="sub">Ordered {when(o.placedAt)} &middot; to {o.buyerArea}</div></div>
            <Chip s={o.status}/></div>
          {o.items.map(it=><div key={it.productId} className="sl-it">
            {it.photoUrl&&<img src={it.photoUrl} alt=""/>}
            <div className="m"><b>{it.productName}</b><span>{it.variant} &middot; {it.qty} piece</span></div>
            <b>{rs(it.buyerPrice)}</b></div>)}
          <div className="sl-row"><span>You paid</span><b style={{fontSize:17}}>{rs(o.totals.buyerPrice)}</b></div>
        </div>

        <div className="by-box"><h3>Where it is</h3>
          {o.status!=='cancelled'&&<Rail o={o}/>}
          {o.status==='cancelled'&&<div className="sub">This order was cancelled and the money has gone back to you.</div>}
        </div>

        {act.err&&<ErrBox msg={act.err}/>}

        {canCancel&&<div className="by-box"><h3>Changed your mind?</h3>
          <p className="sub">You can cancel for {CANCEL_HOURS} hours from the moment you ordered. You get the whole amount back.</p>
          <div style={{margin:'6px 0'}}><span className="sl-timer"><i className="ti ti-clock"></i> {timeLeft(cancelBy)}</span></div>
          <button type="button" className="b2" disabled={act.busy} onClick={()=>{if(confirm('Cancel this order? You will get a full refund.'))
            act.run(()=>buyerApi.cancelOrder(o.id),setData,'Your order is cancelled.')}}>Cancel this order</button></div>}
        {!canCancel&&!['cancelled','refunded'].includes(o.status)&&
          <div className="by-box"><h3>Cancelling</h3><p className="sub">The {CANCEL_HOURS}-hour cancel time is over, so this order is on its way to you. If something is wrong when it arrives, ask for a return.</p></div>}

        {buyerApi.canChangeAddress(o)&&<ChangeAddress o={o} onDone={setData}/>}

        {tab==='return'&&<ReturnForm o={o} onDone={()=>{setTab('');reload()}}/>}
        {tab==='review'&&<ReviewForm o={o} onDone={()=>setTab('')}/>}
      </div>

      <div className="by-sticky">
        <div className="by-box"><h3>What can I do?</h3>
          <div className="sl-f">
            {rw.open
              ?<button className="b1" onClick={()=>setTab(tab==='return'?'':'return')}>Ask for a return</button>
              :<div className="sl-help">{rw.why}</div>}
            {buyerApi.canReview(o)&&<button className="b2" onClick={()=>setTab(tab==='review'?'':'review')}>Write a review</button>}
            <button className="b2" onClick={()=>{location.hash='#/support/'+o.id}}>Problem with this order</button>
          </div>
          <div className="sl-help" style={{marginTop:8}}>Returns are open for {RETURN_DAYS} days after it reaches you. Damage has to be told to us within {DAMAGE_HOURS} hours.{food?' Food cannot be sent back, but we refund it if it was spoiled.':''}</div>
        </div>
      </div>
    </div>
    <NeedHelp orderId={o.id}/><Foot/>
  </div>;
}

function ReturnForm({o,onDone}:{o:any,onDone:()=>void}){
  const [reason,setReason]=useState<ReturnReason|''>('');
  const [note,setNote]=useState(''),[photos,setPhotos]=useState<string[]>([]);
  const [e,setE]=useState('');
  const act=useAction();
  const food=buyerApi.isFood(o);
  const send=()=>{
    if(!reason){setE('Please choose what went wrong.');return}
    if(!photos.length){setE('Please add a photo, so the team can see the problem.');return}
    setE('');
    act.run(()=>buyerApi.requestReturn({orderId:o.id,reason,note,photos}),()=>onDone(),'Your request has gone to the team.');
  };
  return <div className="by-box"><h3>Ask for a return</h3>
    <div className="sub">{NOT_A_REASON}</div>
    {food&&<div className="by-draft">Food is never collected back. If it reached you spoiled or damaged, throw it away and ask here: we will look at it for a refund.</div>}
    <div className="sl-f" style={{marginTop:10}}>
      <div><label htmlFor="rsn">What went wrong?</label>
        <select id="rsn" value={reason} onChange={ev=>{setReason(ev.target.value as ReturnReason);setE('')}}>
          <option value="">Choose</option>
          {RETURN_REASONS.filter(([k])=>food?true:k!=='food_spoiled').map(([k,t])=><option key={k} value={k}>{t}</option>)}</select></div>
      <div><label htmlFor="note">Tell us a little more</label>
        <textarea id="note" value={note} onChange={ev=>setNote(ev.target.value)}/></div>
      <PhotoPick photos={photos} setPhotos={setPhotos} label="Add a photo of the problem"/>
      {e&&<div className="sl-e" role="alert">{e}</div>}
      {act.err&&<ErrBox msg={act.err}/>}
      <div className="row" style={{gap:8}}>
        <button className="b1" disabled={act.busy} onClick={send}>{act.busy?'Sending...':'Send the request'}</button>
        <button className="b2" onClick={onDone}>Cancel</button></div>
      <div className="sl-help">The VanRozgar team looks at your photos next to the seller&rsquo;s packing photos and decides.</div>
    </div></div>;
}

function ReviewForm({o,onDone}:{o:any,onDone:()=>void}){
  const [rating,setRating]=useState(5),[text,setText]=useState(''),[photos,setPhotos]=useState<string[]>([]);
  const [e,setE]=useState('');
  const act=useAction();
  const slug=o.items[0]?.productId?.toLowerCase()||'';
  const send=()=>{
    if(!text.trim()){setE('Please write a line or two.');return}
    if(!photos.length){setE('A photo is needed with every review at the moment.');return}
    setE('');
    act.run(()=>buyerApi.addReview({productSlug:slug,orderId:o.id,rating,text:text.trim(),photos}),()=>onDone(),'Thank you for the review.');
  };
  return <div className="by-box"><h3>Write a review</h3>
    <div className="sub">Only someone who has received the product can write one, and a photo is needed.</div>
    <div className="sl-f" style={{marginTop:10}}>
      <div><label htmlFor="rate">How was it?</label>
        <div className="row" id="rate" style={{gap:6}}>{[1,2,3,4,5].map(n=>
          <button key={n} type="button" className={`tc${rating===n?' on':''}`} onClick={()=>setRating(n)}>{n}</button>)}
          <Stars n={rating} size={18}/></div></div>
      <div><label htmlFor="rtext">Your review</label>
        <textarea id="rtext" value={text} onChange={ev=>{setText(ev.target.value);setE('')}}/></div>
      <PhotoPick photos={photos} setPhotos={setPhotos} label="Add a photo of what you received"/>
      {e&&<div className="sl-e" role="alert">{e}</div>}
      {act.err&&<ErrBox msg={act.err}/>}
      <div className="row" style={{gap:8}}>
        <button className="b1" disabled={act.busy} onClick={send}>{act.busy?'Sending...':'Send the review'}</button>
        <button className="b2" onClick={onDone}>Cancel</button></div>
    </div></div>;
}

/* Change the delivery address, until the courier has picked the order up. */
function ChangeAddress({o,onDone}:{o:Order,onDone:(o:Order)=>void}){
  const addr=useAsync(()=>buyerApi.addresses(),[]);
  const [open,setOpen]=useState(false),[pick,setPick]=useState('');
  const act=useAction();
  return <div className="by-box"><h3>Delivery address</h3>
    <div className="sub" style={{marginTop:0}}>Delivering to {o.buyerArea}. You can change this until the order is picked up.</div>
    {!open?<button type="button" className="b2" onClick={()=>setOpen(true)}>Change delivery address</button>
    :<>{(addr.data||[]).map(a=><label key={a.id} className={`by-opt${pick===a.id?' on':''}`}>
        <input type="radio" name="chg" checked={pick===a.id} onChange={()=>setPick(a.id)}/>
        <span><b>{a.name}</b>, {a.line}, {a.city}, {a.state} {a.pincode}</span></label>)}
      {act.err&&<ErrBox msg={act.err}/>}
      <div className="row" style={{gap:8}}>
        <button type="button" className="b1" disabled={!pick||act.busy} onClick={()=>{const a=(addr.data||[]).find(x=>x.id===pick);
          if(a)act.run(()=>buyerApi.changeOrderAddress(o.id,a),x=>{onDone(x);setOpen(false)},'The delivery address is changed.')}}>Use this address</button>
        <button type="button" className="b2" onClick={()=>{location.hash='#/profile'}}>Add new address</button>
        <button type="button" className="b2" onClick={()=>setOpen(false)}>Cancel</button></div></>}
  </div>;
}

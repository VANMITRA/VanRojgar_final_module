import {useRef} from 'react';
import {sellerApi} from './api';
import {PACK_DAYS,BUYER_CANCEL_HOURS} from './config';
import {Chip,ErrBox,Loading,SellerPage,go,rs,timeLeft,useAction,useAsync,when} from './ui';
import type {Order} from './types';

export default function OrderDetail({id}:{id:string}){
  return <SellerPage tab="orders" title="Order" sub={id}>{()=><Body id={id}/>}</SellerPage>;
}

const STEPS=['Packing instructions','Two packing photos','Print the label','Ready for pickup'];

function Body({id}:{id:string}){
  const {data,err,busy,reload,setData}=useAsync(()=>sellerApi.getOrder(id),[id]);
  const act=useAction();
  const f1=useRef<HTMLInputElement>(null),f2=useRef<HTMLInputElement>(null);
  if(busy)return <Loading what="Opening the order"/>;
  if(err)return <ErrBox msg={err} retry={reload}/>;
  const o=data as Order;

  const pick=(which:'beforeClosing'|'closedBox')=>(file?:File)=>{
    if(!file)return;
    if(file.size>5*1024*1024){act.setErr('Each photo must be 5 MB or less.');return}
    const r=new FileReader();
    r.onload=()=>act.run(()=>sellerApi.uploadPackingPhoto(o.id,which,String(r.result)),setData,'Photo saved.');
    r.readAsDataURL(file);
  };
  const both=!!o.packing.beforeClosingUrl&&!!o.packing.closedBoxUrl;

  return <>
    <button type="button" className="b2" style={{marginBottom:10}} onClick={()=>go('#/sell/orders')}>&lsaquo; All orders</button>

    <div className="sl-card">
      <div className="row" style={{justifyContent:'space-between',flexWrap:'wrap',gap:8}}>
        <div><b style={{fontSize:17}}>{o.id}</b><div className="sub">Ordered {when(o.placedAt)} &middot; to {o.buyerArea}</div></div>
        <div><Chip s={o.status}/>{o.isTest&&<span className="sl-chip sl-n" style={{marginLeft:6}}>Test</span>}</div>
      </div>
      {o.items.map(it=><div key={it.productId} className="sl-it">
        {it.photoUrl&&<img src={it.photoUrl} alt=""/>}
        <div className="m"><b>{it.productName}</b><span>{it.variant} &middot; {it.qty} piece</span></div>
        <b>{rs(it.sellerAmount)}</b></div>)}
      <div className="sl-row"><span>The buyer paid</span><b>{rs(o.totals.buyerPrice)}</b></div>
      <div className="sl-row"><span>VanRozgar</span><b>&minus; {rs(o.totals.commission)}</b></div>
      <div className="sl-row"><span>You receive</span><b style={{fontSize:17}}>{rs(o.totals.sellerAmount)}</b></div>
    </div>

    {act.err&&<ErrBox msg={act.err}/>}

    {/* answer */}
    {o.status==='placed'&&<div className="sl-card">
      <h3>Can you fulfil this order?</h3>
      <p className="sub">Please check you still have the piece. If you do not answer within 24 hours the order is cancelled and the buyer gets their money back.</p>
      <div style={{margin:'8px 0'}}><span className="sl-timer"><i className="ti ti-clock"></i> {timeLeft(o.answerDueAt)}</span></div>
      <div className="row" style={{gap:8}}>
        <button className="b1" disabled={act.busy} onClick={()=>act.run(()=>sellerApi.answerOrder(o.id,'yes'),setData,'You accepted the order.')}>Yes, I can</button>
        <button className="b2" disabled={act.busy} onClick={()=>{if(confirm('The order will be cancelled and the buyer refunded. Are you sure?'))
          act.run(()=>sellerApi.answerOrder(o.id,'no'),setData,'The order was cancelled.')}}>No, I cannot</button>
      </div>
      <div className="sl-help">Saying Yes gives you {PACK_DAYS} days to pack, counted from now.</div>
    </div>}

    {/* packing */}
    {o.status==='accepted'&&<div className="sl-card">
      <h3>Pack the order</h3>
      <div style={{margin:'4px 0 10px'}}><span className="sl-timer"><i className="ti ti-package"></i> {timeLeft(o.packBy)}</span></div>
      <ol className="sub" style={{paddingLeft:18,lineHeight:1.9}}>
        {STEPS.map((s,i)=><li key={s}><b>{i+1}.</b> {s}</li>)}
      </ol>
      <div className="sl-card" style={{background:'var(--tint)'}}>
        <b>How to pack</b>
        <ul className="sub" style={{paddingLeft:18,lineHeight:1.8,margin:'6px 0 0'}}>
          <li>Wrap the product in paper or cloth so nothing can rub against it.</li>
          <li>Fill the empty space in the box, so the product cannot move.</li>
          <li>Use a strong box and close every edge with tape.</li>
          <li>Keep the label flat and easy to read.</li>
        </ul>
      </div>

      <h3 style={{marginTop:12}}>Two packing photos</h3>
      <p className="sub">These are your proof. If the product breaks on the way, they show it left you in good condition.</p>
      <div className="sl-ph">
        <figure>{o.packing.beforeClosingUrl?<img src={o.packing.beforeClosingUrl} alt="The product before closing the box"/>
          :<span><i className="ti ti-camera"></i><br/>Before closing the box</span>}</figure>
        <figure>{o.packing.closedBoxUrl?<img src={o.packing.closedBoxUrl} alt="The closed box with its label"/>
          :<span><i className="ti ti-camera"></i><br/>Closed box with label</span>}</figure>
      </div>
      <div className="row" style={{gap:8,marginTop:10,flexWrap:'wrap'}}>
        <button className="b2" disabled={act.busy} onClick={()=>f1.current?.click()}>Photo 1: before closing</button>
        <button className="b2" disabled={act.busy} onClick={()=>f2.current?.click()}>Photo 2: closed box</button>
      </div>
      <input ref={f1} type="file" accept="image/*" capture="environment" className="sr" onChange={e=>{pick('beforeClosing')(e.target.files?.[0]);e.currentTarget.value=''}}/>
      <input ref={f2} type="file" accept="image/*" capture="environment" className="sr" onChange={e=>{pick('closedBox')(e.target.files?.[0]);e.currentTarget.value=''}}/>

      <h3 style={{marginTop:12}}>Label</h3>
      <div className="sl-label">
        <b>VanRozgar</b><br/>
        Order {o.id}<br/>
        To: {o.buyerArea}<br/>
        {o.items.map(i=><span key={i.productId}>{i.productName} &times; {i.qty}<br/></span>)}
        <span className="sub">Pickup not before {when(o.pickupNotBefore)} &middot; the buyer may cancel for {BUYER_CANCEL_HOURS} hours.</span>
      </div>
      <div className="row" style={{gap:8,marginTop:10,flexWrap:'wrap'}}>
        <button className="b2" onClick={()=>print()}><i className="ti ti-printer"></i> Print the label</button>
        <button className="b1" disabled={act.busy||!both} onClick={()=>act.run(()=>sellerApi.markReady(o.id),setData,'Marked ready for pickup.')}>
          {act.busy?'Saving...':'Ready for pickup'}</button>
      </div>
      {!both&&<div className="sl-help">Take both photos before you mark it ready.</div>}
    </div>}

    {o.status!=='placed'&&o.status!=='accepted'&&<div className="sl-card">
      <h3>What is happening</h3>
      <div className="sl-row"><span>Status</span><Chip s={o.status}/></div>
      {o.readyAt&&<div className="sl-row"><span>You marked it ready</span><b>{when(o.readyAt)}</b></div>}
      {o.deliveredAt&&<div className="sl-row"><span>Delivered</span><b>{when(o.deliveredAt)}</b></div>}
      <div className="sl-help">Pickup starts only after the buyer&rsquo;s {BUYER_CANCEL_HOURS}-hour cancel time is over.</div>
    </div>}

    <div className="sl-card"><h3>Something wrong with this order?</h3>
      <button className="b2" onClick={()=>go('#/sell/support')}>Problem with this order</button></div>
  </>;
}

import {useState} from 'react';
import {sellerApi} from './api';
import {DEV_TOOLS} from './config';

/* Development only. There is no admin page in the website yet, so this moves the mock
   statuses that the admin would normally change. It is removed from production builds
   by the DEV_TOOLS check, which Vite turns into `false` when it builds for production. */
export default function DevPanel(){
  if(!DEV_TOOLS)return null;
  return <Panel/>;
}

function Panel(){
  const [open,setOpen]=useState(false),[n,setN]=useState(0);
  const after=()=>{setN(x=>x+1);dispatchEvent(new HashChangeEvent('hashchange'))};
  const db=(()=>{try{return JSON.parse(localStorage.getItem('vr-seller-mock-v1')||'{}')}catch{return {}}})();
  const products:any[]=db.products||[],orders:any[]=db.orders||[];

  if(!open)return <div className="sl-dev"><button type="button" className="b2" onClick={()=>setOpen(true)}>Dev panel</button></div>;
  return <div className="sl-dev"><div className="p" key={n}>
    <div className="row" style={{justifyContent:'space-between'}}><span className="t">Dev panel</span>
      <button type="button" style={{width:'auto',padding:'0 10px'}} onClick={()=>setOpen(false)}>Close</button></div>
    <div className="sl-help">Stands in for the admin, which does not exist yet. Development builds only.</div>

    <label htmlFor="dv-s">Seller status</label>
    <select id="dv-s" value={db.seller?.status||''} onChange={e=>{
      sellerApi.dev.setSellerStatus(e.target.value as any,e.target.value==='rejected'?'The live photo did not match the other photos.':undefined);after()}}>
      <option value="">No seller yet</option><option value="waiting">waiting</option>
      <option value="approved">approved</option><option value="rejected">rejected</option></select>

    {products.length>0&&<><label htmlFor="dv-p">Product status</label>
      <select id="dv-p" defaultValue="" onChange={e=>{const [id,st]=e.target.value.split('|');
        sellerApi.dev.setProductStatus(id,st as any,st==='rejected'?'The photos do not show the same product.':undefined);after()}}>
        <option value="">Choose</option>
        {products.map(p=>['waiting','approved','rejected','sold_out'].map(st=>
          <option key={p.id+st} value={p.id+'|'+st}>{p.name||p.id} &rarr; {st}</option>))}</select></>}

    {orders.length>0&&<><label htmlFor="dv-o">Order status</label>
      <select id="dv-o" defaultValue="" onChange={e=>{const [id,st]=e.target.value.split('|');
        sellerApi.dev.setOrderStatus(id,st as any);after()}}>
        <option value="">Choose</option>
        {orders.map(o=>['picked_up','on_the_way','delivered','completed'].map(st=>
          <option key={o.id+st} value={o.id+'|'+st}>{o.id} &rarr; {st}</option>))}</select></>}

    <button type="button" onClick={()=>{sellerApi.dev.newOrder();after()}}>Send a test order</button>
    <button type="button" onClick={()=>{sellerApi.dev.newReturn();after()}}>Send a test return</button>
    <button type="button" onClick={()=>{if(confirm('Clear the mock seller, products and orders?')){sellerApi.dev.reset();location.hash='#/sell';location.reload()}}}>Clear all mock data</button>
  </div></div>;
}

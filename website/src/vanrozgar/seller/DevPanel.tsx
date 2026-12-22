import {useState} from 'react';
import {sellerApi} from './api';
import {setSkewMs,skewMs,DAY,H} from '../clock';

/* Development only. It is removed from production builds by the `import.meta.env.DEV`
   check below, which Vite turns into `false` when it builds for production.

   Approving sellers, products and orders is no longer here: the admin pages at #/admin do all
   of that now, and doing it there writes the activity log. What is left is moving the clock,
   which no page can do, and clearing the test data. */
export default function DevPanel(){
  if(import.meta.env.DEV!==true)return null;
  return <Panel/>;
}

function Panel(){
  const [open,setOpen]=useState(false),[n,setN]=useState(0);
  const after=()=>{setN(x=>x+1);dispatchEvent(new HashChangeEvent('hashchange'))};
  const db=(()=>{try{return JSON.parse(localStorage.getItem('vr-seller-mock-v1')||'{}')}catch{return {}}})();
  const products:any[]=db.products||[];
  const hours=Math.round(skewMs()/H);

  if(!open)return <div className="sl-dev">
    <button type="button" className="b2" onClick={()=>setOpen(true)}>Dev panel</button></div>;

  return <div className="sl-dev"><div className="p" key={n}>
    <div className="row" style={{justifyContent:'space-between'}}><span className="t">Dev panel</span>
      <button type="button" style={{width:'auto',padding:'0 10px'}} onClick={()=>setOpen(false)}>Close</button></div>
    <div className="sl-help">Development builds only. Approvals are done on the admin pages.</div>

    <label htmlFor="dv-t">Move time forward ({hours===0?'real time':hours+' h so far'})</label>
    <select id="dv-t" defaultValue="" onChange={e=>{if(!e.target.value)return;
      setSkewMs(skewMs()+Number(e.target.value));after()}}>
      <option value="">Choose</option>
      <option value={1*H}>+1 hour</option>
      <option value={13*H}>+13 hours (seller counts as silent)</option>
      <option value={25*H}>+25 hours (past the 24-hour answer)</option>
      <option value={49*H}>+49 hours (past the 48-hour cancel and damage window)</option>
      <option value={4*DAY}>+4 days (past the 3 packing days)</option>
      <option value={8*DAY}>+8 days (past the 7 return days, money can be released)</option></select>
    <button type="button" onClick={()=>{setSkewMs(0);after()}}>Back to the real time</button>

    {products.length>0&&<button type="button" onClick={()=>{sellerApi.dev.newOrder();after()}}>
      Send a test order to the seller</button>}

    <a className="b2" href="#/admin" style={{display:'block',textAlign:'center',textDecoration:'none',
      padding:'7px 0',borderRadius:8,marginTop:6}}>Open the admin pages</a>

    <button type="button" onClick={()=>{
      if(confirm('Clear the mock seller, buyer, admin, products and orders?')){
        sellerApi.dev.reset();setSkewMs(0);location.hash='#/';location.reload()}
    }}>Clear all mock data</button>
  </div></div>;
}

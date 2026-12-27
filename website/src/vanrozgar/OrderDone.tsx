import {Foot} from './helpers';
import {NeedHelp} from './buyer/ui';

export function OrderSuccess({ids}:{ids:string}){
  const list=ids.split(',').filter(Boolean);
  return <div style={{padding:'28px 0',maxWidth:620,margin:'0 auto',textAlign:'center'}}>
    <i className="ti ti-circle-check" style={{fontSize:46,color:'var(--g)'}}></i>
    <h1 style={{fontSize:26,margin:'8px 0'}}>Thank you, your order is placed</h1>
    <p className="sub">{list.length>1
      ?`Your cart had products from ${list.length} sellers, so there is one order for each. You paid once.`
      :'The seller has 24 hours to confirm. We will tell you as soon as they do.'}</p>
    <div className="by-box" style={{textAlign:'left',marginTop:12}}>
      <h3>Your order number{list.length>1?'s':''}</h3>
      {list.map(id=><div key={id} className="sl-row"><span>{id}</span>
        <a className="b2" style={{textDecoration:'none',display:'inline-flex',alignItems:'center',height:32,padding:'0 12px',borderRadius:8}} href={'#/profile/orders/'+id}>Track it</a></div>)}
    </div>
    <div className="row" style={{gap:8,justifyContent:'center',marginTop:12}}>
      <button className="b1" onClick={()=>{location.hash='#/profile/orders'}}>My orders</button>
      <button className="b2" onClick={()=>{location.hash='#/shop'}}>Keep shopping</button></div>
    <div className="sub" style={{marginTop:10}}>You can cancel for 48 hours. After that the order is on its way.</div>
    <NeedHelp/><Foot/>
  </div>;
}

export function PaymentFailed(){
  return <div style={{padding:'28px 0',maxWidth:560,margin:'0 auto',textAlign:'center'}}>
    <i className="ti ti-circle-x" style={{fontSize:46,color:'var(--danger)'}}></i>
    <h1 style={{fontSize:26,margin:'8px 0'}}>The payment did not go through</h1>
    <p className="sub">No money was taken and nothing was ordered. Your cart is just as you left it, so you can try again.</p>
    <div className="row" style={{gap:8,justifyContent:'center',marginTop:12}}>
      <button className="b1" onClick={()=>{location.hash='#/cart/checkout'}}>Try again</button>
      <button className="b2" onClick={()=>{location.hash='#/cart'}}>Back to cart</button></div>
    <NeedHelp/><Foot/>
  </div>;
}

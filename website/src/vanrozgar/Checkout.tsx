import {useEffect,useState} from 'react';
import {goLogin} from './auth/back';
import {Foot} from './helpers';
import AddressForm from './AddressForm';
import {buyerApi} from './buyer/api';
import {Empty,ErrBox,Loading,NeedHelp,rs,useAction,useAsync,useBuyer} from './buyer/ui';
import type {PaymentMethod} from './buyer/types';

const METHODS:[PaymentMethod,string,string][]=[
  ['upi','UPI','Pay from any UPI app'],
  ['card','Debit / Credit card','Visa, Mastercard, RuPay'],
  ['netbanking','Net banking','Pay from your bank account'],
];
export default function Checkout(){
  const {me,ready}=useBuyer();
  const cart=useAsync(()=>buyerApi.cart(),[]);
  const addr=useAsync(()=>buyerApi.addresses(),[]);
  const [pick,setPick]=useState('');
  const [adding,setAdding]=useState(false);
  const [method,setMethod]=useState<PaymentMethod>('upi');
  const [delivery,setDelivery]=useState(0);
  const act=useAction();

  const lines=buyerApi.cartLines(cart.data||[]);
  const chosen=(addr.data||[]).find(a=>a.id===pick)||(addr.data||[])[0];

  /* No saved address yet: the form is open from the start. */
  useEffect(()=>{if(!addr.busy&&!(addr.data||[]).length)setAdding(true)},[addr.busy,addr.data?.length]);
  useEffect(()=>{if(!chosen||!lines.length)return;
    let on=true;buyerApi.quote(cart.data||[],chosen.state).then(q=>{if(on)setDelivery(q.total)});return()=>{on=false}},
    [chosen?.id,cart.data?.length]);

  if(!ready||cart.busy||addr.busy)return <Loading what="Opening checkout"/>;
  if(!me)return <div style={{padding:'20px 0'}}><Empty icon="lock" title="Please log in to pay"
    action={<button className="b1" onClick={()=>goLogin()}>Log in</button>}/><Foot/></div>;
  if(!lines.length)return <div style={{padding:'20px 0'}}><Empty icon="shopping-cart" title="Your cart is empty"
    action={<button className="b1" onClick={()=>{location.hash='#/shop'}}>Browse products</button>}/><Foot/></div>;

  const t=buyerApi.totals(lines,delivery);
  const pay=()=>{
    if(!chosen){setAdding(true);return}
    act.run(()=>buyerApi.pay(method,chosen),r=>{
      location.hash=r.ok?'#/cart/checkout/order-success/'+r.orderIds.join(','):'#/cart/checkout/payment-failed';
    });
  };
  return <div style={{padding:'20px 0 0'}}>
    <h1 style={{fontSize:26}}>Checkout</h1>
    <div className="by-two" style={{marginTop:12}}>
      <div>
        <div className="by-box"><h3>Delivery address</h3>
          <div className="sub" style={{marginTop:0}}>Delivery charges depend on your delivery address.</div>
          {(addr.data||[]).map(a=><label key={a.id} className={`by-opt${chosen?.id===a.id?' on':''}`}>
            <input type="radio" name="addr" checked={chosen?.id===a.id} onChange={()=>setPick(a.id)}/>
            <span><b>{a.name}</b>, {a.line}, {a.city}, {a.state} {a.pincode}<br/><span className="lc">+91 {a.phone}</span></span></label>)}
          {!adding
            ?<button type="button" className="b2" onClick={()=>setAdding(true)}><i className="ti ti-plus"></i> Add new address</button>
            :<AddressForm onSaved={list=>{addr.setData(list);setAdding(false);setPick(list[list.length-1].id)}}
              onCancel={(addr.data||[]).length?()=>setAdding(false):undefined}/>}
        </div>

        <div className="by-box"><h3>How would you like to pay?</h3>
          {METHODS.map(([k,t2,s])=><label key={k} className={`by-opt${method===k?' on':''}`}>
            <input type="radio" name="pay" checked={method===k} onChange={()=>setMethod(k)}/>
            <span><b>{t2}</b><br/><span className="lc">{s}</span></span></label>)}
        </div>
      </div>

      <div className="by-sticky">
        <div className="by-box"><h3>Your order</h3>
          {lines.map(l=><div key={l.item.slug+l.item.variantId} className="sl-row">
            <span>{l.product.name} &times; {l.item.qty}</span><b>{rs(l.lineTotal)}</b></div>)}
          <div className="sl-row"><span>Products</span><b>{rs(t.products)}</b></div>
          <div className="sl-row"><span>Delivery</span><b>{chosen?rs(t.delivery):'Add your address'}</b></div>
          <div className="sl-row"><span>You pay</span><b style={{fontSize:18}}>{rs(t.total)}</b></div>
          {act.err&&<ErrBox msg={act.err}/>}
          <button type="button" className="b1" style={{width:'100%',justifyContent:'center',marginTop:10}}
            disabled={act.busy||!chosen} onClick={pay}>{act.busy?'Paying...':`Pay ${rs(t.total)}`}</button>
          {!chosen&&<div className="sl-help">Add your delivery address to continue.</div>}
        </div>
      </div>
    </div>
    <NeedHelp/><Foot/>
  </div>;
}

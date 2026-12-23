import {useEffect,useState} from 'react';
import {goLogin} from './auth/back';
import {Foot} from './helpers';
import {STATES} from './sell/states';
import {buyerApi} from './buyer/api';
import {Empty,ErrBox,Loading,NeedHelp,rs,useAction,useAsync,useBuyer} from './buyer/ui';
import type {Address,PaymentMethod} from './buyer/types';

const METHODS:[PaymentMethod,string,string][]=[
  ['upi','UPI','Pay from any UPI app'],
  ['card','Card','Debit or credit card'],
  ['netbanking','Net banking','Pay from your bank account'],
];
const blank=():Omit<Address,'id'>=>({name:'',phone:'',line:'',city:'',state:'',pincode:''});

export default function Checkout(){
  const {me,ready}=useBuyer();
  const cart=useAsync(()=>buyerApi.cart(),[]);
  const addr=useAsync(()=>buyerApi.addresses(),[]);
  const [pick,setPick]=useState('');
  const [adding,setAdding]=useState(false);
  const [f,setF]=useState(blank());
  const [method,setMethod]=useState<PaymentMethod>('upi');
  const [errs,setErrs]=useState<Record<string,string>>({});
  const [delivery,setDelivery]=useState(0);
  const act=useAction();

  const lines=buyerApi.cartLines(cart.data||[]);
  const chosen=(addr.data||[]).find(a=>a.id===pick)||(addr.data||[])[0];

  useEffect(()=>{if(!chosen||!lines.length)return;
    let on=true;buyerApi.quote(cart.data||[],chosen.state).then(q=>{if(on)setDelivery(q.total)});return()=>{on=false}},
    [chosen?.id,cart.data?.length]);

  if(!ready||cart.busy||addr.busy)return <Loading what="Opening checkout"/>;
  if(!me)return <div style={{padding:'20px 0'}}><Empty icon="lock" title="Please log in to pay"
    action={<button className="b1" onClick={()=>goLogin()}>Log in</button>}/><Foot/></div>;
  if(!lines.length)return <div style={{padding:'20px 0'}}><Empty icon="shopping-cart" title="Your cart is empty"
    action={<button className="b1" onClick={()=>{location.hash='#/resources'}}>Browse products</button>}/><Foot/></div>;

  const t=buyerApi.totals(lines,delivery);
  const saveAddr=()=>{
    const e:Record<string,string>={};
    if(!f.name.trim())e.name='Who should we give it to?';
    if(!/^[6-9][0-9]{9}$/.test(f.phone))e.phone='A 10-digit number that starts with 6, 7, 8 or 9.';
    if(!f.line.trim())e.line='House and street, please.';
    if(!f.city.trim())e.city='Which town or city?';
    if(!f.state)e.state='Choose the state.';
    if(!/^[0-9]{6}$/.test(f.pincode))e.pincode='A pincode has 6 digits.';
    setErrs(e);if(Object.keys(e).length)return;
    act.run(()=>buyerApi.saveAddress({...f,isDefault:true}),list=>{addr.setData(list);setAdding(false);setPick(list[list.length-1].id);setF(blank())});
  };
  const pay=(force?:'ok'|'fail')=>{
    if(!chosen){setAdding(true);return}
    act.run(()=>buyerApi.pay(method,chosen,force),r=>{
      location.hash=r.ok?'#/order-success/'+r.orderIds.join(','):'#/payment-failed';
    });
  };
  const F=(k:keyof Omit<Address,'id'|'isDefault'>,label:string,extra?:any)=>
    <div><label htmlFor={k}>{label}</label>
      <input id={k} {...extra} value={f[k]} onChange={e=>{setF(p=>({...p,[k]:e.target.value}));setErrs(p=>({...p,[k]:''}))}}/>
      {errs[k]&&<div className="sl-e" role="alert">{errs[k]}</div>}</div>;

  return <div style={{padding:'20px 0 0'}}>
    <h1 style={{fontSize:26}}>Checkout</h1>
    <div className="by-two" style={{marginTop:12}}>
      <div>
        <div className="by-box"><h3>Where should it go?</h3>
          {(addr.data||[]).map(a=><label key={a.id} className={`by-opt${chosen?.id===a.id?' on':''}`}>
            <input type="radio" name="addr" checked={chosen?.id===a.id} onChange={()=>setPick(a.id)}/>
            <span><b>{a.name}</b>, {a.line}, {a.city}, {a.state} {a.pincode}<br/><span className="lc">+91 {a.phone}</span></span></label>)}
          {!adding
            ?<button type="button" className="b2" onClick={()=>setAdding(true)}><i className="ti ti-plus"></i> Add an address</button>
            :<div className="sl-f" style={{marginTop:8}}>
              {F('name','Name')}{F('phone','Phone number',{inputMode:'numeric',maxLength:10})}
              {F('line','House and street')}
              <div className="sl-two">{F('city','Town or city')}
                <div><label htmlFor="state">State</label>
                  <select id="state" value={f.state} onChange={e=>{setF(p=>({...p,state:e.target.value}));setErrs(p=>({...p,state:''}))}}>
                    <option value="">Choose</option>{STATES.map((s:string)=><option key={s}>{s}</option>)}</select>
                  {errs.state&&<div className="sl-e" role="alert">{errs.state}</div>}</div></div>
              {F('pincode','Pincode',{inputMode:'numeric',maxLength:6})}
              <div className="row" style={{gap:8}}>
                <button type="button" className="b1" disabled={act.busy} onClick={saveAddr}>Save address</button>
                <button type="button" className="b2" onClick={()=>setAdding(false)}>Cancel</button></div>
            </div>}
        </div>

        <div className="by-box"><h3>How would you like to pay?</h3>
          {METHODS.map(([k,t2,s])=><label key={k} className={`by-opt${method===k?' on':''}`}>
            <input type="radio" name="pay" checked={method===k} onChange={()=>setMethod(k)}/>
            <span><b>{t2}</b><br/><span className="lc">{s}</span></span></label>)}
          <div className="sub">Payments run through Razorpay in test mode, so no real money moves yet. There is no cash on delivery.</div>
        </div>
      </div>

      <div className="by-sticky">
        <div className="by-box"><h3>Your order</h3>
          {lines.map(l=><div key={l.item.slug+l.item.variantId} className="sl-row">
            <span>{l.product.name} &times; {l.item.qty}</span><b>{rs(l.lineTotal)}</b></div>)}
          <div className="sl-row"><span>Products</span><b>{rs(t.products)}</b></div>
          <div className="sl-row"><span>Delivery</span><b>{rs(t.delivery)}</b></div>
          <div className="sl-row"><span>You pay</span><b style={{fontSize:18}}>{rs(t.total)}</b></div>
          {act.err&&<ErrBox msg={act.err}/>}
          <button type="button" className="b1" style={{width:'100%',justifyContent:'center',marginTop:10}}
            disabled={act.busy||!chosen} onClick={()=>pay()}>{act.busy?'Paying...':`Pay ${rs(t.total)}`}</button>
          {!chosen&&<div className="sl-help">Add an address first.</div>}
          <button type="button" className="b2" style={{width:'100%',justifyContent:'center',marginTop:8}}
            disabled={act.busy} onClick={()=>pay('fail')}>Test a failed payment</button>
          <div className="sl-help">One payment. If your cart has things from more than one seller, each one gets its own order and its own delivery.</div>
        </div>
      </div>
    </div>
    <NeedHelp/><Foot/>
  </div>;
}

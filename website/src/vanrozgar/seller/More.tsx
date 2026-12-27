import {sellerApi} from './api';
import {Empty,ErrBox,Loading,SellerPage,go,rs,useAction,useAsync,when} from './ui';
import {ANSWER_HOURS,BUYER_CANCEL_HOURS,COMMISSION_PERCENT,PACK_DAYS,RETURN_DAYS,buyerPriceOf,commissionOn} from './config';
import {CARE_EMAIL} from '../help';

/* #/sell/notifications — what the team has told this seller. */
export function SellerNotifications(){
  return <SellerPage tab="notifications" title="Notifications" sub="Approvals, orders, returns and payouts.">
    {()=><Notices/>}
  </SellerPage>;
}
function Notices(){
  const {data,err,busy,reload}=useAsync(()=>sellerApi.notifications(),[]);
  const act=useAction();
  if(busy)return <Loading what="Loading your updates"/>;
  if(err)return <ErrBox msg={err} retry={reload}/>;
  if(!data?.length)return <Empty icon="bell" title="Nothing to tell you yet"
    text="When the team approves a product, an order comes in or a payout goes out, you will see it here."
    action={<button className="b1" onClick={()=>go('#/profile/sell/dashboard')}>Open the dashboard</button>}/>;
  return <>
    <div className="sl-acts" style={{marginBottom:10}}>
      <button className="b2" disabled={act.busy}
        onClick={()=>act.run(()=>sellerApi.markNotificationsRead(),()=>reload())}>Mark all as read</button></div>
    {data.map((n:any)=><div key={n.id} className="sl-it" style={{opacity:n.read?.7:1}}>
      <div className="m"><b>{n.text}</b><span>{when(n.at)}</span></div>
      {n.link&&<button type="button" className="b2" onClick={()=>go(n.link)}>Open</button>}</div>)}
  </>;
}

/* #/sell/guide — how to photograph, price, pack and what papers are needed. */
const GUIDE:[string,string,string[]][]=[
  ['camera','Photos',[
    'Four ordinary photos and one live camera photo for every product. The live photo cannot come from the gallery.',
    'Use daylight, near a window, and a plain background: a bedsheet or a wall is enough.',
    'Show the whole piece in the first photo, then the detail, the back and the size next to a common object.',
    'Do not use a photo from the internet or from another shop. The team checks this and rejects the product.']],
  ['tag','Pricing',[
    `You enter the amount you want. We add ${COMMISSION_PERCENT}% on top and that becomes the buyer price.`,
    `Example: you ask ${rs(900)}, we add ${rs(commissionOn(900))}, the buyer pays ${rs(buyerPriceOf(900))} and you receive ${rs(900)}.`,
    'Count your material, your days of work and the packing when you decide the amount.',
    'If you change the price of an approved product, it goes back to the team for approval.']],
  ['package','Packing',[
    `Accept the order within ${ANSWER_HOURS} hours and pack it within ${PACK_DAYS} days of accepting.`,
    'Wrap fragile pieces in paper or cloth, then bubble wrap, then a hard box. Fill the empty space so nothing moves.',
    'Take the two photos the app asks for: one before closing the box and one of the closed box. They protect you if the buyer says it arrived broken.',
    `Pick-up starts only after the buyer\u2019s ${BUYER_CANCEL_HOURS}-hour cancel time is over.`]],
  ['file-text','Papers and legal details',[
    'Your own phone number, your craft and your pick-up address. The team checks them once.',
    'Bank account and IFSC for your payout. These are never shown to buyers.',
    'PAN is optional. Aadhaar verification is optional, and we do not save the file or your Aadhaar number.',
    'For food and forest produce you must enter the ingredients, the packing date and the shelf life.',
    'For jewellery and metal you must say what the metal is. For anything for children, say it is safe and non-toxic.']],
  ['cash','Money and returns',[
    `A buyer can ask for a return within ${RETURN_DAYS} days of delivery, and must report damage within 48 hours.`,
    'Your payout is released after delivery and after the return window has passed.',
    'Repeated complaints lead to a warning, and then to the account being blocked.']],
];
export function SellerGuide(){
  return <SellerPage tab="guide" title="Seller guide" sub="Photos, pricing, packing and the papers you need.">
    {()=><>
      {GUIDE.map(([i,t,lines])=><div key={t} className="sl-card" style={{marginBottom:12}}>
        <h3><i className={`ti ti-${i}`} aria-hidden="true"></i> {t}</h3>
        <ul style={{margin:0,paddingLeft:18,lineHeight:1.7}}>
          {lines.map((l,n)=><li key={n}>{l}</li>)}</ul></div>)}
      <div className="sl-help">Still not sure? Write to us from Support, or email {CARE_EMAIL}.</div>
      <div className="sl-acts" style={{marginTop:12}}>
        <button className="b1" onClick={()=>go('#/profile/sell/products/new')}>Add a product</button>
        <button className="b2" onClick={()=>go('#/support/policies/seller-terms')}>Seller terms</button></div>
    </>}
  </SellerPage>;
}

/* #/sell/blocked — shown when the team has stopped an account. */
export function SellerBlocked(){
  const {data:s,err,busy,reload}=useAsync(()=>sellerApi.me(),[]);
  if(busy)return <Loading what="Opening your account"/>;
  if(err)return <ErrBox msg={err} retry={reload}/>;
  if(!s)return <Empty icon="lock" title="Please register as a seller first"
    action={<button className="b1" onClick={()=>go('#/profile/sell/register')}>Register as a seller</button>}/>;
  if(!s.blocked)return <Empty icon="circle-check" title="Your account is working normally"
    action={<button className="b1" onClick={()=>go('#/profile/sell/dashboard')}>Open the dashboard</button>}/>;
  return <div className="sl"><div className="sl-main">
    <Empty icon="lock" title="Your selling account is stopped"
      text={s.blockReason||'The team has stopped this account.'}
      action={<button className="b1" onClick={()=>go('#/profile/sell/support')}>Write to the team</button>}/>
    <div className="sl-card" style={{marginTop:12}}>
      <h3>What this means</h3>
      <div className="sl-row"><span>Your products</span><b>Taken off the shop</b></div>
      <div className="sl-row"><span>New products</span><b>Cannot be added</b></div>
      <div className="sl-row"><span>Orders already placed</span><b>The team settles them</b></div>
      <div className="sl-row"><span>Money already earned</span><b>Paid as usual, once those orders are closed</b></div>
      <div className="sl-row"><span>Stopped on</span><b>{when(s.blockedAt)||'\u2014'}</b></div>
      <div className="sl-help">If you think this is a mistake, write to the team from Support. A person reads every message.</div>
    </div>
  </div></div>;
}

/* #/sell/label/<id> — a plain parcel label the seller can print.
   The buyer's full address is never shown here: the courier gets it from us. */
export function ShippingLabel({id}:{id:string}){
  const me=useAsync(()=>sellerApi.me(),[]);
  const {data:o,err,busy,reload}=useAsync(()=>sellerApi.getOrder(id),[id]);
  if(busy||me.busy)return <Loading what="Opening the label"/>;
  if(err)return <ErrBox msg={err} retry={reload}/>;
  if(!o||!me.data)return <Empty icon="receipt" title="We could not find this order"
    action={<button className="b1" onClick={()=>go('#/profile/sell/orders')}>My orders</button>}/>;
  const s=me.data;
  return <div className="sl"><div className="sl-main">
    <div className="sl-acts" style={{marginBottom:12}}>
      <button className="b2" onClick={()=>go('#/profile/sell/orders/'+o.id)}><i className="ti ti-arrow-left"></i> Back to the order</button>
      <button className="b1" onClick={()=>print()}><i className="ti ti-printer"></i> Print this label</button></div>
    <div className="sl-label-sheet">
      <div className="hd"><b>VanRozgar</b><span>{o.id}</span></div>
      <div className="bd">
        <div><span className="sl-label">From</span>
          <b>{s.businessName||s.fullName}</b>
          <div>{s.pickupAddress}</div>
          <div>{s.district}, {s.state}</div></div>
        <div><span className="sl-label">To</span>
          <b>{o.buyerArea||'Buyer'}</b>
          <div>The courier gets the full address from VanRozgar. It is not printed here.</div></div>
      </div>
      <div className="ft">
        <div><span className="sl-label">Items</span><b>{o.items.reduce((t,i)=>t+i.qty,0)}</b></div>
        <div><span className="sl-label">Paid</span><b>Online, nothing to collect</b></div>
        <div><span className="sl-label">Ordered</span><b>{when(o.placedAt)}</b></div>
      </div>
      <div className="note">Do not collect any money from the buyer. Report damage to VanRozgar within 48 hours.</div>
    </div>
    <div className="sl-help" style={{marginTop:10}}>Stick this on the closed box, with the writing facing out.
      Keep your two packing photos: they are your proof if anything is said later.</div>
  </div></div>;
}

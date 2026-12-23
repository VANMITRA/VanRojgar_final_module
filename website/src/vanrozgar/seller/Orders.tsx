import {sellerApi} from './api';
import {Chip,Empty,ErrBox,Loading,SellerPage,go,rs,timeLeft,useAsync,when} from './ui';

export default function Orders(){
  return <SellerPage tab="orders" title="Orders" sub="Say Yes or No, pack within three days, then mark it ready.">
    {()=><List/>}</SellerPage>;
}

function List(){
  const {data,err,busy,reload}=useAsync(()=>sellerApi.listOrders(),[]);
  if(busy)return <Loading what="Loading your orders"/>;
  if(err)return <ErrBox msg={err} retry={reload}/>;
  const os=data||[];
  if(!os.length)return <Empty icon="receipt" title="No orders yet"
    text="When a buyer orders one of your products it appears here, ready for you to pack."/>;
  return <div className="sl-card">{os.map(o=><div key={o.id} className="sl-it">
    {o.items[0]?.photoUrl&&<img src={o.items[0].photoUrl} alt=""/>}
    <div className="m"><b>{o.items[0]?.productName}</b>
      <span>{o.id} &middot; {when(o.placedAt)} &middot; {rs(o.totals.sellerAmount)} for you</span>
      <div style={{marginTop:4}}><Chip s={o.status}/>{o.isTest&&<span className="sl-chip sl-n" style={{marginLeft:6}}>Test</span>}</div>
      {(o.status==='placed'||o.status==='accepted')&&<div className="sl-help">Pack it: {timeLeft(o.packBy||o.answerDueAt)}</div>}
    </div>
    <div className="sl-acts"><button className="b1" onClick={()=>go('#/profile/sell/orders/'+o.id)}>Open</button></div>
  </div>)}</div>;
}

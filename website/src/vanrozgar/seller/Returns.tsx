import {sellerApi} from './api';
import {Chip,Empty,ErrBox,Loading,SellerPage,useAsync,when} from './ui';
import type {ReturnReason} from './types';

const REASON:Record<ReturnReason,string>={
  wrong_item:'Wrong item was sent',not_as_described:'Not as described',
  damaged_packing:'Damaged, or packed badly',damaged_courier:'Damaged by the courier',
  food_spoiled:'Food was spoiled',
};
const WHO:Record<string,string>={seller:'You pay the return delivery',courier:'The transport company pays',vanrozgar:'VanRozgar pays'};

export default function Returns(){
  return <SellerPage tab="returns" title="Returns" sub="Return requests on your products. The VanRozgar team takes the decision.">
    {()=><List/>}</SellerPage>;
}

function List(){
  const {data,err,busy,reload}=useAsync(()=>sellerApi.listReturns(),[]);
  if(busy)return <Loading what="Loading returns"/>;
  if(err)return <ErrBox msg={err} retry={reload}/>;
  const rs=data||[];
  if(!rs.length)return <Empty icon="mood-happy" title="No returns" text="No buyer has asked to return one of your products."/>;
  return <>{rs.map(r=><div key={r.id} className="sl-card">
    <div className="row" style={{justifyContent:'space-between',flexWrap:'wrap',gap:8}}>
      <div><b>{r.orderId}</b><div className="sub">Asked on {when(r.askedAt)}</div></div><Chip s={r.status}/></div>
    <div className="sl-row"><span>Reason</span><b>{REASON[r.reason]}</b></div>
    {r.note&&<div className="sl-row"><span>What the buyer says</span><b>{r.note}</b></div>}
    {r.costBorneBy&&<div className="sl-row"><span>Return delivery</span><b>{WHO[r.costBorneBy]}</b></div>}
    {r.adminNote&&<div className="sl-help">From the team: {r.adminNote}</div>}
    {r.buyerPhotos.length>0&&<div className="sl-ph" style={{marginTop:10}}>
      {r.buyerPhotos.map((p,i)=><figure key={i}><img src={p} alt={`Buyer photo ${i+1}`}/></figure>)}</div>}
    {!r.buyerPhotos.length&&<div className="sl-help">The buyer did not add photos.</div>}
    <div className="sl-help">The team compares the buyer&rsquo;s photos with your two packing photos before deciding.</div>
  </div>)}</>;
}

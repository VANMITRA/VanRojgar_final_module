/* Returns and refunds (Section 3.7). The admin compares the buyer's photos with the
   seller's two packing photos, then follows the table. */
import {useState} from 'react';
import {adminApi} from './api';
import type {Order,ReturnRequest} from '../seller/types';
import {RETURN_RULES,ruleFor} from './config';
import {AdminPage,Chip,Col,Empty,ErrBox,Filter,Loading,Shots,Table,at,go,rs,useAsk,useAsync,useToast} from './ui';
import {nowMs} from '../clock';

type Row={request:ReturnRequest,order:Order|null,sellerName:string};
const search=(r:Row)=>[r.request.id,r.request.orderId,r.sellerName,r.request.reason,r.request.status].join(' ');

const statusFilter:Filter<Row>={key:'status',label:'Status',
  options:[['open','To decide'],['refunded','Refunded'],['rejected','Rejected'],
    ['approved','Accepted'],['collected','Collected']],
  test:(r,v)=>r.request.status===v};
const reasonFilter:Filter<Row>={key:'reason',label:'Reason',
  options:RETURN_RULES.map(r=>[r.reason,r.label] as [string,string]),
  test:(r,v)=>r.request.reason===v};

/* Was it reported inside the limit in the table? Worked out, never guessed. */
function inTime(r:Row){
  const rule=ruleFor(r.request.reason);
  if(!rule||!r.order?.deliveredAt)return {known:false,ok:true,text:''};
  const hours=(new Date(r.request.askedAt).getTime()-new Date(r.order.deliveredAt).getTime())/36e5;
  const ok=hours<=rule.reportWithinHours;
  const limit=rule.reportWithinHours>=24?`${Math.round(rule.reportWithinHours/24)} days`:`${rule.reportWithinHours} hours`;
  return {known:true,ok,
    text:ok?`Asked ${Math.max(0,Math.round(hours))} hours after delivery, inside the ${limit} limit.`
      :`Asked ${Math.round(hours)} hours after delivery. The limit is ${limit}.`};
}

export function AdminReturns(){
  const {data,err,busy,reload}=useAsync(()=>adminApi.returns(),[]);
  const {data:claims}=useAsync(()=>adminApi.claims(),[]);
  const [openId,setOpenId]=useState('');
  const ask=useAsk();
  const toast=useToast();
  const after=(m:string)=>{toast(m);setOpenId('');reload()};

  const cols:Col<Row>[]=[
    {key:'id',head:'Request',sort:(a,b)=>a.request.id.localeCompare(b.request.id),
      cell:r=><><button type="button" className="b2" style={{padding:'2px 8px',fontSize:13}}
        onClick={()=>setOpenId(r.request.id===openId?'':r.request.id)}>{r.request.id}</button>
        <div className="lc" style={{fontSize:12}}>
          <a href={'#/admin/orders/'+r.request.orderId}>{r.request.orderId}</a></div></>},
    {key:'seller',head:'Seller',sort:(a,b)=>a.sellerName.localeCompare(b.sellerName),cell:r=>r.sellerName},
    {key:'reason',head:'Reason',sort:(a,b)=>a.request.reason.localeCompare(b.request.reason),
      cell:r=>ruleFor(r.request.reason)?.label||r.request.reason},
    {key:'time',head:'Inside the limit',cell:r=>{const t=inTime(r);
      return !t.known?<span className="lc">Not delivered yet</span>
        :t.ok?<Chip s="matched"/>:<Chip s="mismatch"/>}},
    {key:'amount',head:'Order total',sort:(a,b)=>(a.order?.totals.buyerPrice||0)-(b.order?.totals.buyerPrice||0),
      cell:r=>r.order?rs(r.order.totals.buyerPrice):'—'},
    {key:'status',head:'Status',sort:(a,b)=>a.request.status.localeCompare(b.request.status),
      cell:r=><Chip s={r.request.status}/>},
    {key:'asked',head:'Asked',sort:(a,b)=>a.request.askedAt.localeCompare(b.request.askedAt),
      cell:r=>at(r.request.askedAt)},
  ];

  const open=(data||[]).find(r=>r.request.id===openId);

  return <AdminPage tab="returns" title="Returns and refunds"
    sub="Compare the buyer's photos with the seller's packing photos, then follow the table."
    actions={<button type="button" className="b2" onClick={reload}>Refresh</button>}>
    {ask.node}

    {busy?<Loading what="Opening the requests"/>
      :err?<ErrBox msg={err} retry={reload}/>
      :<>
        <Table rows={data||[]} cols={cols} search={search} filters={[statusFilter,reasonFilter]}
          empty={<Empty icon="arrow-back-up" title="No return request"
            text="Requests show here as buyers send them."/>}/>

        {open&&<div style={{marginTop:16}}>
          <div className="ad-two">
            <div>
              <div className="ad-box">
                <h3>{open.request.id} &middot; {ruleFor(open.request.reason)?.label}</h3>
                {(()=>{const t=inTime(open);return t.known&&<div className={t.ok?'ad-ai':'ad-flag'}>
                  {!t.ok&&<i className="ti ti-clock-exclamation"></i>}<span>{t.text}</span></div>})()}
                <dl className="ad-kv">
                  <dt>Order</dt><dd><a href={'#/admin/orders/'+open.request.orderId}>{open.request.orderId}</a></dd>
                  <dt>Seller</dt><dd>{open.sellerName}</dd>
                  <dt>What the buyer says</dt><dd>{open.request.note||'Nothing written.'}</dd>
                  <dt>Asked</dt><dd>{at(open.request.askedAt)}</dd>
                  {open.request.decidedAt&&<><dt>Decided</dt>
                    <dd>{at(open.request.decidedAt)} by {open.request.decidedBy}</dd></>}
                  {open.request.adminNote&&<><dt>Reason given</dt><dd>{open.request.adminNote}</dd></>}
                  {open.request.refundAmount!==undefined&&<><dt>Refunded</dt>
                    <dd>{rs(open.request.refundAmount)}</dd></>}
                </dl>
              </div>

              <div className="ad-box">
                <h3>The buyer's photos</h3>
                <Shots items={open.request.buyerPhotos.map((u,i)=>({url:u,caption:`Buyer photo ${i+1}`}))}/>
              </div>

              <div className="ad-box">
                <h3>The seller's packing photos</h3>
                {open.order&&(open.order.packing.beforeClosingUrl||open.order.packing.closedBoxUrl)
                  ? <Shots items={[
                      ...(open.order.packing.beforeClosingUrl?[{url:open.order.packing.beforeClosingUrl,caption:'Before closing'}]:[]),
                      ...(open.order.packing.closedBoxUrl?[{url:open.order.packing.closedBoxUrl,caption:'Closed box'}]:[]),
                    ]}/>
                  : <div className="lc">The seller did not send packing photos for this order.
                      Couriers may refuse a claim when the packing cannot be shown.</div>}
              </div>
            </div>

            <div>
              <div className="ad-box">
                <h3>What the table says</h3>
                {(()=>{const rule=ruleFor(open.request.reason);
                  return rule?<dl className="ad-kv">
                    <dt>Report within</dt><dd>{rule.reportWithinHours>=24
                      ?`${Math.round(rule.reportWithinHours/24)} days`:`${rule.reportWithinHours} hours`}</dd>
                    <dt>Result</dt><dd>{rule.result}</dd>
                    <dt>Cost borne by</dt><dd>{rule.costBorneBy==='seller'?'The seller'
                      :rule.costBorneBy==='courier'?'The transport company':'Depends on the cause'}</dd>
                  </dl>:<div className="lc">No rule for this reason.</div>})()}
                {open.request.reason==='food_spoiled'&&<div className="ad-ai" style={{marginTop:9}}>
                  Food is never taken back. If it is genuine, refund the buyer and let them throw it away.</div>}
                {open.request.reason==='damaged_courier'&&<div className="ad-ai" style={{marginTop:9}}>
                  Accepting refunds the buyer, keeps the seller's money, and raises a claim against
                  the courier. The seller is not at fault.</div>}
              </div>

              {open.request.status==='open'&&<div className="ad-box">
                <h3>Decide</h3>
                <div className="ad-acts">
                  <button type="button" className="b1" onClick={()=>ask.open({
                    title:'Accept this return?',
                    body:<>The buyer is refunded {open.order?rs(open.order.totals.buyerPrice):'the order total'}.{' '}
                      {ruleFor(open.request.reason)?.result}</>,
                    confirm:'Accept and refund',reason:'required',
                    reasonLabel:'Reason the buyer and seller will see',
                    onYes:r=>adminApi.decideReturn(open.request.id,'accept',r).then(()=>after('Return accepted and refunded.')),
                  })}>Accept and refund</button>
                  <button type="button" className="b2" onClick={()=>ask.open({
                    title:'Reject this return?',
                    body:<>The buyer is shown your reason. Nothing is refunded.</>,
                    confirm:'Reject',danger:true,reason:'required',
                    reasonLabel:'Reason the buyer will see',
                    onYes:r=>adminApi.decideReturn(open.request.id,'reject',r).then(()=>after('Return rejected.')),
                  })}>Reject</button>
                </div>
              </div>}

              {open.request.claimId&&<div className="ad-box">
                <h3>Courier claim</h3>
                <div style={{fontSize:14}}>{open.request.claimId}</div>
                <div className="lc" style={{fontSize:13,marginTop:4}}>
                  Raised against the transport company. The seller was still paid.</div>
              </div>}
            </div>
          </div>
        </div>}

        <div className="ad-box" style={{marginTop:16}}>
          <h3>The rules (Section 3.7)</h3>
          <div className="ad-wrap" style={{border:0}}>
            <table className="ad-t">
              <thead><tr><th>Problem</th><th>Report within</th><th>Result</th><th>Who bears the cost</th></tr></thead>
              <tbody>
                {RETURN_RULES.map(r=><tr key={r.reason}>
                  <td>{r.label}</td>
                  <td>{r.reportWithinHours>=24?`${Math.round(r.reportWithinHours/24)} days`:`${r.reportWithinHours} hours`}</td>
                  <td>{r.result}</td>
                  <td>{r.costBorneBy==='seller'?'Seller, including return delivery'
                    :r.costBorneBy==='courier'?'Transport company':'Depends on the cause'}</td></tr>)}
                <tr><td>"I do not like it"</td><td>Not allowed</td><td>No return</td><td>Not applicable</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        {claims&&claims.length>0&&<div className="ad-box">
          <h3>Claims against couriers</h3>
          <div className="ad-wrap" style={{border:0}}>
            <table className="ad-t">
              <thead><tr><th>Claim</th><th>Order</th><th>Amount</th><th>Status</th><th>Raised</th></tr></thead>
              <tbody>{claims.map(c=><tr key={c.id}>
                <td>{c.id}</td>
                <td><a href={'#/admin/orders/'+c.orderId}>{c.orderId}</a></td>
                <td>{rs(c.amount)}</td><td><Chip s={c.status==='open'?'open':'solved'}/></td>
                <td>{at(c.at)}</td></tr>)}</tbody>
            </table>
          </div>
          <div className="lc" style={{fontSize:12,marginTop:8}}>
            Couriers may limit what they pay or refuse a claim when the packing was weak.
            Expensive items should be insured.</div>
        </div>}
      </>}
  </AdminPage>;
}

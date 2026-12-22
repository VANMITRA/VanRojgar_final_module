/* All orders (Section 3.6). Every order carries a Test mark until real payments are switched on. */
import {adminApi} from './api';
import type {Order,OrderStatus} from '../seller/types';
import {AUTO_CANCEL_HOURS,LATE_PACK_DAYS,SILENT_HOURS} from './config';
import {AdminPage,Chip,Col,Empty,ErrBox,Filter,Loading,Private,Shots,Table,at,countdown,go,rs,
  useAsk,useAsync,useToast} from './ui';
import {nowMs} from '../clock';

type Row={order:Order,sellerName:string,buyerName:string};
const search=(r:Row)=>[r.order.id,r.sellerName,r.buyerName,r.order.status,
  r.order.items.map(i=>i.productName).join(' ')].join(' ');

const hoursSince=(iso:string)=>(nowMs()-new Date(iso).getTime())/36e5;
/* The seller has not answered, and for how long. */
export const silent=(o:Order)=>o.status==='placed'?hoursSince(o.placedAt):0;
const latePacking=(o:Order)=>o.status==='accepted'&&!!o.packBy&&new Date(o.packBy).getTime()<nowMs();

const statusFilter:Filter<Row>={key:'status',label:'Status',
  options:[['placed','New'],['accepted','Packing'],['packed','Ready'],['picked_up','Picked up'],
    ['on_the_way','On the way'],['delivered','Delivered'],['completed','Completed'],
    ['cancelled','Cancelled'],['return_asked','Return asked'],['refunded','Refunded']],
  test:(r,v)=>r.order.status===v};
const needsFilter:Filter<Row>={key:'needs',label:'Needs attention',
  options:[['silent',`Seller silent ${SILENT_HOURS} h`],['late',`Not packed in ${LATE_PACK_DAYS} days`]],
  test:(r,v)=>v==='silent'?silent(r.order)>=SILENT_HOURS:latePacking(r.order)};

const cols:Col<Row>[]=[
  {key:'id',head:'Order',sort:(a,b)=>a.order.id.localeCompare(b.order.id),
    cell:r=><><a href={'#/admin/orders/'+r.order.id}>{r.order.id}</a>
      {r.order.isTest&&<> <span className="ad-test">TEST</span></>}
      <div className="lc" style={{fontSize:12}}>{r.order.items.map(i=>i.productName).join(', ')}</div></>},
  {key:'seller',head:'Seller',sort:(a,b)=>a.sellerName.localeCompare(b.sellerName),cell:r=>r.sellerName},
  {key:'buyer',head:'Buyer',cell:r=><>{r.buyerName}<div className="lc" style={{fontSize:12}}>{r.order.buyerArea}</div></>},
  {key:'total',head:'Buyer paid',sort:(a,b)=>a.order.totals.buyerPrice-b.order.totals.buyerPrice,
    cell:r=>rs(r.order.totals.buyerPrice)},
  {key:'status',head:'Status',sort:(a,b)=>a.order.status.localeCompare(b.order.status),
    cell:r=><>
      <Chip s={r.order.status}/>
      {silent(r.order)>=SILENT_HOURS&&<div className="lc" style={{fontSize:12,color:'var(--danger)'}}>
        Silent {Math.floor(silent(r.order))} h</div>}
      {latePacking(r.order)&&<div className="lc" style={{fontSize:12,color:'var(--danger)'}}>Packing is late</div>}</>},
  {key:'placed',head:'Placed',sort:(a,b)=>a.order.placedAt.localeCompare(b.order.placedAt),
    cell:r=>at(r.order.placedAt)},
];

export function AdminOrders(){
  const {data,err,busy,reload}=useAsync(()=>adminApi.orders(),[]);
  return <AdminPage tab="orders" title="All orders"
    sub="Every order from payment to delivery. All of them are test orders until real payments are on."
    actions={<button type="button" className="b2" onClick={reload}>Refresh</button>}>
    {busy?<Loading what="Opening the orders"/>
      :err?<ErrBox msg={err} retry={reload}/>
      :<Table rows={data||[]} cols={cols} search={search} filters={[statusFilter,needsFilter]}
        empty={<Empty icon="receipt" title="No order yet"
          text="Orders show here as soon as a buyer pays."/>}/>}
  </AdminPage>;
}

const STEPS:[OrderStatus,string][]=[
  ['placed','Placed'],['accepted','Seller said yes'],['packed','Packed'],['picked_up','Picked up'],
  ['on_the_way','On the way'],['delivered','Delivered'],['completed','Completed'],
];

export function AdminOrderDetail({id}:{id:string}){
  const {data,err,busy,reload}=useAsync(()=>adminApi.order(id),[id]);
  const ask=useAsk();
  const toast=useToast();

  if(busy)return <AdminPage tab="orders" title="Order"><Loading what="Opening the order"/></AdminPage>;
  if(err||!data)return <AdminPage tab="orders" title="Order"><ErrBox msg={err||'Not found'} retry={reload}/></AdminPage>;

  const o=data.order;
  const after=(m:string)=>{toast(m);reload()};
  const answer=countdown(o.answerDueAt);
  const pack=countdown(o.packBy);
  const pickup=countdown(o.pickupNotBefore);
  const canPickUp=new Date(o.pickupNotBefore).getTime()<=nowMs();
  const sellerSilent=silent(o);
  const stepIndex=STEPS.findIndex(([k])=>k===o.status);

  const packShots=[
    ...(o.packing.beforeClosingUrl?[{url:o.packing.beforeClosingUrl,caption:'Before closing the box'}]:[]),
    ...(o.packing.closedBoxUrl?[{url:o.packing.closedBoxUrl,caption:'The closed box'}]:[]),
  ];

  return <AdminPage tab="orders" title={`Order ${o.id}`}
    sub={o.isTest?'A test order. Real payments are not switched on yet.':undefined}
    actions={<button type="button" className="b2" onClick={()=>history.back()}>Back</button>}>
    {ask.node}

    <div className="ad-two">
      <div>
        {/* Section 3.3: a silent seller needs chasing, and at 24 hours the order is cancelled. */}
        {sellerSilent>=SILENT_HOURS&&<div className="ad-flag"><i className="ti ti-phone-call"></i>
          <span><b>The seller has not answered for {Math.floor(sellerSilent)} hours.</b>{' '}
            {sellerSilent>=AUTO_CANCEL_HOURS
              ? `Past ${AUTO_CANCEL_HOURS} hours: cancel the order and return the full amount.`
              : `At ${AUTO_CANCEL_HOURS} hours the order is cancelled with a full refund (${answer.text}).`}</span></div>}
        {o.status==='accepted'&&pack.late&&<div className="ad-flag"><i className="ti ti-package-off"></i>
          <span><b>The {LATE_PACK_DAYS} packing days are over</b> and the box is still not ready ({pack.text}).</span></div>}

        <div className="ad-box">
          <h3>Timeline</h3>
          <ul className="ad-time">
            {STEPS.map(([k,label],i)=>{
              const done=stepIndex>=0&&i<=stepIndex;
              const stamp=k==='placed'?o.placedAt:k==='accepted'?o.acceptedAt:k==='packed'?o.readyAt
                :k==='delivered'||k==='completed'?o.deliveredAt:undefined;
              return <li key={k} className={done?'':'off'}>
                <i className={`ti ti-${done?'circle-check':'circle'}`}></i>
                <span>{label}{stamp&&<span className="off" style={{display:'block',fontSize:12}}>{at(stamp)}</span>}</span>
              </li>;
            })}
            {['cancelled','return_asked','refunded'].includes(o.status)&&
              <li><i className="ti ti-alert-circle"></i><span><Chip s={o.status}/></span></li>}
          </ul>
        </div>

        <div className="ad-box">
          <h3>What was ordered</h3>
          <table className="ad-t" style={{minWidth:0}}>
            <thead><tr><th>Product</th><th>Option</th><th>Qty</th><th>Buyer pays</th></tr></thead>
            <tbody>{o.items.map((it,i)=><tr key={i}>
              <td>{it.productName}</td><td>{it.variant||'Standard'}</td><td>{it.qty}</td>
              <td>{rs(it.buyerPrice*it.qty)}</td></tr>)}</tbody>
          </table>
        </div>

        <div className="ad-box">
          <h3>Packing photos</h3>
          {packShots.length
            ? <Shots items={packShots}/>
            : <div className="lc">The seller has not sent the two packing photos yet.</div>}
        </div>

        {data.returns.length>0&&<div className="ad-box">
          <h3>Returns on this order</h3>
          <ul className="ad-time">{data.returns.map(r=><li key={r.id}>
            <i className="ti ti-arrow-back-up"></i>
            <span><a href="#/admin/returns">{r.id}</a> &middot; <Chip s={r.status}/>
              <span className="off" style={{display:'block',fontSize:12}}>{r.reason.replace(/_/g,' ')} &middot; {at(r.askedAt)}</span></span>
          </li>)}</ul>
        </div>}
      </div>

      <div>
        <div className="ad-box">
          <h3>Payment</h3>
          <div className="sl-row"><span>Seller's share</span><b>{rs(o.totals.sellerAmount)}</b></div>
          <div className="sl-row"><span>VanRozgar</span><b>{rs(o.totals.commission)}</b></div>
          <div className="sl-row"><span>Delivery</span><b>{rs(o.totals.delivery||0)}</b></div>
          <div className="sl-row"><span>Buyer paid</span><b style={{fontSize:17}}>{rs(o.totals.buyerPrice)}</b></div>
          {o.isTest&&<div className="lc" style={{fontSize:12,marginTop:8}}>
            <span className="ad-test">TEST</span> No real money has moved.</div>}
        </div>

        <div className="ad-box">
          <h3>Seller</h3>
          {data.seller
            ? <><div style={{fontSize:14}}>{data.seller.businessName||data.seller.fullName}</div>
                <div className="lc" style={{fontSize:13}}>{data.seller.district}, {data.seller.state}</div>
                <div style={{marginTop:9,fontSize:13}}>
                  Phone: <Private sellerId={data.seller.id} field="phone" label="the number"/></div>
                <div className="ad-acts">
                  <button type="button" className="b2" onClick={()=>go('#/admin/sellers/'+data.seller!.id)}>
                    Open the seller</button>
                  {o.status==='placed'&&<button type="button" className="b2"
                    onClick={()=>adminApi.remindSeller(o.id).then(()=>after('Reminder sent again.'))}>
                    Send again</button>}
                </div>
                {o.status==='placed'&&<div className="lc" style={{fontSize:12,marginTop:8}}>
                  "Call seller" means opening the number above. Every look is recorded.</div>}</>
            : <div className="lc">That seller is no longer there.</div>}
        </div>

        <div className="ad-box">
          <h3>Buyer</h3>
          <div style={{fontSize:14}}>{data.buyerName}</div>
          <div className="lc" style={{fontSize:13}}>{o.buyerArea}</div>
          <div className="lc" style={{fontSize:12,marginTop:8}}>
            The full delivery address sits with the courier label, not on this page.</div>
        </div>

        {/* Until a courier is connected the admin moves the order along by hand. */}
        <div className="ad-box">
          <h3>Delivery status</h3>
          <div style={{marginBottom:9}}><Chip s={o.status}/></div>
          {!canPickUp&&<div className="lc" style={{fontSize:13,marginBottom:9}}>
            Pickup cannot start yet: {pickup.text} of the 48 hours in which the buyer can still cancel.</div>}
          <label className="f" htmlFor="ad-status">Move it to</label>
          <select id="ad-status" defaultValue="" onChange={e=>{
            const v=e.target.value as OrderStatus;e.target.value='';
            if(!v)return;
            ask.open({
              title:'Change the delivery status?',
              body:<>Order {o.id} becomes "{v.replace(/_/g,' ')}". The buyer is told.</>,
              confirm:'Change it',
              onYes:()=>adminApi.setOrderStatus(o.id,v).then(()=>after('Status changed.')),
            });
          }}>
            <option value="">Choose</option>
            {(['accepted','packed','picked_up','on_the_way','delivered','completed'] as OrderStatus[])
              .map(v=><option key={v} value={v}
                disabled={v==='picked_up'&&!canPickUp}>{v.replace(/_/g,' ')}</option>)}
          </select>
          <div className="lc" style={{fontSize:12,marginTop:8}}>
            By hand until a courier is connected.</div>
          <div className="ad-acts">
            {!['cancelled','refunded','completed'].includes(o.status)&&
              <button type="button" className="b2" onClick={()=>ask.open({
                title:'Cancel this order?',
                body:<>The buyer gets the full amount back. Use this when the seller has not answered
                  within {AUTO_CANCEL_HOURS} hours.</>,
                confirm:'Cancel the order',danger:true,reason:'required',
                reasonLabel:'Reason the buyer and seller will see',
                onYes:r=>adminApi.cancelOrder(o.id,r).then(()=>after('Order cancelled.')),
              })}>Cancel and refund</button>}
          </div>
        </div>
      </div>
    </div>
  </AdminPage>;
}

/* Paying the seller (Section 3.8).
   Razorpay Route holds the seller's share and VanRozgar decides when it is released.
   While orders are marked Test, every release here is simulated: it is recorded, the seller is
   told, and no real money moves. */
import {adminApi} from './api';
import type {PayoutLine} from './types';
import {RETURN_DAYS} from './config';
import {AdminPage,Col,Empty,ErrBox,Filter,Loading,Table,at,rs,useAsk,useAsync,useToast,countdown} from './ui';

const search=(l:PayoutLine)=>[l.orderId,l.sellerName,l.productName,l.state].join(' ');

const STATE:Record<PayoutLine['state'],[string,string]>={
  on_hold:['On hold','sl-w'],ready:['Ready to release','sl-g'],
  released:['Released','sl-g'],stopped:['Stopped','sl-r'],
};
const StateChip=({s}:{s:PayoutLine['state']})=>{
  const [t,c]=STATE[s];return <span className={`sl-chip ${c}`}>{t}</span>;
};

const stateFilter:Filter<PayoutLine>={key:'state',label:'State',
  options:(Object.keys(STATE) as PayoutLine['state'][]).map(k=>[k,STATE[k][0]] as [string,string]),
  test:(l,v)=>l.state===v};

export function AdminPayouts(){
  const {data,err,busy,reload}=useAsync(()=>adminApi.payouts(),[]);
  const ask=useAsk();
  const toast=useToast();
  const after=(m:string)=>{toast(m);reload()};

  const lines=data||[];
  const sum=(f:(l:PayoutLine)=>boolean)=>lines.filter(f).reduce((s,l)=>s+l.sellerAmount,0);

  const cols:Col<PayoutLine>[]=[
    {key:'order',head:'Order',sort:(a,b)=>a.orderId.localeCompare(b.orderId),
      cell:l=><><a href={'#/admin/orders/'+l.orderId}>{l.orderId}</a>
        {l.isTest&&<> <span className="ad-test">TEST</span></>}
        <div className="lc" style={{fontSize:12}}>{l.productName}</div></>},
    {key:'seller',head:'Seller',sort:(a,b)=>a.sellerName.localeCompare(b.sellerName),cell:l=>l.sellerName},
    {key:'seller_amt',head:"Seller's amount",sort:(a,b)=>a.sellerAmount-b.sellerAmount,
      cell:l=><b>{rs(l.sellerAmount)}</b>},
    {key:'comm',head:'VanRozgar',sort:(a,b)=>a.commission-b.commission,cell:l=>rs(l.commission)},
    {key:'del',head:'Delivery',sort:(a,b)=>a.delivery-b.delivery,cell:l=>rs(l.delivery)},
    {key:'total',head:'Buyer paid',sort:(a,b)=>a.buyerPrice-b.buyerPrice,
      cell:l=><>{rs(l.buyerPrice)}<div className="lc" style={{fontSize:12}}>
        {rs(l.sellerAmount)} + {rs(l.commission)} + {rs(l.delivery)}</div></>},
    {key:'state',head:'State',sort:(a,b)=>a.state.localeCompare(b.state),
      cell:l=><><StateChip s={l.state}/>
        {l.blockedBy&&<div className="lc" style={{fontSize:12}}>{l.blockedBy}</div>}
        {l.state==='on_hold'&&l.releaseAt&&!l.blockedBy?.startsWith('Not delivered')&&
          <div className="lc" style={{fontSize:12}}>{countdown(l.releaseAt).text}</div>}
        {l.releasedAt&&<div className="lc" style={{fontSize:12}}>
          {at(l.releasedAt)}{l.releasedBy?` by ${l.releasedBy}`:''}</div>}</>},
    {key:'do',head:'',cell:l=><div className="row" style={{gap:6}}>
      {l.state==='ready'&&<button type="button" className="b1" style={{padding:'4px 10px',fontSize:13}}
        onClick={()=>ask.open({
          title:'Release this payment?',
          body:<>{l.sellerName} is sent {rs(l.sellerAmount)} for order {l.orderId}.
            {l.isTest?' This order is a test order, so the release is simulated and no real money moves.':''}</>,
          confirm:'Release the money',
          onYes:()=>adminApi.releasePayout(l.orderId).then(()=>after('Payment released.')),
        })}>Release</button>}
      {(l.state==='ready'||l.state==='on_hold')&&<button type="button" className="b2"
        style={{padding:'4px 10px',fontSize:13}} onClick={()=>ask.open({
          title:'Stop this payment?',
          body:<>Nothing is sent until someone releases it again.</>,
          confirm:'Stop it',danger:true,reason:'required',reasonLabel:'Why it is being stopped',
          onYes:r=>adminApi.stopPayout(l.orderId,r).then(()=>after('Payment stopped.')),
        })}>Stop</button>}
    </div>},
  ];

  return <AdminPage tab="payouts" title="Payouts"
    sub={`Money is released after delivery and the ${RETURN_DAYS}-day return period, when nothing is open on the order.`}
    actions={<button type="button" className="b2" onClick={reload}>Refresh</button>}>
    {ask.node}
    {busy?<Loading what="Working out what can be released"/>
      :err?<ErrBox msg={err} retry={reload}/>
      :<>
        <div className="ad-nums" style={{marginBottom:14}}>
          <div className="ad-num"><b>On hold</b><span>{rs(sum(l=>l.state==='on_hold'))}</span></div>
          <div className="ad-num"><b>Ready to release</b><span>{rs(sum(l=>l.state==='ready'))}</span></div>
          <div className="ad-num"><b>Released</b><span>{rs(sum(l=>l.state==='released'))}</span></div>
          <div className="ad-num"><b>Stopped</b><span>{rs(sum(l=>l.state==='stopped'))}</span></div>
        </div>
        <Table rows={lines} cols={cols} search={search} filters={[stateFilter]}
          empty={<Empty icon="wallet" title="Nothing to pay yet"
            text="A payment appears here once an order has been delivered."/>}/>
        <div className="lc" style={{fontSize:12,marginTop:10}}>
          The buyer's payment is split into the seller's share and VanRozgar's share. The seller's share
          waits until the return period ends. The payment gateway charge comes out of VanRozgar's share.
        </div>
      </>}
  </AdminPage>;
}

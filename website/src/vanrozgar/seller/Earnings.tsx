import {sellerApi} from './api';
import {COMMISSION_PERCENT,RETURN_DAYS} from './config';
import {Chip,Empty,ErrBox,Loading,SellerPage,rs,useAsync,when} from './ui';

export default function Earnings(){
  return <SellerPage tab="earnings" title="Earnings" sub="What is on its way to you, and what has already been paid.">
    {()=><Body/>}</SellerPage>;
}

function Body(){
  const {data,err,busy,reload}=useAsync(()=>sellerApi.earnings(),[]);
  if(busy)return <Loading what="Adding up your earnings"/>;
  if(err)return <ErrBox msg={err} retry={reload}/>;
  const e=data!;
  return <>
    <div className="sl-grid" style={{marginBottom:12}}>
      <div className="sl-card"><span className="sub">Money waiting</span><div className="sl-big">{rs(e.waiting)}</div>
        <div className="sl-help">Orders not delivered yet, or still inside the {RETURN_DAYS} return days.</div></div>
      <div className="sl-card"><span className="sub">Money paid</span><div className="sl-big">{rs(e.paid)}</div>
        <div className="sl-help">Already sent to your bank account.</div></div>
    </div>
    {!e.lines.length
      ?<Empty icon="wallet" title="Nothing yet" text="Your earnings appear here once an order is on its way."/>
      :<div className="sl-card"><h3>Every order</h3>
        {e.lines.map(l=><div key={l.orderId} style={{padding:'10px 0',borderTop:'1px solid var(--bd)'}}>
          <div className="row" style={{justifyContent:'space-between',flexWrap:'wrap',gap:6}}>
            <div><b>{l.productName}</b><div className="sub">{l.orderId}{l.deliveredAt?' \u00B7 delivered '+when(l.deliveredAt):''}</div></div>
            <Chip s={l.status}/></div>
          <div className="sl-row"><span>The buyer paid</span><b>{rs(l.buyerPrice)}</b></div>
          <div className="sl-row"><span>VanRozgar {COMMISSION_PERCENT}%</span><b>&minus; {rs(l.commission)}</b></div>
          <div className="sl-row"><span>You receive</span><b style={{fontSize:16}}>{rs(l.sellerAmount)}</b></div>
          {l.releaseAt&&l.status!=='paid'&&<div className="sl-help">Released to your bank around {when(l.releaseAt)}.</div>}
        </div>)}
      </div>}
    <div className="sl-card"><h3>How you get paid</h3>
      <ol className="sub" style={{paddingLeft:18,lineHeight:1.9,margin:0}}>
        <li>The buyer pays the full amount online.</li>
        <li>Your share is held safely while the order is delivered.</li>
        <li>After the {RETURN_DAYS} return days are over, it goes to your bank account.</li>
        <li>You receive exactly the amount you asked for.</li>
      </ol></div>
  </>;
}

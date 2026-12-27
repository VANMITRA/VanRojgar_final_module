import {sellerApi} from './api';
import {totalStock} from './mock';
import {Chip,Empty,ErrBox,Loading,SellerPage,go,rs,timeLeft,useAsync} from './ui';

export default function Dashboard(){
  return <SellerPage tab="dashboard" title="My dashboard" sub="Everything that needs you today.">{s=>
    s.status!=='approved'
      ? <Empty icon="clock" title={s.status==='rejected'?'Your registration was not approved':'We are checking your details'}
          text={s.status==='rejected'?s.rejectReason:'You can add products as soon as the team approves you.'}
          action={<button className="b2" onClick={()=>go('#/profile/sell/status')}>See my status</button>}/>
      : <Body/>}</SellerPage>;
}

function Body(){
  const {data,err,busy,reload}=useAsync(async()=>{
    const [products,orders,earnings,returns]=await Promise.all([
      sellerApi.listProducts(),sellerApi.listOrders(),sellerApi.earnings(),sellerApi.listReturns()]);
    return {products,orders,earnings,returns};
  },[]);
  if(busy)return <Loading what="Loading your dashboard"/>;
  if(err)return <ErrBox msg={err} retry={reload}/>;
  const {products,orders,earnings,returns}=data!;
  /* Every order is confirmed when it is placed. New: placed in the last 24 hours. */
  const toPack=orders.filter(o=>o.status==='placed'||o.status==='accepted');
  const isNew=toPack.filter(o=>Date.now()-new Date(o.placedAt).getTime()<24*3600e3);
  const low=products.filter(p=>p.status==='approved'&&totalStock(p)<=2);
  const openReturns=returns.filter(r=>r.status==='open');

  return <>
    <div className="sl-grid" style={{marginBottom:12}}>
      <div className="sl-card"><span className="sub">New orders</span><div className="sl-big">{isNew.length}</div></div>
      <div className="sl-card"><span className="sub">Work to do</span><div className="sl-big">{toPack.length}</div></div>
      <div className="sl-card"><span className="sub">Money waiting</span><div className="sl-big">{rs(earnings.waiting)}</div></div>
      <div className="sl-card"><span className="sub">Money paid</span><div className="sl-big">{rs(earnings.paid)}</div></div>
    </div>

    <div className="sl-card"><h3>New orders</h3>
      {!isNew.length?<p className="sub">No new orders right now.</p>
      :isNew.map(o=><div key={o.id} className="sl-it"><div className="m">
        <b>{o.items[0]?.productName}</b><span>{o.id} &middot; {rs(o.totals.sellerAmount)} for you</span>
        <div style={{marginTop:4}}><span className="sl-timer"><i className="ti ti-clock"></i> Pack it: {timeLeft(o.packBy||o.answerDueAt)}</span></div></div>
        <div className="sl-acts"><button className="b1" onClick={()=>go('#/profile/sell/orders/'+o.id)}>Open</button></div></div>)}
    </div>

    <div className="sl-card"><h3>Work to do</h3>
      {!toPack.length?<p className="sub">Nothing to pack.</p>
      :toPack.map(o=><div key={o.id} className="sl-it"><div className="m">
        <b>{o.items[0]?.productName}</b><span>{o.id}</span>
        <div style={{marginTop:4}}><span className="sl-timer"><i className="ti ti-package"></i> Pack it: {timeLeft(o.packBy)}</span></div></div>
        <div className="sl-acts"><button className="b2" onClick={()=>go('#/profile/sell/orders/'+o.id)}>Open</button></div></div>)}
    </div>

    <div className="sl-card"><h3>Running low on stock</h3>
      {!low.length?<p className="sub">Your stock is fine.</p>
      :low.map(p=><div key={p.id} className="sl-it">
        {p.photos[0]&&<img src={p.photos[0].url} alt=""/>}
        <div className="m"><b>{p.name}</b><span>{totalStock(p)} left</span></div>
        <div className="sl-acts"><button className="b2" onClick={()=>go('#/profile/sell/products')}>Edit stock</button></div></div>)}
    </div>

    {openReturns.length>0&&<div className="sl-card"><h3>Returns</h3>
      {openReturns.map(r=><div key={r.id} className="sl-it"><div className="m">
        <b>{r.orderId}</b><span>The team is deciding this one.</span></div><Chip s={r.status}/></div>)}
    </div>}
  </>;
}

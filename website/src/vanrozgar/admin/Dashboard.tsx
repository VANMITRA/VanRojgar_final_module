/* The admin home. Laid out like a booking board: a search panel on top, the lists that need
   the team as a column of ticket rows, and a dark panel with the order numbers beside them.
   Every number comes from the records. Nothing here is estimated. */
import {useState} from 'react';
import {adminApi} from './api';
import {AdminPage,ErrBox,Loading,at,rs,useAsync} from './ui';

const ICON:Record<string,string>={tickets_overdue:'alarm',orders_late:'package-off',returns_open:'arrow-back-up',
  sellers_waiting:'user-check',products_waiting:'box',sellers_complaints:'alert-triangle',tickets_open:'help',payouts_ready:'wallet'};
const PERIODS:[string,string,number][]=[['today','Today',1],['week','7 days',7],['month','30 days',30]];
const KINDS:[string,string][]=[['all','Everything'],['orders','Orders'],['sellers','Sellers'],['products','Products']];
const STAGES:[string,string,string[]][]=[['pack','To pack',['placed','accepted']],['road','On the way',['packed','picked_up','on_the_way']],
  ['done','Delivered',['delivered','completed']]];
const go=(h:string)=>{location.hash=h};

export default function AdminDashboard(){
  const {data,err,busy,reload}=useAsync(async()=>{
    const [dash,orders,sellers,products,notices]=await Promise.all([adminApi.dashboard(),adminApi.orders(),
      adminApi.sellers(),adminApi.products(),adminApi.notices()]);
    return {dash,orders,sellers,products,notices};
  },[]);
  const [q,setQ]=useState(''),[kind,setKind]=useState('all'),[period,setPeriod]=useState('week'),[stage,setStage]=useState('pack');
  const [searched,setSearched]=useState('');

  return <AdminPage tab="" title="Dashboard" sub="Everything that needs the team, in one place.">
    {busy?<Loading what="Counting"/>:err?<ErrBox msg={err} retry={reload}/>:!data?null:(()=>{
      const {dash,orders,sellers,products,notices}=data;
      const todo=dash.alerts.filter(a=>a.count>0);
      const days=PERIODS.find(p=>p[0]===period)![2];
      const since=Date.now()-days*24*3600e3;
      const inPeriod=orders.filter(o=>new Date(o.order.placedAt).getTime()>=since&&o.order.status!=='cancelled');
      const sales=inPeriod.reduce((s,o)=>s+o.order.totals.buyerPrice,0);
      const st=STAGES.find(x=>x[0]===stage)!;
      const inStage=orders.filter(o=>st[2].includes(o.order.status));
      const term=searched.trim().toLowerCase();
      const found=!term?[]:[
        ...(kind==='all'||kind==='orders'?orders.filter(o=>[o.order.id,o.sellerName,o.buyerName,...o.order.items.map(i=>i.productName)].join(' ').toLowerCase().includes(term))
          .map(o=>({key:o.order.id,icon:'receipt',title:o.order.items.map(i=>i.productName).join(', '),meta:`${o.order.id} · ${o.buyerName} · ${rs(o.order.totals.buyerPrice)}`,link:'#/admin/orders/'+o.order.id})):[]),
        ...(kind==='all'||kind==='sellers'?sellers.filter(r=>[r.seller.fullName,r.seller.businessName,r.seller.district,r.seller.state].join(' ').toLowerCase().includes(term))
          .map(r=>({key:r.seller.id,icon:'user',title:r.seller.businessName||r.seller.fullName,meta:`${[r.seller.district,r.seller.state].filter(Boolean).join(', ')} · ${r.seller.status}`,link:'#/admin/sellers/'+r.seller.id})):[]),
        ...(kind==='all'||kind==='products'?products.filter(p=>[p.product.name,p.sellerName,p.product.category].join(' ').toLowerCase().includes(term))
          .map(p=>({key:p.product.id,icon:'box',title:p.product.name,meta:`${p.sellerName} · ${p.product.status}`,link:'#/admin/products/'+p.product.id})):[]),
      ];

      return <div className="adx-grid">
        {/* the search panel */}
        <form className="adx-card adx-search" onSubmit={e=>{e.preventDefault();setSearched(q)}}>
          <label className="adx-field adx-grow"><i className="ti ti-search" aria-hidden="true"></i>
            <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Order number, seller, buyer or product" aria-label="Search"/></label>
          <label className="adx-field"><i className="ti ti-filter" aria-hidden="true"></i>
            <select value={kind} onChange={e=>setKind(e.target.value)} aria-label="Search in">
              {KINDS.map(([k,t])=><option key={k} value={k}>{t}</option>)}</select></label>
          <div className="adx-seg" role="group" aria-label="Period">{PERIODS.map(([k,t])=>
            <button key={k} type="button" className={period===k?'on':''} onClick={()=>setPeriod(k)}>{t}</button>)}</div>
          <button type="button" className="adx-field adx-btn-light" onClick={reload}><i className="ti ti-refresh" aria-hidden="true"></i> Refresh</button>
          <button type="submit" className="adx-gold">Search</button>
        </form>

        <div className="adx-cols">
          <section>
            {term?<>
              <div className="adx-title"><h3>Results ({found.length})</h3>
                <button type="button" className="adx-pill" onClick={()=>{setQ('');setSearched('')}}>Clear search</button></div>
              <div className="adx-card adx-tickets">{!found.length?<div className="adx-empty">Nothing matches “{searched}”.</div>
                :found.slice(0,20).map(r=><div key={r.key} className="adx-row">
                  <span className="adx-ic"><i className={`ti ti-${r.icon}`} aria-hidden="true"></i></span>
                  <div className="adx-mid"><b>{r.title}</b><span>{r.meta}</span></div>
                  <button type="button" className="adx-gold sm" onClick={()=>go(r.link)}>Open</button></div>)}</div>
            </>:<>
              <div className="adx-title"><h3>Needs your attention ({todo.reduce((s,a)=>s+a.count,0)})</h3>
                <span className="adx-time">Counted at {at(dash.generatedAt)}</span></div>
              <div className="adx-card adx-tickets">{!todo.length?<div className="adx-empty"><i className="ti ti-circle-check"></i> Every list is clear right now.</div>
                :todo.map(a=><div key={a.kind} className={`adx-row${a.urgency<=3?' hot':''}`}>
                  <span className="adx-ic"><i className={`ti ti-${ICON[a.kind]||'bell'}`} aria-hidden="true"></i></span>
                  <div className="adx-mid"><b>{a.title}</b>{a.detail&&<span>{a.detail}</span>}</div>
                  <div className="adx-count">{a.count}</div>
                  <button type="button" className="adx-gold sm" onClick={()=>go(a.link)}>Review</button></div>)}</div>
            </>}

            <div className="adx-title" style={{marginTop:22}}><h3>Latest for the team</h3></div>
            <div className="adx-card adx-feed">{!notices?.length?<div className="adx-empty">New sellers, orders and returns show here as they come in.</div>
              :notices.slice(0,8).map(n=><a key={n.id} href={n.link||'#/admin'}>
                <i className="ti ti-point-filled" aria-hidden="true"></i><span>{n.text}</span><small>{at(n.at)}</small></a>)}</div>
          </section>

          {/* the dark panel: orders at a glance */}
          <aside className="adx-panel">
            <div className="adx-route"><div><small>Orders</small><b>{inPeriod.length}</b></div>
              <span>{PERIODS.find(p=>p[0]===period)![1]}</span>
              <div style={{textAlign:'right'}}><small>Sales</small><b>{rs(sales)}</b></div></div>
            <div className="adx-map" aria-hidden="true">
              <svg viewBox="0 0 200 90"><path d="M30 70 Q100 -10 170 55" fill="none" stroke="var(--gold)" strokeWidth="2" strokeDasharray="4 4"/>
                <circle cx="30" cy="70" r="5" fill="var(--gold)"/><circle cx="170" cy="55" r="5" fill="var(--gold)"/></svg>
              <span className="a">Seller</span><span className="b">Buyer</span>
            </div>
            <div className="adx-panel-low">
              <div className="adx-seg dark" role="group" aria-label="Order stage">{STAGES.map(([k,t])=>
                <button key={k} type="button" className={stage===k?'on':''} onClick={()=>setStage(k)}>{t}</button>)}</div>
              <div className="adx-stat"><b>{inStage.length}</b><span>{inStage.length===1?'order':'orders'} {st[1].toLowerCase()}</span></div>
              <div className="adx-mini">{inStage.slice(0,4).map(o=><a key={o.order.id} href={'#/admin/orders/'+o.order.id}>
                <span>{o.order.id}</span><b>{rs(o.order.totals.buyerPrice)}</b></a>)}
                {!inStage.length&&<span className="adx-muted">No orders at this stage.</span>}</div>
              <div className="adx-kv"><span>Sellers</span><b>{sellers.filter(r=>r.seller.status==='approved').length} approved</b></div>
              <div className="adx-kv"><span>Products live</span><b>{products.filter(p=>p.product.status==='approved').length}</b></div>
            </div>
          </aside>
        </div>
      </div>;
    })()}
  </AdminPage>;
}

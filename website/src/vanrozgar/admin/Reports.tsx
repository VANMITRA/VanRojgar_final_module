/* Reports. Every number on this page is counted from the stored records.
   Nothing is estimated, projected or filled in. Where there is no record, the number is zero. */
import {adminApi} from './api';
import {AdminPage,Empty,ErrBox,Loading,at,rs,useAsync} from './ui';

const Row=({label,value,of}:{label:string,value:number,of?:number})=>
  <div className="sl-row" style={{display:'block'}}>
    <div className="row" style={{justifyContent:'space-between'}}><span>{label}</span><b>{value}</b></div>
    {of!==undefined&&of>0&&<div className="ad-bar"><i style={{width:`${Math.round(value/of*100)}%`}}/></div>}
  </div>;

export function AdminReports(){
  const {data,err,busy,reload}=useAsync(()=>adminApi.report(),[]);
  return <AdminPage tab="reports" title="Reports"
    sub="Simple numbers on sellers, products, orders and earnings."
    actions={<button type="button" className="b2" onClick={reload}>Refresh</button>}>
    {busy?<Loading what="Counting"/>
      :err?<ErrBox msg={err} retry={reload}/>
      :!data?null
      :<>
        <div className="ad-nums">
          <div className="ad-num"><b>Sellers</b><span>{data.sellers.total}</span></div>
          <div className="ad-num"><b>Products</b><span>{data.products.total}</span></div>
          <div className="ad-num"><b>Orders</b><span>{data.orders.total}</span></div>
          <div className="ad-num"><b>Buyers paid</b><span>{rs(data.money.buyerPaid)}</span></div>
          <div className="ad-num"><b>VanRozgar's share</b><span>{rs(data.money.commission)}</span></div>
          <div className="ad-num"><b>Released to sellers</b><span>{rs(data.money.released)}</span></div>
        </div>

        <div className="ad-two" style={{marginTop:16}}>
          <div>
            <div className="ad-box">
              <h3>Sellers</h3>
              <Row label="Waiting for approval" value={data.sellers.waiting} of={data.sellers.total}/>
              <Row label="Approved" value={data.sellers.approved} of={data.sellers.total}/>
              <Row label="Rejected" value={data.sellers.rejected} of={data.sellers.total}/>
              <Row label="Blocked" value={data.sellers.blocked} of={data.sellers.total}/>
            </div>

            <div className="ad-box">
              <h3>Products</h3>
              <Row label="Waiting for approval" value={data.products.waiting} of={data.products.total}/>
              <Row label="Approved" value={data.products.approved} of={data.products.total}/>
              <Row label="Rejected" value={data.products.rejected} of={data.products.total}/>
              <Row label="Sold out" value={data.products.soldOut} of={data.products.total}/>
            </div>

            <div className="ad-box">
              <h3>Orders</h3>
              {Object.keys(data.orders.byStatus).length===0
                ? <div className="lc">No order yet.</div>
                : Object.entries(data.orders.byStatus)
                    .sort((a,b)=>b[1]-a[1])
                    .map(([k,v])=><Row key={k} label={k.replace(/_/g,' ')} value={v} of={data.orders.total}/>)}
            </div>

            <div className="ad-box">
              <h3>Categories by orders</h3>
              {!data.topCategories.length
                ? <div className="lc">No product in any category yet.</div>
                : <div className="ad-wrap" style={{border:0}}>
                    <table className="ad-t" style={{minWidth:0}}>
                      <thead><tr><th>Category</th><th>Products</th><th>Ordered</th></tr></thead>
                      <tbody>{data.topCategories.map(c=><tr key={c.name}>
                        <td>{c.name||'(not chosen)'}</td><td>{c.products}</td><td>{c.orders}</td></tr>)}</tbody>
                    </table>
                  </div>}
            </div>
          </div>

          <div>
            <div className="ad-box">
              <h3>Money</h3>
              <div className="sl-row"><span>Buyers paid</span><b>{rs(data.money.buyerPaid)}</b></div>
              <div className="sl-row"><span>Sellers' share</span><b>{rs(data.money.sellerShare)}</b></div>
              <div className="sl-row"><span>VanRozgar's share</span><b>{rs(data.money.commission)}</b></div>
              <div className="sl-row"><span>Released</span><b>{rs(data.money.released)}</b></div>
              <div className="sl-row"><span>Still on hold</span><b>{rs(data.money.onHold)}</b></div>
              <div className="lc" style={{fontSize:12,marginTop:8}}>
                Cancelled orders are left out. The payment gateway charge is not shown, because it is
                not recorded anywhere yet.</div>
            </div>

            <div className="ad-box">
              <h3>Returns</h3>
              {!data.returns.total
                ? <div className="lc">No return request yet.</div>
                : Object.entries(data.returns.byStatus)
                    .map(([k,v])=><Row key={k} label={k.replace(/_/g,' ')} value={v} of={data.returns.total}/>)}
            </div>

            <div className="ad-box">
              <h3>Support</h3>
              <Row label="Open" value={data.tickets.open} of={data.tickets.total}/>
              <Row label="In progress" value={data.tickets.inProgress} of={data.tickets.total}/>
              <Row label="Solved" value={data.tickets.solved} of={data.tickets.total}/>
              <div className="sl-row"><span>Past the 24-hour answer</span>
                <b style={data.tickets.overdue?{color:'var(--danger)'}:undefined}>{data.tickets.overdue}</b></div>
            </div>
          </div>
        </div>

        {data.orders.total===0&&data.sellers.total===0&&
          <div style={{marginTop:14}}>
            <Empty icon="chart-bar" title="Nothing to count yet"
              text="Numbers appear here as sellers register and buyers order."/>
          </div>}

        <div className="lc" style={{fontSize:12,marginTop:12}}>
          Counted at {at(data.generatedAt)} from the records themselves. No figure here is estimated.
        </div>
      </>}
  </AdminPage>;
}

/* The activity log (Section 3.10): who approved, rejected, blocked, refunded, released money,
   changed a setting or opened a seller's private details. The log is only ever added to. */
import {adminApi} from './api';
import type {Activity} from './types';
import {AdminPage,Col,Empty,ErrBox,Filter,Loading,Table,at,useAsync} from './ui';

const WORDS:Record<string,string>={
  seller_approved:'approved a seller',seller_rejected:'rejected a seller',
  seller_warned:'warned a seller',seller_blocked:'blocked a seller',seller_unblocked:'unblocked a seller',
  seller_phone_changed:"changed a seller's mobile number",
  product_approved:'approved a product',product_rejected:'rejected a product',
  order_status:'changed an order',order_cancelled:'cancelled an order',
  return_accepted:'accepted a return',return_rejected:'rejected a return',refund_sent:'sent a refund',
  payout_released:'released money to a seller',payout_stopped:'stopped a payment',
  ticket_replied:'answered a ticket',ticket_status:'changed a ticket',
  community_published:'published a community page',community_merged:'joined two communities',
  review_hidden:'hid a review',product_reported_cleared:'decided on a reported product',
  settings_changed:'changed a setting',admin_added:'added a team login',admin_disabled:'changed a team login',
  private_viewed:'opened private details',
};

const ICON:Record<string,string>={
  seller_approved:'user-check',seller_rejected:'user-x',seller_warned:'alert-triangle',
  seller_blocked:'ban',seller_unblocked:'lock-open',seller_phone_changed:'phone',
  product_approved:'box',product_rejected:'box-off',order_status:'receipt',order_cancelled:'receipt-off',
  return_accepted:'arrow-back-up',return_rejected:'arrow-back-up',refund_sent:'cash',
  payout_released:'wallet',payout_stopped:'hand-stop',ticket_replied:'message',ticket_status:'help',
  community_published:'building-community',community_merged:'arrow-merge',
  review_hidden:'star-off',product_reported_cleared:'flag',settings_changed:'settings',
  admin_added:'user-plus',admin_disabled:'user-minus',private_viewed:'eye',
};

const search=(a:Activity)=>[a.adminName,WORDS[a.kind]||a.kind,a.subject,a.subjectId,a.note||''].join(' ');

const linkFor=(a:Activity)=>
  a.subject==='Seller'?'#/admin/sellers/'+a.subjectId
  :a.subject==='Product'?'#/admin/products/'+a.subjectId
  :a.subject==='Order'?'#/admin/orders/'+a.subjectId
  :a.subject==='Return'?'#/admin/returns'
  :a.subject==='Ticket'?'#/admin/tickets'
  :a.subject==='Community'?'#/admin/communities'
  :a.subject==='Review'?'#/admin/reviews'
  :'';

const cols:Col<Activity>[]=[
  {key:'who',head:'Who',sort:(a,b)=>a.adminName.localeCompare(b.adminName),cell:a=>a.adminName},
  {key:'what',head:'What',sort:(a,b)=>a.kind.localeCompare(b.kind),
    cell:a=><span className="row" style={{gap:7,alignItems:'flex-start'}}>
      <i className={`ti ti-${ICON[a.kind]||'point'}`} style={{color:'var(--mut)',marginTop:2}}></i>
      <span>{WORDS[a.kind]||a.kind}
        {a.note&&<span className="lc" style={{display:'block',fontSize:12}}>{a.note}</span>}</span></span>},
  {key:'on',head:'On',cell:a=>{const l=linkFor(a);
    return <>{a.subject} {l?<a href={l}>{a.subjectId}</a>:a.subjectId}</>}},
  {key:'when',head:'When',sort:(a,b)=>a.at.localeCompare(b.at),cell:a=>at(a.at)},
];

export function AdminActivity(){
  const {data,err,busy,reload}=useAsync(()=>adminApi.activity(),[]);
  const {data:views}=useAsync(()=>adminApi.privateViews(),[]);

  const people=[...new Set((data||[]).map(a=>a.adminName))];
  const whoFilter:Filter<Activity>={key:'who',label:'Who',
    options:people.map(p=>[p,p] as [string,string]),test:(a,v)=>a.adminName===v};
  const kindFilter:Filter<Activity>={key:'kind',label:'What',
    options:[...new Set((data||[]).map(a=>a.kind))].map(k=>[k,WORDS[k]||k] as [string,string]),
    test:(a,v)=>a.kind===v};

  return <AdminPage tab="activity" title="Activity log"
    sub="Who did what, and when. Entries are only ever added, never changed or removed."
    actions={<button type="button" className="b2" onClick={reload}>Refresh</button>}>
    {busy?<Loading what="Opening the log"/>
      :err?<ErrBox msg={err} retry={reload}/>
      :<>
        <Table rows={data||[]} cols={cols} search={search} filters={[whoFilter,kindFilter]} pageSize={25}
          empty={<Empty icon="history" title="Nothing yet"
            text="Every approval, rejection, block, refund, release and setting change is written here."/>}/>

        <div className="ad-box" style={{marginTop:16}}>
          <h3>Private details opened ({views?.length||0})</h3>
          <p className="lc" style={{fontSize:13,margin:'0 0 8px'}}>
            Section 3.10: the system records which team member opened a seller's phone, address,
            bank or PAN.</p>
          {!views?.length
            ? <div className="lc">Nobody has opened any yet.</div>
            : <div className="ad-wrap" style={{border:0}}>
                <table className="ad-t" style={{minWidth:0}}>
                  <thead><tr><th>Who</th><th>What</th><th>Seller</th><th>When</th></tr></thead>
                  <tbody>{views.slice(0,30).map(v=><tr key={v.id}>
                    <td>{v.adminName}</td><td>{v.field}</td>
                    <td><a href={'#/admin/sellers/'+v.sellerId}>{v.sellerId}</a></td>
                    <td>{at(v.at)}</td></tr>)}</tbody>
                </table>
              </div>}
        </div>
      </>}
  </AdminPage>;
}

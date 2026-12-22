/* Reviews and reported products. A hidden review is kept but leaves the product page
   and stops counting towards the rating. */
import {adminApi} from './api';
import type {Review} from '../buyer/types';
import {AdminPage,Chip,Col,Empty,ErrBox,Filter,Loading,Shots,Table,at,useAsk,useAsync,useToast} from './ui';

type Row={review:Review,productName:string};
const search=(r:Row)=>[r.productName,r.review.buyerName,r.review.text,r.review.orderId].join(' ');

const shownFilter:Filter<Row>={key:'shown',label:'Shown',
  options:[['yes','On the product'],['no','Hidden'],['reported','Reported']],
  test:(r,v)=>v==='reported'?!!r.review.reported:v==='no'?!!r.review.hidden:!r.review.hidden};
const starFilter:Filter<Row>={key:'stars',label:'Stars',
  options:[['5','5'],['4','4'],['3','3'],['2','2'],['1','1']],
  test:(r,v)=>r.review.rating===Number(v)};

export function AdminReviews(){
  const {data,err,busy,reload}=useAsync(()=>adminApi.reviews(),[]);
  const {data:reports,reload:reloadReports}=useAsync(()=>adminApi.productReports(),[]);
  const ask=useAsk();
  const toast=useToast();
  const after=(m:string)=>{toast(m);reload();reloadReports()};

  const cols:Col<Row>[]=[
    {key:'product',head:'Product',sort:(a,b)=>a.productName.localeCompare(b.productName),
      cell:r=><>{r.productName}
        <div className="lc" style={{fontSize:12}}>
          <a href={'#/admin/orders/'+r.review.orderId}>{r.review.orderId}</a></div></>},
    {key:'stars',head:'Stars',sort:(a,b)=>a.review.rating-b.review.rating,
      cell:r=><span style={{color:'var(--or)'}}>{'\u2605'.repeat(r.review.rating)}
        <span className="lc">{'\u2606'.repeat(5-r.review.rating)}</span></span>},
    {key:'text',head:'What they wrote',cell:r=><>
      {r.review.text||<span className="lc">No words, only stars.</span>}
      {r.review.photos.length>0&&<div style={{marginTop:6,maxWidth:260}}>
        <Shots items={r.review.photos.map((u,i)=>({url:u,caption:`Photo ${i+1}`}))}/></div>}</>},
    {key:'by',head:'By',sort:(a,b)=>a.review.buyerName.localeCompare(b.review.buyerName),
      cell:r=><>{r.review.buyerName}<div className="lc" style={{fontSize:12}}>{at(r.review.createdAt)}</div></>},
    {key:'state',head:'State',cell:r=><>
      {r.review.hidden?<span className="sl-chip sl-r">Hidden</span>:<span className="sl-chip sl-g">Shown</span>}
      {r.review.reported&&<div className="lc" style={{fontSize:12}}>Reported: {r.review.reportReason||'no reason given'}</div>}
      {r.review.hiddenReason&&<div className="lc" style={{fontSize:12}}>{r.review.hiddenReason}</div>}</>},
    {key:'do',head:'',cell:r=>r.review.hidden
      ? <button type="button" className="b2" style={{padding:'4px 10px',fontSize:13}}
          onClick={()=>adminApi.showReview(r.review.id).then(()=>after('Review shown again.'))}>Show</button>
      : <button type="button" className="b2" style={{padding:'4px 10px',fontSize:13}}
          onClick={()=>ask.open({
            title:'Hide this review?',
            body:<>It leaves the product page and stops counting towards the rating. It is kept, not deleted.</>,
            confirm:'Hide it',danger:true,reason:'required',reasonLabel:'Why it is being hidden',
            onYes:x=>adminApi.hideReview(r.review.id,x).then(()=>after('Review hidden.')),
          })}>Hide</button>},
  ];

  const open=(reports||[]).filter(r=>r.status==='open');

  return <AdminPage tab="reviews" title="Reviews and reported products"
    sub="Check reviews, and decide on complaints about a product itself."
    actions={<button type="button" className="b2" onClick={reload}>Refresh</button>}>
    {ask.node}

    {open.length>0&&<div className="ad-box">
      <h3>Reported products ({open.length})</h3>
      <div className="ad-wrap" style={{border:0}}>
        <table className="ad-t" style={{minWidth:0}}>
          <thead><tr><th>Product</th><th>Reason</th><th>Reported</th><th></th></tr></thead>
          <tbody>{open.map(r=><tr key={r.id}>
            <td><a href={'#/admin/products/'+r.productSlug}>{r.productSlug}</a></td>
            <td>{r.reason}{r.note&&<div className="lc" style={{fontSize:12}}>{r.note}</div>}</td>
            <td>{at(r.createdAt)}</td>
            <td><div className="row" style={{gap:6}}>
              <button type="button" className="b2" style={{padding:'4px 10px',fontSize:13}}
                onClick={()=>ask.open({
                  title:'Clear this report?',
                  body:<>The product stays in the shop.</>,
                  confirm:'Clear it',reason:'required',reasonLabel:'Why it is being cleared',
                  onYes:x=>adminApi.decideProductReport(r.id,'cleared',x).then(()=>after('Report cleared.')),
                })}>Clear</button>
              <button type="button" className="b2" style={{padding:'4px 10px',fontSize:13}}
                onClick={()=>ask.open({
                  title:'Take this product down?',
                  body:<>It is rejected and leaves the shop. The seller is shown your reason.</>,
                  confirm:'Take it down',danger:true,reason:'required',reasonLabel:'Reason the seller will see',
                  onYes:x=>adminApi.decideProductReport(r.id,'removed',x).then(()=>after('Product taken down.')),
                })}>Take it down</button>
            </div></td></tr>)}</tbody>
        </table>
      </div>
    </div>}

    {busy?<Loading what="Opening the reviews"/>
      :err?<ErrBox msg={err} retry={reload}/>
      :<Table rows={data||[]} cols={cols} search={search} filters={[shownFilter,starFilter]}
        empty={<Empty icon="star" title="No review yet"
          text="Reviews show here once buyers start writing them."/>}/>}

    <div className="lc" style={{fontSize:12,marginTop:10}}>
      Only someone who has received the product can write a review, and a photo is needed with it.
    </div>
  </AdminPage>;
}

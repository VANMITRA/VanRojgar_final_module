/* Product approvals (Section 3.5). Every product needs approval in this early phase:
   there is no "only the first 3 products" rule. */
import {useState} from 'react';
import {adminApi} from './api';
import type {Product} from '../seller/types';
import {PRODUCT_CHECKS,PRODUCT_RULES} from './config';
import {variantLabel,totalStock} from '../seller/mock';
import {AdminPage,Chip,Col,Empty,ErrBox,Filter,Loading,Shots,Table,at,go,rs,useAsk,useAsync,useToast,when} from './ui';

type Row={product:Product,sellerName:string};
const search=(r:Row)=>[r.product.name,r.product.id,r.product.category,r.sellerName,r.product.status].join(' ');

const statusFilter:Filter<Row>={key:'status',label:'Status',
  options:[['waiting','Waiting'],['approved','Approved'],['rejected','Rejected'],
    ['draft','Draft'],['sold_out','Sold out']],
  test:(r,v)=>r.product.status===v};
const changedFilter:Filter<Row>={key:'changed',label:'Changed',
  options:[['yes','Changed after approval']],test:r=>!!r.product.previous};

const cols:Col<Row>[]=[
  {key:'name',head:'Product',sort:(a,b)=>a.product.name.localeCompare(b.product.name),
    cell:r=><><a href={'#/admin/products/'+r.product.id}>{r.product.name||'(no name yet)'}</a>
      <div className="lc" style={{fontSize:12}}>{r.product.id}
        {r.product.previous&&' · changed after approval'}</div></>},
  {key:'seller',head:'Seller',sort:(a,b)=>a.sellerName.localeCompare(b.sellerName),cell:r=>r.sellerName},
  {key:'cat',head:'Category',sort:(a,b)=>a.product.category.localeCompare(b.product.category),cell:r=>r.product.category},
  {key:'price',head:'Buyer pays',sort:(a,b)=>a.product.buyerPrice-b.product.buyerPrice,
    cell:r=><>{rs(r.product.buyerPrice)}<div className="lc" style={{fontSize:12}}>seller {rs(r.product.sellerAmount)}</div></>},
  {key:'stock',head:'Stock',sort:(a,b)=>totalStock(a.product)-totalStock(b.product),cell:r=>totalStock(r.product)},
  {key:'status',head:'Status',sort:(a,b)=>a.product.status.localeCompare(b.product.status),
    cell:r=><Chip s={r.product.status}/>},
  {key:'when',head:'Sent',sort:(a,b)=>a.product.updatedAt.localeCompare(b.product.updatedAt),
    cell:r=>when(r.product.updatedAt)},
];

export function ProductApprovals(){
  const {data,err,busy,reload}=useAsync(()=>adminApi.products(),[]);
  const [all,setAll]=useState(false);
  const rows=(data||[]).filter(r=>all?true:r.product.status==='waiting');
  return <AdminPage tab="products" title="Product approvals"
    sub="Every product is checked before it reaches the shop."
    actions={<>
      <button type="button" className="b2" onClick={()=>setAll(a=>!a)}>
        {all?'Only the waiting ones':'Show every product'}</button>
      <button type="button" className="b2" onClick={reload}>Refresh</button></>}>
    {busy?<Loading what="Opening the list"/>
      :err?<ErrBox msg={err} retry={reload}/>
      :<Table rows={rows} cols={cols} search={search}
        filters={all?[statusFilter,changedFilter]:[changedFilter]}
        empty={<Empty icon="check" title={all?'No product yet':'No product is waiting'}
          text={all?'Products show here as sellers send them.':'Everything sent in has been decided.'}
          action={!all?<button className="b2" onClick={()=>setAll(true)}>Show every product</button>:undefined}/>}/>}
  </AdminPage>;
}

export function ProductDetail({id}:{id:string}){
  const {data,err,busy,reload}=useAsync(()=>adminApi.product(id),[id]);
  const ask=useAsk();
  const toast=useToast();
  const [ticks,setTicks]=useState<Record<string,boolean>>({});

  if(busy)return <AdminPage tab="products" title="Product"><Loading what="Opening the product"/></AdminPage>;
  if(err||!data)return <AdminPage tab="products" title="Product"><ErrBox msg={err||'Not found'} retry={reload}/></AdminPage>;

  const p=data.product,prev=p.previous;
  const live=p.photos.filter(x=>x.kind==='live');
  const uploads=p.photos.filter(x=>x.kind!=='live');
  const warnings=p.photos.filter(x=>x.aiWarning);
  const after=(m:string)=>{toast(m);reload()};
  /* The checklist guides the admin. It never decides: the admin still presses the button. */
  const done=PRODUCT_CHECKS.filter(([k])=>ticks[k]).length;

  const shots=[
    ...uploads.flatMap(ph=>[
      {url:ph.url,caption:'Photo (original)'},
      ...(ph.cleanedUrl?[{url:ph.cleanedUrl,caption:'The same photo, AI-cleaned'}]:[]),
    ]),
    ...live.map(ph=>({url:ph.url,caption:'Live photo, taken on the camera'})),
  ];

  return <AdminPage tab="products" title={p.name||'(no name yet)'}
    sub={`${p.id} · ${data.seller?(data.seller.businessName||data.seller.fullName):'Unknown seller'}`}
    actions={<button type="button" className="b2" onClick={()=>history.back()}>Back</button>}>
    {ask.node}

    <div className="ad-two">
      <div>
        {prev&&<div className="ad-flag"><i className="ti ti-edit"></i>
          <span><b>This was approved before and then changed.</b> The old and new values are below.
            A stock change on its own never comes back here.</span></div>}

        {warnings.length>0&&<div className="ad-ai">
          <b>AI note on {warnings.length} photo{warnings.length>1?'s':''}:</b>{' '}
          {warnings.map(w=>w.aiWarning).join(' ')}
          <div style={{marginTop:4}}>This is only to tell you. It never rejects a product by itself —
            look at the photos and decide.</div>
        </div>}

        <div className="ad-box">
          <h3>Photos</h3>
          <p className="lc" style={{fontSize:13,margin:'0 0 9px'}}>
            Do the photos show the same product from different angles, and does the live photo match them?
            Tap a photo to see it larger.</p>
          <Shots items={shots}/>
        </div>

        {prev&&<div className="ad-box">
          <h3>What changed</h3>
          <div className="ad-diff">
            <div className="was"><b>Before</b>
              <div style={{marginTop:6,fontSize:14}}>{prev.name}</div>
              <div style={{fontSize:14}}>Seller {rs(prev.sellerAmount)} &middot; buyer {rs(prev.buyerPrice)}</div>
              <div className="lc" style={{fontSize:12,marginTop:4}}>{prev.photos.length} photos
                {prev.approvedAt?` · approved ${when(prev.approvedAt)}`:''}</div></div>
            <div><b>Now</b>
              <div style={{marginTop:6,fontSize:14}}>{p.name}</div>
              <div style={{fontSize:14}}>Seller {rs(p.sellerAmount)} &middot; buyer {rs(p.buyerPrice)}</div>
              <div className="lc" style={{fontSize:12,marginTop:4}}>{p.photos.length} photos</div></div>
          </div>
        </div>}

        <div className="ad-box">
          <h3>Words</h3>
          <dl className="ad-kv">
            <dt>Name (English)</dt><dd>{p.name||'Not given'}</dd>
            <dt>Description</dt><dd style={{whiteSpace:'pre-wrap'}}>{p.description||'Not given'}</dd>
            <dt>Hindi</dt><dd className="lc">The site translates the name and description into Hindi
              as the page is shown. The seller types them once.</dd>
            <dt>Tags</dt><dd>{p.tags.length?p.tags.join(', '):'None'}</dd>
          </dl>
        </div>

        <div className="ad-box">
          <h3>Category</h3>
          <dl className="ad-kv">
            <dt>Seller chose</dt><dd>{p.category||'Not chosen'}{p.otherCategory?` (typed: ${p.otherCategory})`:''}</dd>
            <dt>AI suggestion</dt><dd className="lc">Not connected yet. When it is, it will appear here
              as a suggestion only, and will never change the category by itself.</dd>
          </dl>
        </div>

        <div className="ad-box">
          <h3>Legal details</h3>
          <dl className="ad-kv">
            <dt>No wild animal parts</dt><dd>{p.legal.noWildAnimalParts?'The seller has confirmed this':'NOT confirmed'}</dd>
            {p.legal.material&&<><dt>Material</dt><dd>{p.legal.material}</dd></>}
            {p.legal.leatherAnimal&&<><dt>Leather, bone or horn from</dt><dd>{p.legal.leatherAnimal}</dd></>}
            {p.legal.fssaiNumber&&<><dt>FSSAI</dt><dd>{p.legal.fssaiNumber}</dd></>}
            {p.legal.ingredients&&<><dt>Ingredients</dt><dd>{p.legal.ingredients}</dd></>}
            {p.legal.vegOrNonVeg&&<><dt>Veg or non-veg</dt><dd>{p.legal.vegOrNonVeg==='veg'?'Veg':'Non-veg'}</dd></>}
            {p.legal.netWeight&&<><dt>Net weight</dt><dd>{p.legal.netWeight}</dd></>}
            {p.legal.packingDate&&<><dt>Packed on</dt><dd>{p.legal.packingDate}</dd></>}
            {p.legal.bestBefore&&<><dt>Best before</dt><dd>{p.legal.bestBefore}</dd></>}
            {p.legal.isChildrensToy&&<><dt>Children's toy</dt><dd>Yes</dd></>}
            {p.legal.bisLicenceNumber&&<><dt>BIS / ISI</dt><dd>{p.legal.bisLicenceNumber}</dd></>}
            {p.legal.artisanCardNumber&&<><dt>Artisan card</dt><dd>{p.legal.artisanCardNumber}</dd></>}
            {p.legal.giAuthorisedUserNumber&&<><dt>GI authorised user</dt><dd>{p.legal.giAuthorisedUserNumber}</dd></>}
            {p.legal.hallmarkDetails&&<><dt>Hallmark</dt><dd>{p.legal.hallmarkDetails}</dd></>}
            {p.legal.foodSafe!==undefined&&<><dt>Food safe</dt><dd>{p.legal.foodSafe?'Yes':'No'}</dd></>}
          </dl>
          {p.legal.labelPhotoUrl&&<div style={{marginTop:10}}>
            <Shots items={[{url:p.legal.labelPhotoUrl,caption:'Label photo'}]}/></div>}
          {p.legal.isiMarkPhotoUrl&&<div style={{marginTop:10}}>
            <Shots items={[{url:p.legal.isiMarkPhotoUrl,caption:'BIS / ISI mark'}]}/></div>}
        </div>

        <div className="ad-box">
          <h3>Stock, sizes and colours</h3>
          <dl className="ad-kv">
            <dt>Kind</dt><dd>{p.stockType==='single'?'One of a kind':'Ready stock'}</dd>
            <dt>Total stock</dt><dd>{totalStock(p)}</dd>
            {p.sizeText&&<><dt>Size</dt><dd>{p.sizeText}</dd></>}
            <dt>Weight</dt><dd>{p.weightGrams} g</dd>
          </dl>
          <table className="ad-t" style={{marginTop:9,minWidth:0}}>
            <thead><tr><th>Option</th><th>Stock</th></tr></thead>
            <tbody>{p.variants.map(v=><tr key={v.id}><td>{variantLabel(v)}</td><td>{v.stock}</td></tr>)}</tbody>
          </table>
        </div>

        <div className="ad-box">
          <h3>Products that need care or are not allowed</h3>
          <table className="ad-t" style={{minWidth:0}}>
            <thead><tr><th>Product</th><th>Rule</th></tr></thead>
            <tbody>{PRODUCT_RULES.map(([a,b])=><tr key={a}><td>{a}</td><td>{b}</td></tr>)}</tbody>
          </table>
        </div>
      </div>

      <div>
        <div className="ad-box">
          <h3>Price</h3>
          <div className="sl-row"><span>Seller gets</span><b>{rs(p.sellerAmount)}</b></div>
          <div className="sl-row"><span>VanRozgar</span><b>{rs(p.commission)}</b></div>
          <div className="sl-row"><span>Buyer pays</span><b style={{fontSize:17}}>{rs(p.buyerPrice)}</b></div>
          <div className="lc" style={{fontSize:12,marginTop:8}}>
            Approving prices it at today's rate. Orders already placed keep their own totals.</div>
        </div>

        <div className="ad-box">
          <h3>Checklist (Section 3.5)</h3>
          <div className="ad-check">
            {PRODUCT_CHECKS.map(([k,q])=><label key={k}>
              <input type="checkbox" checked={!!ticks[k]} onChange={e=>setTicks(t=>({...t,[k]:e.target.checked}))}/>
              <span>{q}</span></label>)}
          </div>
          <div className="lc" style={{fontSize:12,marginTop:8}}>{done} of {PRODUCT_CHECKS.length} checked.
            The list is to help you. You can still decide either way.</div>
        </div>

        <div className="ad-box">
          <h3>Decide</h3>
          <div style={{marginBottom:10}}><Chip s={p.status}/></div>
          {p.rejectReason&&<div className="lc" style={{fontSize:13,marginBottom:10}}>
            Rejected before because: {p.rejectReason}</div>}
          {p.approvedAt&&<div className="lc" style={{fontSize:12,marginBottom:10}}>
            Approved {at(p.approvedAt)}{p.approvedBy?` by ${p.approvedBy}`:''}.</div>}
          <div className="ad-acts">
            <button type="button" className="b1" onClick={()=>ask.open({
              title:'Approve this product?',
              body:<>It goes into the shop straight away{done<PRODUCT_CHECKS.length
                ?`. You have ticked ${done} of ${PRODUCT_CHECKS.length} checks.`:'.'}</>,
              confirm:'Approve',
              onYes:()=>adminApi.approveProduct(p.id).then(()=>after('Product approved.')),
            })}>Approve</button>
            <button type="button" className="b2" onClick={()=>ask.open({
              title:'Reject this product?',
              body:<>The seller is shown your reason, can put it right and send it again.</>,
              confirm:'Reject',danger:true,reason:'required',reasonLabel:'Reason the seller will see',
              onYes:r=>adminApi.rejectProduct(p.id,r).then(()=>after('Product rejected.')),
            })}>Reject</button>
          </div>
        </div>

        {data.seller&&<div className="ad-box">
          <h3>Seller</h3>
          <div style={{fontSize:14}}>{data.seller.businessName||data.seller.fullName}</div>
          <div className="lc" style={{fontSize:13}}>{data.seller.district}, {data.seller.state}</div>
          <div className="ad-acts">
            <button type="button" className="b2" onClick={()=>go('#/admin/sellers/'+data.seller!.id)}>
              Open the seller</button>
          </div>
        </div>}
      </div>
    </div>
  </AdminPage>;
}

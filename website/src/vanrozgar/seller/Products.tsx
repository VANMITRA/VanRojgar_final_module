import {useState} from 'react';
import {sellerApi} from './api';
import {totalStock,variantLabel} from './mock';
import type {Product,Variant} from './types';
import {Chip,Empty,ErrBox,Loading,SellerPage,go,rs,useAction,useAsync} from './ui';

export default function Products(){
  return <SellerPage tab="products" title="My products" sub="Every product you have added, and what is happening with it.">
    {()=><List/>}</SellerPage>;
}

function List(){
  const {data,err,busy,reload}=useAsync(()=>sellerApi.listProducts(),[]);
  const [edit,setEdit]=useState<Product|null>(null);
  if(busy)return <Loading what="Loading your products"/>;
  if(err)return <ErrBox msg={err} retry={reload}/>;
  const ps=data||[];
  if(!ps.length)return <Empty icon="box" title="You have not added a product yet"
    text="Add your first one and the team will check it."
    action={<button className="b1" onClick={()=>go('#/profile/sell/products/new')}>Add a product</button>}/>;

  return <>
    <div className="row" style={{marginBottom:10}}><button className="b1" onClick={()=>go('#/profile/sell/products/new')}><i className="ti ti-plus"></i> Add a product</button></div>
    <div className="sl-card">{ps.map(p=><div key={p.id} className="sl-it">
      {p.photos[0]?<img src={p.photos[0].url} alt=""/>:<img src="" alt="" style={{visibility:'hidden'}}/>}
      <div className="m">
        <b>{p.name||'Untitled product'}</b>
        <span>{p.category||'No category'} &middot; {rs(p.buyerPrice)} &middot; {totalStock(p)} in stock</span>
        <div style={{marginTop:4}}><Chip s={p.status}/></div>
        {p.status==='rejected'&&p.rejectReason&&<div className="sl-help">Reason: {p.rejectReason}</div>}
      </div>
      <div className="sl-acts">
        <button className="b2" onClick={()=>setEdit(p)}>Edit stock</button>
        <button className="b2" onClick={()=>go('#/profile/sell/product/'+p.id)}>Edit product</button>
      </div></div>)}</div>
    {edit&&<StockBox p={edit} onClose={()=>setEdit(null)} onSaved={()=>{setEdit(null);reload()}}/>}
  </>;
}

/* Changing stock after an offline sale. Goes live at once, no approval (PDF 2.4). */
function StockBox({p,onClose,onSaved}:{p:Product,onClose:()=>void,onSaved:()=>void}){
  const [vs,setVs]=useState<Variant[]>(p.variants);
  const act=useAction();
  return <div className="sl-cam" role="dialog" aria-label="Edit stock"><div className="sl-cam-in">
    <h3 style={{margin:0}}>Edit stock</h3>
    <p className="sub">Sold some at the market? Put the new number here. It shows on the site at once.</p>
    <div className="sl-f">{vs.map((v,i)=><div key={v.id}>
      <label htmlFor={'st'+i}>{variantLabel(v)}</label>
      <input id={'st'+i} inputMode="numeric" value={v.stock}
        onChange={e=>setVs(a=>a.map((q,j)=>j===i?{...q,stock:Number(e.target.value.replace(/\D/g,''))||0}:q))}/>
    </div>)}</div>
    {act.err&&<ErrBox msg={act.err}/>}
    <div className="row" style={{gap:8}}>
      <button className="b1" disabled={act.busy} onClick={()=>act.run(()=>sellerApi.updateStock(p.id,vs),onSaved,'Stock saved.')}>{act.busy?'Saving...':'Save'}</button>
      <button className="b2" onClick={onClose}>Cancel</button></div>
  </div></div>;
}

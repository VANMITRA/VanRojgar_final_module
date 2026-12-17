import {useEffect,useState} from 'react';
import {useApp} from './store';
import {Foot,Pic} from './helpers';
import ProductCard from './Card';
import {inCategory,originOf,stockOf} from './products';
import {useCatalogue} from './catalogue';

/* Product detail page: #/product/<slug> */
export default function ProductPage({slug}:{slug:string}){
  const a=useApp();
  const {all,map}=useCatalogue();
  const p=map[slug];
  const [i,setI]=useState(0);
  useEffect(()=>{setI(0)},[slug]);
  useEffect(()=>{if(!p)location.hash='#/resources'},[p]);
  if(!p)return null;
  const wk=`${p.slug}|${p.location}`,saved=a.wish.includes(wk),stock=stockOf(p);
  const also=all.filter(x=>x.category===p.category&&x.slug!==p.slug).slice(0,4);
  return <div className="pd">
    <div className="row" style={{justifyContent:'space-between',padding:'12px 0'}}>
      <span className="lc"><a href="#/" style={{color:'inherit'}}>Home</a> › <a href="#/resources" style={{color:'var(--or)'}}>Shop</a> › {p.category}</span>
      <a className="b2" style={{textDecoration:'none',display:'inline-flex',alignItems:'center',gap:6,height:30,padding:'0 12px',borderRadius:8}} href="#/resources"><i className="ti ti-arrow-left"></i> Back to shop</a></div>

    <div className="pd-g">
      <div>
        <div className="pd-im"><Pic src={p.images[i]} alt={p.name}/></div>
        {p.images.length>1&&<div className="pd-th">{p.images.map((src,j)=>
          <button key={src} type="button" className={`pd-t${j===i?' on':''}`} aria-label={`Photo ${j+1} of ${p.images.length}`} aria-current={j===i} onClick={()=>setI(j)}><Pic src={src} alt=""/></button>)}</div>}
      </div>

      <div className="pd-info">
        <span className="tag">{p.category}</span>
        <h1 style={{fontSize:26,margin:'6px 0 4px'}}>{p.name}</h1>
        <div className="lc" style={{display:'flex',alignItems:'center',gap:4}}><i className="ti ti-map-pin" style={{color:'var(--or)'}}></i><span>{originOf(p)}</span></div>
        <div className="pc" style={{fontSize:24,margin:'12px 0'}}>&#8377;{p.price.toLocaleString('en-IN')}</div>
        <div className="kv"><span>Quantity available</span><span>{stock||'\u2013'}</span></div>
        <div className="kv"><span>Product ID</span><span>{p.id}</span></div>
        <div className="row" style={{margin:'14px 0 0',flexWrap:'nowrap'}}>
          <button type="button" className="b1" style={{flex:1,justifyContent:'center'}} onClick={()=>a.addCart(p.slug,p.location)}><i className="ti ti-plus"></i> Add to cart</button>
          <button type="button" className={`b2 pd-w${saved?' on':''}`} aria-pressed={saved} onClick={()=>a.toggleWish(wk)}>{saved?'\u2665':'\u2661'} {saved?'Saved':'Wishlist'}</button></div>
        <div className="rq-hint" style={{marginTop:8}}>No payment now. The seller confirms the final amount.</div>
        <div className="mh">About</div>
        <p style={{margin:0}}>{p.about}</p>
      </div>
    </div>

    {also.length>0&&<div className="sec"><h2>More in {p.category}</h2><div className="g4" style={{marginTop:12}}>{also.map(x=><ProductCard key={x.slug} p={x}/>)}</div></div>}
    <Foot/>
  </div>;
}

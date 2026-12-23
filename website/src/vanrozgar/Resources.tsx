import {useMemo,useState} from 'react';
import {useApp} from './store';
import {Foot} from './helpers';
import ProductCard from './Card';
import {CATEGORIES} from './products';
import {useCatalogue} from './catalogue';
import {searchProducts,searchHint} from './buyer/search';
import {NeedHelp} from './buyer/ui';
import type {ShopProduct} from './buyer/types';

const SORTS=['Featured','Price: low to high','Price: high to low','A to Z','Best rated'];
const ANY='Any';
/* Colours and materials are read out of the products we actually have, never invented. */
const COLOURS=['Red','Blue','Green','Black','Brown','White','Yellow','Orange','Pink','Golden','Silver','Natural'];
const MATERIALS=['Bamboo','Brass','Silver','Wood','Cotton','Silk','Jute','Clay','Terracotta','Stone','Leather','Grass','Lac','Metal'];
const stateOf=(p:ShopProduct)=>p.state||p.location.split(',').map(s=>s.trim()).filter(Boolean).pop()||'';
const textOf=(p:ShopProduct)=>`${p.name} ${p.about} ${p.material||''}`.toLowerCase();

export default function Shop(){
  const a=useApp();
  const {all}=useCatalogue();
  const [price,setPrice]=useState(ANY),[state,setState]=useState(ANY),[comm,setComm]=useState(ANY);
  const [showF,setShowF]=useState(false);
  const [colour,setColour]=useState(ANY),[material,setMaterial]=useState(ANY),[rating,setRating]=useState(ANY);

  const states=useMemo(()=>[...new Set(all.map(stateOf).filter(Boolean))].sort(),[all]);
  const comms=useMemo(()=>[...new Set(all.map(p=>p.community).filter(Boolean) as string[])].sort(),[all]);
  const srt=SORTS.includes(a.srt)?a.srt:'Featured';
  const hint=searchHint(a.q);

  let list=a.q.trim()?searchProducts(all,a.q):all;
  list=list.filter(p=>
    (a.cat==='All'||p.category===a.cat)
    &&(price===ANY||(price==='Under \u20B9500'?p.price<500:price==='\u20B9500 \u2013 \u20B92,000'?p.price>=500&&p.price<=2000
      :price==='\u20B92,000 \u2013 \u20B910,000'?p.price>2000&&p.price<=10000:p.price>10000))
    &&(state===ANY||stateOf(p)===state)
    &&(comm===ANY||p.community===comm)
    &&(colour===ANY||textOf(p).includes(colour.toLowerCase()))
    &&(material===ANY||textOf(p).includes(material.toLowerCase()))
    &&(rating===ANY||(p.rating||0)>=Number(rating[0])));

  if(srt==='Price: low to high')list=[...list].sort((x,y)=>x.price-y.price);
  else if(srt==='Price: high to low')list=[...list].sort((x,y)=>y.price-x.price);
  else if(srt==='A to Z')list=[...list].sort((x,y)=>x.name.localeCompare(y.name));
  else if(srt==='Best rated')list=[...list].sort((x,y)=>(y.rating||0)-(x.rating||0));

  const clear=()=>{a.setQ('');a.setCat('All');setPrice(ANY);setState(ANY);setComm(ANY);setColour(ANY);setMaterial(ANY);setRating(ANY)};
  const Sel=({id,label,value,on,options}:{id:string,label:string,value:string,on:(s:string)=>void,options:string[]})=>
    <div><label htmlFor={id}>{label}</label><select id={id} value={value} onChange={e=>on(e.target.value)}>
      {[ANY,...options].map(o=><option key={o}>{o}</option>)}</select></div>;

  return <>
    <div style={{padding:'20px 0 6px'}}><h1 style={{fontSize:26}}>Shop</h1>
      <div className="sub">{all.length} handmade products from artisan communities across India, in {CATEGORIES.length} categories.</div></div>

    <div className="shop-bar"><div className="search"><i className="ti ti-search"></i>
      <input aria-label="Search products" placeholder="Search products, crafts or places" value={a.q} onChange={e=>a.setQ(e.target.value)}/>
      <button type="button" className="by-cam" aria-label="Search with a photo" title="Search with a photo" onClick={()=>{location.hash='#/shop/photo-search'}}><i className="ti ti-camera"></i></button>
      {a.q&&<button type="button" className="ib" style={{border:0,width:24,height:24}} aria-label="Clear search" onClick={()=>a.setQ('')}><i className="ti ti-x"></i></button>}</div>
      <button type="button" className="b2 shop-fbtn" aria-expanded={showF} onClick={()=>setShowF(!showF)}>
        <i className="ti ti-adjustments-horizontal" aria-hidden="true"></i>Filters<i className={`ti ti-chevron-${showF?'up':'down'}`} aria-hidden="true"></i></button></div>
    {hint.length>0&&<div className="sub" style={{marginBottom:8}}>Showing results for {hint.join(', ')}.</div>}

    {/* Eight categories in two even rows. Tapping the chosen one again shows every category. */}
    <div className="shop-cats">
      {CATEGORIES.map(c=><span key={c.slug} role="button" tabIndex={0} className={`fc${a.cat===c.name?' on':''}`}
        onClick={()=>a.setCat(a.cat===c.name?'All':c.name)}>{c.name}</span>)}</div>

    {showF&&<div className="by-filters">
      {Sel({id:'f-price',label:'Price',value:price,on:setPrice,options:['Under \u20B9500','\u20B9500 \u2013 \u20B92,000','\u20B92,000 \u2013 \u20B910,000','Over \u20B910,000']})}
      {Sel({id:'f-state',label:'State',value:state,on:setState,options:states})}
      {Sel({id:'f-comm',label:'Community',value:comm,on:setComm,options:comms})}
      {Sel({id:'f-colour',label:'Colour',value:colour,on:setColour,options:COLOURS})}
      {Sel({id:'f-mat',label:'Material',value:material,on:setMaterial,options:MATERIALS})}
      {Sel({id:'f-rate',label:'Rating',value:rating,on:setRating,options:['4 stars and up','3 stars and up']})}
      <div><label htmlFor="srt">Sort by</label><select id="srt" value={srt} onChange={e=>a.setSrt(e.target.value)}>{SORTS.map(s=><option key={s}>{s}</option>)}</select></div>
    </div>}

    <div className="row" style={{justifyContent:'space-between',marginBottom:12}}>
      <div className="sub" style={{margin:0}}>Showing {list.length} of {all.length} products{a.cat!=='All'?` in ${a.cat}`:''}</div>
      <button type="button" className="b2" onClick={clear}>Clear filters</button></div>

    {a.cat!=='All'&&<div className="sub">{CATEGORIES.find(c=>c.name===a.cat)?.description}</div>}

    {list.length?<div className="g4">{list.map(p=><ProductCard key={p.slug} p={p}/>)}</div>
    :<div className="st" style={{textAlign:'center'}}><b>No products match</b>
      <div className="lc" style={{marginBottom:10}}>Try another word, or clear the filters. You can also search with a photo.</div>
      <div className="row" style={{gap:8,justifyContent:'center'}}>
        <button type="button" className="b1" onClick={clear}>Clear filters</button>
        <button type="button" className="b2" onClick={()=>{location.hash='#/shop/photo-search'}}>Search with a photo</button></div></div>}
    <NeedHelp/><Foot/>
  </>;
}

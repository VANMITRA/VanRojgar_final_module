import {useApp} from './store';
import {Foot} from './helpers';
import ProductCard from './Card';
import {CATEGORIES,originOf} from './products';
import {useCatalogue} from './catalogue';

const SORTS=['Featured','Price: low to high','Price: high to low','A to Z'];

export default function Shop(){
  const a=useApp();
  const {all}=useCatalogue();
  const q=a.q.trim().toLowerCase();
  let list=all.filter(p=>(a.cat==='All'||p.category===a.cat)
    &&(!q||p.name.toLowerCase().includes(q)||p.category.toLowerCase().includes(q)||originOf(p).toLowerCase().includes(q)||p.about.toLowerCase().includes(q)||p.id.toLowerCase().includes(q)));
  const srt=SORTS.includes(a.srt)?a.srt:'Featured';
  if(srt==='Price: low to high')list=[...list].sort((x,y)=>x.price-y.price);
  else if(srt==='Price: high to low')list=[...list].sort((x,y)=>y.price-x.price);
  else if(srt==='A to Z')list=[...list].sort((x,y)=>x.name.localeCompare(y.name));

  return <>
    <div style={{padding:'20px 0 6px'}}><h1 style={{fontSize:26}}>Shop</h1>
      <div className="sub">{all.length} handmade products from artisan communities across India, in {CATEGORIES.length} categories.</div></div>

    <div className="search" style={{marginBottom:12}}><i className="ti ti-search"></i>
      <input aria-label="Search products" placeholder="Search products, crafts or places" value={a.q} onChange={e=>a.setQ(e.target.value)}/>
      {a.q&&<button type="button" className="ib" style={{border:0,width:24,height:24}} aria-label="Clear search" onClick={()=>a.setQ('')}><i className="ti ti-x"></i></button>}</div>

    <div className="row" style={{marginBottom:8}}>
      <span className={`fc${a.cat==='All'?' on':''}`} onClick={()=>a.setCat('All')}>All</span>
      {CATEGORIES.map(c=><span key={c.slug} className={`fc${a.cat===c.name?' on':''}`} onClick={()=>a.setCat(c.name)}>{c.name}</span>)}</div>

    <div className="row" style={{justifyContent:'space-between',marginBottom:12}}>
      <div className="sub" style={{margin:0}}>Showing {list.length} of {all.length} products{a.cat!=='All'?` in ${a.cat}`:''}</div>
      <div className="row"><label htmlFor="srt" style={{margin:0}}>Sort by</label>
        <select id="srt" style={{width:'auto'}} value={srt} onChange={e=>a.setSrt(e.target.value)}>{SORTS.map(s=><option key={s}>{s}</option>)}</select></div></div>

    {a.cat!=='All'&&<div className="sub">{CATEGORIES.find(c=>c.name===a.cat)?.description}</div>}

    {list.length?<div className="g4">{list.map(p=><ProductCard key={p.slug} p={p}/>)}</div>
    :<div className="st" style={{textAlign:'center'}}><b>No products match</b><div className="lc" style={{marginBottom:10}}>Try another word, or clear the filters.</div>
      <button type="button" className="b1" onClick={()=>{a.setQ('');a.setCat('All')}}>Clear filters</button></div>}
    <Foot/>
  </>;
}

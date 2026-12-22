import {useEffect,useState} from 'react';
import {useApp} from './store';
import {Foot,Pic} from './helpers';
import ProductCard from './Card';
import {originOf} from './products';
import {useCatalogue} from './catalogue';
import {buyerApi,variantLabel,variantsOf} from './buyer/api';
import {ErrBox,NeedHelp,Stars,askLogin,rs,useAction,useAsync,useBuyer,useWish,when} from './buyer/ui';
import type {Variant} from './seller/types';

/* Product detail page: #/product/<slug> */
export default function ProductPage({slug}:{slug:string}){
  const a=useApp();const wl=useWish();
  const {all,map}=useCatalogue();
  const p=map[slug];
  const [i,setI]=useState(0);
  const [vid,setVid]=useState('');
  const {me}=useBuyer();
  const act=useAction();
  const {data:reviews}=useAsync(()=>buyerApi.reviews(slug),[slug]);
  useEffect(()=>{setI(0);setVid('')},[slug]);
  useEffect(()=>{if(!p)location.hash='#/resources'},[p]);
  if(!p)return null;

  const vs=variantsOf(p),chosen:Variant=vs.find(v=>v.id===vid)||vs[0];
  const saved=wl.has(p.slug);
  const also=all.filter(x=>x.category===p.category&&x.slug!==p.slug).slice(0,4);
  const rated=reviews?.length?reviews.reduce((s,r)=>s+r.rating,0)/reviews.length:0;
  const outOfStock=chosen.stock!==undefined&&chosen.stock!==null&&chosen.stock<=0;
  /* The original camera photo is shown next to the cleaned ones, where there is one. */
  const shots=p.livePhoto&&!p.images.includes(p.livePhoto)?[...p.images,p.livePhoto]:p.images;

  const add=()=>{
    if(!me){askLogin({kind:'cart',slug:p.slug,variantId:chosen.id,back:location.hash});return}
    act.run(()=>buyerApi.addToCart(p.slug,chosen.id,1),undefined,'Added to your cart.');
  };
  const wish=()=>{
    if(!me){askLogin({kind:'wish',slug:p.slug,back:location.hash});return}
    act.run(()=>buyerApi.toggleWish(p.slug));
  };

  return <div className="pd">
    <div className="row" style={{justifyContent:'space-between',padding:'12px 0'}}>
      <span className="lc"><a href="#/" style={{color:'inherit'}}>Home</a> &rsaquo; <a href="#/resources" style={{color:'var(--or)'}}>Shop</a> &rsaquo; {p.category}</span>
      <a className="b2" style={{textDecoration:'none',display:'inline-flex',alignItems:'center',gap:6,height:30,padding:'0 12px',borderRadius:8}} href="#/resources"><i className="ti ti-arrow-left"></i> Back to shop</a></div>

    <div className="pd-g">
      <div>
        <div className="pd-im"><Pic src={shots[i]} alt={p.name}/></div>
        {shots.length>1&&<div className="pd-th">{shots.map((src,j)=>
          <button key={src+j} type="button" className={`pd-t${j===i?' on':''}`} aria-label={src===p.livePhoto?'Live photo taken by the seller':`Photo ${j+1}`} aria-current={j===i} onClick={()=>setI(j)}><Pic src={src} alt=""/></button>)}</div>}
        {p.livePhoto&&<div className="sub" style={{marginTop:6}}>The last picture is the live photo the seller took, straight from the camera.</div>}
      </div>

      <div className="pd-info">
        <span className="tag">{p.category}</span>
        <h1 style={{fontSize:26,margin:'6px 0 4px'}}>{p.name}</h1>
        {p.location&&<div className="lc" style={{display:'flex',alignItems:'center',gap:4}}><i className="ti ti-map-pin" style={{color:'var(--or)'}}></i><span>{originOf(p)}</span></div>}
        {reviews&&reviews.length>0&&<div className="row" style={{gap:6,marginTop:4}}><Stars n={rated}/><span className="lc">{reviews.length} review{reviews.length>1?'s':''}</span></div>}
        <div className="pc" style={{fontSize:24,margin:'12px 0'}}>{rs(p.price)}</div>

        {vs.length>1&&<div style={{marginBottom:10}}>
          <div className="mh" style={{marginTop:0}}>Choose</div>
          <div className="row" style={{gap:8,flexWrap:'wrap'}}>{vs.map(v=>
            <button key={v.id} type="button" className={`tc${v.id===chosen.id?' on':''}`} aria-pressed={v.id===chosen.id}
              disabled={(v.stock??1)<=0} onClick={()=>setVid(v.id)}>
              {variantLabel(v)}{(v.stock??1)<=0?' \u2014 sold':` (${v.stock} left)`}</button>)}</div></div>}

        <div className="kv"><span>Quantity available</span><span>{chosen.stock??(p.quantity!==null?`${p.quantity} ${p.unit||''}`.trim():'\u2013')}</span></div>
        {p.material&&<div className="kv"><span>Material</span><span>{p.material}</span></div>}
        <div className="kv"><span>Product ID</span><span>{p.id}</span></div>

        {act.err&&<ErrBox msg={act.err}/>}
        <div className="row" style={{margin:'14px 0 0',flexWrap:'nowrap'}}>
          <button type="button" className="b1" style={{flex:1,justifyContent:'center'}} disabled={act.busy||outOfStock} onClick={add}>
            <i className="ti ti-plus"></i> {outOfStock?'Sold':'Add to cart'}</button>
          <button type="button" className={`b2 pd-w${saved?' on':''}`} aria-pressed={saved} onClick={wish}>{saved?'\u2665':'\u2661'} {saved?'Saved':'Wishlist'}</button></div>
        {!me&&<div className="rq-hint" style={{marginTop:8}}>You will be asked to log in. We bring you straight back here.</div>}

        <div className="mh">About</div>
        <p style={{margin:0}}>{p.about}</p>

        <div className="mh">Where it comes from</div>
        {/* We never guess a community. Where there is none, only the place is shown. */}
        {p.community
          ?<p style={{margin:0}}>Made by the {p.community} community{p.location?`, ${p.location}`:''}. <a href={'#/community/'+encodeURIComponent(p.community)} style={{color:'var(--or)'}}>Know more about the community</a></p>
          :<p style={{margin:0}}>{p.sellerName?`Listed by ${p.sellerName}.`:p.location?`From ${p.location}.`:'The place has not been given for this product.'}</p>}
        {p.sellerId&&<p style={{margin:'6px 0 0'}}><a href={'#/seller/'+p.sellerId} style={{color:'var(--or)'}}>Meet the seller</a></p>}

        <div className="row" style={{gap:8,marginTop:12}}>
          <button type="button" className="b2" onClick={()=>{location.hash='#/support'}}><i className="ti ti-flag"></i> Report this product</button></div>
      </div>
    </div>

    <div className="sec"><h2>Reviews</h2>
      {!reviews?.length
        ?<div className="sub">No reviews yet. Only someone who has received this product can write one.</div>
        :reviews.map(r=><div key={r.id} className="by-rev">
          <div className="row" style={{gap:8}}><Stars n={r.rating}/><b style={{fontSize:14}}>{r.buyerName}</b><span className="lc">{when(r.createdAt)}</span></div>
          <p style={{margin:'4px 0'}}>{r.text}</p>
          {r.photos.map((ph,j)=><img key={j} src={ph} alt="" className="by-rev-img" style={{width:64,height:64,borderRadius:8,objectFit:'cover',marginRight:6}}/>)}
        </div>)}
    </div>

    {also.length>0&&<div className="sec"><h2>More in {p.category}</h2><div className="g4" style={{marginTop:12}}>{also.map(x=><ProductCard key={x.slug} p={x}/>)}</div></div>}
    <div className="row" style={{gap:12,marginTop:'var(--s5)'}}>
      <a className="sx-more" href={'#/report/'+slug}>Report this product</a>
      <a className="sx-more" href="#/care">Ask customer care</a></div>
    <NeedHelp/><Foot/>
  </div>;
}

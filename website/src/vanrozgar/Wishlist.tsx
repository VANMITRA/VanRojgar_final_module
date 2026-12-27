import {Foot,Pic} from './helpers';
import {rupees} from './Card';
import {originOf} from './products';
import {useCatalogue} from './catalogue';
import {useBuyer,useWish} from './buyer/ui';

/* One long card per saved product: photo on the left, then name, price and origin. */
export default function Wishlist(){
  const {map}=useCatalogue();
  const wish=useWish();const {me}=useBuyer();
  const saved=wish.slugs.filter(s=>map[s]);
  const open=(s:string)=>{location.hash='#/shop/product/'+s};
  return <div style={{padding:'20px 0 0'}}>
    <h1 style={{fontSize:26}}>Wishlist</h1>
    <div className="sub">Your favourite handmade pieces, kept safe until you are ready to bring them home.</div>
    {saved.length?<div className="wl-list">{saved.map(s=>{const p=map[s];
      return <div key={s} className="wl-row" onClick={()=>open(s)} role="link" tabIndex={0}
        onKeyDown={e=>{if(e.key==='Enter')open(s)}}>
        <div className="wl-ph"><Pic p={p}/></div>
        <div className="wl-info">
          <div className="pcard-cat">{p.category}</div>
          <h2>{p.name}</h2>
          <div className="wl-pr">{rupees(p.price)}</div>
          <div className="lc">{originOf(p)}</div>
        </div>
        <button type="button" className="ib wl-x" aria-label="Remove from wishlist" title="Remove from wishlist"
          onClick={e=>{e.stopPropagation();wish.toggle(s,!!me)}}><i className="ti ti-heart-filled"></i></button>
      </div>;})}</div>
    :<div className="st" style={{textAlign:'center',marginTop:12}}><div className="lc" style={{marginBottom:10}}>Nothing saved yet. Tap the heart on a product to save it.</div><button type="button" className="b1" onClick={()=>{location.hash='#/shop'}}>Browse products</button></div>}
    <Foot/>
  </div>;
}

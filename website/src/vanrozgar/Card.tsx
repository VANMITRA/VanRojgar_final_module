import {useApp} from './store';
import {Pic} from './helpers';
import {CATEGORIES,Product,bySlug,inCategory,originOf} from './products';

export const priceOf=(slug:string)=>{const p=bySlug[slug];return p?<>&#8377;{p.price.toLocaleString('en-IN')}</>:<>Price on request</>};
/* Cart lines and wishlist entries are keyed by product and place, so the key stays stable per product. */
export const placeOf=(slug:string)=>bySlug[slug]?.location||'';

/* One card per product: cover photo, category tag, name, price, origin, Add to cart and Wishlist. */
export default function ProductCard({k,p:given}:{k?:string,p?:Product,v?:string}){
  const a=useApp();
  const p=given||(k?bySlug[k]:undefined);
  if(!p)return null;
  const wk=`${p.slug}|${p.location}`,saved=a.wish.includes(wk);
  const open=()=>{location.hash='#/product/'+p.slug};
  return <div className="rc" onClick={open} role="link" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter')open()}}>
    <div className="im"><Pic p={p}/>
      <button type="button" className={`wb${saved?' on':''}`} aria-label={saved?`Remove ${p.name} from Wishlist`:`Save ${p.name} to Wishlist`} aria-pressed={saved} onClick={e=>{e.stopPropagation();a.toggleWish(wk)}}>{saved?'\u2665':'\u2661'}</button></div>
    <span className="tag">{p.category}</span>
    <div className="nm">{p.name}</div>
    <div className="rd">{originOf(p)}</div>
    <div className="rf"><div className="pc">{priceOf(p.slug)}</div>
      <button type="button" className="pl" aria-label={`Add ${p.name} to cart`} title="Add to cart" onClick={e=>{e.stopPropagation();a.addCart(p.slug,p.location)}}><i className="ti ti-plus"></i></button></div>
  </div>;
}

/* Every category with the products in it, used on the shop page. */
export function CategoryBoxes(){
  return <div className="cats">{CATEGORIES.map(c=><div key={c.slug} className="cb"><h3>{c.name}</h3><div className="g2c">{inCategory(c.name).map(p=><ProductCard key={p.slug} p={p}/>)}</div></div>)}</div>;
}

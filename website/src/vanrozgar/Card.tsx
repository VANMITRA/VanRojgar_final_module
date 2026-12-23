import {Pic} from './helpers';
import {CATEGORIES,Product,bySlug,inCategory,originOf} from './products';
import {buyerApi,variantsOf} from './buyer/api';
import {askLogin,useBuyer,useWish} from './buyer/ui';
import type {ShopProduct} from './buyer/types';

export const rupees=(n:number)=>`\u20B9${n.toLocaleString('en-IN')}`;
export const priceOf=(slug:string)=>{const p=bySlug[slug];return p?<>{rupees(p.price)}</>:<>Price on request</>};
/* Cart lines and wishlist entries are keyed by product and place, so the key stays stable per product. */
export const placeOf=(slug:string)=>bySlug[slug]?.location||'';

/* One card per product, the same shape everywhere: photo, wishlist, category, name,
   place, price and a small add button. A rating shows only where real reviews exist. */
export default function ProductCard({k,p:given}:{k?:string,p?:Product|ShopProduct,v?:string}){
  const {me}=useBuyer();const wish=useWish();
  const p=(given||(k?bySlug[k]:undefined)) as ShopProduct|undefined;
  const saved=p?wish.has(p.slug):false;
  if(!p)return null;
  const open=()=>{location.hash='#/shop/product/'+p.slug};
  /* Quick add puts in the first option. The product page is where other options are chosen. */
  const add=()=>{
    const v=variantsOf(p)[0];
    if(!me){askLogin({kind:'cart',slug:p.slug,variantId:v.id,back:location.hash});return}
    buyerApi.addToCart(p.slug,v.id,1).catch(()=>{});
  };
  return <div className="pcard" onClick={open} role="link" tabIndex={0}
    onKeyDown={e=>{if(e.key==='Enter')open()}}>
    <div className="pcard-ph"><Pic p={p}/>
      <button type="button" className={`pcard-wish${saved?' on':''}`} aria-pressed={saved}
        aria-label={saved?`Remove ${p.name} from Wishlist`:`Save ${p.name} to Wishlist`}
        onClick={e=>{e.stopPropagation();wish.toggle(p.slug,!!me)}}>
        <i className={`ti ti-heart${saved?'-filled':''}`} aria-hidden="true"></i></button></div>
    <div className="pcard-cat">{p.category}</div>
    <div className="pcard-nm">{p.name}</div>
    <div className="pcard-pl">{originOf(p)}</div>
    {!!p.rating&&!!p.reviewCount&&<div className="pcard-rate">
      <i className="ti ti-star-filled" aria-hidden="true"></i>{p.rating}
      <span>({p.reviewCount})</span></div>}
    <div className="pcard-ln"><div className="pcard-pr">{rupees(p.price)}</div>
      <button type="button" className="pcard-add" aria-label={`Add ${p.name} to cart`}
        title="Add to cart" onClick={e=>{e.stopPropagation();add()}}>
        <i className="ti ti-plus" aria-hidden="true"></i></button></div>
  </div>;
}

/* Every category with the products in it, used on the shop page. */
export function CategoryBoxes(){
  return <div className="cats">{CATEGORIES.map(c=><div key={c.slug} className="cb"><h3>{c.name}</h3><div className="pgrid">{inCategory(c.name).map(p=><ProductCard key={p.slug} p={p}/>)}</div></div>)}</div>;
}

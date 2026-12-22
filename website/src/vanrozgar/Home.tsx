import {useState} from 'react';
import ProductCard,{rupees} from './Card';
import {Categories,Communities,Faq,KnowBanner,Sec,SellBanner,Stories} from './HomeSections';
import {Pic} from './helpers';
import {FEATURED,bySlug,placeOf} from './products';
import {useCatalogue} from './catalogue';
import {buyerApi,variantsOf} from './buyer/api';
import {NeedHelp,askLogin,useBuyer,useWish} from './buyer/ui';
import type {ShopProduct} from './buyer/types';

const go=(h:string)=>{location.hash=h};

/* The hero picture. One photo, one line: change this to swap it. The text sits in its own
   column on the left, so it never lies over a face or a product. */
const HERO_PHOTO='/products/odisha-pattachitra-painting-1.webp';
const HERO_ALT='A hand-painted Odisha Pattachitra painting';

/* 4. The four points under the hero. */
const POINTS:[string,string,string][]=[
  ['hand-finger','Handmade products','Each piece is made by hand, so no two are quite alike.'],
  ['map-pin','Place of origin shown','You see where every piece was made before you buy it.'],
  ['lock','Secure payment','You pay online. Your card details never reach the seller.'],
  ['messages','Support in Hindi and English','Ask us anything from any page and we answer in your language.'],
];

/* The small card floating over the hero picture. Real products, with the dots to change them. */
function FloatCard({list}:{list:ShopProduct[]}){
  const [i,setI]=useState(0);
  const {me}=useBuyer();const wish=useWish();
  const p=list[i%list.length];
  if(!p)return null;
  const saved=wish.has(p.slug);
  const add=()=>{
    const v=variantsOf(p)[0];
    if(!me){askLogin({kind:'cart',slug:p.slug,variantId:v.id,back:location.hash});return}
    buyerApi.addToCart(p.slug,v.id,1).catch(()=>{});
  };
  return <div className="hero2-float">
    <div className="ph" onClick={()=>go('#/product/'+p.slug)} role="link" tabIndex={0}
      onKeyDown={e=>{if(e.key==='Enter')go('#/product/'+p.slug)}}><Pic p={p}/>
      <button type="button" className={`pcard-wish${saved?' on':''}`} aria-pressed={saved}
        aria-label={saved?`Remove ${p.name} from Wishlist`:`Save ${p.name} to Wishlist`}
        onClick={e=>{e.stopPropagation();wish.toggle(p.slug,!!me)}}>
        <i className={`ti ti-heart${saved?'-filled':''}`} aria-hidden="true"></i></button></div>
    <div className="nm">{p.name}</div>
    <div className="pl">{placeOf(p)}</div>
    <div className="ln"><span className="pr">{rupees(p.price)}</span>
      <button type="button" className="pcard-add" aria-label={`Add ${p.name} to cart`}
        title="Add to cart" onClick={add}><i className="ti ti-plus" aria-hidden="true"></i></button></div>
    <div className="hero2-dots">{list.map((x,n)=>
      <button key={x.slug} type="button" className={n===i?'on':''} aria-current={n===i}
        aria-label={`Show ${x.name}`} onClick={()=>setI(n)}/>)}</div>
  </div>;
}

export default function Home(){
  const {map}=useCatalogue();
  /* The catalogue entry is used where there is one, so a real rating can show. */
  const feat=FEATURED.map(s=>(map[s]||bySlug[s]) as ShopProduct).filter(Boolean);
  return <>
    {/* 3. Hero */}
    <section className="hero2">
      <div className="hero2-t">
        <span className="eyebrow">From villages to your home</span>
        <h1>Handmade with skill, <span className="em">rooted in tradition.</span></h1>
        <p>Discover paintings, baskets, jewellery and more from artisans across India.</p>
        <div className="hero2-acts">
          <button className="b1" onClick={()=>go('#/resources')}>Shop now</button>
          <a className="hero2-link" role="link" tabIndex={0} onClick={()=>go('#/communities')}
            onKeyDown={e=>{if(e.key==='Enter')go('#/communities')}}>
            Meet the communities <i className="ti ti-arrow-right" aria-hidden="true"></i></a>
        </div>
      </div>
      <div className="hero2-art">
        <div className="hero2-circle" aria-hidden="true"></div>
        <div className="hero2-photo"><img src={HERO_PHOTO} alt={HERO_ALT} width={460} height={460}
          loading="eager" decoding="async" fetchPriority="high"/></div>
        <FloatCard list={feat.slice(0,5)}/>
      </div>
    </section>

    {/* 4. Four points */}
    <div className="points"><div className="points-in">{POINTS.map(([i,t,s])=>
      <div key={t} className="point"><i className={`ti ti-${i}`} aria-hidden="true"></i>
        <div><b>{t}</b><span>{s}</span></div></div>)}</div></div>

    {/* 5. Categories, 6. Featured, 7. Banner, 8. Communities, 9. Stories, 10. Banner */}
    <Categories/>
    <Sec t="Featured products" s="A piece from every category."
      more="View all" moreTo={()=>go('#/resources')}>
      <div className="pgrid">{feat.map(p=><ProductCard key={p.slug} p={p}/>)}</div>
    </Sec>
    <KnowBanner/>
    <Communities/>
    <Stories/>
    <SellBanner/>
    <Faq/>
    <NeedHelp/>
  </>;
}

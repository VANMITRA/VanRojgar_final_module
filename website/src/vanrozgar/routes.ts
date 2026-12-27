/* Where every page sits. The address bar always shows the full path from the home page,
   for example #/support/policies/terms, while the pages themselves still use short names
   inside the app. Old short links keep working: they are turned into the full path.
   [full path, short name] — the longest paths first. */
const MAP:[string,string][]=[
  ['shop/photo-search','photo-search'],
  ['shop/seller','seller'],
  ['shop/product','product'],
  ['shop','resources'],
  ['communities/stories','stories'],
  ['support/faq','faq'],
  ['support/contact','contact'],
  ['support/how-it-works','how-it-works'],
  ['support/grievance','grievance'],
  ['support/about','about'],
  ['support/policies/terms','terms'],
  ['support/policies/privacy','privacy'],
  ['support/policies/returns','returns-policy'],
  ['support/policies/shipping','shipping-policy'],
  ['support/policies/seller-terms','seller-terms'],
  ['cart/checkout/order-success','order-success'],
  ['cart/checkout/payment-failed','payment-failed'],
  ['cart/checkout','checkout'],
  ['profile/wishlist','wishlist'],
  ['profile/orders','orders'],
  ['profile/sell','sell'],
];
const under=(p:string,base:string)=>p===base||p.startsWith(base+'/');

/* full path -> short name, for the router */
export function toInternal(p:string):string{
  const r=/^shop\/product\/([^/]+)\/report$/.exec(p);if(r)return 'report/'+r[1];
  const c=/^communities\/(?!stories(\/|$))(.+)$/.exec(p);if(c)return 'community/'+c[2];
  for(const [full,short] of MAP)if(under(p,full))return short+p.slice(full.length);
  return p;
}
/* short name -> full path, for the address bar */
export function toPublic(p:string):string{
  const r=/^report\/([^/]+)$/.exec(p);if(r)return `shop/product/${r[1]}/report`;
  const c=/^community\/(.+)$/.exec(p);if(c)return 'communities/'+c[1];
  for(const [full,short] of MAP)if(under(p,short))return full+p.slice(short.length);
  return p;
}
export const pathOf=(h:string)=>h.replace(/^#\/?/,'');

/* The trail shown at the top of a page: each step with its name and, when it is a page, its link. */
const NAMES:Record<string,string>={
  shop:'Shop',product:'Product',seller:'Seller','photo-search':'Search with a photo',report:'Report this product',
  communities:'Communities',community:'Community',stories:'Artisan stories',
  support:'Support',faq:'Questions people ask',contact:'Contact us','how-it-works':'How it works',grievance:'Grievance officer',
  about:'About VanRozgar',policies:'Policies',terms:'Terms of use',privacy:'Privacy policy',returns:'Returns policy',
  shipping:'Shipping policy','seller-terms':'Seller terms',
  cart:'Cart',checkout:'Checkout','order-success':'Order placed','payment-failed':'Payment failed',
  profile:'My profile',wishlist:'Wishlist',orders:'My orders',sell:'Selling',register:'Register as a seller',status:'Application status',
  dashboard:'Dashboard',products:'My products',new:'Add a product',returns_:'Returns',earnings:'Earnings',guide:'Seller guide',
  notifications:'Notifications',blocked:'Account stopped',label:'Shipping label',
};
/* Steps that are only folders, with no page of their own. */
const FOLDER=new Set(['shop/product','shop/seller','support/policies','profile/sell/product']);
export function trail(full:string,nameOf:(seg:string,prev:string)=>string|undefined):{name:string,link?:string}[]{
  const segs=full.split('/').filter(Boolean);const out:{name:string,link?:string}[]=[{name:'Home',link:'#/'}];
  segs.forEach((s,i)=>{
    const path=segs.slice(0,i+1).join('/');
    const name=nameOf(s,segs[i-1]||'')||(segs[i-1]==='sell'&&s==='returns'?NAMES.returns_:NAMES[s])||decodeURIComponent(s);
    out.push({name,link:i<segs.length-1&&!FOLDER.has(path)?'#/'+path:undefined});
  });
  return out;
}

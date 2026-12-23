import {useApp} from './store';
import Logo from './Logo';
import {CATEGORIES} from './products';

/* The footer: about, shop, help, policies and contact. Nothing here is invented:
   every line goes to a page the site really has. */
export default function SiteFooter(){
  const a=useApp();
  const L=(t:string,h:string)=><a key={t} href={h}>{a.t(t)}</a>;
  /* A shop link that also sets the category filter */
  const C=(t:string,cat:string)=><button key={t} type="button"
    onClick={()=>{a.setCat(cat);a.setQ('');location.hash='#/shop'}}>{a.t(t)}</button>;
  const cols:[string,any[]][]=[
    ['Shop',[C('All products','All'),...CATEGORIES.slice(0,4).map(c=>C(c.name,c.name)),
      L('Search with a photo','#/shop/photo-search'),L('Wishlist','#/profile/wishlist'),L('Cart','#/cart')]],
    ['Help',[L('Customer care','#/support'),L('Questions people ask','#/support/faq'),
      L('How it works','#/support/how-it-works'),L('My orders','#/profile/orders'),L('My profile','#/profile'),
      L('Grievance officer','#/support/grievance')]],
    ['Policies',[L('Terms of use','#/support/policies/terms'),L('Seller terms','#/support/policies/seller-terms'),
      L('Privacy policy','#/support/policies/privacy'),L('Returns policy','#/support/policies/returns'),
      L('Shipping policy','#/support/policies/shipping')]],
    ['Contact',[L('About VanRozgar','#/support/about'),L('Contact us','#/support/contact'),
      L('Communities','#/communities'),L('Artisan stories','#/communities/stories'),
      L('Seller guide','#/profile/sell/guide')]],
  ];
  return <footer className="ft" role="contentinfo"><div className="ft-in">
    <div className="ft-cols">
      <div className="ft-about"><div className="logo"><Logo/></div>
        <p>{a.t('Handmade work from artisans across India, sold direct. Every order gives work to a village household.')}</p></div>
      {cols.map(([t,ls])=><div key={t}><h4>{a.t(t)}</h4>{ls}</div>)}
    </div>
    <div className="ft-line">
      <span>&copy; {new Date().getFullYear()} VanRozgar</span>
      <span><a href="#/support/policies/terms">{a.t('Terms of use')}</a> &middot; <a href="#/support/policies/privacy">{a.t('Privacy policy')}</a></span>
    </div>
  </div></footer>;
}

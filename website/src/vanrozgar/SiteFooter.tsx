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
    onClick={()=>{a.setCat(cat);a.setQ('');location.hash='#/resources'}}>{a.t(t)}</button>;
  const cols:[string,any[]][]=[
    ['Shop',[C('All products','All'),...CATEGORIES.slice(0,4).map(c=>C(c.name,c.name)),
      L('Wishlist','#/wishlist'),L('Cart','#/cart')]],
    ['Help',[L('Customer care','#/care'),L('Questions people ask','#/faq'),
      L('How it works','#/how-it-works'),L('My orders','#/orders'),
      L('Notifications','#/notifications'),L('Grievance officer','#/grievance')]],
    ['Policies',[L('Terms of use','#/terms'),L('Seller terms','#/seller-terms'),
      L('Privacy policy','#/privacy'),L('Returns policy','#/returns-policy'),
      L('Shipping policy','#/shipping-policy')]],
    ['Contact',[L('About VanRozgar','#/about'),L('Contact us','#/contact'),
      L('Communities','#/communities'),L('Artisan stories','#/stories'),
      L('Sell on VanRozgar','#/sell'),L('Seller guide','#/sell/guide')]],
  ];
  return <footer className="ft" role="contentinfo"><div className="ft-in">
    <div className="ft-cols">
      <div className="ft-about"><div className="logo"><Logo/></div>
        <p>{a.t('Handmade work from artisans across India, sold direct. Every order gives work to a village household.')}</p></div>
      {cols.map(([t,ls])=><div key={t}><h4>{a.t(t)}</h4>{ls}</div>)}
    </div>
    <div className="ft-line">
      <span>&copy; {new Date().getFullYear()} VanRozgar</span>
      <span><a href="#/terms">{a.t('Terms of use')}</a> &middot; <a href="#/privacy">{a.t('Privacy policy')}</a></span>
    </div>
  </div></footer>;
}

import {useApp} from './store';
import Logo from './Logo';
import {NAV,goSection} from './helpers';
import LangSelect from './LangSelect';
import {useBuyer,useCartCount,useWish} from './buyer/ui';
import {LOGIN_ENABLED} from './buyer/config';
import {rememberBack} from './auth/back';

/* The thin strip above the header. Three plain promises, nothing more. */
const STRIP:[string,string][]=[
  ['hand-finger','Handmade by artisans'],
  ['lock','Secure online payment'],
  ['arrow-back-up','7-day return for damaged or wrong items'],
];
export function TopStrip(){
  const a=useApp();
  return <div className="strip"><div className="strip-in">
    {STRIP.map(([i,t])=><span key={t}><i className={`ti ti-${i}`} aria-hidden="true"></i>{a.t(t)}</span>)}
  </div></div>;
}

export default function Header(){
  const a=useApp();const cart=useCartCount();const saved=useWish().slugs.length;
  /* Who is logged in. Nobody: one Sign up button, on every page. The Sign up page is where
     someone who already has an account finds the way to log in. */
  const {me,ready}=useBuyer();
  const go=(h:string)=>{location.hash=h};
  return <>
    <TopStrip/>
    <header>
      <div className="top">
        <div className="logo" onClick={()=>go('#/')} role="link" tabIndex={0}
          onKeyDown={e=>{if(e.key==='Enter')go('#/')}}><Logo/></div>
        <div className="search"><i className="ti ti-search" aria-hidden="true"></i>
          <input aria-label={a.t('Search products')} placeholder={a.t('Search products, crafts or places')}
            value={a.cur==='resources'?a.q:''}
            onChange={e=>{a.setQ(e.target.value);if(a.cur!=='resources')go('#/shop')}}
            onKeyDown={e=>{if(e.key==='Enter')go('#/shop')}}/>
          <button type="button" className="by-cam" aria-label={a.t('Search with a photo')}
            title={a.t('Search with a photo')} onClick={()=>go('#/shop/photo-search')}>
            <i className="ti ti-camera" aria-hidden="true"></i></button></div>
        <LangSelect/>
        <button className="ib" aria-label={a.t('Switch theme')} title={a.t('Switch theme')}
          onClick={a.toggleTheme}><i className={`ti ti-${a.theme==='dark'?'sun':'moon'}`}></i></button>
        <button className="ib cartb" aria-label={`${a.t('Wishlist')} (${saved})`} title={a.t('Wishlist')}
          onClick={()=>go('#/profile/wishlist')}><i className="ti ti-heart"></i>
          {saved>0&&<span className="cn">{saved}</span>}</button>
        <button className="ib cartb" aria-label={`${a.t('Cart')} (${cart})`} title={a.t('Cart')}
          onClick={()=>go('#/cart')}><i className="ti ti-shopping-cart"></i>
          {cart>0&&<span className="cn">{cart}</span>}</button>
        {!LOGIN_ENABLED||me
          ?<button className={`ib pfb${a.cur==='profile'?' on':''}`} aria-label={a.t('My profile')}
            title={a.t('My profile')} onClick={()=>go('#/profile')}><i className="ti ti-user"></i></button>
          :ready&&<div className="hd-auth">
            <button className="b1" onClick={()=>{rememberBack();go('#/signup')}}>{a.t('Sign up')}</button></div>}
      </div>
      <div className="navwrap"><nav>{NAV.map(n=>n[2]
        ?<a key={n[1]} onClick={()=>goSection(n[2])} role="link" tabIndex={0}
          onKeyDown={e=>{if(e.key==='Enter')goSection(n[2])}}>{a.t(n[1])}</a>
        :<a key={n[1]} className={a.cur===n[0]?'on':''} href={`#/${n[0]}`}>{a.t(n[1])}</a>)}</nav></div>
    </header>
  </>;
}

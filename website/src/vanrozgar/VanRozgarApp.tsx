import {useEffect,useRef,useState} from 'react';
import {pathOf,toInternal,toPublic} from './routes';
import Trail from './Trail';
import './vanrozgar.css';
import {Ctx,Modal,User} from './store';
import {SHOW_BARTER} from './helpers';
import Cart from './Cart';
import Legal from './Legal';
import Profile from './Profile';
import {Lang,tr} from './lang';
import {applyLang} from './translate';
import {useAutoGrid} from './autoGrid';
import SiteFooter from './SiteFooter';
import {AllCommunities,ArtisanStories,ReportProduct} from './Discover';
import {LOGIN_ENABLED} from './buyer/config';
import {Contact,Denied,ErrorPage,FaqPage,Grievance,HowItWorks,NotFound,Offline,OfflineBar} from './Common';
import {SellerBlocked,SellerGuide,SellerNotifications,ShippingLabel} from './seller/More';
import {AdminCalls,AdminNotices,AdminStories} from './admin/More';
import Wishlist from './Wishlist';
import SellLanding from './seller/Landing';
import SellerRegister from './seller/Register';
import SellerStatus from './seller/Status';
import SellerDashboard from './seller/Dashboard';
import SellerProducts from './seller/Products';
import AddProduct from './seller/AddProduct';
import SellerOrders from './seller/Orders';
import SellerOrderDetail from './seller/OrderDetail';
import SellerReturns from './seller/Returns';
import SellerEarnings from './seller/Earnings';
import SellerProfile from './seller/Profile';
import SellerSupport from './seller/Support';
import DevPanel from './seller/DevPanel';
/* The admin side. It has its own address and nothing on the public site links to it.
   Hiding it here is not security: the backend checks the admin role on every call. */
import AdminLogin from './admin/Login';
import AdminDashboard from './admin/Dashboard';
import {SellerApprovals,AllSellers,SellerDetail} from './admin/Sellers';
import {ProductApprovals,ProductDetail} from './admin/Products';
import {AdminOrders,AdminOrderDetail} from './admin/Orders';
import {AdminReturns} from './admin/Returns';
import {AdminPayouts} from './admin/Payouts';
import {AdminTickets} from './admin/Tickets';
import {AdminCommunities} from './admin/Communities';
import {AdminReviews} from './admin/Reviews';
import {AdminReports} from './admin/Reports';
import {AdminSettings} from './admin/Settings';
import {AdminActivity} from './admin/Activity';

/* #/admin/<what>/<id> */
function adminPage(b:string,c:string){
  switch(b){
    /* The team logs in on the same page as everyone else. This old address only forwards there,
       so no part of the site carries a separate admin login. */
    case 'login':return <AdminLogin/>;
    case 'sellers':return c?<SellerDetail id={c}/>:<SellerApprovals/>;
    case 'all-sellers':return c?<SellerDetail id={c}/>:<AllSellers/>;
    case 'products':return c?<ProductDetail id={c}/>:<ProductApprovals/>;
    case 'orders':return c?<AdminOrderDetail id={c}/>:<AdminOrders/>;
    case 'returns':return <AdminReturns/>;
    case 'payouts':return <AdminPayouts/>;
    case 'tickets':return <AdminTickets/>;
    case 'communities':return <AdminCommunities/>;
    case 'reviews':return <AdminReviews/>;
    case 'reports':return <AdminReports/>;
    case 'settings':return <AdminSettings/>;
    case 'calls': return <AdminCalls/>;
    case 'stories': return <AdminStories/>;
    case 'notices': return <AdminNotices/>;
    case 'activity':return <AdminActivity/>;
    default:return <AdminDashboard/>;
  }
}
import PhotoSearch from './PhotoSearch';
import CommunityPage from './CommunityPage';
import SellerPublic from './SellerPublic';
import Checkout from './Checkout';
import {OrderSuccess,PaymentFailed} from './OrderDone';
import {MyOrders,OrderDetail} from './MyOrders';
import BuyerSupport from './BuyerSupport';
import Policies from './Policies';
import {EMPTY,SellerState,loadAll,persist} from './sell/sellerStore';
import Header from './Header';
import Home from './Home';
import Shop from './Resources';
import ProductPage from './Product';
import Barter from './Barter';
import Modals from './Modals';
import Login from './auth/Login';
import {buyerApi} from './buyer/api';
import {adminApi} from './admin/api';
import Signup from './auth/SignupBuyer';
import SellForm from './auth/SellForm';

/* The login stays after a page reload. The server checks the token itself; this is only what the page shows. */
const saved=()=>{try{return JSON.parse(localStorage.getItem('vr-session')||'{}')}catch{return {}}};

const curOf=(h:string)=>h.replace(/^#\/?/,'').split('/')[0]||'';
/* The address bar shows the full path (#/support/policies/terms); the router works on the short
   name (#/terms). A short link is rewritten in place, without adding a step to Back. */
const readHash=()=>{
  const p=pathOf(location.hash),inner=toInternal(p),full=toPublic(inner);
  if(full!==p)history.replaceState(history.state,'','#/'+full);
  return '#/'+inner;
};

export default function VanRozgarApp(){
  const [hash,setHash]=useState(readHash);
  const [role,setRole]=useState<string>(()=>saved().role||'out'),[menu,setMenu]=useState(false),[cat,setCat]=useState('All'),[allP,setAllP]=useState(false);
  const [blk,setBlk]=useState('All'),[srt,setSrt]=useState('Featured'),[q,setQ]=useState(''),[metric,setMetric]=useState('Labour days');
  const [faq,setFaq]=useState(-1),[jt,setJt]=useState('Open jobs'),[sel,setSel]=useState(''),[modal,setModal]=useState<Modal>(null);
  const [theme,setTheme]=useState('light');
  const [lang,setLangS]=useState<Lang>(()=>{try{const l=new URLSearchParams(location.search).get('lang')||localStorage.getItem('vr-lang');return l==='hi'||l==='mr'?l:'en'}catch{return 'en'}});
  const setLang=(l:Lang)=>{setLangS(l);try{localStorage.setItem('vr-lang',l)}catch{}};
  useEffect(()=>{document.documentElement.lang=lang},[lang]);
  useEffect(()=>{applyLang(lang,document.querySelector('.vr'))},[lang]);
  const [user,setUser]=useState<User>(()=>saved().user||{});
  useEffect(()=>{try{localStorage.setItem('vr-session',JSON.stringify({role,user}));if(role==='out'){localStorage.removeItem('vr-token');buyerApi.logout().catch(()=>{});adminApi.logout().catch(()=>{})}}catch{}},[role,user]);
  /* Seller details and products, kept in this browser. See sell/sellerStore.ts for where a server would plug in. */
  const [seller,setSellerS]=useState<SellerState>(()=>{try{return loadAll()}catch{return EMPTY}});
  const setSeller=(f:(p:SellerState)=>SellerState):string=>{
    const next=f(seller);
    try{persist(next)}catch{return 'Could not save: this browser has no room left. Remove a few photos and try again.'}
    setSellerS(next);return '';
  };
  const [msg,setMsg]=useState(''),tt=useRef<any>(0);
  const cur=curOf(hash);
  useAutoGrid();
  useEffect(()=>{if(cur==='barter'&&!SHOW_BARTER)location.hash='#/'},[cur]);
  /* The login and sign-up pages are off for now, so their addresses go to the home page. */
  useEffect(()=>{if(!LOGIN_ENABLED&&(cur==='login'||cur==='signup'))location.hash='#/'},[cur]);
  /* Signing up as a seller is not a separate account any more: every account is a buyer first,
     and selling is asked for from the home page banner or from My profile. */
  useEffect(()=>{if(hash.replace(/^#\/?/,'')==='signup/seller')location.hash='#/signup'},[hash]);
  /* The old Account page is now part of My profile. */
  useEffect(()=>{{const h=hash.replace(/^#\/?/,'');if(h==='account')location.replace('#/profile');else if(h.split('/')[0]==='care')location.replace('#/support'+h.slice(4))}},[hash]);

  /* Leaving the shop clears its filters; arriving at it keeps the category or search just chosen. */
  useEffect(()=>{const f=()=>{const h=readHash();const c=curOf(h);setHash(h);if(c!=='resources'){setSel('');setCat('All');setQ('')}setAllP(false);scrollTo(0,0)};
    addEventListener('hashchange',f);return()=>removeEventListener('hashchange',f)},[]);

  const toast=(t:string)=>{setMsg(t);clearTimeout(tt.current);tt.current=setTimeout(()=>setMsg(''),2600)};
  const swapStart=(v?:string,id?:string)=>{if(role==='gs')setModal({t:'swap',v,id});else toast(role==='out'?'Log in as a Gram Sabha to start a swap.':'Barter is for Gram Sabha accounts.')};

  const [a,b,c]=hash.replace(/^#\/?/,'').split('/');
  const page=a==='admin'?adminPage(b||'',c||''):a==='resources'?<Shop/>:a==='product'?<ProductPage slug={decodeURIComponent(b||'')}/>:a==='sell'?(b==='register'?<SellerRegister/>:b==='status'?<SellerStatus/>:b==='dashboard'?<SellerDashboard/>:b==='products'?(c==='new'?<AddProduct key="new"/>:<SellerProducts/>):b==='product'?<AddProduct key={'edit-'+c} id={c||''}/>:b==='orders'?(c?<SellerOrderDetail id={c}/>:<SellerOrders/>):b==='returns'?<SellerReturns/>:b==='earnings'?<SellerEarnings/>:b==='profile'?<SellerProfile/>:b==='support'?<SellerSupport/>:b==='notifications'?<SellerNotifications/>:b==='guide'?<SellerGuide/>:b==='blocked'?<SellerBlocked/>:b==='label'?<ShippingLabel id={c||''}/>:<SellLanding/>):a==='barter'&&SHOW_BARTER?<Barter/>:a==='cart'?<Cart/>:a==='wishlist'?<Wishlist/>:a==='photo-search'?<PhotoSearch/>:a==='community'?<CommunityPage name={decodeURIComponent(b||'')}/>:a==='seller'?<SellerPublic id={b||''}/>:a==='checkout'?<Checkout/>:a==='order-success'?<OrderSuccess ids={b||''}/>:a==='payment-failed'?<PaymentFailed/>:a==='orders'?(b?<OrderDetail id={b}/>:<MyOrders/>):a==='support'?<BuyerSupport orderId={b}/>:(a==='about'||a==='returns-policy'||a==='shipping-policy')?<Policies kind={a}/>:(a==='terms'||a==='privacy')?<Policies kind={a}/>:a==='communities'?<AllCommunities/>:a==='stories'?<ArtisanStories/>:a==='notifications'?<NotFound/>:a==='report'?<ReportProduct slug={decodeURIComponent(b||'')}/>:a==='faq'?<FaqPage/>:a==='contact'?<Contact/>:a==='grievance'?<Grievance/>:a==='how-it-works'?<HowItWorks/>:a==='seller-terms'?<Policies kind="seller-terms"/>:a==='error'?<ErrorPage/>:a==='offline'?<Offline/>:a==='denied'?<Denied/>:a==='profile'?<Profile/>:(a==='login'||a==='signup')&&!LOGIN_ENABLED?<Home/>:a==='login'?<Login/>:a==='signup'?(b==='villager'&&c==='sell'?<SellForm/>:<Signup/>):a===''?<Home/>:<NotFound/>;

  /* The admin pages carry their own side menu, so the shop header and footer stay off them.
     The login page is its own full-screen card. */
  const admin=a==='admin';
  /* The seller registration page carries its own small header, so the shop header,
     the menu and the footer stay off it. */
  const bare=LOGIN_ENABLED&&(a==='login'||a==='signup')||(admin&&b==='login')||(a==='sell'&&b==='register');
  /* The home page lays out its own full-width bands, so it is not put inside .wrap. */
  const home=a==='';
  const ctx={role,setRole,menu,setMenu,cat,setCat,allP,setAllP,blk,setBlk,srt,setSrt,q,setQ,metric,setMetric,faq,setFaq,jt,setJt,sel,setSel,toast,modal,setModal,
    openP:(k:string)=>{location.hash='#/product/'+k},swapStart,seller,setSeller,theme,user,setUser,toggleTheme:()=>setTheme(theme==='dark'?'light':'dark'),lang,setLang,t:(s:string)=>tr(lang,s),hash,cur};
  return <Ctx.Provider value={ctx}><div className="vr" data-theme={theme}>{bare?page:admin?<main className="wrap">{page}</main>:<><Header/><main className={home?"":"wrap"}>{!home&&<Trail/>}{page}</main><SiteFooter/></>}<OfflineBar/><Modals/><DevPanel/><div id="ts" style={{display:msg?'block':'none'}}>{msg}</div></div></Ctx.Provider>;
}

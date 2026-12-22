import {useEffect,useRef,useState} from 'react';
import './vanrozgar.css';
import {Ctx,Modal,CartLine,User} from './store';
import {SHOW_BARTER} from './helpers';
import Cart from './Cart';
import Legal from './Legal';
import Profile from './Profile';
import {Lang,tr} from './lang';
import {applyLang} from './translate';
import {useAutoGrid} from './autoGrid';
import SiteFooter from './SiteFooter';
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
import {EMPTY,SellerState,loadAll,persist} from './sell/sellerStore';
import Header from './Header';
import Home from './Home';
import Shop from './Resources';
import ProductPage from './Product';
import Barter from './Barter';
import Modals from './Modals';
import {MOCK_REQUESTS,Req} from './requests/mock';
import RequestForm from './requests/RequestForm';
import RequestSent from './requests/RequestSent';
import MyRequests from './requests/MyRequests';
import RequestDetail from './requests/RequestDetail';
import Login from './auth/Login';
import Signup from './auth/Signup';
import BuyerForm from './auth/BuyerForm';
import VillagerForm from './auth/VillagerForm';
import SellForm from './auth/SellForm';
import GramSabhaForm from './auth/GramSabhaForm';

const curOf=(h:string)=>h.replace(/^#\/?/,'').split('/')[0]||'';

export default function VanRozgarApp(){
  const [hash,setHash]=useState(location.hash);
  const [role,setRole]=useState('out'),[menu,setMenu]=useState(false),[cat,setCat]=useState('All'),[allP,setAllP]=useState(false);
  const [blk,setBlk]=useState('All'),[srt,setSrt]=useState('Featured'),[q,setQ]=useState(''),[metric,setMetric]=useState('Labour days');
  const [faq,setFaq]=useState(-1),[jt,setJt]=useState('Open jobs'),[sel,setSel]=useState(''),[modal,setModal]=useState<Modal>(null);
  const [theme,setTheme]=useState('light');
  const [lang,setLangS]=useState<Lang>(()=>{try{const l=new URLSearchParams(location.search).get('lang')||localStorage.getItem('vr-lang');return l==='hi'||l==='mr'?l:'en'}catch{return 'en'}});
  const setLang=(l:Lang)=>{setLangS(l);try{localStorage.setItem('vr-lang',l)}catch{}};
  useEffect(()=>{document.documentElement.lang=lang},[lang]);
  useEffect(()=>{applyLang(lang,document.querySelector('.vr'))},[lang]);
  const [user,setUser]=useState<User>({});
  const [reqs,setReqs]=useState<Req[]>(MOCK_REQUESTS);
  const [wish,setWish]=useState<string[]>([]),[cart,setCart]=useState<CartLine[]>([]);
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

  /* Leaving the shop clears its filters; arriving at it keeps the category or search just chosen. */
  useEffect(()=>{const f=()=>{const c=curOf(location.hash);setHash(location.hash);if(c!=='resources'){setSel('');setCat('All');setQ('')}setAllP(false);scrollTo(0,0)};
    addEventListener('hashchange',f);return()=>removeEventListener('hashchange',f)},[]);

  const toast=(t:string)=>{setMsg(t);clearTimeout(tt.current);tt.current=setTimeout(()=>setMsg(''),2600)};
  const toggleWish=(k:string)=>{const on=wish.includes(k);setWish(w=>on?w.filter(x=>x!==k):[...w,k]);toast(on?'Removed from Wishlist.':'Saved to Wishlist.')};
  const addCart=(k:string,v:string)=>{setCart(c=>c.some(x=>x.k===k&&x.v===v)?c.map(x=>x.k===k&&x.v===v?{...x,n:x.n+1}:x):[...c,{k,v,n:1}]);toast('Added to cart.')};
  const swapStart=(v?:string,id?:string)=>{if(role==='gs')setModal({t:'swap',v,id});else toast(role==='out'?'Log in as a Gram Sabha to start a swap.':'Barter is for Gram Sabha accounts.')};

  const [a,b,c]=hash.replace(/^#\/?/,'').split('/');
  const page=a==='resources'?<Shop/>:a==='product'?<ProductPage slug={decodeURIComponent(b||'')}/>:a==='sell'?(b==='register'?<SellerRegister/>:b==='status'?<SellerStatus/>:b==='dashboard'?<SellerDashboard/>:b==='products'?(c==='new'?<AddProduct/>:<SellerProducts/>):b==='product'?<AddProduct id={c||''}/>:b==='orders'?(c?<SellerOrderDetail id={c}/>:<SellerOrders/>):b==='returns'?<SellerReturns/>:b==='earnings'?<SellerEarnings/>:b==='profile'?<SellerProfile/>:b==='support'?<SellerSupport/>:<SellLanding/>):a==='barter'&&SHOW_BARTER?<Barter/>:a==='request'?(b==='sent'?<RequestSent id={c||''}/>:<RequestForm pid={b||''} village={decodeURIComponent(c||'')}/>):a==='my-requests'?(b?<RequestDetail id={b}/>:<MyRequests/>):a==='cart'?<Cart/>:a==='wishlist'?<Wishlist/>:(a==='terms'||a==='privacy')?<Legal kind={a}/>:a==='profile'?<Profile/>:a==='login'?<Login/>:a==='signup'?(b==='buyer'?<BuyerForm/>:b==='villager'?(c==='sell'?<SellForm/>:<VillagerForm/>):b==='gram-sabha'?<GramSabhaForm/>:<Signup/>):<Home/>;

  const bare=a==='login'||a==='signup';
  const ctx={role,setRole,menu,setMenu,cat,setCat,allP,setAllP,blk,setBlk,srt,setSrt,q,setQ,metric,setMetric,faq,setFaq,jt,setJt,sel,setSel,toast,modal,setModal,
    openP:(k:string)=>{location.hash='#/product/'+k},swapStart,reqs,setReqs,wish,toggleWish,cart,addCart,setCart,seller,setSeller,theme,user,setUser,toggleTheme:()=>setTheme(theme==='dark'?'light':'dark'),lang,setLang,t:(s:string)=>tr(lang,s),hash,cur};
  return <Ctx.Provider value={ctx}><div className="vr" data-theme={theme}>{bare?page:<><Header/><main className="wrap">{page}</main><SiteFooter/></>}<Modals/><DevPanel/><div id="ts" style={{display:msg?'block':'none'}}>{msg}</div></div></Ctx.Provider>;
}

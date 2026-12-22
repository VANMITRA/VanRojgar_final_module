import {useEffect,useState} from 'react';
import ProductCard from './Card';
import {Categories,Communities,Faq,KnowBanner,Sec,SellBanner,Stories} from './HomeSections';
import {FEATURED,bySlug} from './products';
import {useCatalogue} from './catalogue';
import {NeedHelp,useBuyer} from './buyer/ui';
import {LOGIN_ENABLED} from './buyer/config';
import type {ShopProduct} from './buyer/types';

const go=(h:string)=>{location.hash=h};

/* ---- the hero pictures ----------------------------------------------------------
   `crop` is the square of the photo to keep, written in the photo's own pixels, so a
   photo can be cut close to the craft and leave out hands, tables and people. To swap
   a photo: change the file, its real width and height, and the crop. */
type Shot={slug:string;src:string;alt:string;w:number;h:number;crop:{x:number;y:number;s:number}};

/* The big round photo. One photo, one line. */
const BIG:Shot={slug:'odisha-pattachitra-painting',
  src:'/products/odisha-pattachitra-painting-1.webp',
  alt:'A hand-painted Odisha Pattachitra painting',
  w:960,h:1280,crop:{x:90,y:250,s:660}};

/* The photos in the small card in front. They take turns by themselves. */
const MINI:Shot[]=[
  {slug:'jaipur-blue-pottery',src:'/products/jaipur-blue-pottery-1.webp',
   alt:'Blue-and-white Jaipur pottery plates',w:960,h:1280,crop:{x:80,y:400,s:480}},
  {slug:'banjara-oxidised-earrings',src:'/products/banjara-oxidised-earrings-1.webp',
   alt:'Oxidised Banjara earrings',w:960,h:1280,crop:{x:20,y:380,s:660}},
  {slug:'dhokra-brass-statue',src:'/products/dhokra-brass-statue-1.webp',
   alt:'Dhokra brass figures',w:960,h:1280,crop:{x:60,y:380,s:660}},
  {slug:'handwoven-carpet',src:'/products/handwoven-carpet-1.webp',
   alt:'A handwoven carpet with a medallion pattern',w:1280,h:964,crop:{x:660,y:60,s:600}},
];

/* The crop, turned into the size and the offset the photo needs inside its square frame. */
const cropStyle=(p:Shot)=>({width:`${p.w/p.crop.s*100}%`,height:`${p.h/p.crop.s*100}%`,
  left:`${-p.crop.x/p.crop.s*100}%`,top:`${-p.crop.y/p.crop.s*100}%`});

/* How long one photo stays in the small card. */
const MINI_WAIT=5000;

/* The small card in front of the round photo. A photo and the dots, nothing written on
   it. The photos change slowly on their own, and stand still for anyone whose device
   asks for less movement. */
function MiniCard(){
  const [i,setI]=useState(0);
  useEffect(()=>{
    if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
    const t=setInterval(()=>setI(n=>(n+1)%MINI.length),MINI_WAIT);
    return ()=>clearInterval(t);
  },[]);
  const p=MINI[i];
  return <div className="hero2-mini">
    <a className="ph" href={'#/product/'+p.slug} aria-label={p.alt}>
      <img key={p.slug} src={p.src} alt={p.alt} style={cropStyle(p)}
        loading="eager" decoding="async"/></a>
    <div className="hero2-dots">{MINI.map((x,n)=>
      <button key={x.slug} type="button" className={n===i?'on':''} aria-current={n===i}
        aria-label={`Show photo ${n+1} of ${MINI.length}`} onClick={()=>setI(n)}/>)}</div>
  </div>;
}

/* The line drawing along the foot of the hero. It lives in one file,
   public/art/village-line.svg, and is used as a mask so the page can colour it. It is
   a picture only: it sits in its own strip under the hero, never behind any words. */
function VillageBand(){
  return <div className="village" aria-hidden="true"/>;
}

/* 4. The four points under the hero. */
const POINTS:[string,string,string][]=[
  ['hand-finger','Handmade products','Each piece is made by hand, so no two are quite alike.'],
  ['map-pin','Place of origin shown','You see where every piece was made before you buy it.'],
  ['lock','Secure payment','You pay online. Your card details never reach the seller.'],
  ['messages','Support in Hindi and English','Ask us anything from any page and we answer in your language.'],
];

export default function Home(){
  const {map}=useCatalogue();
  /* Logged out: the hero carries the same invitation as the header. */
  const {me,ready}=useBuyer();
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
        {LOGIN_ENABLED&&ready&&!me&&<p className="hero2-login">
          <a href="#/login">Log in</a> or <a href="#/signup">sign up</a> to use your cart and wishlist.</p>}
      </div>
      <div className="hero2-art">
        <div className="hero2-circle" aria-hidden="true"></div>
        <a className="hero2-photo" href={'#/product/'+BIG.slug} aria-label={BIG.alt}>
          <img src={BIG.src} alt={BIG.alt} style={cropStyle(BIG)}
            loading="eager" decoding="async" fetchPriority="high"/></a>
        <MiniCard/>
      </div>
    </section>
    <VillageBand/>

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

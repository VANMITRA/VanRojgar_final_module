import {useEffect,useRef,useState} from 'react';
import {useApp} from './store';
import {R} from './data';
import {SHOW_BARTER,fgs,APK_URL,Pic,S,VIL,nf,sum} from './helpers';
import {CATEGORIES} from './products';
import {useCatalogue} from './catalogue';

const go=(h:string)=>{location.hash=h};
const Head=({t,s,id,c}:{t:string,s?:string,id?:string,c?:boolean})=><div id={id} style={{marginBottom:12,textAlign:c?'center':undefined}}><h2 style={{fontSize:22}}>{t}</h2>{s&&<div className="sub">{s}</div>}</div>;
const Sec=({children}:{children:any})=><section className="sec hs">{children}</section>;

function Promo({bg,eyebrow,title,text,btn,to,img,alt}:{bg:string,eyebrow:string,title:string,text:string,btn:string,to:string,img?:string,alt?:string}){
  return <div className="hs-pb" style={{background:bg}}>
    <div className="hs-pt"><div className="eyebrow">{eyebrow}</div><h3>{title}</h3><p>{text}</p><button className="b1" onClick={()=>go(to)}>{btn} <i className="ti ti-arrow-right"></i></button></div>
    {img&&<div className="hs-pi"><img src={img} alt={alt} loading="lazy" decoding="async"/></div>}
  </div>;
}
function Promos(){
  return <div className="hs-pr">
    {SHOW_BARTER?<Promo bg="var(--band)" eyebrow="For Gram Sabhas" title="Swap what you have for what you need" text="Villages with extra bamboo or fruit can trade with villages that lack it. No money needed." btn="Go to Barter" to="#/barter"/>
    :<Promo bg="var(--band)" eyebrow="For Gram Sabhas and villagers" title="Sell with VanRozgar" text="List what you make and reach buyers across India. Every sale gives work to the village." btn="Sign up" to="#/signup" img="assets/images/promo-sell.jpg" alt="Villagers packing produce to sell"/>}
    <Promo bg="var(--tint)" eyebrow="For drivers and riders" title="Deliver with us" text="Carry goods from villages to buyers and earn on every trip." btn="Deliver with us" to="#/deliver" img="assets/images/promo-deliver.jpg" alt="A delivery partner carrying produce to a buyer"/>
  </div>;
}

/* The Gram Sabhas with the longest plant lists. These are village forest records, not shop listings. */
function ShopVillages(){
  const vs=[...VIL].sort((x,y)=>S[y].length-S[x].length||nf(R[y][1]).localeCompare(nf(R[x][1]))).slice(0,6);
  return <Sec><Head t="Gram Sabhas we work with" s="Villages holding community forest rights in Nashik district."/>
    <div className="fg" style={fgs(vs.length)}>{vs.map(v=><div key={v} className="st hs-v" onClick={()=>go('#/gram-sabha/'+encodeURIComponent(v))}>
      <div className="nm" style={{fontSize:16}}>{v}</div><div className="lc">{R[v][0]}, Nashik</div>
      <div className="lc" style={{margin:'4px 0 8px'}}>{nf(R[v][1])} ha of forest · {nf(R[v][2])} saplings planted</div>
      <button type="button" className="b2" style={{width:'100%',justifyContent:'center'}}>View Gram Sabha</button></div>)}</div></Sec>;
}

/* The eight categories, each with its product count. */
function Groups(){
  const a=useApp();
  const {all}=useCatalogue();
  const open=(name:string)=>{a.setCat(name);a.setQ('');go('#/resources')};
  return <Sec><Head t="Shop by category" s="Pick a category to see everything in it."/>
    <div className="fg" style={fgs(CATEGORIES.length)}>{CATEGORIES.map(c=>{const n=all.filter(p=>p.category===c.name).length;return <div key={c.slug} className="hs-g" onClick={()=>open(c.name)} role="link" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter')open(c.name)}}>
      <div className="im"><Pic src={c.cover} alt={c.name}/></div><div className="gl"><b>{c.name}</b><span>{n} product{n===1?'':'s'}</span></div></div>})}</div></Sec>;
}

const STEPS=[['search','Find','Search or browse the products you want.'],['map-pin','Check','See who made it, where it comes from and the price.'],['shopping-cart','Add to cart','Tap the plus button on each product you want.'],['send','Send a request','Send your request to the seller. No payment on the site.'],['circle-check','Get an answer','The seller accepts, counters or says no. You see it in My requests.'],['truck','Pick up or delivery','Collect it yourself or ask for delivery.']];
function How(){
  return <Sec><Head t="How it works" s="Six simple steps from the maker to you."/>
    <div className="hs-how">{STEPS.map((x,i)=><div key={x[1]} className="st hs-s"><span className="hs-n">{i+1}</span><i className={`ti ti-${x[0]}`}></i><div className="nm" style={{fontSize:15}}>{x[1]}</div><div className="lc">{x[2]}</div></div>)}</div></Sec>;
}

const WHY=[['shield-check','Verified source','Every product is listed by the community that makes it.'],['map-pin','Origin shown','You see the community and the place each piece comes from.'],['tag','Fair price','Prices are shown before you ask. The seller confirms the final amount.'],['users','Work for villages','Every sale gives work and income to a village household.'],['hand-finger','Made by hand','Each piece is made by hand, so no two are exactly alike.'],['messages','Clear answers','You always see the status of your request: pending, counter offer, accepted or rejected.']];
function Why(){
  return <Sec><Head t="Why VanRozgar" s="Why people buy from the village directly."/>
    <div className="fg" style={fgs(WHY.length)}>{WHY.map(x=><div key={x[1]} className="st hs-s"><i className={`ti ti-${x[0]}`}></i><div className="nm" style={{fontSize:15}}>{x[1]}</div><div className="lc">{x[2]}</div></div>)}</div></Sec>;
}

function Count({to}:{to:number}){
  const ref=useRef<HTMLDivElement>(null),[v,setV]=useState(0);
  useEffect(()=>{
    const el=ref.current;if(!el)return;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window)){setV(to);return}
    let raf=0;const io=new IntersectionObserver(es=>{if(!es[0].isIntersecting)return;io.disconnect();const t0=performance.now();
      const tick=(t:number)=>{const p=Math.min(1,(t-t0)/1400);setV(Math.round(to*(1-Math.pow(1-p,3))));if(p<1)raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick)});
    io.observe(el);return()=>{io.disconnect();cancelAnimationFrame(raf)};
  },[to]);
  return <div ref={ref} className="big" style={{fontSize:28}}>{nf(v)}</div>;
}
function Impact(){
  const T:[number,string][]=[[VIL.length,'Gram Sabhas'],[sum(0),'Hectares of community forest'],[sum(1),'Saplings planted'],[sum(2),'Forest ponds built'],[sum(4),'Loose boulder structures'],[sum(5),'Labour days of work']];
  return <Sec><Head t="Our impact" s="Numbers from the records of 14 Gram Sabhas in Nashik district."/>
    <div className="fg" style={fgs(T.length)}>{T.map(x=><div key={x[1]} className="st hs-c"><Count to={x[0]}/><div className="lc">{x[1]}</div></div>)}</div>
    <div style={{marginTop:12}}><button className="b2" onClick={()=>go('#/impact')}>See all our impact <i className="ti ti-arrow-right"></i></button></div></Sec>;
}

function Sell(){
  const L=[['Sign up','Register your Gram Sabha or yourself as a CFR villager. We check your details.','#/signup/gram-sabha'],['List what you make','Add the products you can supply and about how many.','#/signup/villager/sell'],['Get requests','Buyers send requests. You accept, counter or say no, then hand over the goods.','#/signup']];
  return <Sec><Head t="Sell with VanRozgar" s="Three steps to reach buyers across India."/>
    <div className="fg" style={fgs(L.length)}>{L.map((x,i)=><div key={x[0]} className="st hs-s"><span className="hs-n">{i+1}</span><div className="nm" style={{fontSize:15}}>{x[0]}</div><div className="lc" style={{marginBottom:10}}>{x[1]}</div><button type="button" className="b1" onClick={()=>go(x[2])}>Sign up</button></div>)}</div></Sec>;
}

const FAQ=[['Who sells on VanRozgar?','Gram Sabhas, CFR villagers and artisan communities. Every seller is checked before they list anything.'],['Do I pay on the site?','No. You send a request. The seller answers it and confirms the final amount with you.'],['What does the price mean?','It is the price of the piece shown on the card, in rupees. Prices are shown before you ask.'],['How much stock is there?','Where a seller has given a quantity, you see it on the product page. Where the line shows a dash, the seller has not entered one yet.'],['Are the pieces identical?','No. Everything is made by hand, so colours, size and finish vary a little from piece to piece.'],['What if the seller offers less?','You get a counter offer in My requests. You can accept it or decline it.'],['Can I pick it up myself?','Yes. Choose pick-up in the request form, or ask for delivery to your address.'],['How do I follow my request?','Open My requests from the Account menu. You see every request and its status.'],['How do I sell my products?','Sign up as a Gram Sabha or CFR villager, then list what you make. The Sell with VanRozgar steps above show how.']];
function Faq(){
  const [o,setO]=useState(0);
  return <Sec><Head c id="faq" t="Questions people ask" s="Quick answers. Tap a question to open it."/>
    <div style={{maxWidth:820,margin:'0 auto'}}>{FAQ.map((f,i)=><div key={f[0]} style={{borderBottom:'1px solid var(--bd)',padding:'10px 0'}}>
      <button type="button" className="hs-q" aria-expanded={o===i} onClick={()=>setO(o===i?-1:i)}><span>{f[0]}</span><i className={`ti ti-chevron-${o===i?'up':'down'}`}></i></button>
      {o===i&&<div className="lc" style={{marginTop:6,fontSize:13.5}}>{f[1]}</div>}</div>)}</div></Sec>;
}

function AppBand(){
  return <div className="band hs-app" style={{margin:'0 calc(-1 * var(--gut))',padding:'28px var(--gut)'}}><div className="row" style={{justifyContent:'space-between',alignItems:'center'}}>
    <div><h2 style={{fontSize:22}}>Get the VanRozgar app</h2><p style={{margin:'4px 0 0'}}>Shop and follow your requests from your phone.</p></div>
    <a className="b1" style={{textDecoration:'none',display:'inline-flex',alignItems:'center',gap:6,height:40,padding:'0 18px',borderRadius:8}} href={APK_URL}><i className="ti ti-download"></i> Download the app</a></div></div>;
}

export default function HomeSections(){
  return <><Promos/><Groups/><ShopVillages/><How/><Why/><Impact/><Sell/><Faq/><AppBand/></>;
}

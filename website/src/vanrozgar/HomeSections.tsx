import {useState} from 'react';
import {useApp} from './store';
import {fgs,Pic} from './helpers';
import {CATEGORIES} from './products';
import {useCatalogue} from './catalogue';

const go=(h:string)=>{location.hash=h};
const Head=({t,s,id,c}:{t:string,s?:string,id?:string,c?:boolean})=><div id={id} style={{marginBottom:12,textAlign:c?'center':undefined}}><h2 style={{fontSize:22}}>{t}</h2>{s&&<div className="sub">{s}</div>}</div>;
const Sec=({children}:{children:any})=><section className="sec hs">{children}</section>;

/* The eight categories, each with its product count. */
function Groups(){
  const a=useApp();
  const {all}=useCatalogue();
  const open=(name:string)=>{a.setCat(name);a.setQ('');go('#/resources')};
  return <Sec><Head t="Shop by category" s="Pick a category to see everything in it."/>
    <div className="fg" style={fgs(CATEGORIES.length)}>{CATEGORIES.map(c=>{const n=all.filter(p=>p.category===c.name).length;return <div key={c.slug} className="hs-g" onClick={()=>open(c.name)} role="link" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter')open(c.name)}}>
      <div className="im"><Pic src={c.cover} alt={c.name}/></div><div className="gl"><b>{c.name}</b><span>{n} product{n===1?'':'s'}</span></div></div>})}</div></Sec>;
}

const WHY=[['shield-check','Verified source','Every product is listed by the community that makes it.'],['map-pin','Origin shown','You see the community and the place each piece comes from.'],['tag','Fair price','Prices are shown before you ask. The seller confirms the final amount.'],['users','Work for villages','Every sale gives work and income to a village household.'],['hand-finger','Made by hand','Each piece is made by hand, so no two are exactly alike.'],['messages','Clear answers','You always see the status of your request: pending, counter offer, accepted or rejected.']];
function Why(){
  return <Sec><Head t="Why VanRozgar" s="Why people buy from the village directly."/>
    <div className="fg" style={fgs(WHY.length)}>{WHY.map(x=><div key={x[1]} className="st hs-s"><i className={`ti ti-${x[0]}`}></i><div className="nm" style={{fontSize:15}}>{x[1]}</div><div className="lc">{x[2]}</div></div>)}</div></Sec>;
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

export default function HomeSections(){
  return <><Groups/><Why/><Sell/><Faq/></>;
}

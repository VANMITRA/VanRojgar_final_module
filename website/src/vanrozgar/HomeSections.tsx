import {useState} from 'react';
import {useApp} from './store';
import {Pic,goSection} from './helpers';
import {CATEGORIES,communityOf} from './products';
import {useCatalogue} from './catalogue';
import {artisanStories} from './buyer/api';
import {goLogin} from './auth/back';

const go=(h:string)=>{location.hash=h};

/* One section: a heading, an optional line under it and an optional link on the right. */
export function Sec({id,t,s,more,moreTo,centre,children}:
  {id?:string,t:string,s?:string,more?:string,moreTo?:()=>void,centre?:boolean,children:any}){
  return <section id={id} className={`sx${centre?' sx-c':''}`}>
    <div className="sx-h"><div><h2>{t}</h2>{s&&<div className="sub">{s}</div>}</div>
      {more&&<a className="sx-more" role="link" tabIndex={0} onClick={moreTo}
        onKeyDown={e=>{if(e.key==='Enter')moreTo?.()}}>{more} <i className="ti ti-arrow-right" aria-hidden="true"></i></a>}
    </div>{children}</section>;
}

/* 5. The eight categories, as large round pictures. The count is the real number in each. */
export function Categories(){
  const a=useApp();
  const {all}=useCatalogue();
  const open=(name:string)=>{a.setCat(name);a.setQ('');go('#/shop')};
  return <Sec id="cats" t="Shop by category" s="Every piece is grouped by what it is."
    more="View all" moreTo={()=>{a.setCat('All');a.setQ('');go('#/shop')}}>
    <div className="cats8">{CATEGORIES.map(c=>{
      const n=all.filter(p=>p.category===c.name).length;
      return <button key={c.slug} type="button" className="cat8" onClick={()=>open(c.name)}>
        <div className="ph"><Pic src={c.cover} alt={c.name}/></div>
        <b>{c.name}</b><span>{`${n} ${n===1?'product':'products'}`}</span></button>;})}
    </div></Sec>;
}

/* 8. Communities whose work is on sale. Only the community names the sellers gave us. */
export function Communities(){
  const {all}=useCatalogue();
  const names=[...new Set(all.map(p=>communityOf(p)).filter(Boolean) as string[])].slice(0,8);
  if(!names.length)return null;
  return <Sec id="communities" t="Communities"
    s="The artisan communities whose work is on VanRozgar."
    more="View all" moreTo={()=>go('#/communities')}>
    <div className="com-grid com-fit" style={{'--n':Math.min(4,names.length)} as any}>{names.map(n=>{
      const mine=all.filter(p=>communityOf(p)===n);
      return <button key={n} type="button" className="com"
        onClick={()=>go('#/communities/'+encodeURIComponent(n))}>
        <div className="ph"><Pic src={mine[0]?.images[0]} alt={n}/></div>
        <b>{n}</b><span>{`${mine.length} ${mine.length===1?'product':'products'}`}</span></button>;})}
    </div></Sec>;
}

/* 9. Artisan stories. Only what a seller wrote about themselves: where there are none,
   the whole section stays away. Nothing here is written for them. */
export function Stories(){
  const list=artisanStories().slice(0,3);
  if(!list.length)return null;
  return <Sec t="Artisan stories" s="In the words of the people who make the work."
    more="View all" moreTo={()=>go('#/communities/stories')}>
    <div className="com-grid" style={{gridTemplateColumns:`repeat(${Math.min(3,list.length)},minmax(0,1fr))`}}>
      {list.map(s=><div key={s.id} className="story">
        <q>{s.story}</q>
        <div className="who"><b>{s.name}</b>{[s.craft,s.place].filter(Boolean).join(' \u00b7 ')}</div>
      </div>)}</div></Sec>;
}

/* 7 and 10. The two banners. */
export function KnowBanner(){
  return <div className="banner banner-green"><div className="banner-in">
    <div><h2>Know the hands behind the craft</h2>
      <p className="know-p">Every piece is made by a person, in a place, in the community whose work you are buying.</p></div>
    <div><button className="b1" onClick={()=>go('#/communities')}>See the communities</button></div>
  </div></div>;
}
/* One of the only two ways to start selling; the other is inside My profile.
   Logged out, the login page comes first, and the form then opens with that mobile number. */
export function SellBanner(){
  const a=useApp();
  const start=()=>{if(a.role==='out')goLogin('#/profile/sell/register');else go('#/profile/sell/register')};
  return <div className="banner banner-beige banner-sell"><div className="banner-in">
    <div><h2>Are you an artisan? Register as a seller</h2>
      <p>List what you make, set your own price and reach buyers across India.
        Your account stays the same, and you can still buy.</p></div>
    <div><button className="b1" onClick={start}>Register as a seller</button></div>
  </div></div>;
}

const FAQ=[
  ['Who sells on VanRozgar?','Artisans, artisan communities and Gram Sabhas. Every seller is checked by our team before anything of theirs is listed.'],
  ['How do I pay?','You pay online when you place the order. The price you see on the product page is the price you pay, plus delivery, shown before you confirm.'],
  ['Where does each piece come from?','The place is written on every product card and product page. Where the seller has told us the community, that is shown too.'],
  ['Are the pieces identical?','No. Everything is made by hand, so colour, size and finish vary a little from piece to piece.'],
  ['What if something arrives damaged or wrong?','Ask for a return within 7 days of delivery and send a photo. We check it and refund you.'],
  ['Can I cancel an order?','Yes, until the seller has packed it. Open My orders and choose cancel.'],
  ['How do I follow my order?','Open My orders from your profile. Every step is shown there, from packed to delivered.'],
  ['In which languages can I get help?','Hindi and English. Open Need help from any page and we will answer.'],
];
export function Faq(){
  const [o,setO]=useState(0);
  return <Sec id="faq" centre t="Questions people ask" s="Tap a question to open it.">
    <div style={{maxWidth:820,margin:'0 auto',textAlign:'left'}}>{FAQ.map((f,i)=>
      <div key={f[0]} style={{borderBottom:'1px solid var(--line)',padding:'var(--s2) 0'}}>
        <button type="button" className="hs-q" aria-expanded={o===i} onClick={()=>setO(o===i?-1:i)}>
          <span>{f[0]}</span><i className={`ti ti-chevron-${o===i?'up':'down'}`} aria-hidden="true"></i></button>
        {o===i&&<div className="sub" style={{margin:'0 0 var(--s3)'}}>{f[1]}</div>}</div>)}
    </div></Sec>;
}

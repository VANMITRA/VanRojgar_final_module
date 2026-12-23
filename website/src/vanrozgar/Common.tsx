import {useEffect,useState} from 'react';
import {CARE_EMAIL,GRIEVANCE,HELP,TOPICS,topicName} from './help';
import {COMMISSION_PERCENT} from './seller/config';

const go=(h:string)=>{location.hash=h};

/* #/how-it-works — the same three sides the build document describes. */
const STEPS:[string,string,string][]=[
  ['user-plus','The artisan registers','A seller signs up with their own phone number and tells us about their craft. Our team checks the details before they can list anything.'],
  ['camera','Products are listed with real photos','Four ordinary photos and one taken live with the camera, so nothing can be copied off the internet. Our team approves every product before it reaches the shop.'],
  ['shopping-cart','You order online','You pay online. There is no cash on delivery. You can cancel for 48 hours, as long as the seller has not packed it yet.'],
  ['package','The seller packs it','The seller has 24 hours to accept and 3 days to pack, and sends photos of the parcel before and after closing.'],
  ['truck','It reaches you','A courier carries it. Your order page shows every step. If it arrives damaged or wrong, tell us within 48 hours with a photo.'],
  ['cash','The artisan is paid','After delivery and the return window, the money goes to the seller\u2019s bank account. They receive the full amount they asked for.'],
];
export function HowItWorks(){
  return <section style={{maxWidth:860,margin:'24px auto'}}>
    <h1>How it works</h1>
    <div className="sub">From the artisan\u2019s workshop to your door, and the money back again.</div>
    <div className="by-box">
      {STEPS.map(([i,t,s],n)=><div key={t} className="point" style={{marginBottom:16}}>
        <i className={`ti ti-${i}`} aria-hidden="true"></i>
        <div><b>{n+1}. {t}</b><span>{s}</span></div></div>)}
    </div>
    <div className="by-box"><h3>What the price means</h3>
      <p style={{margin:0}}>The seller sets the amount they want. We add {COMMISSION_PERCENT}% on top and that is the price you see.
        For an amount of &#8377;900 the buyer pays &#8377;990 and the seller receives &#8377;900. Delivery is shown
        separately at checkout, before you pay.</p></div>
    <div className="row" style={{gap:10,marginTop:16}}>
      <button className="b1" onClick={()=>go('#/resources')}>Shop now</button>
      <button className="b2" onClick={()=>go('#/profile')}>Register as a seller</button></div>
  </section>;
}

/* #/faq — every question, grouped by topic, with a search. */
export function FaqPage(){
  const [q,setQ]=useState(''),[open,setOpen]=useState('');
  const s=q.trim().toLowerCase();
  const list=s?HELP.filter(([,a,b])=>(a+' '+b).toLowerCase().includes(s)):HELP;
  return <section style={{maxWidth:860,margin:'24px auto'}}>
    <h1>Questions people ask</h1>
    <div className="sub">Tap a question to open it. If your question is not here, customer care will answer it.</div>
    <div className="search" style={{maxWidth:520,marginBottom:16}}>
      <i className="ti ti-search" aria-hidden="true"></i>
      <input aria-label="Search questions" placeholder="Search questions" value={q}
        onChange={e=>setQ(e.target.value)}/></div>
    {!list.length?<div className="by-box"><div className="sub" style={{margin:0}}>
      Nothing matched. <a href="#/care">Write to customer care</a> and we will answer.</div></div>
    :TOPICS.map(([k,name])=>{
      const rows=list.filter(h=>h[0]===k);
      if(!rows.length)return null;
      return <div key={k} className="by-box"><h3>{name}</h3>
        {rows.map(([,question,answer])=><div key={question} style={{borderBottom:'1px solid var(--line)',padding:'var(--s2) 0'}}>
          <button type="button" className="hs-q" aria-expanded={open===question}
            onClick={()=>setOpen(open===question?'':question)}>
            <span>{question}</span><i className={`ti ti-chevron-${open===question?'up':'down'}`} aria-hidden="true"></i></button>
          {open===question&&<div className="sub" style={{margin:'0 0 8px'}}>{answer}</div>}</div>)}
      </div>;})}
    <div className="row" style={{gap:10,marginTop:8}}>
      <button className="b1" onClick={()=>go('#/care')}>Customer care</button>
      <button className="b2" onClick={()=>go('#/grievance')}>Grievance officer</button></div>
  </section>;
}

/* #/contact — only what we really have. No phone number until one is given. */
export function Contact(){
  return <section style={{maxWidth:760,margin:'24px auto'}}>
    <h1>Contact us</h1>
    <div className="sub">The quickest way to reach us is customer care, because your message gets a number you can follow.</div>
    <div className="by-box"><h3>Write to us</h3>
      <div className="sl-row"><span>Email</span><b><a href={`mailto:${CARE_EMAIL}`}>{CARE_EMAIL}</a></b></div>
      <div className="sl-row"><span>Company</span><b>TrebTech Pvt. Ltd.</b></div>
      <div className="sl-row"><span>Registered address</span><b>[address to be given]</b></div>
      <div className="sl-row"><span>Phone</span><b>[phone number to be given]</b></div>
      <div className="sl-help">We answer by email. A phone number will be shown here once we have one.</div>
      <div className="row" style={{gap:10,marginTop:12}}>
        <button className="b1" onClick={()=>go('#/care')}>Raise a complaint</button>
        <button className="b2" onClick={()=>go('#/faq')}>Read the questions</button></div>
    </div>
    <div className="by-box"><h3>For artisans</h3>
      <p style={{margin:'0 0 10px'}}>If you make something by hand and want to sell it, start here. Registering and listing are free.</p>
      <button className="b2" onClick={()=>go('#/profile')}>Register as a seller</button></div>
  </section>;
}

/* #/grievance — the officer the rules require us to name. */
export function Grievance(){
  return <section style={{maxWidth:760,margin:'24px auto'}}>
    <h1>Grievance officer</h1>
    <div className="sub">If customer care has not settled your complaint, write to the officer named here.</div>
    <div className="by-draft">The name and post below are placeholders until the company gives us the officer\u2019s details.</div>
    <div className="by-box">
      <div className="sl-row"><span>Name</span><b>{GRIEVANCE.name}</b></div>
      <div className="sl-row"><span>Post</span><b>{GRIEVANCE.post}</b></div>
      <div className="sl-row"><span>Email</span><b><a href={`mailto:${GRIEVANCE.email}`}>{GRIEVANCE.email}</a></b></div>
      <div className="sl-row"><span>Phone</span><b>{GRIEVANCE.phone}</b></div>
      <div className="sl-row"><span>Working hours</span><b>Monday to Saturday</b></div>
    </div>
    <div className="by-box"><h3>How long we take</h3>
      <div className="sl-row"><span>We say we have got your complaint</span><b>Within 24 hours</b></div>
      <div className="sl-row"><span>We settle it</span><b>Within one month</b></div>
      <div className="sl-help">Please send your complaint number, so the officer can see everything that has happened.</div>
    </div>
    <button className="b1" onClick={()=>go('#/care')}>Open customer care</button>
  </section>;
}

/* A plain message page, used for the four states below. */
function State({icon,title,text,actions}:{icon:string,title:string,text:string,actions:any}){
  return <section style={{maxWidth:560,margin:'48px auto',textAlign:'center'}}>
    <i className={`ti ti-${icon}`} style={{fontSize:44,color:'var(--gold)'}} aria-hidden="true"></i>
    <h1 style={{marginTop:'var(--s4)'}}>{title}</h1>
    <p className="sub" style={{margin:'0 auto var(--s5)',maxWidth:'44ch'}}>{text}</p>
    <div className="row" style={{gap:10,justifyContent:'center'}}>{actions}</div>
  </section>;
}

export function NotFound(){
  return <State icon="map-search" title="We could not find that page"
    text="The link may be old, or the address may have a small mistake in it."
    actions={<><button className="b1" onClick={()=>go('#/')}>Go to the home page</button>
      <button className="b2" onClick={()=>go('#/resources')}>Open the shop</button></>}/>;
}
export function ErrorPage({msg}:{msg?:string}){
  return <State icon="alert-triangle" title="Something went wrong"
    text={msg||'This is our fault, not yours. Please try again in a moment.'}
    actions={<><button className="b1" onClick={()=>location.reload()}>Try again</button>
      <button className="b2" onClick={()=>go('#/care')}>Tell us about it</button></>}/>;
}
export function Denied(){
  return <State icon="lock" title="You cannot open this page"
    text="This page is for a different kind of account. If you think this is a mistake, write to us."
    actions={<><button className="b1" onClick={()=>go('#/')}>Go to the home page</button>
      <button className="b2" onClick={()=>go('#/care')}>Ask us why</button></>}/>;
}
export function Offline(){
  return <State icon="wifi-off" title="You are not connected"
    text="Check your mobile data or wifi. Nothing you typed has been lost."
    actions={<button className="b1" onClick={()=>location.reload()}>Try again</button>}/>;
}

/* A thin strip that appears by itself whenever the connection drops. */
export function OfflineBar(){
  const [off,setOff]=useState(typeof navigator!=='undefined'&&navigator.onLine===false);
  useEffect(()=>{
    const on=()=>setOff(false),down=()=>setOff(true);
    addEventListener('online',on);addEventListener('offline',down);
    return()=>{removeEventListener('online',on);removeEventListener('offline',down)};
  },[]);
  if(!off)return null;
  return <div className="by-offline" role="status">
    <i className="ti ti-wifi-off" aria-hidden="true"></i> You are not connected. We will keep what you typed.</div>;
}

export const HELP_TOPICS=TOPICS;
export {topicName};

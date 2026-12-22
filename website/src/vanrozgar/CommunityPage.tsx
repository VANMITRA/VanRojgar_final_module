import {Foot} from './helpers';
import ProductCard from './Card';
import {useCatalogue} from './catalogue';
import {Empty,NeedHelp} from './buyer/ui';

/* #/community/<name> — one page for a community, shared by every seller from it.
   Only facts the sellers gave us are shown. The team writes the rest; we never invent history. */
export default function CommunityPage({name}:{name:string}){
  const {all}=useCatalogue();
  const mine=all.filter(p=>p.community===name);
  const places=[...new Set(mine.map(p=>p.location).filter(Boolean))];
  const cats=[...new Set(mine.map(p=>p.category))];
  const sellers=[...new Set(mine.map(p=>p.sellerName).filter(Boolean) as string[])];

  if(!mine.length)return <div style={{padding:'20px 0'}}>
    <Empty icon="users" title="We do not have a page for this community yet"
      text="The VanRozgar team writes each community page by hand, and checks every fact first."
      action={<button className="b1" onClick={()=>{location.hash='#/resources'}}>Back to the shop</button>}/><Foot/></div>;

  return <div style={{padding:'20px 0 0'}}>
    <div className="lc" style={{marginBottom:6}}><a href="#/" style={{color:'inherit'}}>Home</a> &rsaquo; <a href="#/resources" style={{color:'var(--or)'}}>Shop</a> &rsaquo; {name}</div>
    <h1 style={{fontSize:28,margin:'0 0 4px'}}>The {name} community</h1>
    <div className="sub">{mine.length} product{mine.length>1?'s':''} on VanRozgar{places.length?`, from ${places.slice(0,3).join(' \u00B7 ')}`:''}.</div>

    <div className="by-box" style={{marginTop:12}}>
      <h3>What they are known for making</h3>
      <div className="row" style={{gap:6,flexWrap:'wrap'}}>{cats.map(c=><span key={c} className="sl-chip sl-n">{c}</span>)}</div>
      <div className="sub" style={{marginTop:10}}>The full community page, with their culture and way of life, is written by the VanRozgar team from what the sellers tell us. It is checked before it is published.</div>
    </div>

    {sellers.length>0&&<div className="by-box"><h3>Sellers from this community</h3>
      <div className="row" style={{gap:6,flexWrap:'wrap'}}>{sellers.map(s=><span key={s} className="sl-chip sl-g">{s}</span>)}</div></div>}

    <div className="sec"><h2>All their products</h2>
      <div className="g4" style={{marginTop:12}}>{mine.map(p=><ProductCard key={p.slug} p={p}/>)}</div></div>
    <NeedHelp/><Foot/>
  </div>;
}

import {useApp} from './store';
import HeroBanner from './HeroBanner';
import HomeSections from './HomeSections';
import ProductCard from './Card';
import {fgs,APK_URL,Pic,Foot} from './helpers';
import {CATEGORIES,FEATURED,bySlug} from './products';

export default function Home(){
  const a=useApp();
  const go=(h:string)=>{location.hash=h};
  const openCat=(name:string)=>{a.setCat(name);a.setQ('');go('#/resources')};
  return <>
    <HeroBanner eager cls="hb-up" src="assets/images/hero-home.jpg" alt="Three villagers holding baskets of awla, tamarind and mangoes in a forest"><div className="eyebrow">From traditional villages to your home</div><h1>Authentic handmade goods, direct from India’s artisan communities.</h1><p style={{margin:'0 0 16px'}}>Discover crafts made by hand, see where each piece comes from and transparent pricing, and purchase direct. Every sale empowers a village community.</p>
      <div className="row" style={{marginBottom:14}}><button className="b1" onClick={()=>go('#/resources')}>Shop all products <i className="ti ti-arrow-right"></i></button><a className="b2" style={{textDecoration:'none',display:'inline-flex',alignItems:'center',gap:6,height:36,padding:'0 14px',borderRadius:8}} href={APK_URL} onClick={e=>{if(APK_URL==='#'){e.preventDefault();a.toast('The APK link is coming soon.')}}}><i className="ti ti-download"></i> Get the mobile app</a></div>
      <div className="row" style={{gap:16,fontSize:13}}><span><i className="ti ti-shield-check" style={{color:'var(--g)'}}></i> Verified source</span><span><i className="ti ti-map-pin" style={{color:'var(--g)'}}></i> Origin shown</span><span><i className="ti ti-tag" style={{color:'var(--g)'}}></i> Fair pricing</span></div></HeroBanner>

    <div className="circ">{CATEGORIES.map(c=><div key={c.slug} onClick={()=>openCat(c.name)} role="link" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter')openCat(c.name)}}><div className="c"><Pic src={c.cover} alt={c.name}/></div>{c.name}</div>)}
      <div onClick={()=>{a.setCat('All');go('#/resources')}} role="link" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter')go('#/resources')}}><div className="c" style={{background:'var(--tint)',fontSize:26,color:'var(--or)'}}><i className="ti ti-dots"></i></div>All products</div></div>

    <div className="row" style={{justifyContent:'space-between',marginBottom:8}}><h2>Featured products</h2><a style={{color:'var(--or)',cursor:'pointer'}} onClick={()=>go('#/resources')}>Explore more <i className="ti ti-arrow-right"></i></a></div>
    <div className="fg" style={fgs(FEATURED.length)}>{FEATURED.map(s=><ProductCard key={s} p={bySlug[s]}/>)}</div>
    <div style={{textAlign:'center',padding:'20px 0 4px'}}><button className="b1" style={{padding:'0 24px'}} onClick={()=>go('#/resources')}>Explore all products <i className="ti ti-arrow-right"></i></button></div><HomeSections/><Foot/>
  </>;
}

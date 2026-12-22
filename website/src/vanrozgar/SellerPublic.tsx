import {Foot} from './helpers';
import ProductCard from './Card';
import {useCatalogue} from './catalogue';
import {sellerApi} from './seller/api';
import {Empty,ErrBox,Loading,NeedHelp,useAsync} from './buyer/ui';

/* #/seller/<id> — what a buyer may see about a seller.
   Never the phone number, full address, bank details or PAN (Section 3.10). */
export default function SellerPublic({id}:{id:string}){
  const {all}=useCatalogue();
  const {data:s,err,busy,reload}=useAsync(()=>sellerApi.me(),[id]);
  const mine=all.filter(p=>p.sellerId===id);
  if(busy)return <Loading what="Opening the seller"/>;
  if(err)return <ErrBox msg={err} retry={reload}/>;
  if(!s||s.id!==id)return <div style={{padding:'20px 0'}}>
    <Empty icon="user" title="We could not find this seller"
      action={<button className="b1" onClick={()=>{location.hash='#/resources'}}>Back to the shop</button>}/><Foot/></div>;

  return <div style={{padding:'20px 0 0'}}>
    <div className="lc" style={{marginBottom:6}}><a href="#/resources" style={{color:'var(--or)'}}>Shop</a> &rsaquo; Seller</div>
    <h1 style={{fontSize:28,margin:'0 0 4px'}}>{s.businessName||s.fullName}</h1>
    <div className="sub">{s.craftType} &middot; {s.district}, {s.state}</div>
    <div className="row" style={{gap:8,marginTop:8}}>
      {/* The badge is shown only for a seller the admin has approved. No rating is shown
          here, because a seller rating is not something we have. */}
      {s.status==='approved'&&s.badge&&<span className="sl-chip sl-g"><i className="ti ti-rosette-discount-check" aria-hidden="true"></i> {s.badge}</span>}
    </div>

    {s.story&&<div className="by-box" style={{marginTop:12}}><h3>Their story</h3><p style={{margin:0}}>{s.story}</p></div>}

    {s.hasCommunity&&s.community?.name&&<div className="by-box">
      <h3>Community</h3>
      <p style={{margin:0}}>{s.community.name}{s.community.livesIn?`, ${s.community.livesIn}`:''}. <a href={'#/community/'+encodeURIComponent(s.community.name)} style={{color:'var(--or)'}}>Know more about the community</a></p></div>}

    <div className="by-box"><h3>Contact</h3>
      <div className="sub">Questions go through VanRozgar, so no one has to give out a phone number. Use the Need help? button and we will pass it on.</div>
      <button type="button" className="b2" style={{marginTop:8}} onClick={()=>{location.hash='#/support'}}>Ask VanRozgar</button></div>

    <div className="sec"><h2>Their products</h2>
      {mine.length?<div className="g4" style={{marginTop:12}}>{mine.map(p=><ProductCard key={p.slug} p={p}/>)}</div>
        :<div className="sub">Nothing is on sale from this seller right now.</div>}</div>
    <NeedHelp/><Foot/>
  </div>;
}

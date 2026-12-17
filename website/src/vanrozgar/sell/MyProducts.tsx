import {useEffect} from 'react';
import {useApp} from '../store';
import {Foot} from '../helpers';
import {STATUS_LABEL,ProductStatus,SellerProduct} from './sellerStore';
import './sell.css';

const Chip=({s}:{s:ProductStatus})=><span className={`sp-st ${s}`}>{STATUS_LABEL[s]}</span>;

export default function MyProducts(){
  const a=useApp();
  useEffect(()=>{if(a.role==='out'){a.toast('Log in to see your products.');location.hash='#/login'}},[a.role]);
  if(a.role==='out')return null;
  const {profile,products}=a.seller;
  const count=(s:ProductStatus)=>products.filter(p=>p.status===s).length;
  const line=(p:SellerProduct)=>[p.category,`${p.stock} ${p.unit}`,p.madeToOrder?`made to order in ${p.daysToMake} days`:''].filter(Boolean).join(' · ');

  return <div className="rq-page">
    <div className="rq-crumb">Account › My products</div>
    <div className="row" style={{justifyContent:'space-between',alignItems:'flex-start'}}>
      <div><h1>My products</h1><div className="sub">{products.length?`${products.length} product${products.length===1?'':'s'} · ${count('pending')} pending review · ${count('live')} live`:'Nothing registered yet.'}</div></div>
      <button type="button" className="b1" onClick={()=>{location.hash='#/sell/register'}}><i className="ti ti-plus"></i> Add another product</button></div>

    {profile&&<div className="rq-card" style={{marginBottom:12}}>
      <h2 style={{fontSize:15}}>Seller details</h2>
      <div className="kv"><span>Name</span><span>{profile.brand?`${profile.fullName} (${profile.brand})`:profile.fullName}</span></div>
      <div className="kv"><span>Community</span><span>{profile.community}</span></div>
      <div className="kv"><span>Pickup from</span><span>{profile.village}, {profile.state} – {profile.pincode}</span></div>
      <div className="kv"><span>Paid to</span><span>{profile.upi||(profile.bankAcc?`A/c ending ${profile.bankAcc.slice(-4)} · ${profile.ifsc}`:'Not added yet')}</span></div>
    </div>}

    {products.length?products.map(p=><div key={p.id} className="sp-it">
      <div className="sp-th">{p.images[0]?<img src={p.images[0]} alt={p.name}/>:<div className="noimg" aria-hidden="true"><i className="ti ti-photo"></i></div>}</div>
      <div style={{flex:1,minWidth:0}}>
        <b style={{fontWeight:500,color:'var(--h)'}}>{p.name}</b>
        <div style={{fontSize:12.5,color:'var(--mut)'}}>{line(p)}</div>
        <div style={{fontSize:12.5,color:'var(--mut)'}}>{p.id} · added {new Date(p.createdAt).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}</div>
      </div>
      <div style={{textAlign:'right'}}>
        <div className="pc">&#8377;{p.mrp.toLocaleString('en-IN')}</div>
        <div className="lc">you get &#8377;{p.price.toLocaleString('en-IN')}</div>
      </div>
      <Chip s={p.status}/>
    </div>)
    :<div className="rq-card" style={{textAlign:'center'}}>
      <div style={{color:'var(--mut)',marginBottom:10}}>You have not registered a product yet.</div>
      <button type="button" className="b1" onClick={()=>{location.hash='#/sell/register'}}>Register your product</button></div>}

    {count('pending')>0&&<div className="rq-hint" style={{marginTop:10}}>Products waiting for review are not shown in the shop yet. Our team checks them within 2–3 days.</div>}
    <Foot/>
  </div>;
}

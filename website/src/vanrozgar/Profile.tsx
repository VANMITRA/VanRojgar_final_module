import {ReactNode,useEffect,useState} from 'react';
import {sellerApi} from './seller/api';
import type {Seller as SellerRec} from './seller/types';
import {LOGIN_ENABLED} from './buyer/config';
import {useApp} from './store';
import {Foot,RN,prod} from './helpers';
import {StatusChip,useNeedLogin} from './requests/common';
import {useCartCount,useWish} from './buyer/ui';
import './sell/sell.css';
import {LANGS} from './lang';
import {phoneOk,emailOk,PHONE_MSG} from './auth/fields';
import './profile.css';

const ABOUT:Record<string,string>={
  gs:'Manage the village stock and approve requests',
  vil:'Sell your own forest produce',
  buy:'Buy forest produce from villages',
  admin:'Look after the VanRozgar marketplace',
  drv:'Carry forest goods from villages to buyers and earn on every trip.',
  sell:'Register your handmade products and reach buyers across India',
};
const ACT:Record<string,[string,string]>={
  gs:['My products','#/sell/products'],
  vil:['Sell with VanRozgar','#/signup/villager/sell'],
  buy:['Shop products','#/resources'],
  sell:['My products','#/sell/products'],
};

/* The seller side of My profile, and one of only two places selling can start from.
   It shows exactly one of four things: Register as a seller, Waiting for approval,
   Rejected with the reason, or the Seller dashboard. The account itself never changes:
   a seller is still a buyer and can still shop. */
function SellCard(){
  const a=useApp();
  const [seller,setSeller]=useState<SellerRec|null>(null);
  const [ready,setReady]=useState(false);
  useEffect(()=>{let on=true;sellerApi.me().then(s=>{if(on)setSeller(s)}).catch(()=>{}).finally(()=>{if(on)setReady(true)});return()=>{on=false}},[]);
  const go=(h:string)=>()=>{location.hash=h};
  if(!ready)return null;

  /* 1. Not registered yet: the invitation. */
  if(!seller)return <div className="pf-card pf-wide pf-sell">
    <div className="pf-sell-t">
      <h3>{a.t('Sell your products on VanRozgar')}</h3>
      <p>{a.t('Are you an artisan, SHG or Gram Sabha? Register your handmade products and reach buyers across India.')}</p>
      <div className="pf-sell-s">{a.t('Free to register · Your account stays the same, and you can still buy')}</div>
    </div>
    <div className="pf-sell-a"><button type="button" className="b1" onClick={go('#/sell/register')}>
      <i className="ti ti-plus"></i> {a.t('Register as a seller')}</button></div>
  </div>;

  /* 2. Waiting for the team to check it. */
  if(seller.status==='waiting')return <div className="pf-card pf-wide pf-sell">
    <div className="pf-sell-t">
      <h3>{a.t('Waiting for approval')}</h3>
      <p>{a.t('The VanRozgar team is checking your details. We will tell you as soon as it is done.')}</p>
      <div className="pf-sell-s">{a.t('You can keep shopping in the meantime.')}</div>
    </div>
    <div className="pf-sell-a"><button type="button" className="b2" onClick={go('#/sell/status')}>
      <i className="ti ti-clock"></i> {a.t('See what we are checking')}</button></div>
  </div>;

  /* 3. Not approved, with the reason the team gave. */
  if(seller.status==='rejected')return <div className="pf-card pf-wide pf-sell">
    <div className="pf-sell-t">
      <h3>{a.t('Your seller registration was not approved')}</h3>
      <p>{seller.rejectReason||a.t('The team did not give a reason. Please write to us and we will explain.')}</p>
      <div className="pf-sell-s">{a.t('You can correct it and send it again. Your buying account is not affected.')}</div>
    </div>
    <div className="pf-sell-a">
      <button type="button" className="b1" onClick={go('#/sell/register')}>
        <i className="ti ti-pencil"></i> {a.t('Correct and send again')}</button>
      <a className="b2 pf-act" href="#/care">{a.t('Ask our team')}</a>
    </div>
  </div>;

  /* 4. Approved: the dashboard. */
  return <div className="pf-card pf-wide pf-sell">
    <div className="pf-sell-t">
      <h3>{a.t('Seller dashboard')}</h3>
      <p>{a.t('You are approved. Add a product or see your orders.')}</p>
      <div className="pf-sell-s">{a.t('You can still buy with the same account.')}</div>
    </div>
    <div className="pf-sell-a">
      <button type="button" className="b1" onClick={go('#/sell/dashboard')}><i className="ti ti-layout-dashboard"></i> {a.t('Seller dashboard')}</button>
      <a className="b2 pf-act" href="#/sell/products">{a.t('See all my products')}</a>
    </div>
  </div>;
}

const Row=({k,children}:{k:string,children:ReactNode})=><div className="pf-row"><span>{k}</span><b>{children}</b></div>;

export default function Profile(){
  const a=useApp(),out=useNeedLogin();const wish=useWish(),cartN=useCartCount();
  const [edit,setEdit]=useState(false),[d,setD]=useState({name:'',phone:'',email:'',place:''}),[er,setEr]=useState<Record<string,string>>({});
  if(out)return null;
  const start=()=>{setD({name:a.user.name||'',phone:a.user.phone||'',email:a.user.email||'',place:a.user.place||''});setEr({});setEdit(true)};
  const set=(k:string)=>(e:React.ChangeEvent<HTMLInputElement>)=>setD({...d,[k]:k==='phone'?e.target.value.replace(/\D/g,'').slice(0,10):e.target.value});
  /* TODO: save to the server. A changed phone number should be checked with a new OTP. */
  const save=()=>{
    const x:Record<string,string>={};
    if(!d.name.trim())x.name='This field is required.';
    if(!phoneOk(d.phone))x.phone=PHONE_MSG;
    if(d.email.trim()&&!emailOk(d.email))x.email='Enter a valid email.';
    setEr(x);if(Object.keys(x).length)return;
    a.setUser({name:d.name.trim(),phone:d.phone,email:d.email.trim(),place:d.place.trim()});setEdit(false);a.toast('Profile updated.');
  };
  const In=(k:string,label:string,type='text',ph?:string)=><div key={k} className="pf-ed"><label htmlFor={'pf-'+k}>{label}</label><input id={'pf-'+k} type={type} placeholder={ph} value={(d as any)[k]} onChange={set(k)} aria-invalid={!!er[k]}/>{er[k]&&<div className="e" role="alert">{er[k]}</div>}</div>;
  const pending=a.reqs.filter(r=>r.st==='pending'||r.st==='countered').length;
  const name=a.user.name||a.seller.profile?.fullName||'VanRozgar member',act=ACT[a.role]||ACT.buy;
  return <div className="pf">
    <div className="pf-top"><h1>My profile</h1>
      <div className="row" style={{gap:8}}>{!edit&&<button type="button" className="pf-out" onClick={start}><i className="ti ti-pencil"></i> Edit</button>}{LOGIN_ENABLED&&<button type="button" className="pf-out" onClick={()=>{a.setRole('out');a.setUser({});location.hash='#/'}}><i className="ti ti-logout"></i> Log out</button>}</div></div>
    <div className="pf-grid">
      <div className="pf-card pf-me">
        <div className="pf-av"><i className="ti ti-user"></i></div>
        <h2>{name}</h2>
        {a.user.phone&&<div className="pf-ph">+91 {a.user.phone}</div>}
        <span className="chip">{RN[a.role]}</span>
        <p>{ABOUT[a.role]}</p>
        <a className="b2 pf-act" href={act[1]}>{act[0]}</a>
      </div>
      <div className="pf-card">
        <h3>Account details</h3>
        <Row k="Role">{RN[a.role]}</Row>
        {edit?<>
          {In('name','Full name')}{In('phone','Phone number','tel','10-digit number')}
          {In('email','Email','email')}{In('place','City or village')}
          <div className="pf-btns"><button type="button" className="b1" onClick={save}>Save changes</button><button type="button" className="b2" onClick={()=>setEdit(false)}>Cancel</button></div>
        </>:<>
          <Row k="Name">{a.user.name||'Not added yet'}</Row>
          <Row k="Phone">{a.user.phone?'+91 '+a.user.phone:'Not added yet'}</Row>
          <Row k="Email">{a.user.email||'Not added yet'}</Row>
          <Row k="City or village">{a.user.place||'Not added yet'}</Row>
        </>}
        <Row k="Language"><select aria-label="Language" value={a.lang} onChange={e=>a.setLang(e.target.value as any)}>{LANGS.map(l=><option key={l.id} value={l.id}>{l.label}</option>)}</select></Row>
        <Row k="Theme"><button type="button" className="pf-link" onClick={a.toggleTheme}>{a.theme==='dark'?'Switch to light':'Switch to dark'}</button></Row>
      </div>
      <div className="pf-card">
        <h3>Quick access</h3>
        <a className="pf-tile" href="#/wishlist"><i className="ti ti-heart"></i><span>Wishlist</span><b>{wish.slugs.length}</b></a>
        <a className="pf-tile" href="#/my-requests"><i className="ti ti-package"></i><span>My requests</span><b>{a.reqs.length}</b></a>
        <a className="pf-tile" href="#/cart"><i className="ti ti-shopping-cart"></i><span>Cart</span><b>{cartN}</b></a>
      </div>
      <SellCard/>
      <div className="pf-card pf-wide">
        <div className="pf-head"><h3>Recent requests</h3>{pending>0&&<span className="lc">{pending} waiting for an answer</span>}<a href="#/my-requests">View all</a></div>
        {a.reqs.length?a.reqs.slice(0,3).map(r=><a key={r.id} className="pf-req" href={'#/my-requests/'+r.id}>
          <div><small>{r.id}</small><b>{prod(r.p).name}</b></div><div><small>From</small><b>{r.v}</b></div><div><small>Date</small><b>{r.d}</b></div><StatusChip s={r.st}/>
        </a>):<div className="lc">No requests here yet.</div>}
      </div>
    </div>
    <Foot/>
  </div>;
}

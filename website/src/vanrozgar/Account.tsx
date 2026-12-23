import {useState} from 'react';
import {goLogin} from './auth/back';
import {Foot} from './helpers';
import {useApp} from './store';
import {STATES} from './sell/states';
import {LOGIN_ENABLED} from './buyer/config';
import {buyerApi} from './buyer/api';
import {Empty,ErrBox,Loading,NeedHelp,useAction,useAsync,useBuyer} from './buyer/ui';
import type {Address} from './buyer/types';

const blank=():Omit<Address,'id'>=>({name:'',phone:'',line:'',city:'',state:'',pincode:''});

/* #/account — name, addresses and how we tell them things. */
export default function Account(){
  const a=useApp();
  const {me,ready,setMe}=useBuyer();
  const addr=useAsync(()=>buyerApi.addresses(),[]);
  const [name,setName]=useState(''),[email,setEmail]=useState('');
  const [started,setStarted]=useState(false);
  const [f,setF]=useState(blank()),[adding,setAdding]=useState(false),[errs,setErrs]=useState<Record<string,string>>({});
  const act=useAction();
  if(!ready)return <Loading/>;
  if(!me)return <div style={{padding:'20px 0'}}><Empty icon="lock" title="Please log in to see your account"
    action={<button className="b1" onClick={()=>goLogin()}>Log in</button>}/><Foot/></div>;
  if(!started){setStarted(true);setName(me.name||'');setEmail(me.email||'')}

  const saveMe=(patch:any)=>act.run(()=>buyerApi.updateProfile(patch),setMe,'Saved.');
  const saveAddr=()=>{
    const e:Record<string,string>={};
    if(!f.name.trim())e.name='Who should we give it to?';
    if(!/^[6-9][0-9]{9}$/.test(f.phone))e.phone='A 10-digit number starting 6, 7, 8 or 9.';
    if(!f.line.trim())e.line='House and street, please.';
    if(!f.city.trim())e.city='Which town or city?';
    if(!f.state)e.state='Choose the state.';
    if(!/^[0-9]{6}$/.test(f.pincode))e.pincode='A pincode has 6 digits.';
    setErrs(e);if(Object.keys(e).length)return;
    act.run(()=>buyerApi.saveAddress(f),list=>{addr.setData(list);setAdding(false);setF(blank())},'Address saved.');
  };
  const F=(k:keyof Omit<Address,'id'|'isDefault'>,label:string,extra?:any)=>
    <div><label htmlFor={'a-'+k}>{label}</label>
      <input id={'a-'+k} {...extra} value={f[k]} onChange={e=>{setF(p=>({...p,[k]:e.target.value}));setErrs(p=>({...p,[k]:''}))}}/>
      {errs[k]&&<div className="sl-e" role="alert">{errs[k]}</div>}</div>;

  return <div style={{padding:'20px 0 0'}}>
    <h1 style={{fontSize:26}}>My account</h1>
    {act.err&&<ErrBox msg={act.err}/>}

    <div className="by-box" style={{marginTop:12}}><h3>About you</h3>
      <div className="sl-f">
        <div><label htmlFor="nm">Your name</label><input id="nm" value={name} onChange={e=>setName(e.target.value)}/></div>
        <div><label htmlFor="em">Email <span className="opt">(optional)</span></label><input id="em" type="email" value={email} onChange={e=>setEmail(e.target.value)}/></div>
        <div className="sl-row"><span>Phone</span><b>+91 {me.phone}</b></div>
        <button className="b1" disabled={act.busy} onClick={()=>saveMe({name:name.trim(),email:email.trim()||undefined})}>Save</button>
      </div></div>

    <div className="by-box"><h3>Addresses</h3>
      {addr.busy?<Loading/>:
        (addr.data||[]).map(x=><div key={x.id} className="sl-it"><div className="m">
          <b>{x.name}</b><span>{x.line}, {x.city}, {x.state} {x.pincode} &middot; +91 {x.phone}</span></div>
          <div className="sl-acts"><button className="b2" onClick={()=>act.run(()=>buyerApi.deleteAddress(x.id),addr.setData)}>Remove</button></div></div>)}
      {!adding?<button className="b2" style={{marginTop:8}} onClick={()=>setAdding(true)}><i className="ti ti-plus"></i> Add an address</button>
      :<div className="sl-f" style={{marginTop:10}}>
        {F('name','Name')}{F('phone','Phone number',{inputMode:'numeric',maxLength:10})}{F('line','House and street')}
        <div className="sl-two">{F('city','Town or city')}
          <div><label htmlFor="a-state">State</label>
            <select id="a-state" value={f.state} onChange={e=>{setF(p=>({...p,state:e.target.value}));setErrs(p=>({...p,state:''}))}}>
              <option value="">Choose</option>{STATES.map((s:string)=><option key={s}>{s}</option>)}</select>
            {errs.state&&<div className="sl-e" role="alert">{errs.state}</div>}</div></div>
        {F('pincode','Pincode',{inputMode:'numeric',maxLength:6})}
        <div className="row" style={{gap:8}}><button className="b1" disabled={act.busy} onClick={saveAddr}>Save address</button>
          <button className="b2" onClick={()=>setAdding(false)}>Cancel</button></div>
      </div>}</div>

    <div className="by-box"><h3>How we tell you things</h3>
      <label className="sl-chk"><input type="checkbox" checked={me.notifySite} onChange={e=>saveMe({notifySite:e.target.checked})}/>
        <span>On the website</span></label>
      <label className="sl-chk"><input type="checkbox" checked={me.notifyEmail} onChange={e=>saveMe({notifyEmail:e.target.checked})}/>
        <span>By email</span></label>
      <div className="sl-help">SMS and WhatsApp come later, once those accounts are approved.</div></div>

    <div className="by-box"><h3>Leaving</h3>
      {LOGIN_ENABLED&&<button className="b2" onClick={()=>{a.setRole('out');a.setUser({});location.hash='#/'}}>Log out</button>}</div>
    <NeedHelp/><Foot/>
  </div>;
}

import {useState} from 'react';
import AadhaarVerify from './AadhaarVerify';
import {sellerApi} from './api';
import type {Seller} from './types';
import {Chip,ErrBox,SellerPage,rs,useAction,when} from './ui';

export default function Profile(){
  return <SellerPage tab="profile" title="My profile" sub="What buyers see, and what only the VanRozgar team sees.">
    {s=><Body s={s}/>}</SellerPage>;
}

function Body({s}:{s:Seller}){
  const [me,setMe]=useState(s);
  const [edit,setEdit]=useState(false);
  const [v,setV]=useState({fullName:s.fullName,businessName:s.businessName||'',email:s.email||'',
    craftType:s.craftType,pickupAddress:s.pickupAddress,story:s.story||'',photoConsent:!!s.photoConsent});
  const act=useAction();
  const set=(k:string)=>(x:any)=>setV(p=>({...p,[k]:x}));

  const save=()=>{
    if(!v.fullName.trim()){act.setErr('Please type your name.');return}
    act.run(()=>sellerApi.updateProfile({...v,businessName:v.businessName.trim()||undefined,
      email:v.email.trim()||undefined,story:v.story.trim()||undefined}),r=>{setMe(r);setEdit(false)},'Saved.');
  };

  return <>
    <div className="sl-card">
      <div className="row" style={{justifyContent:'space-between',flexWrap:'wrap',gap:8}}>
        <div><b style={{fontSize:18}}>{me.businessName||me.fullName}</b>
          <div className="sub">{me.craftType} &middot; {me.district}, {me.state}</div></div>
        <div>{me.badge&&me.status==='approved'&&<span className="sl-chip sl-g">{me.badge}</span>} <Chip s={me.status}/></div>
      </div>
      <div className="sl-help">Joined {when(me.createdAt)}</div>
    </div>

    <AadhaarVerify/>

    <div className="sl-card"><h3>What buyers can see</h3>
      {[['Name',me.businessName||me.fullName],['Where you are',`${me.district}, ${me.state}`],
        ['Craft',me.craftType],['Badge',me.status==='approved'?me.badge||'-':'After approval'],
        ['Community',me.hasCommunity?me.community?.name||'-':'Not shown']]
        .map(r=><div key={r[0]} className="sl-row"><span>{r[0]}</span><b>{r[1]||'-'}</b></div>)}
      <div className="sl-help">Buyers also see the VanRozgar customer care number, never your own.</div>
    </div>

    <div className="sl-card"><h3>Only the VanRozgar team can see</h3>
      {[['Phone','+91 '+me.phone],['Email',me.email||'-'],['Pickup address',me.pickupAddress],
        ['Bank account','\u2022\u2022\u2022\u2022 '+me.bank.accountLast4],['IFSC',me.bank.ifsc],
        ['PAN',me.panLast4?'\u2022\u2022\u2022\u2022 '+me.panLast4:'Not given']]
        .map(r=><div key={r[0]} className="sl-row"><span>{r[0]}</span><b>{r[1]||'-'}</b></div>)}
      <div className="sl-help">Your full account number is never kept in this browser.</div>
    </div>

    <div className="sl-card">
      <div className="row" style={{justifyContent:'space-between'}}><h3 style={{margin:0}}>Your details</h3>
        {!edit&&<button className="b2" onClick={()=>setEdit(true)}>Edit</button>}</div>
      {!edit
        ?<><div className="sl-row"><span>Your story</span><b style={{fontWeight:400,textAlign:'right',maxWidth:'60%'}}>{me.story||'Not written yet'}</b></div>
           <div className="sl-row"><span>Show my photo to buyers</span><b>{me.photoConsent?'Yes':'No'}</b></div></>
        :<div className="sl-f" style={{marginTop:10}}>
          <div><label htmlFor="fullName">Your full name</label><input id="fullName" value={v.fullName} onChange={e=>set('fullName')(e.target.value)}/></div>
          <div><label htmlFor="businessName">Business name <span className="opt">(optional)</span></label><input id="businessName" value={v.businessName} onChange={e=>set('businessName')(e.target.value)}/></div>
          <div><label htmlFor="email">Email <span className="opt">(optional)</span></label><input id="email" type="email" value={v.email} onChange={e=>set('email')(e.target.value)}/></div>
          <div><label htmlFor="craftType">What you make</label><input id="craftType" value={v.craftType} onChange={e=>set('craftType')(e.target.value)}/></div>
          <div><label htmlFor="pickupAddress">Pickup address</label><textarea id="pickupAddress" value={v.pickupAddress} onChange={e=>set('pickupAddress')(e.target.value)}/></div>
          <div><label htmlFor="story">Your story <span className="opt">(optional)</span></label>
            <textarea id="story" value={v.story} onChange={e=>set('story')(e.target.value)}/></div>
          <label className="sl-chk"><input type="checkbox" checked={v.photoConsent} onChange={e=>set('photoConsent')(e.target.checked)}/>
            <span>You may show my photo on my seller page.</span></label>
          {act.err&&<ErrBox msg={act.err}/>}
          <div className="row" style={{gap:8}}>
            <button className="b1" disabled={act.busy} onClick={save}>{act.busy?'Saving...':'Save'}</button>
            <button className="b2" onClick={()=>{setEdit(false);act.setErr('')}}>Cancel</button></div>
        </div>}
    </div>

    <div className="sl-card"><h3>Your money</h3>
      <div className="sl-row"><span>Goes to</span><b>&#8226;&#8226;&#8226;&#8226; {me.bank.accountLast4}</b></div>
      <div className="sl-row"><span>Bank name check</span><Chip s={me.bank.status}/></div>
      <div className="sl-help">To change your bank account, ask the team from the Support page. You receive {rs(0)===''?'':''}exactly the amount you ask for on each product.</div>
    </div>
  </>;
}

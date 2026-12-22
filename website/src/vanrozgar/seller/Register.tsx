import {useState} from 'react';
import {STATES} from '../sell/states';
import {sellerApi} from './api';
import {COMMUNITY_LIST} from './mock';
import type {BankCheck,Seller,SellerKind} from './types';
import {Chip,ErrBox,go,useAction,useDraft} from './ui';
import './seller.css';

const NAMES=['Your number','Type of seller','Your details','Bank account','Community','Your story','Check and send'];

type V=Record<string,any>;
const init:V={phone:'',verified:false,kind:'individual' as SellerKind,fullName:'',businessName:'',email:'',
  state:'',district:'',pincode:'',craftType:'',pickupAddress:'',pan:'',artisanCardNumber:'',
  gstNumber:'',companyRegNumber:'',udyamNumber:'',accountNumber:'',ifsc:'',otherPersonAccount:false,
  hasCommunity:false,communityName:'',communityOther:'',livesIn:'',knownFor:'',materials:'',festivals:'',special:'',
  story:'',agree:false};

const L=({id,label,opt,children,err}:{id:string,label:string,opt?:boolean,children:any,err?:string})=>
  <div><label htmlFor={id}>{label}{opt&&<span className="opt"> (optional)</span>}</label>{children}{err&&<div className="sl-e" role="alert">{err}</div>}</div>;

export default function Register(){
  const d=useDraft('seller-register',init);
  const {v,set}=d;
  const [step,setStep]=useState(0);
  const [errs,setErrs]=useState<Record<string,string>>({});
  const [otpSent,setOtpSent]=useState(false),[otp,setOtp]=useState('');
  const [bank,setBank]=useState<BankCheck|null>(null);
  const [done,setDone]=useState<Seller|null>(null);
  const act=useAction();

  const E=(e:Record<string,string>)=>{setErrs(e);const k=Object.keys(e)[0];if(k)setTimeout(()=>document.getElementById(k)?.focus(),0);return !!k};
  const F=({id,label,opt,type='text',max,im,ph}:{id:string,label:string,opt?:boolean,type?:string,max?:number,im?:boolean,ph?:string})=>
    <L id={id} label={label} opt={opt} err={errs[id]}>
      <input id={id} type={type} maxLength={max} placeholder={ph} inputMode={im?'numeric':undefined} value={v[id]}
        onChange={e=>{set(id)(im?e.target.value.replace(/\D/g,''):e.target.value);setErrs(p=>({...p,[id]:''}))}}/></L>;

  /* ---- step checks ---- */
  const next=()=>{
    const e:Record<string,string>={};
    if(step===0){if(!v.verified)e.phone='Verify your number with the OTP before going on.'}
    if(step===2){
      if(!v.fullName.trim())e.fullName='Please type your full name.';
      if(!v.state)e.state='Choose your state.';
      if(!v.district.trim())e.district='Type your district.';
      if(!/^[0-9]{6}$/.test(v.pincode))e.pincode='A pincode has 6 digits.';
      if(!v.craftType.trim())e.craftType='What do you make? For example baskets, or Warli painting.';
      if(!v.pickupAddress.trim())e.pickupAddress='We need the address where the parcel will be collected.';
      if(v.pan&&!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v.pan.toUpperCase()))e.pan='A PAN looks like ABCDE1234F. You may leave it empty.';
    }
    if(step===3&&(!bank||bank.status==='pending'))e.accountNumber='Check your bank account before going on.';
    if(step===4&&v.hasCommunity){
      if(!v.communityName)e.communityName='Choose your community, or choose Other.';
      if(v.communityName==='Other'&&!v.communityOther.trim())e.communityOther='Type the name of your community.';
      if(!v.livesIn.trim())e.livesIn='Where does your community live?';
      if(!v.knownFor.trim())e.knownFor='What is it known for making?';
    }
    if(E(e))return;
    setErrs({});setStep(s=>Math.min(6,s+1));scrollTo(0,0);
  };

  const sendOtp=()=>act.run(()=>sellerApi.sendOtp(v.phone),()=>{setOtpSent(true);setErrs({})});
  const verify=()=>act.run(()=>sellerApi.verifyOtp(v.phone,otp),()=>set('verified')(true));
  const check=()=>act.run(()=>sellerApi.bankCheck({accountNumber:v.accountNumber,ifsc:v.ifsc,name:v.fullName}),r=>{setBank(r);setErrs({})});

  const submit=()=>{
    if(!v.agree){E({agree:'Please tick the box to agree to the terms.'});return}
    const payload:any={
      kind:v.kind,fullName:v.fullName.trim(),businessName:v.businessName.trim()||undefined,
      phone:v.phone,phoneVerified:true,email:v.email.trim()||undefined,
      state:v.state,district:v.district.trim(),pincode:v.pincode,craftType:v.craftType.trim(),
      pickupAddress:v.pickupAddress.trim(),panLast4:v.pan?v.pan.slice(-4):undefined,
      artisanCardNumber:v.kind==='individual'?v.artisanCardNumber.trim()||undefined:undefined,
      gstNumber:v.kind==='business'?v.gstNumber.trim()||undefined:undefined,
      companyRegNumber:v.kind==='business'?v.companyRegNumber.trim()||undefined:undefined,
      udyamNumber:v.kind==='business'?v.udyamNumber.trim()||undefined:undefined,
      bank:{...bank,otherPersonAccount:v.otherPersonAccount},
      hasCommunity:v.hasCommunity,
      community:v.hasCommunity?{id:'',name:v.communityName==='Other'?v.communityOther.trim():v.communityName,
        isOther:v.communityName==='Other',livesIn:v.livesIn,knownFor:v.knownFor,
        materials:v.materials,festivals:v.festivals,special:v.special}:undefined,
      story:v.story.trim()||undefined,
    };
    act.run(()=>sellerApi.register(payload),s=>{d.clear();setDone(s)});
  };

  if(done)return <div className="sl sl-wide"><div className="sl-main">
    <div className="sl-card" style={{textAlign:'center'}}>
      <i className="ti ti-circle-check" style={{fontSize:40,color:'var(--g)'}}></i>
      <h2 style={{margin:'8px 0'}}>Your details have been sent</h2>
      <p className="sub">The VanRozgar team is checking them. We will tell you as soon as you are approved. It usually takes about a day.</p>
      <div style={{margin:'12px 0'}}><Chip s="waiting"/></div>
      <div className="row" style={{gap:8,justifyContent:'center'}}>
        <button className="b1" onClick={()=>go('#/sell/status')}>See my status</button>
        <button className="b2" onClick={()=>go('#/sell/dashboard')}>Go to my dashboard</button></div>
    </div></div></div>;

  return <div className="sl sl-wide"><div className="sl-main">
    <div className="sl-head"><div><h2>Register as a seller</h2>
      <div className="sub">Step {step+1} of 7 &middot; {NAMES[step]}</div></div></div>
    <div className="sl-steps" role="progressbar" aria-valuenow={step+1} aria-valuemin={1} aria-valuemax={7} aria-label="Registration progress">
      {NAMES.map((n,i)=><div key={n} className={i<=step?'on':''}/>)}</div>

    <div className="sl-card"><div className="sl-f">
      {step===0&&<>
        <p className="sub">We send a 6-digit code to this number. One phone number is one seller account.</p>
        <L id="phone" label="Mobile number" err={errs.phone}>
          <input id="phone" type="tel" inputMode="numeric" maxLength={10} placeholder="10-digit number" readOnly={v.verified}
            value={v.phone} onChange={e=>{set('phone')(e.target.value.replace(/\D/g,''));set('verified')(false);setOtpSent(false)}}/></L>
        {v.verified?<div><Chip s="approved"/> <span className="sub">This number is verified.</span></div>
        :<>{!otpSent
            ?<button type="button" className="b2" disabled={act.busy} onClick={sendOtp}>{act.busy?'Sending...':'Send the code'}</button>
            :<><L id="otp" label="The 6-digit code"><input id="otp" inputMode="numeric" maxLength={6} value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,''))}/></L>
              <div className="row" style={{gap:8}}>
                <button type="button" className="b1" disabled={act.busy||otp.length<6} onClick={verify}>Check the code</button>
                <button type="button" className="b2" disabled={act.busy} onClick={sendOtp}>Send it again</button></div>
              <div className="sl-help">While SMS is being approved, the test code is 123456.</div></>}
        </>}</>}

      {step===1&&<>
        <L id="kind" label="What are you?">
          <div className="sl-yn" id="kind">
            <button type="button" className={v.kind==='individual'?'on':''} onClick={()=>set('kind')('individual')}>I am an artisan</button>
            <button type="button" className={v.kind==='business'?'on':''} onClick={()=>set('kind')('business')}>We are a business or group</button>
          </div></L>
        <p className="sub">{v.kind==='individual'
          ?'You will get a Verified Seller badge after the team checks your details.'
          :'You will get a Verified Business badge. Company details are optional: you can sell without them.'}</p>
        {v.kind==='individual'
          ?F({id:'artisanCardNumber',label:'Artisan ID card (Pehchan) number',opt:true})
          :<>{F({id:'gstNumber',label:'GST number',opt:true})}{F({id:'companyRegNumber',label:'Company registration number',opt:true})}{F({id:'udyamNumber',label:'Udyam number',opt:true})}</>}
      </>}

      {step===2&&<>
        {F({id:'fullName',label:'Your full name'})}
        {F({id:'businessName',label:'Business name',opt:true})}
        {F({id:'email',label:'Email',opt:true,type:'email'})}
        <div className="sl-two">
          <L id="state" label="State" err={errs.state}>
            <select id="state" value={v.state} onChange={e=>{set('state')(e.target.value);setErrs(p=>({...p,state:''}))}}>
              <option value="">Choose</option>{STATES.map((s:string)=><option key={s}>{s}</option>)}</select></L>
          {F({id:'district',label:'District'})}
        </div>
        <div className="sl-two">{F({id:'pincode',label:'Pincode',im:true,max:6})}{F({id:'craftType',label:'What do you make?',ph:'Baskets, Warli painting'})}</div>
        <L id="pickupAddress" label="Pickup address" err={errs.pickupAddress}>
          <textarea id="pickupAddress" value={v.pickupAddress} onChange={e=>{set('pickupAddress')(e.target.value);setErrs(p=>({...p,pickupAddress:''}))}}/>
          <div className="sl-help">Where the delivery person will collect the parcel. Only the VanRozgar team sees this.</div></L>
        {F({id:'pan',label:'PAN',opt:true,max:10,ph:'ABCDE1234F'})}
        <div className="sl-help">We never ask for an Aadhaar copy, and we never store one.</div>
      </>}

      {step===3&&<>
        <p className="sub">We send &#8377;1 to your account to read back the name on it. Your money comes to this account.</p>
        {F({id:'accountNumber',label:'Account number',im:true,max:18})}
        <L id="ifsc" label="IFSC" err={errs.ifsc}>
          <input id="ifsc" maxLength={11} placeholder="SBIN0001234" value={v.ifsc}
            onChange={e=>{set('ifsc')(e.target.value.toUpperCase());setErrs(p=>({...p,ifsc:''}))}}/></L>
        <button type="button" className="b2" disabled={act.busy} onClick={check}>{act.busy?'Checking...':'Check this account'}</button>
        {bank&&<div className="sl-card" style={{marginBottom:0}}>
          <Chip s={bank.status}/>
          <div className="sl-row"><span>Account</span><b>&bull;&bull;&bull;&bull; {bank.accountLast4}</b></div>
          <div className="sl-row"><span>Name at the bank</span><b>{bank.nameFromBank}</b></div>
          <div className="sl-help">{bank.message}</div>
        </div>}
        <label className="sl-chk"><input type="checkbox" checked={v.otherPersonAccount} onChange={e=>set('otherPersonAccount')(e.target.checked)}/>
          <span>This account belongs to a family member. The team will approve it.</span></label>
        <div className="sl-help">Your account number is never kept in this browser. Only the last 4 digits are shown.</div>
      </>}

      {step===4&&<>
        <L id="hasCommunity" label="Do you belong to a particular community?">
          <div className="sl-yn" id="hasCommunity">
            <button type="button" className={v.hasCommunity?'on':''} onClick={()=>set('hasCommunity')(true)}>Yes</button>
            <button type="button" className={!v.hasCommunity?'on':''} onClick={()=>set('hasCommunity')(false)}>No</button></div></L>
        {!v.hasCommunity
          ?<p className="sub">That is fine. No community will be shown on your products.</p>
          :<>
          <L id="communityName" label="Community name" err={errs.communityName}>
            <select id="communityName" value={v.communityName} onChange={e=>{set('communityName')(e.target.value);setErrs(p=>({...p,communityName:''}))}}>
              <option value="">Choose</option>{COMMUNITY_LIST.map(c=><option key={c}>{c}</option>)}</select></L>
          {v.communityName==='Other'&&F({id:'communityOther',label:'Type the name'})}
          {F({id:'livesIn',label:'Where does your community live?'})}
          {F({id:'knownFor',label:'What is it known for making?'})}
          {F({id:'materials',label:'Special materials or techniques',opt:true})}
          {F({id:'festivals',label:'Festivals or traditions',opt:true})}
          <L id="special" label="What makes your craft special?" opt><textarea id="special" value={v.special} onChange={e=>set('special')(e.target.value)}/></L>
          <div className="sl-help">The team uses these notes to write the community page. Nothing is published without checking.</div></>}
      </>}

      {step===5&&<>
        <L id="story" label="Tell us about yourself and your work" opt>
          <textarea id="story" value={v.story} onChange={e=>set('story')(e.target.value)}
            placeholder="I have been making bamboo baskets for twenty years. My mother taught me..."/></L>
        <div className="sl-help">You can leave this empty and add it later from My profile.</div>
      </>}

      {step===6&&<>
        <h3>Please check your details</h3>
        <div>
          {[['Phone',v.phone],['Type',v.kind==='individual'?'Artisan':'Business or group'],['Name',v.fullName],
            ['Business',v.businessName||'-'],['Place',[v.district,v.state].filter(Boolean).join(', ')],
            ['Craft',v.craftType],['Bank',bank?`•••• ${bank.accountLast4}`:'-'],
            ['Community',v.hasCommunity?(v.communityName==='Other'?v.communityOther:v.communityName):'Not given']]
            .map(r=><div key={r[0]} className="sl-row"><span>{r[0]}</span><b>{r[1]||'-'}</b></div>)}
        </div>
        <label className="sl-chk" id="agree"><input type="checkbox" checked={v.agree} onChange={e=>{set('agree')(e.target.checked);setErrs({})}}/>
          <span>I agree to the <a href="#/terms" target="_blank" rel="noopener">Terms of use</a> and the <a href="#/privacy" target="_blank" rel="noopener">Privacy policy</a>.</span></label>
        {errs.agree&&<div className="sl-e" role="alert">{errs.agree}</div>}
      </>}

      {act.err&&<ErrBox msg={act.err}/>}

      <div className="row" style={{gap:8,marginTop:4}}>
        {step>0&&<button type="button" className="b2" onClick={()=>{setStep(s=>s-1);setErrs({});scrollTo(0,0)}}>Back</button>}
        {step<6
          ?<button type="button" className="b1" onClick={next}>Next <i className="ti ti-arrow-right"></i></button>
          :<button type="button" className="b1" disabled={act.busy} onClick={submit}>{act.busy?'Sending...':'Send for approval'}</button>}
      </div>
      <div className="sl-help">What you type is kept while you finish the form, except your bank and PAN details.</div>
    </div></div>
  </div></div>;
}

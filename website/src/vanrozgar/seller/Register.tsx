import {ReactNode,useEffect,useRef,useState} from 'react';
import Logo from '../Logo';
import LangSelect from '../LangSelect';
import {useApp} from '../store';
import {CARPET,CraftShot} from '../crop';
import {STATES} from '../sell/states';
import {sellerApi} from './api';
import AadhaarVerify from './AadhaarVerify';
import {COMMUNITY_LIST} from './mock';
import {CATEGORIES} from './config';
import type {BankCheck,Seller} from './types';
import {go,useDraft} from './ui';
import {KEEP_OUT,NEEDED,RE,init,pickupLine,problems,taxKind} from './registerCheck';
import {districtsOf} from '../sell/districts';
import './seller.css';
import './register.css';

/* ---------- small pieces ---------- */
const Star=()=><span className="star" aria-hidden="true">*</span>;

function Field({id,label,need,err,help,ok,wide,cls,children}:{
  id:string,label:string,need?:boolean,err?:string,help?:ReactNode,ok?:string,
  wide?:boolean,cls?:string,children:ReactNode}){
  return <div className={`rg-f${err?' bad':''}${wide?' wide':''}${cls?' '+cls:''}`}>
    <label htmlFor={id}>{label}{need&&<Star/>}</label>
    {children}
    {err&&<div className="rg-e" role="alert"><i className="ti ti-alert-circle" aria-hidden="true"></i><span>{err}</span></div>}
    {!err&&ok&&<div className="rg-ok"><i className="ti ti-circle-check" aria-hidden="true"></i><span>{ok}</span></div>}
    {!err&&help&&<div className="rg-h">{help}</div>}
  </div>;
}

/* Speech is used only if the browser already has it. No library is added for this. */
const speech=()=>(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;

/* The header on this page: the name, the language, dark mode and Help. Nothing else. */
function RegHeader(){
  const a=useApp();
  return <header className="rg-head"><div className="rg-head-in">
    <div className="logo" onClick={()=>go('#/')} role="link" tabIndex={0}
      onKeyDown={e=>{if(e.key==='Enter')go('#/')}}><Logo/></div>
    <LangSelect/>
    <button className="ib" aria-label={a.t('Switch theme')} title={a.t('Switch theme')}
      onClick={a.toggleTheme}><i className={`ti ti-${a.theme==='dark'?'sun':'moon'}`}></i></button>
    <button className="b2" onClick={()=>go('#/support')}>{a.t('Help')}</button>
  </div></header>;
}

export default function Register(){
  const a=useApp();
  const d=useDraft('seller-register',init,k=>KEEP_OUT.has(k));
  const {v,set}=d;

  const [touched,setTouched]=useState<Record<string,boolean>>({});
  const [tried,setTried]=useState(false);
  const [otpOpen,setOtpOpen]=useState(false),[otp,setOtp]=useState(''),[otpErr,setOtpErr]=useState('');
  const [otpBusy,setOtpBusy]=useState(false),[devCode,setDevCode]=useState('');
  const [pinBusy,setPinBusy]=useState(false),[pinNote,setPinNote]=useState('');
  const [bank,setBank]=useState<BankCheck|null>(null),[bankBusy,setBankBusy]=useState(false);
  const [acctHidden,setAcctHidden]=useState(false),[taxHidden,setTaxHidden]=useState(false);
  const [hearing,setHearing]=useState(false);
  const [sending,setSending]=useState(false),[sendErr,setSendErr]=useState('');
  const fileRef=useRef<HTMLInputElement>(null);
  const [done,setDone]=useState<Seller|null>(null);

  /* The person logged in with this mobile number, so it is already verified: it is filled in
     and locked, and no second code is asked for. Someone who reached this page without a
     number still goes through the code below. */
  useEffect(()=>{
    const p=String(a.user?.phone||'').replace(/\D/g,'');
    if(RE.phone.test(p)&&v.phone!==p&&!v.phone){set('phone')(p);set('phoneVerified')(true)}
  },[a.user?.phone]);

  const errs=problems(v,bank);
  const show=(k:string)=>(tried||touched[k])?errs[k]:'';
  const blur=(k:string)=>()=>setTouched(p=>({...p,[k]:true}));
  const onText=(k:string)=>(e:any)=>set(k)(e.target.value);
  const onDigits=(k:string,max:number)=>(e:any)=>set(k)(e.target.value.replace(/\D/g,'').slice(0,max));

  /* ---- the code on the mobile number ---- */
  const sendOtp=async()=>{
    setOtpErr('');setOtpBusy(true);
    try{
      const r=await sellerApi.sendOtp(v.phone);
      setOtpOpen(true);setOtp('');
      /* The test code is shown while the site is being built, never in the real site. */
      if(import.meta.env.DEV===true)setDevCode(r.devCode||'');
    }catch(err:any){setOtpErr(err?.message||'The code could not be sent. Please try again.')}
    finally{setOtpBusy(false)}
  };
  /* Six digits are enough: the code checks itself, with no extra button to press. */
  useEffect(()=>{
    if(otp.length!==6||v.phoneVerified)return;
    let on=true;setOtpBusy(true);setOtpErr('');
    sellerApi.verifyOtp(v.phone,otp)
      .then(()=>{if(on){set('phoneVerified')(true);setOtpOpen(false);setDevCode('')}})
      .catch(e=>{if(on)setOtpErr(e?.message||'That code is not right.')})
      .finally(()=>{if(on)setOtpBusy(false)});
    return()=>{on=false};
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  },[otp]);
  const changeNumber=()=>{set('phoneVerified')(false);setOtpOpen(false);setOtp('');setOtpErr('');setDevCode('')};

  /* ---- the pincode fills the state and the district ---- */
  useEffect(()=>{
    if(!RE.pincode.test(v.pincode)){setPinNote('');return}
    let on=true;setPinBusy(true);
    sellerApi.pincode(v.pincode).then(r=>{
      if(!on)return;
      if(r.state)set('state')(r.state);
      if(r.district)set('district')(r.district);
      setPinNote(r.found&&r.district?'Filled in for you. Change it if it is wrong.'
        :r.found?'Please write your district.'
        :'We could not find this pincode. Please choose your state and write your district.');
    }).catch(()=>{if(on)setPinNote('')}).finally(()=>{if(on)setPinBusy(false)});
    return()=>{on=false};
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  },[v.pincode]);

  /* ---- the bank account checks itself once both boxes are filled ---- */
  useEffect(()=>{
    const acc=v.accountNumber,ifsc=String(v.ifsc||'').toUpperCase();
    if(!RE.account.test(acc)||!RE.ifsc.test(ifsc)){setBank(null);return}
    let on=true;const t=setTimeout(()=>{
      setBankBusy(true);
      sellerApi.bankCheck({accountNumber:acc,ifsc,name:v.fullName||'-'})
        .then(r=>{if(on)setBank(r)})
        .catch(()=>{if(on)setBank({accountLast4:acc.slice(-4),ifsc,status:'failed',
          message:'We could not reach the bank. You can still send the form; the team will check it.'})})
        .finally(()=>{if(on)setBankBusy(false)});
    },600);
    return()=>{on=false;clearTimeout(t)};
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  },[v.accountNumber,v.ifsc,v.fullName]);

  /* ---- the photo ---- */
  const pickPhoto=(e:any)=>{
    const f=e.target.files?.[0];if(!f)return;
    const r=new FileReader();
    r.onload=()=>{
      const img=new Image();
      img.onload=()=>{
        /* Shrunk here, so a large camera photo does not fill the browser's small store. */
        const side=320,c=document.createElement('canvas');c.width=side;c.height=side;
        const s=Math.min(img.width,img.height);
        c.getContext('2d')!.drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,side,side);
        set('photo')(c.toDataURL('image/jpeg',0.8));
      };
      img.src=String(r.result);
    };
    r.readAsDataURL(f);
    e.target.value='';
  };

  /* ---- the microphone on the story ---- */
  const listen=()=>{
    const S=speech();if(!S)return;
    const rec=new S();
    rec.lang=a.lang==='hi'?'hi-IN':a.lang==='mr'?'mr-IN':'en-IN';
    rec.interimResults=false;rec.continuous=false;
    rec.onresult=(ev:any)=>{
      const said=Array.from(ev.results).map((x:any)=>x[0].transcript).join(' ').trim();
      if(said)set('story')((v.story?v.story+' ':'')+said);
    };
    rec.onend=()=>setHearing(false);
    rec.onerror=()=>setHearing(false);
    setHearing(true);rec.start();
  };

  /* ---- send ---- */
  const submit=async()=>{
    setTried(true);setSendErr('');
    const e=problems(v,bank);
    const first=NEEDED.map(n=>n[0]).find(k=>e[k])||Object.keys(e)[0];
    if(first){
      const el=document.getElementById(first);
      el?.scrollIntoView({block:'center',behavior:'smooth'});
      setTimeout(()=>el?.focus({preventScroll:true}),320);
      return;
    }
    const craft=[...v.crafts.filter((c:string)=>c!=='Other'),v.craftOther.trim()].filter(Boolean).join(', ');
    const payload:any={
      kind:v.kind,fullName:v.fullName.trim(),
      businessName:v.kind==='business'?v.businessName.trim():undefined,
      phone:v.phone,phoneVerified:true,email:v.email.trim()||undefined,
      photoUrl:v.photo||undefined,photoConsent:v.photo?!!v.photoConsent:undefined,
      state:v.state,district:v.district.trim(),pincode:v.pincode,craftType:craft,
      pickupAddress:pickupLine(v),
      panLast4:taxKind(v.taxId)==='pan'?v.taxId.trim().toUpperCase().slice(-4):undefined,
      artisanCardNumber:v.kind==='individual'?v.artisanCardNumber.trim()||undefined:undefined,
      gstNumber:taxKind(v.taxId)==='gst'?v.taxId.trim().toUpperCase():undefined,
      tanNumber:taxKind(v.taxId)==='tan'?v.taxId.trim().toUpperCase():undefined,
      upiId:v.upiId.trim()||undefined,
      companyRegNumber:v.kind==='business'?v.companyRegNumber.trim()||undefined:undefined,
      udyamNumber:v.kind==='business'?v.udyamNumber.trim()||undefined:undefined,
      bank:{...(bank||{accountLast4:v.accountNumber.slice(-4),ifsc:v.ifsc.toUpperCase(),status:'pending'}),
        otherPersonAccount:false},
      hasCommunity:v.hasCommunity==='yes',
      community:v.hasCommunity==='yes'?{id:'',
        name:v.communityName==='Other'?v.communityOther.trim():v.communityName,
        isOther:v.communityName==='Other',livesIn:v.livesIn.trim(),knownFor:v.knownFor.trim(),
        materials:v.materials.trim(),festivals:v.festivals.trim(),special:v.special.trim()}:undefined,
      story:v.story.trim()||undefined,
    };
    setSending(true);
    try{const s=await sellerApi.register(payload);d.clear();setDone(s)}
    catch(err:any){setSendErr(err?.message||'Your details could not be sent. Please try again.')}
    finally{setSending(false)}
  };

  /* ---------- after sending ---------- */
  if(done)return <><RegHeader/><div className="rg-done">
    <div className="tick"><i className="ti ti-circle-check" aria-hidden="true"></i></div>
    <h1>Thank you!</h1>
    <p>We will check your details and tell you soon. It usually takes about a day.</p>
    <div className="row">
      <button className="b1" onClick={()=>go('#/profile/sell/status')}>See my approval status</button>
      <button className="b2" onClick={()=>go('#/')}>Go to the shop</button></div>
  </div></>;

  const missing=tried?NEEDED.filter(n=>errs[n[0]]).map(n=>n[1]):[];
  const seen=new Set<string>();
  const missingOnce=missing.filter(m=>!seen.has(m)&&seen.add(m));

  return <><RegHeader/><div className="rg">
    {/* ---------- the top ---------- */}
    <div className="rg-top">
      <div>
        <h1>Start selling on VanRozgar</h1>
        <div className="rg-need">Fields with a red <Star/> are needed.</div>
      </div>
      <CraftShot p={CARPET} className="rg-shot"/>
    </div>

    {/* Aadhaar comes first. Its name box is the same value as Full name below. */}
    <AadhaarVerify name={v.fullName} onName={set('fullName')}/>

    {/* ---------- 1. about you ---------- */}
    <section className="rg-card">
      <h2><i className="ti ti-user" aria-hidden="true"></i>About you</h2>
      <div className="rg-g">
        <Field id="fullName" label="Full name" need err={show('fullName')}>
          <input id="fullName" value={v.fullName} autoComplete="name" placeholder="e.g. Sunita Patil"
            onChange={onText('fullName')} onBlur={blur('fullName')}/></Field>

        <Field id="phone" label="Mobile number" need err={show('phone')}
          ok={v.phoneVerified?'Verified':''}
          help={v.phoneVerified?'':'We send a 6-digit code to this number.'}>
          <div className="rg-in">
            <input id="phone" type="tel" inputMode="numeric" autoComplete="tel" maxLength={10} placeholder="e.g. 9876543210"
              value={v.phone} readOnly={v.phoneVerified}
              onChange={e=>{onDigits('phone',10)(e);set('phoneVerified')(false);setOtpOpen(false);setOtp('')}}
              onBlur={blur('phone')}/>
            {v.phoneVerified
              ?<button type="button" className="inb quiet" onClick={changeNumber}>Change</button>
              :<button type="button" className="inb" disabled={!RE.phone.test(v.phone)||otpBusy}
                onClick={sendOtp}>{otpBusy&&!otpOpen?'Sending…':otpOpen?'Send again':'Send OTP'}</button>}
          </div></Field>

        {/* the code box opens under the number and checks itself */}
        {otpOpen&&!v.phoneVerified&&<Field id="otp" label="The 6-digit code" cls="tiny"
          err={otpErr} help={otpBusy?'Checking…':'It checks itself once you have typed all six.'}>
          <input id="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
            value={otp} onChange={e=>{setOtp(e.target.value.replace(/\D/g,'').slice(0,6));setOtpErr('')}}/>
          {/* Development only: Vite removes this from the real site. */}
          {import.meta.env.DEV===true&&devCode?<div className="rg-h">Test code: {devCode}</div>:null}
        </Field>}

        <Field id="email" label="Email" need err={show('email')} help="Format: yourname@gmail.com">
          <input id="email" type="email" autoComplete="email" value={v.email} placeholder="e.g. sunita.patil@gmail.com"
            onChange={onText('email')} onBlur={blur('email')}/></Field>

        <Field id="photo" label="Your photo">
          <div className="rg-photo">
            <div className="pv">{v.photo
              ?<img src={v.photo} alt="Your photo"/>
              :<i className="ti ti-user" aria-hidden="true"></i>}</div>
            <button type="button" className="b2" onClick={()=>fileRef.current?.click()}>
              {v.photo?'Change photo':'Add photo'}</button>
            <input ref={fileRef} id="photo" type="file" accept="image/*"
              style={{display:'none'}} onChange={pickPhoto}/>
            {v.photo&&<button type="button" className="b2" onClick={()=>{set('photo')('');set('photoConsent')(false)}}>Remove</button>}
          </div>
          {v.photo&&<label className="rg-chk rg-chk-photo">
            <input type="checkbox" checked={v.photoConsent}
              onChange={e=>set('photoConsent')(e.target.checked)}/>
            <span>You may show my photo on my seller page.</span></label>}
        </Field>

        <div className="wide">
          <div className={`rg-f${show('kind')?' bad':''}`}>
            <label id="kind" tabIndex={-1}>I sell as<Star/></label>
            <div className="rg-pick">
              <button type="button" className={v.kind==='individual'?'on':''}
                aria-pressed={v.kind==='individual'} onClick={()=>set('kind')('individual')}>
                <i className="ti ti-hand-finger" aria-hidden="true"></i>
                <span><b>Myself</b><span>I make and sell my own work.</span></span></button>
              <button type="button" className={v.kind==='business'?'on':''}
                aria-pressed={v.kind==='business'} onClick={()=>set('kind')('business')}>
                <i className="ti ti-building-store" aria-hidden="true"></i>
                <span><b>Business or group</b><span>A shop, a company or a self-help group.</span></span></button>
            </div>
            {show('kind')&&<div className="rg-e" role="alert">
              <i className="ti ti-alert-circle" aria-hidden="true"></i><span>{show('kind')}</span></div>}
          </div>
        </div>

        {v.kind==='individual'
          ?<Field id="artisanCardNumber" label="Pehchan card number" cls="short"
            help="If you have an artisan ID card.">
            <input id="artisanCardNumber" value={v.artisanCardNumber} placeholder="e.g. MH/1234/2020"
              onChange={onText('artisanCardNumber')}/></Field>
          :<>
            <Field id="businessName" label="Business name" need err={show('businessName')}>
              <input id="businessName" value={v.businessName} autoComplete="organization" placeholder="e.g. Nashik Bamboo Crafts"
                onChange={onText('businessName')} onBlur={blur('businessName')}/></Field>
            <Field id="companyRegNumber" label="Company number" need err={show('companyRegNumber')}>
              <input id="companyRegNumber" value={v.companyRegNumber} placeholder="e.g. U12345MH2020PTC123456 or SHG registration no."
                onChange={onText('companyRegNumber')} onBlur={blur('companyRegNumber')}/></Field>
            <Field id="udyamNumber" label="Udyam number">
              <input id="udyamNumber" value={v.udyamNumber} placeholder="e.g. UDYAM-MH-12-0012345" onChange={onText('udyamNumber')}/></Field>
          </>}

        <Field id="taxId" label="GST / TAN / PAN Number" need wide err={show('taxId')}
          ok={taxKind(v.taxId)?({gst:'GST number',tan:'TAN',pan:'PAN'} as any)[taxKind(v.taxId)]+' format is correct':''}
          help={<>GST (GSTIN): 27ABCDE1234F1Z5 &middot; TAN: ABCD12345E &middot; PAN: ABCDE1234F</>}>
          {taxHidden&&taxKind(v.taxId)==='pan'
            ?<div className="rg-in">
              <input id="taxId" readOnly value={'••••••'+String(v.taxId).toUpperCase().slice(-4)}/>
              <button type="button" className="inb quiet" onClick={()=>{setTaxHidden(false);set('taxId')('')}}>Change</button></div>
            :<input id="taxId" maxLength={15} placeholder="e.g. 27ABCDE1234F1Z5 or ABCD12345E or ABCDE1234F" value={v.taxId}
              onChange={e=>set('taxId')(e.target.value.toUpperCase().replace(/\s/g,'').slice(0,15))}
              onBlur={()=>{blur('taxId')();if(taxKind(v.taxId)==='pan')setTaxHidden(true)}}/>}
        </Field>
      </div>
    </section>

    {/* ---------- 2. craft and address ---------- */}
    <section className="rg-card">
      <h2><i className="ti ti-basket" aria-hidden="true"></i>Your craft and address</h2>
      <div className="rg-g">
        <div className="wide">
          <div className={`rg-f${show('crafts')?' bad':''}`} id="crafts" tabIndex={-1}>
            <label>What do you make?<Star/></label>
            <div className="rg-chips">{CATEGORIES.map(c=>
              <button key={c} type="button" aria-pressed={v.crafts.includes(c)}
                className={v.crafts.includes(c)?'on':''}
                onClick={()=>{setTouched(p=>({...p,crafts:true}));
                  set('crafts')(v.crafts.includes(c)?v.crafts.filter((x:string)=>x!==c):[...v.crafts,c])}}>
                {c}</button>)}</div>
            {show('crafts')&&<div className="rg-e" role="alert">
              <i className="ti ti-alert-circle" aria-hidden="true"></i><span>{show('crafts')}</span></div>}
            {!show('crafts')&&<div className="rg-h">Tap one or more.</div>}
          </div>
        </div>
        {v.crafts.includes('Other')&&
          <Field id="craftOther" label="Tell us what you make" need wide err={show('craftOther')}>
            <input id="craftOther" value={v.craftOther} placeholder="e.g. Bamboo baskets"
              onChange={onText('craftOther')} onBlur={blur('craftOther')}/></Field>}

        <div className="wide rg-sub"><b>Pickup address</b><span>Where our courier collects your parcels. Only our team sees this.</span></div>
        <Field id="house" label="House / flat number" need err={show('house')}>
          <input id="house" value={v.house} placeholder="e.g. Flat 12 or House No. 45" onChange={onText('house')} onBlur={blur('house')}/></Field>
        <Field id="building" label="Building number / name">
          <input id="building" value={v.building} placeholder="e.g. Sai Krupa Apartment" onChange={onText('building')}/></Field>
        <Field id="wing" label="Wing number" cls="short">
          <input id="wing" value={v.wing} placeholder="e.g. B" onChange={onText('wing')}/></Field>
        <Field id="street" label="Street" need err={show('street')}>
          <input id="street" value={v.street} placeholder="e.g. Gandhi Road" onChange={onText('street')} onBlur={blur('street')}/></Field>
        <Field id="area" label="Area / locality" need err={show('area')}>
          <input id="area" value={v.area} placeholder="e.g. College Road" onChange={onText('area')} onBlur={blur('area')}/></Field>
        <Field id="city" label="City / village" need err={show('city')}>
          <input id="city" value={v.city} placeholder="e.g. Nashik" onChange={onText('city')} onBlur={blur('city')}/></Field>
        <Field id="state" label="State" need err={show('state')}>
          <select id="state" value={v.state} onChange={e=>{set('state')(e.target.value);set('district')('')}} onBlur={blur('state')}>
            <option value="">Choose state</option>
            {STATES.map((s:string)=><option key={s}>{s}</option>)}</select></Field>
        <Field id="district" label="District" need err={show('district')} help={v.state?'':'Choose the state first.'}>
          <select id="district" value={v.district} disabled={!v.state} onChange={onText('district')} onBlur={blur('district')}>
            <option value="">{v.state?'Choose district':'Choose the state first'}</option>
            {[...districtsOf(v.state),...(v.district&&!districtsOf(v.state).includes(v.district)?[v.district]:[])]
              .map((x:string)=><option key={x}>{x}</option>)}</select></Field>
        <Field id="pincode" label="PIN code" need cls="tiny" err={show('pincode')}
          help={pinBusy?'Looking…':pinNote}>
          <input id="pincode" inputMode="numeric" autoComplete="postal-code" maxLength={6} placeholder="e.g. 422001"
            value={v.pincode} onChange={onDigits('pincode',6)} onBlur={blur('pincode')}/></Field>
      </div>
    </section>

    {/* ---------- 3. money ---------- */}
    <section className="rg-card">
      <h2><i className="ti ti-wallet" aria-hidden="true"></i>Bank details for payouts</h2>
      <div className="rg-g">
        <Field id="accountNumber" label="Account number" need err={show('accountNumber')}>
          {acctHidden&&RE.account.test(v.accountNumber)
            ?<div className="rg-in">
              <input id="accountNumber" readOnly value={'•••• •••• '+v.accountNumber.slice(-4)}/>
              <button type="button" className="inb quiet"
                onClick={()=>{setAcctHidden(false);set('accountNumber')('')}}>Change</button></div>
            :<input id="accountNumber" inputMode="numeric" maxLength={18} value={v.accountNumber} placeholder="e.g. 123456789012"
              onChange={onDigits('accountNumber',18)}
              onBlur={()=>{blur('accountNumber')();if(RE.account.test(v.accountNumber))setAcctHidden(true)}}/>}
        </Field>

        <Field id="ifsc" label="IFSC" need cls="short" err={show('ifsc')}>
          <input id="ifsc" maxLength={11} placeholder="e.g. SBIN0001234" value={v.ifsc}
            onChange={e=>set('ifsc')(e.target.value.toUpperCase().slice(0,11))}
            onBlur={blur('ifsc')}/></Field>

        <Field id="upiId" label="UPI ID" err={show('upiId')}>
          <input id="upiId" value={v.upiId} placeholder="e.g. sunita@okaxis" onChange={e=>set('upiId')(e.target.value.trim())} onBlur={blur('upiId')}/></Field>

        <div className="wide">
          {bankBusy&&<div className="rg-h">Checking your account…</div>}
          {!bankBusy&&bank&&(bank.status==='matched'
              ?<div className="rg-ok"><i className="ti ti-circle-check" aria-hidden="true"></i>
                <span>Name matches: {bank.nameFromBank}</span></div>
              :<div className="rg-h">{bank.message}</div>)}
        </div>
      </div>
    </section>

    {/* ---------- 4. community and story ---------- */}
    <section className="rg-card">
      <h2><i className="ti ti-users" aria-hidden="true"></i>Your community and story</h2>
      <div className="rg-g">
        <div className="wide">
          <div className={`rg-f${show('hasCommunity')?' bad':''}`}>
            <label id="hasCommunity" tabIndex={-1}>Do you belong to a particular community?<Star/></label>
            <div className="rg-yn">
              <button type="button" aria-pressed={v.hasCommunity==='yes'}
                className={v.hasCommunity==='yes'?'on':''}
                onClick={()=>{setTouched(p=>({...p,hasCommunity:true}));set('hasCommunity')('yes')}}>Yes</button>
              <button type="button" aria-pressed={v.hasCommunity==='no'}
                className={v.hasCommunity==='no'?'on':''}
                onClick={()=>{setTouched(p=>({...p,hasCommunity:true}));set('hasCommunity')('no')}}>No</button>
            </div>
            {show('hasCommunity')&&<div className="rg-e" role="alert">
              <i className="ti ti-alert-circle" aria-hidden="true"></i><span>{show('hasCommunity')}</span></div>}
          </div>
        </div>

        {v.hasCommunity==='yes'&&<>
          <Field id="communityName" label="Community name" need err={show('communityName')}>
            <select id="communityName" value={v.communityName}
              onChange={onText('communityName')} onBlur={blur('communityName')}>
              <option value="">Choose</option>
              {COMMUNITY_LIST.map(c=><option key={c}>{c}</option>)}</select></Field>
          {v.communityName==='Other'&&
            <Field id="communityOther" label="Write the name" need err={show('communityOther')}>
              <input id="communityOther" value={v.communityOther}
                onChange={onText('communityOther')} onBlur={blur('communityOther')}/></Field>}
          <Field id="livesIn" label="Where it lives">
            <input id="livesIn" value={v.livesIn} placeholder="e.g. Villages of Mandla, Madhya Pradesh" onChange={onText('livesIn')}/></Field>
          <Field id="knownFor" label="What it is known for">
            <input id="knownFor" value={v.knownFor} placeholder="e.g. Paintings made of dots and lines" onChange={onText('knownFor')}/></Field>
          <Field id="materials" label="Special materials">
            <input id="materials" value={v.materials} placeholder="e.g. Bamboo, natural colours" onChange={onText('materials')}/></Field>
          <Field id="festivals" label="Festivals or traditions">
            <input id="festivals" value={v.festivals} placeholder="e.g. Diwali, Pola" onChange={onText('festivals')}/></Field>
          <Field id="special" label="What makes it special" wide>
            <textarea id="special" value={v.special} onChange={onText('special')}/></Field>
        </>}

        <Field id="story" label="Tell us about your work" wide>
          <textarea id="story" value={v.story} placeholder="e.g. I have made bamboo baskets for twenty years. My mother taught me." onChange={onText('story')}/>
          {speech()&&<button type="button" className="b2" style={{marginTop:10}}
            onClick={listen} disabled={hearing}>
            <i className="ti ti-microphone" aria-hidden="true"></i> {hearing?'Listening…':'Speak instead'}</button>}
        </Field>
      </div>
    </section>

    {/* ---------- the end ---------- */}
    <div className="rg-end">
      <label className="rg-chk" id="agree" tabIndex={-1}>
        <input type="checkbox" checked={v.agree}
          onChange={e=>{set('agree')(e.target.checked);setTouched(p=>({...p,agree:true}))}}/>
        <span><Star/> I agree to the <a href="#/support/policies/seller-terms" target="_blank" rel="noopener">Seller Terms &amp; Conditions</a> and
          <a href="#/support/policies/privacy" target="_blank" rel="noopener">Privacy Policy</a>.</span>
      </label>
      {show('agree')&&<div className="rg-e" role="alert">
        <i className="ti ti-alert-circle" aria-hidden="true"></i><span>{show('agree')}</span></div>}
    </div>

    {missingOnce.length>0&&<div className="rg-miss" role="alert">
      <b>Please finish these first:</b>
      <ul>{missingOnce.map(m=><li key={m}>{m}</li>)}</ul></div>}
    {sendErr&&<div className="rg-miss" role="alert">{sendErr}</div>}

    <div className="rg-send">
      <button type="button" className="b1" onClick={submit} disabled={sending||!v.agree}>
        {sending?'Sending…':'Send for approval'}</button>
    </div>
  </div></>;
}

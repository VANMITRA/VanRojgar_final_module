/* Aadhaar identity check. It talks to the real server only (never the seller mock) and keeps nothing in the
   browser's storage: the file and the PDF password live in this component's memory until it is sent. */
import {useEffect,useRef,useState} from 'react';
import {API_URL} from '../../config';

type Status={status:'not_verified'|'pending'|'verified'|'failed'|'manual_review',available:boolean,
  registeredName:string,reason:string|null};

const MAX=4*1024*1024;      // the whole request
const PHOTO_MAX=1.9*1024*1024; // so that two photos fit in it
const DOCX='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const isImage=(f:File)=>f.type.startsWith('image/');

/** A PDF or Word file is sent as it is. Any picture the browser can open becomes a JPG or PNG that fits. */
async function prepare(f:File):Promise<File>{
  const ext=f.name.split('.').pop()?.toLowerCase();
  if(ext==='pdf'||ext==='docx'){
    if(f.size>MAX)throw new Error('The file must be 4 MB or smaller.');
    return new File([f],f.name,{type:ext==='pdf'?'application/pdf':DOCX});
  }
  if(ext==='doc')throw new Error('Old Word files (.doc) cannot be read. Save it as .docx or PDF.');
  if((f.type==='image/jpeg'||f.type==='image/png')&&f.size<=PHOTO_MAX)return f;
  const bitmap=await createImageBitmap(f).catch(()=>{throw new Error('This file type cannot be read. Use PDF, Word (.docx), JPG or PNG.')});
  const scale=Math.min(1,3000/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
  const g=canvas.getContext('2d')!;
  g.fillStyle='#fff';g.fillRect(0,0,canvas.width,canvas.height);
  g.drawImage(bitmap,0,0,canvas.width,canvas.height);
  const blob=await new Promise<Blob|null>(done=>canvas.toBlob(done,'image/jpeg',0.92));
  if(!blob||blob.size>PHOTO_MAX)throw new Error('This picture is too large. Please use a smaller one.');
  return new File([blob],f.name.replace(/\.\w+$/,'')+'.jpg',{type:'image/jpeg'});
}

/** One chooser with its preview. */
function Pick({label,file,accept,disabled,onPick,onClear}:{label:string,file:File|null,accept:string,
  disabled:boolean,onPick:(f:File)=>void,onClear:()=>void}){
  const input=useRef<HTMLInputElement>(null);
  const [preview,setPreview]=useState('');
  useEffect(()=>{
    if(!file){setPreview('');return}
    const url=URL.createObjectURL(file);setPreview(url);
    return()=>URL.revokeObjectURL(url);
  },[file]);
  return <div style={{margin:'12px 0'}}>
    <input ref={input} type="file" accept={accept} style={{display:'none'}}
      onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)onPick(f)}}/>
    <div className="rg-h"><b>{label}</b></div>
    <div className="rg-photo">
      <button type="button" className="b2" disabled={disabled} onClick={()=>input.current?.click()}>
        {file?'Replace':'Choose'}</button>
      {file&&<button type="button" className="b2" disabled={disabled} onClick={onClear}>Remove</button>}
    </div>
    {file&&preview&&<div style={{marginTop:8}}>
      <div className="rg-h">{file.name}</div>
      {file.type==='application/pdf'&&<iframe src={preview} title={label+' preview'} style={{width:'100%',height:320,border:0}}/>}
      {isImage(file)&&<img src={preview} alt={label+' preview'} style={{maxWidth:'100%',maxHeight:320}}/>}
    </div>}
  </div>;
}
const CONSENT_VERSION='1'; // must match the server

const REASON:Record<string,string>={
  qr_unreadable:'We could not read a QR code. Use a sharp, straight, well-lit picture, or your e-Aadhaar PDF.',
  not_secure_qr:'This is not an Aadhaar Secure QR code.',
  signature_invalid:'The digital signature could not be verified, so this document was not accepted.',
  unsupported_qr_format:'This QR code is in a format we cannot read yet.',
  unsupported_document:'This file could not be read. Use PDF, Word (.docx), JPG or PNG.',
  image_too_large:'This picture is too large. Please use a smaller one.',
  pdf_password:'This PDF is locked. Type its password below and try again.',
  processing_error:'Something went wrong while checking. Please try again.',
  name_mismatch:'But the name on it is different from your account name, so your account is not verified yet.',
  certificate_expired:'But it is signed with an older UIDAI certificate, so our team needs to check it.',
  alternative_requested:'Our team will contact you to check your identity another way.',
  review_rejected:'Our team could not confirm your identity. Please contact support.',
};

async function call(path:string,init:RequestInit={},base='/seller/aadhaar'):Promise<Status>{
  let token='';
  try{token=localStorage.getItem('vr-token')||''}catch{}
  const r=await fetch(`${API_URL}/api/v1${base}${path}`,{...init,
    headers:{...init.headers,Authorization:`Bearer ${token}`}});
  const j=await r.json().catch(()=>null);
  if(!r.ok)throw Object.assign(new Error(j?.error?.message||'Something went wrong. Please try again.'),{http:r.status});
  return j.data;
}

/** The server's answer is the only thing that can show "Verified". */
export default function AadhaarVerify({name,onName}:{name?:string,onName?:(name:string)=>void}){
  const [state,setState]=useState<Status|null>(null);
  const [note,setNote]=useState('Checking your verification status…');
  const [file,setFile]=useState<File|null>(null),[back,setBack]=useState<File|null>(null);
  const [password,setPassword]=useState(''),[consent,setConsent]=useState(false);
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const [again,setAgain]=useState(false);

  useEffect(()=>{
    if(!API_URL){setNote('Identity verification needs the VanRozgar server, which is not set up here.');return}
    call('').then(s=>{setState(s);setNote('')})
      .catch(e=>setNote(e.http===401?'Log in to your seller account to verify your identity.':e.message));
  },[]);

  const clear=()=>{setFile(null);setBack(null);setPassword('');setError('')};
  const pick=(set:(f:File|null)=>void,photoOnly=false)=>async(f:File)=>{
    setError('');set(null);
    try{
      const ready=await prepare(f);
      if(photoOnly&&!isImage(ready))throw new Error('The back side must be a photo.');
      set(ready);
    }catch(e:any){setError(e.message)}
  };
  const needsBack=!!file&&isImage(file);
  const ready=!!file&&(!needsBack||!!back);

  /* The card is checked against the account name on the server. On the registration form, the name typed
     there is saved to the account first (which also clears any earlier result). */
  const typed=(name||'').trim();
  const rename=typed.length>=2&&typed!==state?.registeredName;
  const send=async(path:string,init:RequestInit)=>{
    setBusy(true);setError('');
    try{
      if(rename&&path==='/verify')await call('/profile',{method:'PATCH',
        headers:{'Content-Type':'application/json'},body:JSON.stringify({name:typed})},'/auth');
      setState(await call(path,init));clear();setAgain(false)}
    catch(e:any){setError(e.http===401?'Your session has ended. Log in again, then verify.':e.message)}
    finally{setBusy(false)}
  };
  const verify=()=>{
    if(!ready||!consent)return;
    let body:BodyInit=file!;
    if(needsBack){const form=new FormData();form.append('front',file!);form.append('back',back!);body=form}
    send('/verify',{method:'POST',body,headers:{...(needsBack?{}:{'Content-Type':file!.type}),
      'X-Aadhaar-Consent':CONSENT_VERSION,...(password?{'X-Document-Password':encodeURIComponent(password)}:{})}});
  };

  const status=state?.status;
  /* The one answer the seller sees. "Genuine" means UIDAI's signature passed; only `verified` verifies the account. */
  const genuine=state?.reason==='name_mismatch'||state?.reason==='certificate_expired';
  const answer=status==='verified'?'Aadhaar verified'
    :status==='manual_review'?(genuine?'This Aadhaar card is genuine':'Sent to our team for checking')
    :status==='failed'?'Aadhaar not verified'
    :status==='pending'?'Checking your Aadhaar…':'';
  const good=status==='verified'||(status==='manual_review'&&genuine);
  const open=status==='not_verified'||status==='failed'||(status==='manual_review'&&again);

  return <section className="rg-card">
    <h2><i className="ti ti-id-badge-2" aria-hidden="true"></i>Aadhaar Identity Verification</h2>
    {note&&<div className="rg-h">{note}</div>}
    {state&&<div aria-live="polite">
      {answer&&<p className={good?'rg-ok':status==='failed'?'rg-e':'rg-h'} role="status">
        {(good||status==='failed')&&<i className={`ti ti-${good?'circle-check':'alert-circle'}`} aria-hidden="true"></i>}
        <span><b>{answer}</b></span></p>}
      {state.reason&&<div className="rg-h">{REASON[state.reason]||'Verification could not be completed.'}</div>}

      {status==='manual_review'&&!again&&<p><button type="button" className="b2" onClick={()=>setAgain(true)}>
        Try again</button></p>}

      {open&&<>
        {!state.available&&<div className="rg-h">Aadhaar verification is not switched on yet. You can use the other method below.</div>}
        {state.available&&<>
          <p className="rg-h">Upload your e-Aadhaar (PDF), a Word file (.docx) with your Aadhaar picture in it, or
            photos of the front and back of your card. The large square QR code must be complete and sharp.</p>
          {onName&&<div className="rg-f">
            <label htmlFor="aadhaarName">Full name as on your Aadhaar</label>
            <input id="aadhaarName" autoComplete="name" value={name||''} disabled={busy}
              onChange={e=>onName(e.target.value)}/>
          </div>}
          <p className="rg-h">The card will be checked against the name <b>{rename?typed:state.registeredName}</b>.
            It must match the name on the card in full.{rename&&' This will also become your account name.'}</p>
          <Pick label={needsBack?'Front of the card':'Aadhaar file or front photo'} file={file} disabled={busy}
            accept="image/*,.pdf,.docx" onPick={f=>{setBack(null);setPassword('');pick(setFile)(f)}} onClear={clear}/>
          {needsBack&&<Pick label="Back of the card" file={back} disabled={busy} accept="image/*"
            onPick={pick(setBack,true)} onClear={()=>setBack(null)}/>}
          {file?.type==='application/pdf'&&<div className="rg-f">
            <label htmlFor="aadhaarPdfPassword">PDF password (if it is locked)</label>
            <input id="aadhaarPdfPassword" type="password" autoComplete="off" value={password}
              onChange={e=>setPassword(e.target.value)}/>
            <div className="rg-h">For e-Aadhaar: the first 4 letters of your name in capitals, then your birth year.</div>
          </div>}
          <label className="rg-chk" style={{margin:'12px 0'}}>
            <input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>
            <span>I choose to verify with Aadhaar. TrebTech (VanRozgar) may read the QR code in these files to
              check its UIDAI signature and compare the name with my account. The files are not saved, and my
              Aadhaar number is not stored. If the name differs, it is kept until our team has reviewed it.
              This is optional: I can use another method instead.</span></label>
          <button type="button" className="b1" disabled={!ready||!consent||busy} onClick={verify}>
            {busy?'Verifying…':'Verify Aadhaar'}</button>
        </>}
        <p><button type="button" className="b2" disabled={busy} onClick={()=>send('/alternative',{method:'POST'})}>
          Verify without Aadhaar</button></p>
      </>}
      {error&&<div className="rg-e" role="alert">{error}</div>}
    </div>}
  </section>;
}

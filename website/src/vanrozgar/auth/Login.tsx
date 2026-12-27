import {useEffect,useState} from 'react';
import {useApp} from '../store';
import Shell from './Shell';
import {login,sendOtp,verifyOtp,authMode} from './auth';
import {takeBack} from './back';
import {runPending,takePending} from '../buyer/ui';
import {DEMO_MODE} from '../../config';

/* #/login — one box to start with: a mobile number or an email address.
   A mobile number asks for a code; an email asks for the password.
   The server checks both. The password and the code are never kept in the page or the browser. */

const TEN=/^[6-9][0-9]{9}$/;
const looksLikeEmail=(s:string)=>s.includes('@');
const digitsOf=(s:string)=>s.replace(/\D/g,'');

type Step='who'|'code'|'password';

export default function Login(){
  const a=useApp();
  const [who,setWho]=useState('');
  const [step,setStep]=useState<Step>('who');
  const [code,setCode]=useState(''),[password,setPassword]=useState('');
  const [show,setShow]=useState(false);
  const [err,setErr]=useState(''),[note,setNote]=useState('');
  const [busy,setBusy]=useState(false);
  const [canOtp,setCanOtp]=useState(DEMO_MODE);
  const [testCode,setTestCode]=useState('');

  /* Whether the server can send a code at all. Nothing secret comes back from this. */
  useEffect(()=>{let on=true;authMode().then(m=>{if(on)setCanOtp(m.otp)}).catch(()=>{});return()=>{on=false}},[]);

  /* Finish whatever they clicked before we asked them to log in, then go back to that page. */
  const finish=async(role:string,user:any)=>{
    a.setRole(role);a.setUser(user);a.setMenu(false);
    if(role==='admin'){location.hash='#/admin';return}
    const pend=takePending();
    const back=takeBack();
    await runPending(pend);
    setBusy(false);
    if(pend)a.toast(pend.kind==='cart'?'Added to your cart.':'Saved to your wishlist.');
    location.hash=pend?pend.back:back;
  };

  /* Step 1: work out from what they typed whether to ask for a code or for a password. */
  const next=async()=>{
    setErr('');setNote('');
    const v=who.trim();
    if(!v)return setErr('Please write your mobile number or your email address.');
    if(looksLikeEmail(v)){setStep('password');return}
    const ten=digitsOf(v);
    if(!TEN.test(ten))return setErr('Write a 10-digit mobile number, or your email address.');
    if(!canOtp)return setErr('We cannot send an SMS code yet. Please log in with your email address and password.');
    setBusy(true);
    const r=await sendOtp(ten);
    setBusy(false);
    if(r.error)return setErr(r.error);
    setTestCode(r.code||'');
    setNote(`We sent a 6-digit code to ${ten}.`);
    setStep('code');
  };

  const submitCode=async()=>{
    setErr('');
    if(code.length!==6)return setErr('The code has 6 digits.');
    setBusy(true);
    const r=await verifyOtp(digitsOf(who),code);
    if(r.error){setBusy(false);setErr(r.error);return}
    await finish(r.role,r.user);
  };

  const submitPassword=async()=>{
    setErr('');
    if(!password)return setErr('Please write your password.');
    setBusy(true);
    const r=await login(who.trim(),password);
    if(r.error){setBusy(false);setErr(r.error);return}
    await finish(r.role,r.user);
  };

  const startOver=()=>{setStep('who');setCode('');setPassword('');setErr('');setNote('');setTestCode('')};

  return <Shell>
    <h3>Log in</h3>

    {step==='who'&&<>
      <div className="sub">Your mobile number, or the email address you signed up with.</div>
      <label htmlFor="who">Mobile number or email</label>
      <div className="pill"><input id="who" autoComplete="username" autoFocus
        placeholder="10-digit number or name@example.com" value={who}
        aria-describedby={err?'lg-e-who':'lg-h'}
        onChange={e=>{setWho(e.target.value);setErr('')}}
        onKeyDown={e=>{if(e.key==='Enter')next()}}/></div>
      <div className="hint" id="lg-h">A mobile number gets a one-time code. An email asks for your password.</div>
      {err&&<div className="e" id="lg-e-who" role="alert">{err}</div>}
      <button type="button" className="btn" disabled={busy} onClick={next}>
        {busy?'Please wait...':'Continue'}</button>
      {DEMO_MODE&&canOtp&&<div className="hint">Trying the site out? Use 9000000001 with the code 123456.</div>}
      <div className="center">Do not have an account?<br/><a className="lk" href="#/signup">Sign up</a></div>
    </>}

    {step==='code'&&<>
      <div className="sub">{note}</div>
      <label htmlFor="otp">6-digit code</label>
      <div className="pill"><input id="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
        autoFocus placeholder="______" value={code} aria-describedby={err?'lg-e-code':undefined}
        onChange={e=>{setCode(digitsOf(e.target.value).slice(0,6));setErr('')}}
        onKeyDown={e=>{if(e.key==='Enter')submitCode()}}/></div>
      {testCode&&<div className="hint">Test code: {testCode}</div>}
      {err&&<div className="e" id="lg-e-code" role="alert">{err}</div>}

      <button type="button" className="btn" disabled={busy} onClick={submitCode}>
        {busy?'Checking...':'Log in'}</button>
      <div className="center"><button type="button" className="lk" onClick={startOver}>Use a different number or email</button></div>
    </>}

    {step==='password'&&<>
      <div className="sub">Logging in as {who.trim()}.</div>
      <label htmlFor="pw">Password</label>
      <div className="pill"><input id="pw" type={show?'text':'password'} autoComplete="current-password"
        autoFocus placeholder="Your password" value={password} aria-describedby={err?'lg-e-pw':undefined}
        onChange={e=>{setPassword(e.target.value);setErr('')}}
        onKeyDown={e=>{if(e.key==='Enter')submitPassword()}}/>
        <button type="button" className="lk" aria-pressed={show}
          onClick={()=>setShow(!show)}>{show?'Hide':'Show'}</button></div>
      {err&&<div className="e" id="lg-e-pw" role="alert">{err}</div>}
      <button type="button" className="btn" disabled={busy} onClick={submitPassword}>
        {busy?'Checking...':'Log in'}</button>
      <div className="center"><button type="button" className="lk" onClick={startOver}>Use a different number or email</button></div>
      <div className="center">Do not have an account?<br/><a className="lk" href="#/signup">Sign up</a></div>
    </>}

    <div className="hint">You need an account only to use the cart, the wishlist and to order.
      Looking around the shop needs no account.</div>
  </Shell>;
}

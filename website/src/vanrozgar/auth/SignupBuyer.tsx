import {useState} from 'react';
import {useApp} from '../store';
import Shell from './Shell';
import {Done,toHome} from './fields';
import {buyerApi} from '../buyer/api';
import {runPending,takePending} from '../buyer/ui';

/* #/signup — making an account with an email and a password.
   Nothing else is asked for: an address is only needed later, at checkout. */
export default function SignupBuyer(){
  const a=useApp();
  const [name,setName]=useState(''),[email,setEmail]=useState('');
  const [password,setPassword]=useState(''),[again,setAgain]=useState('');
  const [show,setShow]=useState(false);
  const [err,setErr]=useState(''),[field,setField]=useState('');
  const [known,setKnown]=useState(false);
  const [busy,setBusy]=useState(false),[done,setDone]=useState(false);

  const submit=async()=>{
    setErr('');setField('');setKnown(false);
    if(password!==again){
      setErr('The two passwords are not the same. Please type them again.');setField('again');
      document.getElementById('pw2')?.focus();return;
    }
    setBusy(true);
    try{
      const who=await buyerApi.signUp({name,email,password});
      a.setRole('buy');a.setUser({name:who.name,email:who.email});a.setMenu(false);
      /* Whatever they clicked before we asked them to sign up. */
      const pend=takePending();await runPending(pend);
      setBusy(false);
      if(pend){a.toast(pend.kind==='cart'?'Added to your cart.':'Saved to your wishlist.');location.hash=pend.back;return}
      setDone(true);
    }catch(e:any){
      setBusy(false);
      setErr(e?.message||'We could not make your account. Please try again.');
      setField(e?.field||'');
      /* The email already has an account: send them to log in instead. */
      setKnown(e?.code==='email_taken');
      setTimeout(()=>document.getElementById(
        e?.field==='password'?'pw':e?.field==='name'?'nm':'em')?.focus(),0);
    }
  };

  if(done)return <Done title="Your account is ready" text="You are logged in and can start shopping.">
    <button type="button" className="btn" onClick={()=>{location.hash='#/resources'}}>Start shopping</button>
    <button type="button" className="btn o" style={{marginTop:8}} onClick={toHome}>Go to the home page</button></Done>;

  return <Shell>
    <h3>Sign up</h3>
    <div className="sub">An email and a password is all we need.</div>

    <label htmlFor="nm">Your name</label>
    <div className="pill"><input id="nm" autoComplete="name" placeholder="The name for your orders"
      value={name} aria-invalid={field==='name'} aria-describedby={err?'su-e':undefined}
      onChange={e=>{setName(e.target.value);setErr('')}}
      onKeyDown={e=>{if(e.key==='Enter')document.getElementById('em')?.focus()}}/></div>

    <label htmlFor="em">Email address</label>
    <div className="pill"><input id="em" type="email" inputMode="email" autoComplete="email"
      placeholder="name@example.com" value={email} aria-invalid={field==='email'}
      aria-describedby={err?'su-e':undefined}
      onChange={e=>{setEmail(e.target.value);setErr('');setKnown(false)}}
      onKeyDown={e=>{if(e.key==='Enter')document.getElementById('pw')?.focus()}}/></div>

    <label htmlFor="pw">Password</label>
    <div className="pill"><input id="pw" type={show?'text':'password'} autoComplete="new-password"
      placeholder="At least 8 characters" value={password} aria-invalid={field==='password'}
      aria-describedby="pw-h" onChange={e=>{setPassword(e.target.value);setErr('')}}
      onKeyDown={e=>{if(e.key==='Enter')document.getElementById('pw2')?.focus()}}/>
      <button type="button" className="lk" aria-pressed={show}
        onClick={()=>setShow(!show)}>{show?'Hide':'Show'}</button></div>
    <div className="hint" id="pw-h">At least 8 characters. Keep it to yourself: nobody from VanRozgar will ever ask for it.</div>

    <label htmlFor="pw2">Password again</label>
    <div className="pill"><input id="pw2" type={show?'text':'password'} autoComplete="new-password"
      placeholder="Type it once more" value={again} aria-invalid={field==='again'}
      aria-describedby={err?'su-e':undefined}
      onChange={e=>{setAgain(e.target.value);setErr('')}}
      onKeyDown={e=>{if(e.key==='Enter')submit()}}/></div>

    {err&&<div className="e" id="su-e" role="alert">{err}</div>}
    {known&&<div className="note">
      <b>This email is already signed up.</b> Log in with it instead.
      <button type="button" className="btn" style={{marginTop:8}}
        onClick={()=>{location.hash='#/login'}}>Log in</button></div>}

    <button type="button" className="btn" disabled={busy} onClick={submit}>
      {busy?'Making your account...':'Sign up'}</button>

    <div className="center">Already have an account?<br/><a className="lk" href="#/login">Log in</a></div>
    <div className="hint">By signing up you agree to the <a className="lk" href="#/terms">terms of use</a> and
      the <a className="lk" href="#/privacy">privacy policy</a>.</div>
  </Shell>;
}

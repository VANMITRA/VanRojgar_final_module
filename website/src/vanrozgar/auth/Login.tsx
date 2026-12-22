import {useState} from 'react';
import {useApp} from '../store';
import Shell from './Shell';
import {Done,toHome} from './fields';
import {login} from './auth';
import {runPending,takePending} from '../buyer/ui';

/* #/login — logging in with the email (or mobile number) and password.
   The server checks them; the password is never kept in the page or in the browser. */
export default function Login(){
  const a=useApp();
  const [email,setEmail]=useState(''),[password,setPassword]=useState('');
  const [show,setShow]=useState(false);
  const [err,setErr]=useState(''),[field,setField]=useState('');
  const [busy,setBusy]=useState(false),[done,setDone]=useState(false);

  const submit=async()=>{
    setErr('');setField('');
    if(!email.trim()||!password){setErr('Enter your email or mobile number, and your password.');return}
    setBusy(true);
    const r=await login(email,password);
    if(r.error){setBusy(false);setErr(r.error);return}
    a.setRole(r.role);a.setUser(r.user);a.setMenu(false);
    if(r.role==='admin'){location.hash='#/admin';return}
    /* Whatever they clicked before we asked them to log in. */
    const pend=takePending();await runPending(pend);
    setBusy(false);
    if(pend){a.toast(pend.kind==='cart'?'Added to your cart.':'Saved to your wishlist.');location.hash=pend.back;return}
    setDone(true);
  };

  if(done)return <Done title="Welcome back" text="You are logged in.">
    <button type="button" className="btn" onClick={toHome}>Go to the home page</button>
    <button type="button" className="btn o" style={{marginTop:8}}
      onClick={()=>{location.hash='#/resources'}}>Start shopping</button></Done>;

  return <Shell login>
    <h3>Log in</h3>
    <div className="sub">With the email or mobile number and password you signed up with.</div>

    <label htmlFor="em">Email or mobile number</label>
    <div className="pill"><input id="em" autoComplete="username"
      placeholder="name@example.com or 10-digit number" value={email} aria-invalid={field==='email'}
      aria-describedby={err?'lg-e':undefined}
      onChange={e=>{setEmail(e.target.value);setErr('')}}
      onKeyDown={e=>{if(e.key==='Enter')document.getElementById('pw')?.focus()}}/></div>

    <label htmlFor="pw">Password</label>
    <div className="pill"><input id="pw" type={show?'text':'password'} autoComplete="current-password"
      placeholder="Your password" value={password} aria-invalid={field==='password'}
      aria-describedby={err?'lg-e':undefined}
      onChange={e=>{setPassword(e.target.value);setErr('')}}
      onKeyDown={e=>{if(e.key==='Enter')submit()}}/>
      <button type="button" className="lk" aria-pressed={show}
        onClick={()=>setShow(!show)}>{show?'Hide':'Show'}</button></div>

    {err&&<div className="e" id="lg-e" role="alert">{err}</div>}

    <button type="button" className="btn" disabled={busy} onClick={submit}>
      {busy?'Checking...':'Log in'}</button>

    <div className="center">Do not have an account?<br/><a className="lk" href="#/signup">Sign up</a></div>
    <div className="hint">You need an account only to use the cart, the wishlist and to order.
      Looking around the shop needs no account.</div>
  </Shell>;
}

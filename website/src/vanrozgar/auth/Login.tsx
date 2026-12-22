import {useState} from 'react';
import {useApp} from '../store';
import Shell from './Shell';
import {Done,toHome} from './fields';
import {buyerApi} from '../buyer/api';
import {runPending,takePending} from '../buyer/ui';

/* #/login — logging in with the email and password made on this site.
   The password is sent to the API and never kept in the page or in the browser. */
export default function Login(){
  const a=useApp();
  const [email,setEmail]=useState(''),[password,setPassword]=useState('');
  const [show,setShow]=useState(false);
  const [err,setErr]=useState(''),[field,setField]=useState('');
  const [newHere,setNewHere]=useState(false);
  const [busy,setBusy]=useState(false),[done,setDone]=useState(false);

  const submit=async()=>{
    setErr('');setField('');setNewHere(false);setBusy(true);
    try{
      const who=await buyerApi.logIn(email,password);
      a.setRole('buy');a.setUser({name:who.name,email:who.email});a.setMenu(false);
      /* Whatever they clicked before we asked them to log in. */
      const pend=takePending();await runPending(pend);
      setBusy(false);
      if(pend){a.toast(pend.kind==='cart'?'Added to your cart.':'Saved to your wishlist.');location.hash=pend.back;return}
      setDone(true);
    }catch(e:any){
      setBusy(false);
      setErr(e?.message||'We could not log you in. Please try again.');
      setField(e?.field||'');
      /* No account with that email: offer the sign-up page straight away. */
      setNewHere(e?.code==='not_signed_up');
      setTimeout(()=>document.getElementById(e?.field==='password'?'pw':'em')?.focus(),0);
    }
  };

  if(done)return <Done title="Welcome back" text="You are logged in.">
    <button type="button" className="btn" onClick={toHome}>Go to the home page</button>
    <button type="button" className="btn o" style={{marginTop:8}}
      onClick={()=>{location.hash='#/resources'}}>Start shopping</button></Done>;

  return <Shell login>
    <h3>Log in</h3>
    <div className="sub">With the email and password you made on VanRozgar.</div>

    <label htmlFor="em">Email address</label>
    <div className="pill"><input id="em" type="email" inputMode="email" autoComplete="email"
      placeholder="name@example.com" value={email} aria-invalid={field==='email'}
      aria-describedby={err?'lg-e':undefined}
      onChange={e=>{setEmail(e.target.value);setErr('');setNewHere(false)}}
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
    {newHere&&<div className="note">
      <b>You are new here.</b> Sign up once with your email and a password, and then you can log in.
      <button type="button" className="btn" style={{marginTop:8}}
        onClick={()=>{location.hash='#/signup'}}>Sign up</button></div>}

    <button type="button" className="btn" disabled={busy} onClick={submit}>
      {busy?'Checking...':'Log in'}</button>

    <div className="center">Do not have an account?<br/><a className="lk" href="#/signup">Sign up</a></div>
    <div className="hint">You need an account only to use the cart, the wishlist and to order.
      Looking around the shop needs no account.</div>
  </Shell>;
}

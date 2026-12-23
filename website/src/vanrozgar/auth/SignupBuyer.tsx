import {useState} from 'react';
import {useApp} from '../store';
import Shell from './Shell';
import {Done,PHONE_MSG,emailOk,phoneOk,toHome} from './fields';
import {submitForm} from './auth';
import {runPending,takePending} from '../buyer/ui';
import {takeBack} from './back';

/* #/signup — making a buyer account. It is saved on the server.
   An address is only needed later, at checkout. */
export default function SignupBuyer(){
  const a=useApp();
  const [name,setName]=useState(''),[email,setEmail]=useState(''),[phone,setPhone]=useState('');
  const [password,setPassword]=useState(''),[again,setAgain]=useState('');
  const [show,setShow]=useState(false);
  const [err,setErr]=useState(''),[field,setField]=useState('');
  const [busy,setBusy]=useState(false),[done,setDone]=useState(false);

  const bad=(f:string,message:string)=>{setErr(message);setField(f);document.getElementById(f)?.focus()};
  const submit=async()=>{
    setErr('');setField('');
    if(name.trim().length<2)return bad('nm','Please write your name.');
    if(!emailOk(email))return bad('em','Write an email address like name@example.com.');
    if(!phoneOk(phone))return bad('ph',PHONE_MSG);
    if(password.length<8)return bad('pw','Use at least 8 characters, so your account stays safe.');
    if(password!==again)return bad('pw2','The two passwords are not the same. Please type them again.');
    setBusy(true);
    const error=await submitForm('buyer',{name:name.trim(),email,phone,pw:password});
    if(error){setBusy(false);setErr(error);return}
    /* Every new account is a buyer. Selling is asked for later, from the home page banner
       or from My profile, and the same account keeps on buying. */
    a.setRole('buy');a.setUser({name:name.trim(),email:email.trim(),phone});a.setMenu(false);
    /* Whatever they clicked before we asked them to sign up. */
    const pend=takePending();const back=takeBack();await runPending(pend);
    setBusy(false);
    if(pend){a.toast(pend.kind==='cart'?'Added to your cart.':'Saved to your wishlist.');location.hash=pend.back;return}
    if(back!=='#/'){location.hash=back;return}
    setDone(true);
  };

  if(done)return <Done title="Your account is ready" text="You are logged in and can start shopping.">
    <button type="button" className="btn" onClick={()=>{location.hash='#/shop'}}>Start shopping</button>
    <button type="button" className="btn o" style={{marginTop:8}} onClick={toHome}>Go to the home page</button></Done>;

  return <Shell>
    <h3>Sign up</h3>
    <div className="sub">Create your account. You can shop straight away.</div>

    <label htmlFor="nm">Your name</label>
    <div className="pill"><input id="nm" autoComplete="name" placeholder="The name for your orders"
      value={name} aria-invalid={field==='nm'} aria-describedby={err?'su-e':undefined}
      onChange={e=>{setName(e.target.value);setErr('')}}
      onKeyDown={e=>{if(e.key==='Enter')document.getElementById('em')?.focus()}}/></div>

    <label htmlFor="em">Email address</label>
    <div className="pill"><input id="em" type="email" inputMode="email" autoComplete="email"
      placeholder="name@example.com" value={email} aria-invalid={field==='em'}
      aria-describedby={err?'su-e':undefined}
      onChange={e=>{setEmail(e.target.value);setErr('')}}
      onKeyDown={e=>{if(e.key==='Enter')document.getElementById('pw')?.focus()}}/></div>

    <label htmlFor="ph">Mobile number</label>
    <div className="pill"><span className="pre">+91</span><input id="ph" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10}
      placeholder="10-digit number" value={phone} aria-invalid={field==='ph'}
      onChange={e=>{setPhone(e.target.value.replace(/\D/g,''));setErr('')}}/></div>

    <label htmlFor="pw">Password</label>
    <div className="pill"><input id="pw" type={show?'text':'password'} autoComplete="new-password"
      placeholder="At least 8 characters" value={password} aria-invalid={field==='pw'}
      aria-describedby="pw-h" onChange={e=>{setPassword(e.target.value);setErr('')}}
      onKeyDown={e=>{if(e.key==='Enter')document.getElementById('pw2')?.focus()}}/>
      <button type="button" className="lk" aria-pressed={show}
        onClick={()=>setShow(!show)}>{show?'Hide':'Show'}</button></div>
    <div className="hint" id="pw-h">At least 8 characters. Keep it to yourself: nobody from VanRozgar will ever ask for it.</div>

    <label htmlFor="pw2">Password again</label>
    <div className="pill"><input id="pw2" type={show?'text':'password'} autoComplete="new-password"
      placeholder="Type it once more" value={again} aria-invalid={field==='pw2'}
      aria-describedby={err?'su-e':undefined}
      onChange={e=>{setAgain(e.target.value);setErr('')}}
      onKeyDown={e=>{if(e.key==='Enter')submit()}}/></div>

    {err&&<div className="e" id="su-e" role="alert">{err}</div>}

    <button type="button" className="btn" disabled={busy} onClick={submit}>
      {busy?'Making your account...':'Sign up'}</button>

    <div className="center">Already have an account?<br/><a className="lk" href="#/login">Login</a></div>
    <div className="hint">By signing up you agree to the <a className="lk" href="#/support/policies/terms">terms of use</a> and
      the <a className="lk" href="#/support/policies/privacy">privacy policy</a>.</div>
  </Shell>;
}

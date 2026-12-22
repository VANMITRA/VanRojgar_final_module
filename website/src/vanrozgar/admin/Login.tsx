/* Admin login: ID, password, then an OTP (Section 3.1).
   It lives at #/admin/login and nothing on the public site links to it.
   This form is a convenience, not a lock: the backend checks the admin role on every call. */
import {useState} from 'react';
import {adminApi} from './api';
import {TEST_LOGINS} from './config';
import {ErrBox,go,useAction} from './ui';
import './admin.css';

export default function AdminLogin(){
  const [step,setStep]=useState<'who'|'otp'>('who');
  const [loginId,setLoginId]=useState('');
  const [password,setPassword]=useState('');
  const [code,setCode]=useState('');
  const [sentCode,setSentCode]=useState('');
  const act=useAction();

  const send=(e:React.FormEvent)=>{
    e.preventDefault();
    act.run(()=>adminApi.login(loginId,password),r=>{setSentCode(r.devCode||'');setStep('otp')});
  };
  const check=(e:React.FormEvent)=>{
    e.preventDefault();
    act.run(()=>adminApi.verifyOtp(loginId,code),()=>go('#/admin'));
  };

  return <div className="ad-login">
    <div className="card">
      <h1>VanRozgar team</h1>
      <div className="sub">{step==='who'
        ?'Each team member has their own login, so the team can see who approved what.'
        :`A code has been sent to the number on the ${loginId} account.`}</div>

      {step==='who'
        ? <form onSubmit={send}>
            <label htmlFor="ad-id">Login ID</label>
            <input id="ad-id" value={loginId} autoComplete="username" autoFocus
              onChange={e=>setLoginId(e.target.value)}/>
            <label htmlFor="ad-pw">Password</label>
            <input id="ad-pw" type="password" value={password} autoComplete="current-password"
              onChange={e=>setPassword(e.target.value)}/>
            {act.err&&<div style={{marginTop:12}}><ErrBox msg={act.err}/></div>}
            <button className="b1" disabled={act.busy||!loginId||!password}>
              {act.busy?'Checking...':'Next'}</button>
          </form>
        : <form onSubmit={check}>
            <label htmlFor="ad-otp">The 6-digit code</label>
            <input id="ad-otp" inputMode="numeric" maxLength={6} value={code} autoFocus
              onChange={e=>setCode(e.target.value.replace(/\D/g,''))}/>
            {sentCode&&<div className="sub" style={{marginTop:8}}>
              Development only: the code is <b>{sentCode}</b>.</div>}
            {act.err&&<div style={{marginTop:12}}><ErrBox msg={act.err}/></div>}
            <button className="b1" disabled={act.busy||code.length<6}>
              {act.busy?'Checking...':'Log in'}</button>
            <button type="button" className="b2" style={{width:'100%',marginTop:8}}
              onClick={()=>{setStep('who');setCode('');act.setErr('')}}>Back</button>
          </form>}

      {/* Only in development. The production build gets an empty list, and there are no
          passwords anywhere in the code: the backend sets them. */}
      {TEST_LOGINS.length>0&&<div className="test">
        <b>Test logins (development only)</b>
        {TEST_LOGINS.map(t=><div key={t.loginId}>{t.loginId} / {t.password}</div>)}
        <div>Then the code 123456.</div>
      </div>}
    </div>
  </div>;
}

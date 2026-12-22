/* Admin login: email or mobile number, and password, checked by the server.
   It lives at #/admin/login and nothing on the public site links to it. */
import {useState} from 'react';
import {useApp} from '../store';
import {login} from '../auth/auth';
import {ErrBox,go} from './ui';
import './admin.css';

export default function AdminLogin(){
  const a=useApp();
  const [id,setId]=useState(''),[pw,setPw]=useState(''),[err,setErr]=useState(''),[busy,setBusy]=useState(false);
  const send=async(e:React.FormEvent)=>{
    e.preventDefault();
    setBusy(true);const r=await login(id,pw,true);setBusy(false);
    if(r.error){setErr(r.error);return}
    a.setRole(r.role);a.setUser(r.user);go('#/admin');
  };

  return <div className="ad-login">
    <div className="card">
      <h1>VanRozgar team</h1>
      <div className="sub">Log in with the admin email and password.</div>
      <form onSubmit={send}>
        <label htmlFor="ad-id">Email or mobile number</label>
        <input id="ad-id" value={id} autoComplete="username" autoFocus onChange={e=>{setId(e.target.value);setErr('')}}/>
        <label htmlFor="ad-pw">Password</label>
        <input id="ad-pw" type="password" value={pw} autoComplete="current-password" onChange={e=>{setPw(e.target.value);setErr('')}}/>
        {err&&<div style={{marginTop:12}}><ErrBox msg={err}/></div>}
        <button className="b1" disabled={busy||!id||!pw}>{busy?'Checking...':'Log in'}</button>
      </form>
    </div>
  </div>;
}

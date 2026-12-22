import {useState} from 'react';
import {useApp} from '../store';
import Shell from './Shell';
import {Chk,Done,Errs,Head,PhoneBlock,PwBlock,Submit,Txt,contactErrs,useForm} from './fields';

export default function SellerForm(){
  const a=useApp();const [done,setDone]=useState(false);
  const f=useForm({name:'',phone:'',email:'',pw:'',terms:false});
  const go=()=>{
    const e:Errs={};
    contactErrs(f.v,e);
    if(!f.v.terms)e.terms='Please agree to continue.';
    f.submit('seller',e,()=>{a.setRole('sell');a.setUser({name:f.v.name,phone:f.v.phone,email:f.v.email});setDone(true)});
  };
  if(done)return <Done title="Your account is ready" text="Next, add your seller details."><button type="button" className="btn" onClick={()=>{location.hash='#/sell/register'}}>Add seller details</button></Done>;
  return <Shell>
    <Head title="Seller" sub="Create your account in a minute." back="#/signup"/>
    <div className="f2">
      <Txt f={f} id="name" label="Full name" span/>
      <PhoneBlock f={f}/>
      <Txt f={f} id="email" label="Email" type="email" span/>
      <PwBlock f={f}/>
    </div>
    <Chk f={f} id="terms"/>
    <Submit busy={f.busy} label="Create account" onClick={go}/>
  </Shell>;
}

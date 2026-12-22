import {API_URL} from '../../config';
import {R} from '../data';
import {buyerApi} from '../buyer/api';
import {adminApi} from '../admin/api';

/* Accounts live on the server (needs VITE_API_URL). Log in with mobile number or email, and password. */

const ROLE:Record<string,string>={seller:'sell',buyer:'buy',cfrholder:'vil',gramsabha:'gs',team:'admin'};
/* The website spells two villages differently from the server's dataset. */
const DATASET_NAME:Record<string,string>={Ambaee:'Ambai',Talvaade:'Talwade'};

async function post(path:string,body:unknown,adminOnly=false):Promise<{error:string,user?:any}>{
  if(!API_URL)return {error:'The server is not set up (VITE_API_URL).'};
  try{
    const res=await fetch(`${API_URL}/api/v1/auth/${path}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const j=await res.json().catch(()=>null);
    if(!res.ok)return {error:j?.error?.fields?Object.values(j.error.fields).join(' '):j?.error?.message||'Something went wrong. Try again.'};
    const u=j.data.user;
    if(adminOnly&&u.role!=='team')return {error:'Incorrect credentials'};
    try{localStorage.setItem('vr-token',j.data.token)}catch{}
    if(u.role==='team')await adminApi.signIn(u.email||u.phone,u.name).catch(()=>{});
    await buyerApi.signIn({phone:u.phone.replace(/^\+91/,''),name:u.name,email:u.email}).catch(()=>{});
    return {error:'',user:j.data.user};
  }catch{return {error:'Cannot reach the server. Try again.'}}
}

export async function login(id:string,password:string,adminOnly=false){
  const r=await post('login',{phone:id.trim(),password},adminOnly),u=r.user;
  return {error:r.error,role:u?ROLE[u.role]:'out',user:u?{name:u.name,phone:u.phone.replace(/^\+91/,''),email:u.email,place:u.city||u.village}:{}};
}

/* Creates the account. Returns '' on success, else the message to show. Uploaded files are not sent yet. */
export async function submitForm(kind:string,v:any):Promise<string>{
  /* TODO: the extra "what I sell" form has no server endpoint yet. */
  if(kind==='sell')return '';
  const base={name:v.name,phone:'+91'+v.phone,password:v.pw,email:(v.email||'').trim()};
  const name=kind==='villager'?v.gs:v.village;
  const village={village:DATASET_NAME[name]||name,taluka:R[name]?.[0]||v.taluka};
  if(kind==='seller')return (await post('register',{...base,role:'seller'})).error;
  const body=kind==='buyer'
    ?{...base,role:'buyer',city:v.city,district:v.district,state:v.state,pincode:v.pin,address:v.address,buyerType:v.as,businessName:v.as==='Business'?v.biz:undefined}
    :kind==='villager'
      ?{...base,...village,role:'cfrholder',state:v.state,pincode:v.pin}
      :{...base,...village,role:'gramsabha',contactPerson:v.posOther||v.position};
  return (await post('register',body)).error;
}

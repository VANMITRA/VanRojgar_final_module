import {ReactNode,useCallback,useEffect,useRef,useState} from 'react';
import {useApp} from '../store';
import {sellerApi} from './api';
import {SellerApiError} from './types';
import type {Seller} from './types';
import {nowMs} from '../clock';
import {goLogin} from '../auth/back';
import './seller.css';

export const go=(h:string)=>{location.hash=h};
export const rs=(n:number)=>'\u20B9'+Number(n||0).toLocaleString('en-IN');
export const when=(s?:string)=>s?new Date(s).toLocaleDateString('en-IN',{day:'numeric',month:'short'}):'';

/* Time left, in words the seller understands. */
export function timeLeft(iso?:string){
  if(!iso)return '';
  const ms=new Date(iso).getTime()-nowMs();
  if(ms<=0)return 'Time is over';
  const h=Math.floor(ms/3600e3),d=Math.floor(h/24);
  if(d>=1)return `${d} day${d>1?'s':''} left`;
  if(h>=1)return `${h} hour${h>1?'s':''} left`;
  return `${Math.max(1,Math.floor(ms/60e3))} minutes left`;
}

/* One hook for every page: loading, error and reload. */
export function useAsync<T>(run:()=>Promise<T>,deps:any[]=[]){
  const [data,setData]=useState<T|null>(null),[err,setErr]=useState(''),[busy,setBusy]=useState(true);
  const fn=useCallback(run,deps);
  const reload=useCallback(()=>{let on=true;setBusy(true);setErr('');
    fn().then(d=>{if(on)setData(d)}).catch(e=>{if(on)setErr(e?.message||'Something went wrong. Please try again.')})
      .finally(()=>{if(on)setBusy(false)});
    return()=>{on=false}},[fn]);
  useEffect(()=>reload(),[reload]);
  return {data,err,busy,reload,setData};
}

export const Loading=({what='Loading'}:{what?:string})=><div className="sl-state" role="status"><i className="ti ti-loader sl-spin"></i><span>{what}...</span></div>;
export const ErrBox=({msg,retry}:{msg:string,retry?:()=>void})=><div className="sl-state sl-err" role="alert"><i className="ti ti-alert-triangle"></i><span>{msg}</span>{retry&&<button type="button" className="b2" onClick={retry}>Try again</button>}</div>;
export const Empty=({icon='inbox',title,text,action}:{icon?:string,title:string,text?:string,action?:ReactNode})=>
  <div className="sl-state sl-empty"><i className={`ti ti-${icon}`}></i><b>{title}</b>{text&&<span>{text}</span>}{action}</div>;

const CHIP:Record<string,[string,string]>={
  waiting:['Waiting for approval','w'],approved:['Approved','g'],rejected:['Rejected','r'],
  draft:['Draft','n'],sold_out:['Sold out','n'],
  placed:['New order','o'],accepted:['Packing','o'],packed:['Ready for pickup','g'],
  picked_up:['Picked up','g'],on_the_way:['On the way','g'],delivered:['Delivered','g'],
  completed:['Completed','g'],cancelled:['Cancelled','r'],return_asked:['Return asked','w'],refunded:['Refunded','n'],
  open:['Open','o'],in_progress:['In progress','w'],solved:['Solved','g'],
  on_hold:['Money waiting','w'],released:['Released','g'],paid:['Money paid','g'],
  collected:['Collected','g'],matched:['Name matches','g'],mismatch:['Name is different','w'],
};
export const Chip=({s}:{s:string})=>{const [t,c]=CHIP[s]||[s,'n'];return <span className={`sl-chip sl-${c}`}>{t}</span>};

export const Money=({label,value,strong}:{label:string,value:number,strong?:boolean})=>
  <div className="sl-row"><span>{label}</span><b style={strong?{fontSize:17}:undefined}>{rs(value)}</b></div>;

/* Keeps a form after a refresh. Bank, IFSC and PAN are stripped before saving (never stored).
   A form may give its own list of keys to leave out, when the name test is too rough or
   when a value is simply too big for the browser to keep (a photo, for one). */
const SECRET=/account|ifsc|pan|otp|code/i;
export function useDraft<T extends Record<string,any>>(key:string,init:T,skip?:(k:string)=>boolean){
  const [v,setV]=useState<T>(()=>{
    try{const r=sessionStorage.getItem('vr-draft-'+key);if(r)return {...init,...JSON.parse(r)}}catch{}
    return init;
  });
  const leaveOut=skip||((k:string)=>SECRET.test(k));
  useEffect(()=>{try{
    const safe:Record<string,any>={};
    for(const k of Object.keys(v))if(!leaveOut(k))safe[k]=v[k];
    sessionStorage.setItem('vr-draft-'+key,JSON.stringify(safe));
  }catch{}
  /* leaveOut is rebuilt each render, so it is not a dependency: the key and the values are. */
  /* eslint-disable-next-line react-hooks/exhaustive-deps */
  },[key,v]);
  const set=(k:keyof T)=>(x:any)=>setV(p=>({...p,[k]:x}));
  const clear=()=>{try{sessionStorage.removeItem('vr-draft-'+key)}catch{}};
  return {v,setV,set,clear};
}

const TABS:[string,string,string][]=[
  ['dashboard','Dashboard','layout-dashboard'],['products','My products','box'],['orders','Orders','receipt'],
  ['returns','Returns','arrow-back-up'],['earnings','Earnings','wallet'],['profile','My profile','user'],
  ['notifications','Notifications','bell'],['guide','Seller guide','book'],['support','Support','help'],
];

/* Every signed-in seller page sits inside this. It also does the login and approval guards. */
export function SellerPage({tab,title,sub,needApproved,children,wide}:{tab:string,title:string,sub?:string,needApproved?:boolean,children:(s:Seller)=>ReactNode,wide?:boolean}){
  const app=useApp();
  const {data:seller,err,busy,reload}=useAsync(()=>sellerApi.me(),[]);
  /* Role check. The seller's own account is also a buyer account, so the only thing asked
     here is that somebody is logged in. The backend checks the seller role on every call. */
  if(app.role==='out')return <Empty icon="lock" title="Please log in first"
    text="Your seller pages open once you are logged in."
    action={<button className="b1" onClick={()=>goLogin()}>Log in</button>}/>;
  if(busy)return <Loading what="Opening your seller pages"/>;
  if(err)return <ErrBox msg={err} retry={reload}/>;
  if(!seller)return <Empty icon="lock" title="Please register as a seller first"
    text="Your seller pages open once you have registered."
    action={<button className="b1" onClick={()=>go('#/profile/sell')}>Register as a seller</button>}/>;
  return <div className={`sl${wide?' sl-wide':''}`}>
    <nav className="sl-tabs" aria-label="Seller pages">
      {TABS.map(([k,t,i])=><a key={k} className={k===tab?'on':''} href={'#/profile/sell/'+k}><i className={`ti ti-${i}`}></i>{t}</a>)}
    </nav>
    <div className="sl-main">
      <div className="sl-head"><div><h2>{title}</h2>{sub&&<div className="sub">{sub}</div>}</div>
        {seller.status!=='approved'&&<Chip s={seller.status}/>}</div>
      {/* A blocked account can still read its own pages and write to us, nothing more. */}
      {seller.blocked&&tab!=='support'&&tab!=='profile'
        ? <Empty icon="lock" title="Your selling account is stopped"
            text={seller.blockReason||'The team has stopped this account.'}
            action={<button className="b1" onClick={()=>go('#/profile/sell/blocked')}>What this means</button>}/>
      : needApproved&&seller.status!=='approved'
        ? <Empty icon="clock" title="You can add products once the team approves you"
            text={seller.status==='rejected'?seller.rejectReason||'Your registration was not approved.':'We are checking your details. This usually takes a day.'}
            action={<button className="b2" onClick={()=>go('#/profile/sell/status')}>See my status</button>}/>
        : children(seller)}
    </div>
  </div>;
}

/* The live photo. Camera only: there is no file input here, so the gallery cannot be used. */
export function LiveCamera({onShot,onClose}:{onShot:(dataUrl:string)=>void,onClose:()=>void}){
  const vid=useRef<HTMLVideoElement>(null);
  const [err,setErr]=useState(''),[ready,setReady]=useState(false);
  useEffect(()=>{
    let stream:MediaStream|null=null,on=true;
    (async()=>{
      if(!navigator.mediaDevices?.getUserMedia){setErr('This browser cannot open the camera. Please use the Chrome app on your phone.');return}
      try{
        stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});
        if(!on){stream.getTracks().forEach(t=>t.stop());return}
        if(vid.current){vid.current.srcObject=stream;await vid.current.play()}
        setReady(true);
      }catch(e:any){
        const n=e?.name||'';
        setErr(n==='NotAllowedError'?'You did not allow the camera. Open the lock icon next to the address and allow the camera, then try again.'
          :n==='NotFoundError'?'No camera was found on this device. The live photo has to be taken with a camera.'
          :'The camera could not be opened. Close other apps using it and try again.');
      }
    })();
    return()=>{on=false;stream?.getTracks().forEach(t=>t.stop())};
  },[]);
  const shoot=()=>{
    const v=vid.current;if(!v)return;
    const w=Math.min(1000,v.videoWidth||640),h=Math.round((v.videoHeight||480)*w/(v.videoWidth||640));
    const c=document.createElement('canvas');c.width=w;c.height=h;
    c.getContext('2d')!.drawImage(v,0,0,w,h);
    onShot(c.toDataURL('image/jpeg',0.75));
  };
  return <div className="sl-cam" role="dialog" aria-label="Take the live photo">
    <div className="sl-cam-in">
      {err?<ErrBox msg={err}/>:<video ref={vid} playsInline muted aria-label="Camera"/>}
      <p className="sub">Hold the product in front of the camera. This photo cannot be chosen from the gallery.</p>
      <div className="row" style={{gap:8}}>
        <button type="button" className="b1" disabled={!ready} onClick={shoot}><i className="ti ti-camera"></i> Take photo</button>
        <button type="button" className="b2" onClick={onClose}>Cancel</button>
      </div>
    </div>
  </div>;
}

/* Shows an API error in a form without losing what the seller typed. */
export function useAction(){
  const a=useApp();
  const [busy,setBusy]=useState(false),[err,setErr]=useState('');
  const run=async<T,>(fn:()=>Promise<T>,ok?:(r:T)=>void,okMsg?:string)=>{
    setBusy(true);setErr('');
    try{const r=await fn();if(okMsg)a.toast(okMsg);ok?.(r)}
    catch(e){setErr(e instanceof SellerApiError?e.message:'Something went wrong. Please try again.')}
    finally{setBusy(false)}
  };
  return {busy,err,setErr,run};
}

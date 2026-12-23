import {useCallback,useEffect,useRef,useState} from 'react';
import {useApp} from '../store';
import {buyerApi,cartCount,wishSlugs} from './api';
import {LOGIN_ENABLED} from './config';
import {goLogin} from '../auth/back';
import type {BuyerProfile} from './types';
import './buyer.css';
export {Loading,ErrBox,Empty,Chip,useAsync,useAction,rs,when,timeLeft,go,LiveCamera} from '../seller/ui';

/* Who is logged in. Every page that needs login asks this. */
export function useBuyer(){
  const [me,setMe]=useState<BuyerProfile|null>(null),[ready,setReady]=useState(false);
  const load=useCallback(()=>{let on=true;buyerApi.me().then(b=>{if(on)setMe(b)}).finally(()=>{if(on)setReady(true)});return()=>{on=false}},[]);
  useEffect(()=>load(),[load]);
  return {me,ready,reload:load,setMe};
}

/* Keeps a small value in step with the saved cart and wishlist, in this tab and in others. */
function useSaved<T>(read:()=>T){
  const [v,setV]=useState(read);
  useEffect(()=>{
    const now=()=>setV(read());
    now();
    window.addEventListener('vr-store',now);
    window.addEventListener('storage',now);
    return()=>{window.removeEventListener('vr-store',now);window.removeEventListener('storage',now)};
  },[read]);
  return v;
}

/* The number on the header's cart button. */
export const useCartCount=()=>useSaved(cartCount);

/* The wishlist, for the hearts on cards and on the product page.
   Saving needs a login, so it sends the buyer to log in and finishes the save afterwards. */
export function useWish(){
  const slugs=useSaved(wishSlugs);
  const has=useCallback((slug:string)=>slugs.includes(slug),[slugs]);
  const toggle=useCallback((slug:string,loggedIn:boolean)=>{
    if(!loggedIn){askLogin({kind:'wish',slug,back:location.hash});return}
    buyerApi.toggleWish(slug).catch(()=>{});
  },[]);
  return {slugs,has,toggle};
}

/* Remembers what the buyer clicked, so login can finish it for them. */
export type Pending={kind:'cart'|'wish',slug:string,variantId?:string,back:string};
const PKEY='vr-after-login';
export const setPending=(p:Pending)=>{try{sessionStorage.setItem(PKEY,JSON.stringify(p))}catch{}};
export const takePending=():Pending|null=>{
  try{const r=sessionStorage.getItem(PKEY);sessionStorage.removeItem(PKEY);return r?JSON.parse(r):null}catch{return null}
};
export async function runPending(p:Pending|null){
  if(!p)return;
  try{
    if(p.kind==='cart')await buyerApi.addToCart(p.slug,p.variantId||'',1);
    else await buyerApi.toggleWish(p.slug);
  }catch{}
}
/* Send the buyer to login, keeping what they wanted to do.
   While login is off there is nowhere to send them, so we simply do it. */
export function askLogin(p:Pending){
  if(!LOGIN_ENABLED){void runPending(p);return}
  setPending(p);goLogin(p.back);
}

export const Stars=({n,size=14}:{n:number,size?:number})=>
  <span aria-label={`${n} out of 5`} style={{color:'var(--or)',fontSize:size,letterSpacing:1}}>
    {'\u2605'.repeat(Math.round(n))}{'\u2606'.repeat(Math.max(0,5-Math.round(n)))}</span>;

/* Pick photos from the gallery or the camera, as data URLs. */
export function PhotoPick({photos,setPhotos,max=4,label='Add photos'}:{photos:string[],setPhotos:(p:string[])=>void,max?:number,label?:string}){
  const f=useRef<HTMLInputElement>(null);
  const [err,setErr]=useState('');
  const add=(files:FileList|null)=>{
    const list=Array.from(files||[]).slice(0,max-photos.length);
    const out:string[]=[];
    let left=list.length;if(!left)return;
    list.forEach(file=>{
      if(file.size>5*1024*1024){setErr('Each photo must be 5 MB or less.');left--;return}
      const r=new FileReader();
      r.onload=()=>{out.push(String(r.result));if(--left===0)setPhotos([...photos,...out])};
      r.readAsDataURL(file);
    });
    setErr('');
  };
  return <div>
    <div className="sl-ph">{photos.map((p,i)=><figure key={i}><img src={p} alt={`Photo ${i+1}`}/>
      <button type="button" className="x" aria-label="Remove" onClick={()=>setPhotos(photos.filter((_,j)=>j!==i))}>&times;</button></figure>)}
      {photos.length<max&&<figure><span><i className="ti ti-camera"></i><br/>{label}</span></figure>}</div>
    <input ref={f} type="file" accept="image/*" capture="environment" multiple className="sr"
      onChange={e=>{add(e.target.files);e.currentTarget.value=''}}/>
    <button type="button" className="b2" style={{marginTop:8}} disabled={photos.length>=max} onClick={()=>f.current?.click()}>
      <i className="ti ti-camera"></i> {label}</button>
    {err&&<div className="sl-e" role="alert">{err}</div>}
  </div>;
}

/* The Need help? button the PDF asks for on every page. */
export function NeedHelp({orderId}:{orderId?:string}){
  const a=useApp();
  /* A small round button in the corner. The words are read out but not drawn, so it can
     never sit over a price or another button. */
  const label=orderId?a.t('Problem with this order'):a.t('Need help?');
  return <button type="button" className="by-help" title={label} aria-label={label}
    onClick={()=>{location.hash=orderId?'#/support/'+orderId:'#/support'}}>
    <i className="ti ti-help" aria-hidden="true"></i><span>{label}</span></button>;
}

import {useState} from 'react';
import {PG,R,TAL} from './data';
import {PRODUCTS,Product,bySlug,coverOf} from './products';

export const NQ='Quantity not entered yet',NC='Count not available'
export const nf=(n:number|string)=>Number(n).toLocaleString('en-US');
export const loc=(v:string)=>`${v}, ${TAL[v]||'Trimbakeshwar'}, Nashik`;
/* Products are looked up by slug. byId keeps the old name so the cart, wishlist and requests keep working. */
export const byId:Record<string,Product>=bySlug;
export const VIL:string[]=Object.keys(R);
/* Plants recorded as growing in each Gram Sabha. This is village forest data, not the shop catalogue. */
export const S:Record<string,[string,number][]>=Object.fromEntries(VIL.map(v=>[v,(PG[v]||[]) as [string,number][]]));
export const RN:Record<string,string>={gs:'Gram Sabha member',vil:'CFR villager',buy:'General buyer',drv:'Delivery partner',sell:'Seller',admin:'Admin'};
/* Barter is hidden on the main site. It returns only inside the Gram Sabha member login. */
export const SHOW_BARTER=false;
/* The menu under the header. The third item in a row is a section on the home page:
   the link goes home and scrolls down to it. */
/* The top menu is for buyers. Selling starts from the banner further down the home page
   and from My profile, so it is not a menu item. */
export const NAV:string[][]=[['','Home'],['resources','Shop'],['','Categories','cats'],
  ['communities','Communities'],['support','Support'],['barter','Barter']]
  .filter(n=>SHOW_BARTER||n[1]!=='Barter');

/* Open a section of the home page from anywhere on the site. */
export function goSection(id:string){
  if(location.hash.replace(/^#\/?/,'')!=='')location.hash='#/';
  setTimeout(()=>document.getElementById(id)?.scrollIntoView({behavior:'smooth',block:'start'}),80);
}

/* Columns so the last row is never half empty: the largest divisor of n that fits, else the last row stretches */
const pick=(n:number,max:number)=>{for(let d=Math.min(max,n);d>=2;d--)if(n%d===0)return d;return max};
export const fgs=(n:number):any=>({'--cw':pick(n,5),'--ct':pick(n,3),'--cp':pick(n,2)});
export const sum=(i:number)=>VIL.reduce((a,v)=>a+R[v][i+1],0); /* R[v][0] is the block name */
/* The unit a product is sold in, for the quantity stepper. Products without one are counted in pieces. */
export const unit=(slug:string)=>byId[slug]?.unit?.toLowerCase()||'pieces';
export const prod=(slug:string):Product=>byId[slug]||{id:slug,slug,name:slug,category:'',price:0,quantity:null,unit:null,community:null,location:'',about:'',images:[]};
export const ALL_PRODUCTS=PRODUCTS;

/* A product photo, with a plain tile behind it until it loads (or if it is missing). */
export function Pic({p,src,alt}:{p?:Product,src?:string,alt?:string}){
  const [bad,setBad]=useState(false);
  const url=src||(p?coverOf(p):'');
  const label=alt!==undefined?alt:p?p.name:'';
  return url&&!bad?<img src={url} alt={label} loading="lazy" decoding="async" onError={()=>setBad(true)}/>:<div className="noimg" aria-hidden="true"><i className="ti ti-photo"></i></div>;
}

export const Chips=({list,sel,onPick}:{list:string[],sel:string,onPick:(c:string)=>void})=>
  <>{list.map(c=><span key={c} className={`fc${c===sel?' on':''}`} onClick={()=>onPick(c)}>{c}</span>)}</>;
export const Kv=({a,b}:{a:any,b:any})=><div className="kv"><span>{a}</span><span>{b}</span></div>;
export const Tile=({x}:{x:any[]})=><div className="st"><div className="big">{x[0]}</div><div><b>{x[1]}</b></div><div className="meaning">{x[2]||''}</div></div>;
export const Foot=(_:{s?:string})=>null; /* the big footer is in SiteFooter */

import {createContext,useContext} from 'react';
import type {Lang} from './lang';
import type {Req} from './requests/mock';
import type {SellerState} from './sell/sellerStore';

export type User={name?:string,phone?:string,email?:string,place?:string};
export type Modal=null|{t:'swap',v?:string,id?:string}|{t:'drv'};
export type CartLine={k:string,v:string,n:number};
export type App={
  role:string,setRole:(r:string)=>void,menu:boolean,setMenu:(b:boolean)=>void,
  cat:string,setCat:(c:string)=>void,allP:boolean,setAllP:(b:boolean)=>void,
  blk:string,setBlk:(c:string)=>void,srt:string,setSrt:(c:string)=>void,q:string,setQ:(c:string)=>void,
  metric:string,setMetric:(c:string)=>void,faq:number,setFaq:(n:number)=>void,jt:string,setJt:(c:string)=>void,
  sel:string,setSel:(c:string)=>void,toast:(t:string)=>void,modal:Modal,setModal:(m:Modal)=>void,
  openP:(k:string)=>void,swapStart:(v?:string,id?:string)=>void,
  reqs:Req[],setReqs:(f:(p:Req[])=>Req[])=>void,
  wish:string[],toggleWish:(k:string)=>void,cart:CartLine[],addCart:(k:string,v:string)=>void,setCart:(f:(p:CartLine[])=>CartLine[])=>void,
  /* The seller's own details and products. setSeller returns '' on success, or a message if it could not be saved. */
  seller:SellerState,setSeller:(f:(p:SellerState)=>SellerState)=>string,
  user:User,setUser:(u:User)=>void,theme:string,toggleTheme:()=>void,lang:Lang,setLang:(l:Lang)=>void,t:(s:string)=>string,hash:string,cur:string,
};
export const Ctx=createContext<App>(null as any);
export const useApp=()=>useContext(Ctx);

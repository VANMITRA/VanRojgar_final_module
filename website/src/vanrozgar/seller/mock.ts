/* The mock layer. Only the three service files (seller/api.ts, buyer/api.ts, admin/api.ts)
   may import this file. When the real backend is ready set VITE_SELLER_API and nothing here is used. */
import type {Seller,Product,Order,ReturnRequest,Ticket,Variant} from './types';
import {PACK_DAYS,ANSWER_HOURS,BUYER_CANCEL_HOURS,COMMISSION_PERCENT} from './config';
import type {Address,BuyerAccount,BuyerProfile,CartItem,ProductReport,Review} from '../buyer/types';
import type {AdminUser,Activity,PrivateView,CommunityPage,Settings,PayoutRecord,CourierClaim,Notice,Warning} from '../admin/types';
import {nowIso,plusIso} from '../clock';
import {DEMO_MODE} from '../../config';

const KEY='vr-seller-mock-v1';
const now=nowIso;
const plus=plusIso;
const H=3600e3,D=24*H;

/* One store for all three sides: a product the admin approves shows in the shop at once, and a
   buyer's order lands in that seller's Orders page and in the admin's order list. */
export type DB={
  /* sellers */
  sellers:Seller[],
  /* the seller signed in on this browser */
  sellerId:string|null,
  products:Product[],orders:Order[],returns:ReturnRequest[],tickets:Ticket[],seq:number,
  /* buyer */
  /* every buyer account made on this site, and the one signed in on this browser */
  buyerAccounts:BuyerAccount[],
  buyer:BuyerProfile|null,addresses:Address[],cart:CartItem[],wish:string[],reviews:Review[],buyerTickets:Ticket[],productReports:ProductReport[],
  /* admin */
  admins:AdminUser[],adminId:string|null,
  activity:Activity[],views:PrivateView[],warnings:Warning[],
  communities:CommunityPage[],payouts:PayoutRecord[],claims:CourierClaim[],notices:Notice[],
  settings:Settings,
};

export const DEFAULT_SETTINGS:Settings={
  commissionPercent:COMMISSION_PERCENT,
  categories:[],
  updatedAt:'',
};

const EMPTY:DB={
  sellers:[],sellerId:null,products:[],orders:[],returns:[],tickets:[],seq:1,
  buyerAccounts:[],buyer:null,addresses:[],cart:[],wish:[],reviews:[],buyerTickets:[],productReports:[],
  admins:[],adminId:null,activity:[],views:[],warnings:[],
  communities:[],payouts:[],claims:[],notices:[],settings:DEFAULT_SETTINGS,
};

/* Bank account numbers, IFSC and PAN are never written here: only the last 4 digits. */
export function load():DB{
  try{
    const r=localStorage.getItem(KEY);
    if(r){
      const saved=JSON.parse(r);
      /* An older browser kept one seller under `seller`. Move it into the list. */
      if(saved.seller&&!saved.sellers){saved.sellers=[saved.seller];saved.sellerId=saved.seller.id}
      delete saved.seller;
      return withDemoSeller({...EMPTY,...saved,settings:{...DEFAULT_SETTINGS,...(saved.settings||{})}});
    }
  }catch{}
  return withDemoSeller({...EMPTY,sellers:[]});
}

/* DEMO_MODE only, never in production: the test seller account, already approved. */
const DEMO_SELLER_EMAIL='sanskruti@vanrozgar.test';
function withDemoSeller(db:DB):DB{
  if(!DEMO_MODE||db.sellers.some(x=>String(x.email||'').toLowerCase()===DEMO_SELLER_EMAIL))return db;
  const at=nowIso();
  const s:Seller={id:'SLR-DEMO',kind:'individual',status:'approved',fullName:'Sanskruti',
    phone:'9000000003',phoneVerified:true,email:DEMO_SELLER_EMAIL,
    state:'Maharashtra',district:'Nashik',pincode:'422001',craftType:'Handmade crafts',
    pickupAddress:'Test pickup address, Nashik',bank:{accountLast4:'0000',ifsc:'TEST0000000',status:'matched'},
    hasCommunity:false,badge:'Verified Seller',createdAt:at,approvedAt:at};
  return {...db,sellers:[...db.sellers,s]};
}
export function save(db:DB){
  try{localStorage.setItem(KEY,JSON.stringify(db))}catch{throw new Error('no-room')}
}
export function reset(){try{localStorage.removeItem(KEY)}catch{}}

export const nextId=(db:DB,p:string)=>`${p}-${String(db.seq++).padStart(4,'0')}`;

/* The seller signed in on this browser, and the one list every side reads. */
/* The seller record of whoever is logged in, matched by email or mobile number, so two
   accounts in the same browser never share one. Nobody logged in: no seller. */
const digits=(x?:string)=>String(x||'').replace(/\D/g,'').slice(-10);
export const meSeller=(d:DB):Seller|null=>{
  let u:any={};try{u=JSON.parse(localStorage.getItem('vr-session')||'{}').user||{}}catch{}
  const em=String(u.email||'').trim().toLowerCase(),ph=digits(u.phone);
  if(!em&&!ph)return d.sellers.find(s=>s.id===d.sellerId)||null;
  return d.sellers.find(s=>(em&&String(s.email||'').toLowerCase()===em)||(ph&&digits(s.phone)===ph))||null;
};
export const sellerById=(d:DB,id?:string):Seller|undefined=>d.sellers.find(s=>s.id===id);
export function putSeller(d:DB,s:Seller):Seller{
  const i=d.sellers.findIndex(x=>x.id===s.id);
  if(i<0)d.sellers.push(s);else d.sellers[i]=s;
  return s;
}
/* The name a buyer is allowed to see. Never the phone, address, bank or PAN. */
export const publicSellerName=(s?:Seller)=>s?(s.businessName||s.fullName):'VanRozgar';

export const COMMUNITY_LIST=['Gond','Bhil','Santhal','Warli','Madhubani','Pattachitra','Dhokra','Bastar','Toda','Kutchi','Banjara','Other'];

/* Products sold in sizes and colours; each line has its own stock. */
export const variantLabel=(v:Variant)=>[v.colour,v.size].filter(Boolean).join(', ')||'Standard';
export const totalStock=(p:Product)=>p.variants.reduce((s,v)=>s+(Number(v.stock)||0),0);

/* An order the seller can practise on, created only when asked from the dev panel. */
export function makeOrder(db:DB,product:Product):Order{
  const v=product.variants[0];
  const item={productId:product.id,productName:product.name,photoUrl:product.photos[0]?.url,
    variant:v?variantLabel(v):undefined,qty:1,
    sellerAmount:product.sellerAmount,commission:product.commission,buyerPrice:product.buyerPrice};
  return {
    id:nextId(db,'ORD'),sellerId:product.sellerId,status:'accepted',acceptedAt:now(),packBy:packDeadline(),items:[item],
    placedAt:now(),answerDueAt:plus(ANSWER_HOURS*H),pickupNotBefore:plus(BUYER_CANCEL_HOURS*H),
    packing:{},buyerArea:'Pune, Maharashtra',
    totals:{sellerAmount:item.sellerAmount,commission:item.commission,buyerPrice:item.buyerPrice},isTest:true,
  };
}

export const packDeadline=()=>plus(PACK_DAYS*D);

export function emptyProduct(sellerId:string,id:string):Product{
  return {id,sellerId,status:'draft',name:'',description:'',tags:[],category:'',photos:[],
    legal:{noWildAnimalParts:false},sellerAmount:0,commission:0,buyerPrice:0,
    stockType:'ready',variants:[{id:'v1',stock:1}],weightGrams:0,createdAt:now(),updatedAt:now()};
}

/* The rate lives in Settings, so the whole site reads it from one place.
   Changing it touches new and re-approved prices only: an order keeps the totals it was placed with. */
export const ratePercent=():number=>{
  try{const r=Number(load().settings.commissionPercent);return r>=0&&r<=100?r:COMMISSION_PERCENT}catch{return COMMISSION_PERCENT}
};
export const commissionAt=(amount:number,rate=ratePercent())=>Math.round((Number(amount)||0)*rate/100);
export const buyerPriceAt=(amount:number,rate=ratePercent())=>(Number(amount)||0)+commissionAt(amount,rate);

export function priceProduct<T extends {sellerAmount:number}>(p:T){
  const a=Math.max(0,Math.round(Number(p.sellerAmount)||0));
  return {...p,sellerAmount:a,commission:commissionAt(a),buyerPrice:buyerPriceAt(a)};
}

/* Older versions saved product photos at full size (up to 5 MB each), which filled the browser's
   storage. Once per page load, any saved photo over ~300 KB is redrawn at 1000 px as a JPEG. */
function shrinkUrl(u:string):Promise<string>{
  return new Promise(ok=>{const img=new Image();
    img.onload=()=>{const k=Math.min(1,1000/Math.max(img.width,img.height));
      const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
      const g=c.getContext('2d');if(!g){ok(u);return}
      g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);
      const out=c.toDataURL('image/jpeg',0.78);ok(out.length<u.length?out:u)};
    img.onerror=()=>ok(u);img.src=u})}
async function shrinkStoredPhotos(){
  let raw:string|null=null;try{raw=localStorage.getItem(KEY)}catch{return}
  if(!raw||raw.length<1_500_000)return;
  const db=JSON.parse(raw);let changed=false;
  const walk=async(o:any):Promise<any>=>{
    if(typeof o==='string'){if(o.startsWith('data:image')&&o.length>300_000){const n=await shrinkUrl(o);if(n!==o)changed=true;return n}return o}
    if(Array.isArray(o)){for(let i=0;i<o.length;i++)o[i]=await walk(o[i]);return o}
    if(o&&typeof o==='object'){for(const k of Object.keys(o))o[k]=await walk(o[k]);return o}
    return o};
  await walk(db);
  if(changed)try{localStorage.setItem(KEY,JSON.stringify(db))}catch{}
}
if(typeof window!=='undefined'&&typeof document!=='undefined')setTimeout(()=>{shrinkStoredPhotos().catch(()=>{})},0);

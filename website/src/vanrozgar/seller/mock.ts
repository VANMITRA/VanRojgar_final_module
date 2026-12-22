/* The mock layer. Only seller/api.ts may import this file.
   When the real backend is ready set VITE_SELLER_API and nothing here is used. */
import type {Seller,Product,Order,ReturnRequest,Ticket,Variant} from './types';
import {buyerPriceOf,commissionOn,PACK_DAYS,ANSWER_HOURS,BUYER_CANCEL_HOURS} from './config';

const KEY='vr-seller-mock-v1';
const now=()=>new Date().toISOString();
const plus=(ms:number)=>new Date(Date.now()+ms).toISOString();
const H=3600e3,D=24*H;

export type DB={seller:Seller|null,products:Product[],orders:Order[],returns:ReturnRequest[],tickets:Ticket[],seq:number};
const EMPTY:DB={seller:null,products:[],orders:[],returns:[],tickets:[],seq:1};

/* Bank account numbers, IFSC and PAN are never written here: only the last 4 digits. */
export function load():DB{
  try{const r=localStorage.getItem(KEY);if(r)return {...EMPTY,...JSON.parse(r)}}catch{}
  return {...EMPTY};
}
export function save(db:DB){
  try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){throw new Error('no-room')}
}
export function reset(){try{localStorage.removeItem(KEY)}catch{}}

export const nextId=(db:DB,p:string)=>`${p}-${String(db.seq++).padStart(4,'0')}`;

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
    id:nextId(db,'ORD'),sellerId:product.sellerId,status:'placed',items:[item],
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

export function priceProduct<T extends {sellerAmount:number}>(p:T){
  const a=Math.max(0,Math.round(Number(p.sellerAmount)||0));
  return {...p,sellerAmount:a,commission:commissionOn(a),buyerPrice:buyerPriceOf(a)};
}

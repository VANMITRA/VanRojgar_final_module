/* The only file the seller pages talk to.
   Today every call is answered from seller/mock.ts.
   Set VITE_SELLER_API=https://api.example.com and each call goes to the real backend instead.
   The shapes in seller/types.ts and docs/SELLER_API_CONTRACT.md do not change either way. */
import type {Seller,Product,Order,ReturnRequest,Ticket,Earnings,SellerStatus,ProductStatus,OrderStatus,ApiError} from './types';
import {SellerApiError} from './types';
import {API_BASE,USE_REAL_API,RETURN_DAYS} from './config';
import * as M from './mock';

const wait=(ms=320)=>new Promise(r=>setTimeout(r,ms));
import {nowIso} from '../clock';
const now=nowIso;
const fail=(code:string,message:string,field?:string):never=>{throw new SellerApiError({code,message,field} as ApiError)};

/* ---- real backend ---- */
export async function http<T>(method:string,path:string,body?:any):Promise<T>{
  const r=await fetch(API_BASE+path,{
    method,credentials:'include',
    headers:body instanceof FormData?undefined:{'Content-Type':'application/json'},
    body:body===undefined?undefined:body instanceof FormData?body:JSON.stringify(body),
  });
  const text=await r.text();
  const data=text?JSON.parse(text):null;
  if(!r.ok)fail(data?.code||'http_'+r.status,data?.message||'Something went wrong. Please try again.',data?.field);
  return data as T;
}

/* ---- mock helpers ---- */
const db=()=>M.load();
const put=(d:M.DB)=>{try{M.save(d)}catch{fail('no_room','This browser has no room left. Remove a few photos and try again.')}};
const mine=(d:M.DB)=>M.meSeller(d)||fail('not_registered','Register as a seller first.');
/* A blocked seller cannot add or change anything. The backend must check this too. */
const active=(d:M.DB)=>{const s=mine(d);
  if(s.blocked)fail('blocked',s.blockReason
    ?'Your seller account is blocked: '+s.blockReason
    :'Your seller account is blocked. Please talk to the VanRozgar team.');
  return s};

export const sellerApi={
  /* ---------- registration ---------- */
  async sendOtp(phone:string):Promise<{sent:true,devCode?:string}>{
    if(!/^[6-9][0-9]{9}$/.test(phone))fail('bad_phone','Enter a 10-digit number that starts with 6, 7, 8 or 9.','phone');
    if(USE_REAL_API)return http('POST','/seller/otp/send',{phone});
    await wait();return {sent:true,devCode:'123456'};
  },
  async verifyOtp(phone:string,code:string):Promise<{verified:boolean}>{
    if(USE_REAL_API)return http('POST','/seller/otp/verify',{phone,code});
    await wait();
    if(code!=='123456')fail('bad_otp','That code is not right. Ask for a new one and try again.','code');
    return {verified:true};
  },
  /* Pincode -> state and district, so the seller types six digits instead of two fields.
     The mock below is a stand-in. It only knows the four postal ranges that were checked
     against a source (Delhi, Haryana, Punjab, Himachal Pradesh) and it never guesses a
     district, because a wrong district would be printed on real parcel labels. The real
     backend answers from the India Post list and returns both. Either way the seller can
     change what is filled in. */
  async pincode(pin:string):Promise<{state:string,district:string,found:boolean}>{
    if(!/^[1-9][0-9]{5}$/.test(pin))fail('bad_pincode','A pincode has 6 digits.','pincode');
    if(USE_REAL_API)return http('GET','/seller/pincode/'+pin);
    await wait(260);
    const two=pin.slice(0,2);
    const STATE:Record<string,string>={'11':'Delhi','12':'Haryana','13':'Haryana',
      '14':'Punjab','15':'Punjab','16':'Punjab','17':'Himachal Pradesh'};
    const state=STATE[two]||'';
    return {state,district:'',found:!!state};
  },
  /* Only the last 4 digits ever come back. The full number is never stored in the browser. */
  async bankCheck(input:{accountNumber:string,ifsc:string,name:string}):Promise<Seller['bank']>{
    if(!/^[0-9]{9,18}$/.test(input.accountNumber))fail('bad_account','Enter the account number as printed in your passbook.','accountNumber');
    if(!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(input.ifsc.toUpperCase()))fail('bad_ifsc','Enter the IFSC exactly as printed, for example SBIN0001234.','ifsc');
    if(USE_REAL_API)return http('POST','/seller/bank-check',input);
    await wait(700);
    const last4=input.accountNumber.slice(-4);
    /* Test rule: an account ending in 0000 comes back with a different name. */
    const matched=!input.accountNumber.endsWith('0000');
    return {accountLast4:last4,ifsc:input.ifsc.toUpperCase(),status:matched?'matched':'mismatch',
      nameFromBank:matched?input.name:'A. Kumar',checkedAt:now(),
      message:matched?'The bank name matches your name.':'The bank shows a different name. The VanRozgar team will check this before approving you.'};
  },
  async register(payload:Omit<Seller,'id'|'status'|'createdAt'|'badge'>):Promise<Seller>{
    if(USE_REAL_API)return http('POST','/seller/register',payload);
    await wait(500);
    const d=db();
    if(d.sellers.some(x=>x.phone===payload.phone))fail('already_registered','This phone number already has a seller account.');
    const s:Seller={...payload,id:M.nextId(d,'SLR'),status:'waiting',createdAt:now(),
      badge:payload.kind==='business'?'Verified Business':'Verified Seller'};
    M.putSeller(d,s);d.sellerId=s.id;
    /* The team is told there is a new seller to check (Section 5.2). */
    d.notices.unshift({id:M.nextId(d,'NTC'),at:now(),to:'admin',event:'seller_waiting',
      text:`${s.businessName||s.fullName} has registered and is waiting for approval.`,link:'#/admin/sellers/'+s.id});
    put(d);return s;
  },
  async me():Promise<Seller|null>{
    if(USE_REAL_API)return http('GET','/seller/me');
    await wait(180);return M.meSeller(db());
  },
  async updateProfile(patch:Partial<Seller>):Promise<Seller>{
    if(USE_REAL_API)return http('PATCH','/seller/me',patch);
    await wait();const d=db();const s=mine(d);
    /* The seller may never change their own status, block flag or phone here. */
    const {status:_s,blocked:_b,blockReason:_br,phone:_p,...safe}=patch as any;
    const next={...s,...safe};M.putSeller(d,next);put(d);return next;
  },

  /* ---------- products ---------- */
  async listProducts():Promise<Product[]>{
    if(USE_REAL_API)return http('GET','/seller/products');
    await wait(200);const d=db();const s=M.meSeller(d);return d.products.filter(p=>!s||p.sellerId===s.id);
  },
  async getProduct(id:string):Promise<Product>{
    if(USE_REAL_API)return http('GET','/seller/products/'+id);
    await wait(160);
    return db().products.find(p=>p.id===id)||fail('not_found','That product is not there any more.');
  },
  /* status 'draft' saves without the compulsory checks; 'waiting' sends it to the team. */
  async saveProduct(p:Partial<Product>&{id?:string},status:'draft'|'waiting'):Promise<Product>{
    if(USE_REAL_API)return http(p.id?'PUT':'POST','/seller/products'+(p.id?'/'+p.id:''),{...p,status});
    await wait(420);
    const d=db();const s=active(d);
    const i=p.id?d.products.findIndex(x=>x.id===p.id):-1;
    const base=i>=0?d.products[i]:M.emptyProduct(s.id,M.nextId(d,'PRD'));
    let next=M.priceProduct({...base,...p,id:base.id,sellerId:s.id,status,updatedAt:now()}) as Product;
    /* Section 9.2 question 3: a photo, name or price change on an approved product goes back to
       the team, with the old values kept so the admin can see both. Stock is handled by
       updateStock and never comes here. */
    const wasLive=base.status==='approved'||base.status==='sold_out';
    const photosChanged=JSON.stringify(base.photos.map(x=>x.url))!==JSON.stringify(next.photos.map(x=>x.url));
    const changed=wasLive&&(base.name!==next.name||base.sellerAmount!==next.sellerAmount||photosChanged);
    if(changed)next={...next,status:'waiting',
      previous:base.previous||{name:base.name,sellerAmount:base.sellerAmount,
        buyerPrice:base.buyerPrice,photos:base.photos,approvedAt:base.approvedAt}};
    if(i>=0)d.products[i]=next;else d.products.push(next);
    if(next.status==='waiting')
      d.notices.unshift({id:M.nextId(d,'NTC'),at:now(),to:'admin',
        event:changed?'product_changed':'product_waiting',
        text:changed?`"${next.name}" was changed after approval and needs checking again.`
          :`"${next.name}" is waiting for approval.`,
        link:'#/admin/products/'+next.id});
    put(d);return next;
  },
  /* Stock changes go live at once and need no approval (PDF 2.4). */
  async updateStock(id:string,variants:Product['variants']):Promise<Product>{
    if(USE_REAL_API)return http('PATCH',`/seller/products/${id}/stock`,{variants});
    await wait(300);
    const d=db();const i=d.products.findIndex(p=>p.id===id);
    if(i<0)fail('not_found','That product is not there any more.');
    const p={...d.products[i],variants,updatedAt:now()};
    if(p.status==='approved'&&M.totalStock(p)===0)p.status='sold_out';
    if(p.status==='sold_out'&&M.totalStock(p)>0)p.status='approved';
    d.products[i]=p;put(d);return p;
  },

  /* ---------- orders ---------- */
  async listOrders():Promise<Order[]>{
    if(USE_REAL_API)return http('GET','/seller/orders');
    await wait(220);const d=db();const s=M.meSeller(d);return d.orders.filter(o=>!s||o.sellerId===s.id);
  },
  async getOrder(id:string):Promise<Order>{
    if(USE_REAL_API)return http('GET','/seller/orders/'+id);
    await wait(160);
    return db().orders.find(o=>o.id===id)||fail('not_found','That order is not there any more.');
  },
  /* Yes starts the 3 packing days. No cancels the order and refunds the buyer. */
  async answerOrder(id:string,answer:'yes'|'no',reason?:string):Promise<Order>{
    if(USE_REAL_API)return http('POST',`/seller/orders/${id}/answer`,{answer,reason});
    await wait(380);
    const d=db();active(d);
    const i=d.orders.findIndex(o=>o.id===id);
    if(i<0)fail('not_found','That order is not there any more.');
    const o=d.orders[i];
    if(o.status!=='placed')fail('already_answered','You have already answered this order.');
    d.orders[i]=answer==='yes'
      ?{...o,status:'accepted',acceptedAt:now(),packBy:M.packDeadline()}
      :{...o,status:'cancelled'};
    put(d);return d.orders[i];
  },
  async uploadPackingPhoto(id:string,which:'beforeClosing'|'closedBox',dataUrl:string):Promise<Order>{
    if(USE_REAL_API){const fd=new FormData();fd.append('which',which);fd.append('photo',dataUrl);return http('POST',`/seller/orders/${id}/packing-photo`,fd)}
    await wait(400);
    const d=db();const i=d.orders.findIndex(o=>o.id===id);
    if(i<0)fail('not_found','That order is not there any more.');
    d.orders[i]={...d.orders[i],packing:{...d.orders[i].packing,[which+'Url']:dataUrl}};
    put(d);return d.orders[i];
  },
  async markReady(id:string):Promise<Order>{
    if(USE_REAL_API)return http('POST',`/seller/orders/${id}/ready`);
    await wait(380);
    const d=db();const i=d.orders.findIndex(o=>o.id===id);
    if(i<0)fail('not_found','That order is not there any more.');
    const o=d.orders[i];
    if(!o.packing.beforeClosingUrl||!o.packing.closedBoxUrl)fail('photos_missing','Take both packing photos first.');
    d.orders[i]={...o,status:'packed',readyAt:now()};put(d);return d.orders[i];
  },

  /* ---------- returns ---------- */
  async listReturns():Promise<ReturnRequest[]>{
    if(USE_REAL_API)return http('GET','/seller/returns');
    await wait(200);const d=db();const s=M.meSeller(d);return d.returns.filter(r=>!s||r.sellerId===s.id);
  },

  /* ---------- earnings ---------- */
  async earnings():Promise<Earnings>{
    if(USE_REAL_API)return http('GET','/seller/earnings');
    await wait(240);
    const d=db();
    const counts=['packed','picked_up','on_the_way','delivered','completed','return_asked'];
    const me=M.meSeller(d);
    const lines=d.orders.filter(o=>o.sellerId===me?.id&&counts.includes(o.status))
      .map(o=>{
        const paid=o.status==='completed';
        const releaseAt=o.deliveredAt?new Date(new Date(o.deliveredAt).getTime()+RETURN_DAYS*864e5).toISOString():undefined;
        return {orderId:o.id,productName:o.items[0]?.productName||'',deliveredAt:o.deliveredAt,releaseAt,
          buyerPrice:o.totals.buyerPrice,commission:o.totals.commission,sellerAmount:o.totals.sellerAmount,
          status:(paid?'paid':'on_hold') as 'paid'|'on_hold',paidAt:paid?o.deliveredAt:undefined};
      });
    const sum=(f:(l:typeof lines[0])=>boolean)=>lines.filter(f).reduce((s,l)=>s+l.sellerAmount,0);
    return {waiting:sum(l=>l.status!=='paid'),paid:sum(l=>l.status==='paid'),lines};
  },

  /* ---------- support ---------- */
  /* What the team has told this seller: approvals, orders, returns, payouts. */
  async notifications(){
    if(USE_REAL_API)return http<any[]>('GET','/seller/notifications');
    await wait(150);const d=db();const s=mine(d);
    if(!s)return [];
    return d.notices.filter(n=>n.to==='seller'&&(!n.toId||n.toId===s.id));
  },
  async markNotificationsRead(){
    if(USE_REAL_API)return http<{ok:true}>('POST','/seller/notifications/read');
    const d=db();const s=mine(d);if(!s)return {ok:true as const};
    d.notices=d.notices.map(n=>n.to==='seller'&&(!n.toId||n.toId===s.id)?{...n,read:true}:n);
    put(d);return {ok:true as const};
  },

  async replyTicket(id:string,text:string):Promise<Ticket>{
    if(USE_REAL_API)return http('POST',`/seller/tickets/${id}/replies`,{text});
    await wait(320);const d=db();const s=mine(d);
    if(!s)fail('not_logged_in','Please log in first.');
    if(!text.trim())fail('empty','Write your message first.','text');
    const i=d.tickets.findIndex(t=>t.id===id&&t.sellerId===s!.id);
    if(i<0)fail('not_found','We could not find this message.');
    d.tickets[i]={...d.tickets[i],replies:[...d.tickets[i].replies,{at:now(),from:'seller',text:text.trim()}]};
    d.notices.unshift({id:M.nextId(d,'NTC'),at:now(),to:'admin',event:'ticket_reply',
      text:`A seller replied on ${d.tickets[i].number}`,link:'#/admin/tickets'});
    put(d);return d.tickets[i];
  },

  async listTickets():Promise<Ticket[]>{
    if(USE_REAL_API)return http('GET','/seller/tickets');
    await wait(200);const d=db();const s=M.meSeller(d);return d.tickets.filter(t=>!s||t.sellerId===s.id);
  },
  async createTicket(t:{topic:Ticket['topic'],subject:string,message:string,photos?:string[],callMe?:boolean,callMePhone?:string}):Promise<Ticket>{
    if(USE_REAL_API)return http('POST','/seller/tickets',t);
    await wait(420);
    const d=db();const s=mine(d);
    const n=d.tickets.length+1;
    const tk:Ticket={id:M.nextId(d,'TKT'),number:'VR-'+String(1000+n),sellerId:s.id,topic:t.topic,
      subject:t.subject,message:t.message,photos:t.photos||[],status:'open',createdAt:now(),
      acknowledgeBy:new Date(new Date(now()).getTime()+24*3600e3).toISOString(),
      solveBy:new Date(new Date(now()).getTime()+30*24*3600e3).toISOString(),
      from:'seller',replies:[],notes:[],
      callMeRequested:t.callMe,callMePhone:t.callMePhone};
    d.tickets.push(tk);put(d);return tk;
  },

  /* ---------- development only ---------- */
  dev:{
    setSellerStatus(status:SellerStatus,reason?:string){
      const d=db();const s=M.meSeller(d);if(!s)return;
      M.putSeller(d,{...s,status,rejectReason:reason,approvedAt:status==='approved'?now():undefined});put(d);
    },
    setProductStatus(id:string,status:ProductStatus,reason?:string){
      const d=db();const i=d.products.findIndex(p=>p.id===id);if(i<0)return;
      d.products[i]={...d.products[i],status,rejectReason:reason};put(d);
    },
    setOrderStatus(id:string,status:OrderStatus){
      const d=db();const i=d.orders.findIndex(o=>o.id===id);if(i<0)return;
      d.orders[i]={...d.orders[i],status,deliveredAt:status==='delivered'||status==='completed'?now():d.orders[i].deliveredAt};put(d);
    },
    newOrder(){
      const d=db();const p=d.products.find(x=>x.status==='approved')||d.products[0];
      if(!p)return;d.orders.unshift(M.makeOrder(d,p));put(d);
    },
    newReturn(){
      const d=db();const o=d.orders.find(x=>['delivered','completed'].includes(x.status))||d.orders[0];
      if(!o)return;
      d.returns.unshift({id:M.nextId(d,'RET'),orderId:o.id,sellerId:o.sellerId,status:'open',
        reason:'not_as_described',note:'The colour is different from the photos.',buyerPhotos:[],askedAt:now()});
      put(d);
    },
    reset(){M.reset()},
  },
};

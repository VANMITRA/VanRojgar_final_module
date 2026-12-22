/* The only file the admin pages talk to.
   Today every call is answered from seller/mock.ts, the same store the seller and buyer
   sides read, so an admin approval shows on the other two sides at once.
   Set VITE_SELLER_API=https://api.example.com and each call goes to the real backend instead.

   SECURITY: hiding these pages in the browser is not security. The backend must check the
   admin role and the signed-in admin on EVERY endpoint below. See docs/ADMIN_API_CONTRACT.md. */
import type {Order,OrderStatus,Product,ReturnRequest,Seller,Ticket,ApiError} from '../seller/types';
import {SellerApiError} from '../seller/types';
import type {ProductReport,Review} from '../buyer/types';
import type {Activity,ActivityKind,AdminUser,Alert,CategorySetting,CommunityPage,ComplaintCount,
  CourierClaim,Dashboard,Notice,PayoutLine,PrivateField,PrivateView,Report,SellerRow,Settings,Warning} from './types';
import {API_BASE,USE_REAL_API} from '../seller/config';
import * as M from '../seller/mock';
import {nowIso,nowMs,H,DAY} from '../clock';
import {AUTO_CANCEL_HOURS,LATE_PACK_DAYS,MANY_COMPLAINTS,RETURN_DAYS,SILENT_HOURS,
  ruleFor,TEST_LOGINS} from './config';

const wait=(ms=280)=>new Promise(r=>setTimeout(r,ms));
const now=nowIso;
const fail=(code:string,message:string,field?:string):never=>{throw new SellerApiError({code,message,field} as ApiError)};

async function http<T>(method:string,path:string,body?:any):Promise<T>{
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

const db=()=>M.load();
const put=(d:M.DB)=>{try{M.save(d)}catch{fail('no_room','This browser has no room left. Clear some test data and try again.')}};
const signedIn=(d:M.DB)=>d.admins.find(a=>a.id===d.adminId&&a.active)||fail('not_admin','Please log in as a team member.');

/* Every admin action is written down, so the team can see who did what (Section 3.10). */
function log(d:M.DB,kind:ActivityKind,subject:string,subjectId:string,note?:string){
  const a=d.admins.find(x=>x.id===d.adminId);
  d.activity.unshift({id:M.nextId(d,'ACT'),at:now(),adminId:a?.id||'',adminName:a?.name||'Unknown',
    kind,subject,subjectId,note});
}
function notify(d:M.DB,to:Notice['to'],toId:string|undefined,event:string,text:string,link?:string){
  d.notices.unshift({id:M.nextId(d,'NTC'),at:now(),to,toId,event,text,link});
}

const hoursSince=(iso?:string)=>iso?(nowMs()-new Date(iso).getTime())/H:0;

/* ---------- numbers worked out from the records, never estimated ---------- */
export function complaintsOf(d:M.DB,sellerId:string):ComplaintCount{
  const orders=d.orders.filter(o=>o.sellerId===sellerId);
  const orderIds=new Set(orders.map(o=>o.id));
  const returnsUpheld=d.returns.filter(r=>r.sellerId===sellerId
    &&(r.status==='approved'||r.status==='refunded')&&r.costBorneBy==='seller').length;
  const tickets=[...d.tickets,...d.buyerTickets].filter(t=>
    t.sellerId===sellerId||(t.orderId&&orderIds.has(t.orderId))).length;
  const refused=orders.filter(o=>o.status==='cancelled'&&!o.acceptedAt).length;
  const latePacking=orders.filter(o=>o.packBy&&o.readyAt&&new Date(o.readyAt)>new Date(o.packBy)).length;
  const reportedReviews=d.reviews.filter(r=>r.reported&&orderIds.has(r.orderId)).length;
  const warnings=d.warnings.filter(w=>w.sellerId===sellerId).length;
  const total=returnsUpheld+tickets+refused+latePacking+reportedReviews+warnings;
  return {sellerId,returnsUpheld,tickets,refused,latePacking,reportedReviews,warnings,total};
}

/* An order the seller has still not answered, and for how long. */
const silentHoursOf=(d:M.DB,sellerId:string)=>{
  const waiting=d.orders.filter(o=>o.sellerId===sellerId&&o.status==='placed');
  if(!waiting.length)return 0;
  return Math.max(...waiting.map(o=>hoursSince(o.placedAt)));
};

/* Section 3.8: a payout is ready only after delivery, after the 7-day return period,
   and when nothing is open against that order. */
export function payoutLines(d:M.DB):PayoutLine[]{
  const counts=['delivered','completed','return_asked','refunded'];
  return d.orders.filter(o=>counts.includes(o.status)).map(o=>{
    const rec=d.payouts.find(p=>p.orderId===o.id);
    const seller=M.sellerById(d,o.sellerId);
    const releaseAt=o.deliveredAt?new Date(new Date(o.deliveredAt).getTime()+RETURN_DAYS*DAY).toISOString():undefined;
    const openReturn=d.returns.some(r=>r.orderId===o.id&&(r.status==='open'||r.status==='approved'||r.status==='collected'));
    const openTicket=[...d.tickets,...d.buyerTickets].some(t=>t.orderId===o.id&&t.status!=='solved');
    let state:PayoutLine['state']='on_hold',blockedBy:string|undefined;
    if(rec?.state==='released')state='released';
    else if(rec?.state==='stopped'){state='stopped';blockedBy=rec.note}
    else if(o.status==='refunded'){state='stopped';blockedBy='The order was refunded.'}
    else if(!o.deliveredAt){state='on_hold';blockedBy='Not delivered yet.'}
    else if(releaseAt&&new Date(releaseAt).getTime()>nowMs()){state='on_hold';blockedBy='The 7-day return period has not ended.'}
    else if(openReturn){state='on_hold';blockedBy='A return is open on this order.'}
    else if(openTicket){state='on_hold';blockedBy='A support ticket is open on this order.'}
    else state='ready';
    return {orderId:o.id,sellerId:o.sellerId,sellerName:M.publicSellerName(seller),
      productName:o.items[0]?.productName||'',deliveredAt:o.deliveredAt,releaseAt,state,blockedBy,
      sellerAmount:o.totals.sellerAmount,commission:o.totals.commission,buyerPrice:o.totals.buyerPrice,
      delivery:o.totals.delivery||0,
      isTest:o.isTest,releasedAt:rec?.state==='released'?rec.at:undefined,releasedBy:rec?.adminName};
  });
}

export const adminApi={
  /* ---------- login (Section 3.1) ---------- */
  /* ID and password first, then an OTP. The real backend checks all three. */
  async login(loginId:string,password:string):Promise<{otpSent:true,devCode?:string}>{
    if(USE_REAL_API)return http('POST','/admin/login',{loginId,password});
    await wait(420);
    const t=TEST_LOGINS.find(x=>x.loginId===loginId.trim().toLowerCase());
    if(!t||t.password!==password)fail('bad_login','That ID or password is not right.','password');
    return {otpSent:true,devCode:'123456'};
  },
  async verifyOtp(loginId:string,code:string):Promise<AdminUser>{
    if(USE_REAL_API)return http('POST','/admin/login/otp',{loginId,code});
    await wait(380);
    if(code!=='123456')fail('bad_otp','That code is not right. Ask for a new one and try again.','code');
    const t=TEST_LOGINS.find(x=>x.loginId===loginId.trim().toLowerCase());
    if(!t)fail('bad_login','That ID or password is not right.');
    const d=db();
    let u=d.admins.find(a=>a.loginId===t.loginId);
    if(!u){
      u={id:M.nextId(d,'ADM'),loginId:t.loginId,name:t.name,role:'admin',phone:t.phone,
        active:true,createdAt:now()};
      d.admins.push(u);
    }
    if(!u.active)fail('disabled','This login has been switched off.');
    u.lastLoginAt=now();d.adminId=u.id;put(d);
    return u;
  },
  /* The server has already checked the email and password (auth/auth.ts). This opens the admin pages. */
  async signIn(loginId:string,name:string){
    if(USE_REAL_API)return;
    const d=db();
    let u=d.admins.find(a=>a.loginId===loginId);
    if(!u){u={id:M.nextId(d,'ADM'),loginId,name,role:'admin',phone:'',active:true,createdAt:now()};d.admins.push(u)}
    u.lastLoginAt=now();d.adminId=u.id;put(d);
  },
  async me():Promise<AdminUser|null>{
    if(USE_REAL_API)return http('GET','/admin/me');
    await wait(140);const d=db();
    return d.admins.find(a=>a.id===d.adminId&&a.active)||null;
  },
  async logout(){
    if(USE_REAL_API)return http('POST','/admin/logout');
    const d=db();d.adminId=null;put(d);
  },

  /* ---------- dashboard (Section 3.3) ---------- */
  async dashboard():Promise<Dashboard>{
    if(USE_REAL_API)return http('GET','/admin/dashboard');
    await wait(300);const d=db();
    const silent=d.sellers.filter(s=>silentHoursOf(d,s.id)>=SILENT_HOURS);
    const late=d.orders.filter(o=>o.status==='accepted'&&o.packBy&&new Date(o.packBy).getTime()<nowMs());
    const tickets=[...d.tickets,...d.buyerTickets].filter(t=>t.status!=='solved');
    const overdue=tickets.filter(t=>!t.acknowledgedAt&&new Date(t.acknowledgeBy).getTime()<nowMs());
    const many=d.sellers.filter(s=>complaintsOf(d,s.id).total>=MANY_COMPLAINTS);
    const ready=payoutLines(d).filter(p=>p.state==='ready');
    const list:Alert[]=[
      {kind:'tickets_overdue',title:'Tickets past the 24-hour answer',count:overdue.length,urgency:1,link:'#/admin/tickets',
        detail:'The rules give 24 hours to acknowledge a complaint.'},
      {kind:'sellers_silent',title:`Sellers silent for ${SILENT_HOURS} hours`,count:silent.length,urgency:2,link:'#/admin/orders',
        detail:`At ${AUTO_CANCEL_HOURS} hours the order is cancelled with a full refund.`},
      {kind:'orders_late',title:`Orders not packed in ${LATE_PACK_DAYS} days`,count:late.length,urgency:3,link:'#/admin/orders'},
      {kind:'returns_open',title:'Return requests to decide',count:d.returns.filter(r=>r.status==='open').length,urgency:4,link:'#/admin/returns'},
      {kind:'sellers_waiting',title:'Sellers waiting for approval',count:d.sellers.filter(s=>s.status==='waiting').length,urgency:5,link:'#/admin/sellers'},
      {kind:'products_waiting',title:'Products waiting for approval',count:d.products.filter(p=>p.status==='waiting').length,urgency:6,link:'#/admin/products'},
      {kind:'sellers_complaints',title:'Sellers with many complaints',count:many.length,urgency:7,link:'#/admin/all-sellers',
        detail:`${MANY_COMPLAINTS} or more complaints on record.`},
      {kind:'tickets_open',title:'Open support tickets',count:tickets.length,urgency:8,link:'#/admin/tickets'},
      {kind:'payouts_ready',title:'Payments ready to release',count:ready.length,urgency:9,link:'#/admin/payouts'},
    ];
    const alerts=list.sort((a,b)=>(b.count>0?1:0)-(a.count>0?1:0)||a.urgency-b.urgency);
    return {alerts,generatedAt:now()};
  },

  /* ---------- sellers (Sections 3.4, 3.10, 3.11) ---------- */
  async sellers():Promise<SellerRow[]>{
    if(USE_REAL_API)return http('GET','/admin/sellers');
    await wait(260);const d=db();
    return d.sellers.map(seller=>({
      seller,
      products:d.products.filter(p=>p.sellerId===seller.id).length,
      orders:d.orders.filter(o=>o.sellerId===seller.id).length,
      complaints:complaintsOf(d,seller.id),
      silentHours:Math.round(silentHoursOf(d,seller.id)),
    }));
  },
  async seller(id:string):Promise<SellerRow>{
    if(USE_REAL_API)return http('GET','/admin/sellers/'+id);
    const rows=await this.sellers();
    return rows.find(r=>r.seller.id===id)||fail('not_found','That seller is not there.');
  },
  async approveSeller(id:string):Promise<Seller>{
    if(USE_REAL_API)return http('POST',`/admin/sellers/${id}/approve`);
    await wait(420);const d=db();signedIn(d);
    const s=M.sellerById(d,id)||fail('not_found','That seller is not there.');
    const next={...s,status:'approved' as const,approvedAt:now(),rejectReason:undefined};
    M.putSeller(d,next);
    log(d,'seller_approved','Seller',id,M.publicSellerName(s));
    notify(d,'seller',id,'seller_approved','Your seller account is approved. You can add products now.','#/sell/dashboard');
    put(d);return next;
  },
  /* A reason is compulsory, and the seller is shown exactly this text. */
  async rejectSeller(id:string,reason:string):Promise<Seller>{
    if(!reason.trim())fail('reason_required','Write the reason. The seller is shown it.','reason');
    if(USE_REAL_API)return http('POST',`/admin/sellers/${id}/reject`,{reason});
    await wait(420);const d=db();signedIn(d);
    const s=M.sellerById(d,id)||fail('not_found','That seller is not there.');
    const next={...s,status:'rejected' as const,rejectReason:reason.trim()};
    M.putSeller(d,next);
    log(d,'seller_rejected','Seller',id,reason.trim());
    notify(d,'seller',id,'seller_rejected','Your registration was not approved: '+reason.trim(),'#/sell/status');
    put(d);return next;
  },
  async warnSeller(id:string,reason:string):Promise<Warning>{
    if(!reason.trim())fail('reason_required','Write what the warning is about.','reason');
    if(USE_REAL_API)return http('POST',`/admin/sellers/${id}/warn`,{reason});
    await wait(360);const d=db();const a=signedIn(d);
    const w:Warning={id:M.nextId(d,'WRN'),sellerId:id,at:now(),adminId:a.id,adminName:a.name,reason:reason.trim()};
    d.warnings.unshift(w);
    log(d,'seller_warned','Seller',id,reason.trim());
    notify(d,'seller',id,'seller_warned','The VanRozgar team has sent you a warning: '+reason.trim(),'#/sell/support');
    put(d);return w;
  },
  async blockSeller(id:string,reason:string):Promise<Seller>{
    if(!reason.trim())fail('reason_required','Write why this seller is being blocked.','reason');
    if(USE_REAL_API)return http('POST',`/admin/sellers/${id}/block`,{reason});
    await wait(420);const d=db();signedIn(d);
    const s=M.sellerById(d,id)||fail('not_found','That seller is not there.');
    const next={...s,blocked:true,blockReason:reason.trim(),blockedAt:now()};
    M.putSeller(d,next);
    log(d,'seller_blocked','Seller',id,reason.trim());
    notify(d,'seller',id,'seller_blocked','Your seller account has been blocked: '+reason.trim(),'#/sell/status');
    put(d);return next;
  },
  async unblockSeller(id:string):Promise<Seller>{
    if(USE_REAL_API)return http('POST',`/admin/sellers/${id}/unblock`);
    await wait(360);const d=db();signedIn(d);
    const s=M.sellerById(d,id)||fail('not_found','That seller is not there.');
    const next={...s,blocked:false,blockReason:undefined,blockedAt:undefined};
    M.putSeller(d,next);
    log(d,'seller_unblocked','Seller',id);
    notify(d,'seller',id,'seller_unblocked','Your seller account is open again.','#/sell/dashboard');
    put(d);return next;
  },
  /* Section 3.4: only after the admin confirms the bank details were checked. */
  async changeSellerPhone(id:string,phone:string,bankChecked:boolean):Promise<Seller>{
    if(!bankChecked)fail('bank_not_checked','Confirm that you checked the bank details with the seller first.','bankChecked');
    if(!/^[6-9][0-9]{9}$/.test(phone))fail('bad_phone','Enter a 10-digit number that starts with 6, 7, 8 or 9.','phone');
    if(USE_REAL_API)return http('POST',`/admin/sellers/${id}/phone`,{phone,bankChecked});
    await wait(460);const d=db();const a=signedIn(d);
    const s=M.sellerById(d,id)||fail('not_found','That seller is not there.');
    const next={...s,phone,phoneVerified:false,phoneChangedAt:now(),phoneChangedBy:a.name};
    M.putSeller(d,next);
    log(d,'seller_phone_changed','Seller',id,'Bank details confirmed first.');
    put(d);return next;
  },
  /* Section 3.10: private details stay hidden until asked for, and every look is recorded. */
  async revealPrivate(sellerId:string,field:PrivateField):Promise<{value:string}>{
    if(USE_REAL_API)return http('POST',`/admin/sellers/${sellerId}/reveal`,{field});
    await wait(300);const d=db();const a=signedIn(d);
    const s=M.sellerById(d,sellerId)||fail('not_found','That seller is not there.');
    const v:PrivateView={id:M.nextId(d,'VIW'),at:now(),adminId:a.id,adminName:a.name,sellerId,field};
    d.views.unshift(v);
    log(d,'private_viewed','Seller',sellerId,field);
    put(d);
    const value=field==='phone'?s.phone
      :field==='address'?s.pickupAddress
      :field==='pan'?(s.panLast4?'XXXXXXX'+s.panLast4:'Not given')
      :`${s.bank.ifsc} / account ending ${s.bank.accountLast4}`;
    return {value};
  },
  async privateViews(sellerId?:string):Promise<PrivateView[]>{
    if(USE_REAL_API)return http('GET','/admin/private-views'+(sellerId?'?sellerId='+sellerId:''));
    await wait(160);const d=db();
    return sellerId?d.views.filter(v=>v.sellerId===sellerId):d.views;
  },

  /* ---------- products (Section 3.5) ---------- */
  async products():Promise<{product:Product,sellerName:string}[]>{
    if(USE_REAL_API)return http('GET','/admin/products');
    await wait(260);const d=db();
    return d.products.map(product=>({product,sellerName:M.publicSellerName(M.sellerById(d,product.sellerId))}));
  },
  async product(id:string):Promise<{product:Product,seller:Seller|null}>{
    if(USE_REAL_API)return http('GET','/admin/products/'+id);
    await wait(180);const d=db();
    const product=d.products.find(p=>p.id===id)||fail('not_found','That product is not there.');
    return {product,seller:M.sellerById(d,product.sellerId)||null};
  },
  async approveProduct(id:string):Promise<Product>{
    if(USE_REAL_API)return http('POST',`/admin/products/${id}/approve`);
    await wait(420);const d=db();const a=signedIn(d);
    const i=d.products.findIndex(p=>p.id===id);
    if(i<0)fail('not_found','That product is not there.');
    const p=d.products[i];
    /* Re-approving prices the product at today's rate. Old orders keep their own totals. */
    const priced=M.priceProduct({...p,sellerAmount:p.sellerAmount});
    d.products[i]={...p,...priced,status:M.totalStock(p)>0?'approved':'sold_out',
      rejectReason:undefined,previous:undefined,approvedAt:now(),approvedBy:a.name};
    log(d,'product_approved','Product',id,p.name);
    notify(d,'seller',p.sellerId,'product_approved',`"${p.name}" is approved and is now in the shop.`,'#/sell/products');
    put(d);return d.products[i];
  },
  async rejectProduct(id:string,reason:string):Promise<Product>{
    if(!reason.trim())fail('reason_required','Write the reason. The seller is shown it and can correct the product.','reason');
    if(USE_REAL_API)return http('POST',`/admin/products/${id}/reject`,{reason});
    await wait(420);const d=db();signedIn(d);
    const i=d.products.findIndex(p=>p.id===id);
    if(i<0)fail('not_found','That product is not there.');
    const p=d.products[i];
    d.products[i]={...p,status:'rejected',rejectReason:reason.trim()};
    log(d,'product_rejected','Product',id,reason.trim());
    notify(d,'seller',p.sellerId,'product_rejected',`"${p.name}" was not approved: ${reason.trim()}`,'#/sell/products');
    put(d);return d.products[i];
  },

  /* ---------- orders (Section 3.6) ---------- */
  async orders():Promise<{order:Order,sellerName:string,buyerName:string}[]>{
    if(USE_REAL_API)return http('GET','/admin/orders');
    await wait(280);const d=db();
    return d.orders.map(order=>({order,
      sellerName:M.publicSellerName(M.sellerById(d,order.sellerId)),
      buyerName:d.buyer?.name||'A VanRozgar buyer'}));
  },
  async order(id:string){
    if(USE_REAL_API)return http<{order:Order,seller:Seller|null,buyerName:string,returns:ReturnRequest[]}>('GET','/admin/orders/'+id);
    await wait(180);const d=db();
    const order=d.orders.find(o=>o.id===id)||fail('not_found','That order is not there.');
    return {order,seller:M.sellerById(d,order.sellerId)||null,
      buyerName:d.buyer?.name||'A VanRozgar buyer',
      returns:d.returns.filter(r=>r.orderId===id)};
  },
  /* Until a courier is connected the admin moves the order along by hand. */
  async setOrderStatus(id:string,status:OrderStatus):Promise<Order>{
    if(USE_REAL_API)return http('POST',`/admin/orders/${id}/status`,{status});
    await wait(380);const d=db();signedIn(d);
    const i=d.orders.findIndex(o=>o.id===id);
    if(i<0)fail('not_found','That order is not there.');
    const o=d.orders[i];
    /* Section 3.6: pickup may not start while the buyer can still cancel. */
    if(status==='picked_up'&&new Date(o.pickupNotBefore).getTime()>nowMs())
      fail('too_early','Pickup starts only 48 hours after the order, while the buyer can still cancel.');
    d.orders[i]={...o,status,
      deliveredAt:status==='delivered'||status==='completed'?(o.deliveredAt||now()):o.deliveredAt};
    log(d,'order_status','Order',id,status);
    notify(d,'buyer',undefined,'order_'+status,`Order ${id} is now ${status.replace(/_/g,' ')}.`,'#/orders/'+id);
    put(d);return d.orders[i];
  },
  /* Section 3.3: nudge a silent seller. */
  async remindSeller(orderId:string):Promise<{sent:true}>{
    if(USE_REAL_API)return http('POST',`/admin/orders/${orderId}/remind`);
    await wait(300);const d=db();signedIn(d);
    const o=d.orders.find(x=>x.id===orderId)||fail('not_found','That order is not there.');
    notify(d,'seller',o.sellerId,'order_reminder',`Please answer order ${o.id}. The buyer is waiting.`,'#/sell/orders/'+o.id);
    log(d,'order_status','Order',orderId,'Reminder sent to the seller');
    put(d);return {sent:true};
  },
  /* At 24 hours with no answer the order is cancelled and the buyer gets everything back. */
  async cancelOrder(orderId:string,reason:string):Promise<Order>{
    if(!reason.trim())fail('reason_required','Write why the order is being cancelled.','reason');
    if(USE_REAL_API)return http('POST',`/admin/orders/${orderId}/cancel`,{reason});
    await wait(420);const d=db();signedIn(d);
    const i=d.orders.findIndex(o=>o.id===orderId);
    if(i<0)fail('not_found','That order is not there.');
    d.orders[i]={...d.orders[i],status:'cancelled'};
    log(d,'order_cancelled','Order',orderId,reason.trim());
    notify(d,'buyer',undefined,'order_cancelled',`Order ${orderId} was cancelled and the full amount is being returned.`,'#/orders/'+orderId);
    notify(d,'seller',d.orders[i].sellerId,'order_cancelled',`Order ${orderId} was cancelled: ${reason.trim()}`,'#/sell/orders');
    put(d);return d.orders[i];
  },

  /* ---------- returns and refunds (Section 3.7) ---------- */
  async returns():Promise<{request:ReturnRequest,order:Order|null,sellerName:string}[]>{
    if(USE_REAL_API)return http('GET','/admin/returns');
    await wait(260);const d=db();
    return d.returns.map(request=>({request,
      order:d.orders.find(o=>o.id===request.orderId)||null,
      sellerName:M.publicSellerName(M.sellerById(d,request.sellerId))}));
  },
  /* Accept: refund the buyer, and follow the table for who bears the cost.
     Food is never returned, only refunded when genuine. */
  async decideReturn(id:string,decision:'accept'|'reject',reason:string):Promise<ReturnRequest>{
    if(!reason.trim())fail('reason_required','Write the reason for this decision.','reason');
    if(USE_REAL_API)return http('POST',`/admin/returns/${id}/decide`,{decision,reason});
    await wait(520);const d=db();const a=signedIn(d);
    const i=d.returns.findIndex(r=>r.id===id);
    if(i<0)fail('not_found','That return request is not there.');
    const r=d.returns[i];
    const rule=ruleFor(r.reason);
    const order=d.orders.find(o=>o.id===r.orderId);
    if(decision==='reject'){
      d.returns[i]={...r,status:'rejected',decidedAt:now(),decidedBy:a.name,adminNote:reason.trim()};
      log(d,'return_rejected','Return',id,reason.trim());
      notify(d,'buyer',undefined,'return_rejected',`Your return on order ${r.orderId} was not accepted: ${reason.trim()}`,'#/orders/'+r.orderId);
      put(d);return d.returns[i];
    }
    const amount=order?.totals.buyerPrice||0;
    let claimId:string|undefined;
    if(rule?.costBorneBy==='courier'&&order){
      /* VanRozgar refunds the buyer first, then claims from the courier.
         Section 9.2 question 2: the seller is not at fault, so the seller is still paid. */
      const claim:CourierClaim={id:M.nextId(d,'CLM'),orderId:order.id,returnId:r.id,sellerId:r.sellerId,
        amount,at:now(),adminId:a.id,adminName:a.name,status:'open',
        note:'Damaged by the courier. The seller is still paid.'};
      d.claims.unshift(claim);claimId=claim.id;
    }
    d.returns[i]={...r,status:'refunded',decidedAt:now(),decidedBy:a.name,adminNote:reason.trim(),
      costBorneBy:rule?.costBorneBy,refundOnly:rule?.refundOnly,refundAmount:amount,refundedAt:now(),claimId};
    if(order){
      const j=d.orders.findIndex(o=>o.id===order.id);
      d.orders[j]={...order,status:'refunded'};
      /* Courier damage does not stop the seller's money. Anything the seller caused does. */
      if(rule?.costBorneBy!=='courier')
        d.payouts=[...d.payouts.filter(p=>p.orderId!==order.id),
          {orderId:order.id,state:'stopped',at:now(),adminId:a.id,adminName:a.name,
           note:'Refunded to the buyer: '+reason.trim()}];
    }
    log(d,'return_accepted','Return',id,reason.trim());
    log(d,'refund_sent','Order',r.orderId,'Refund of '+amount);
    notify(d,'buyer',undefined,'refund_sent',`Your refund on order ${r.orderId} is on its way.`,'#/orders/'+r.orderId);
    notify(d,'seller',r.sellerId,'return_decided',`The return on order ${r.orderId} was accepted. ${rule?.result||''}`,'#/sell/returns');
    put(d);return d.returns[i];
  },
  async claims():Promise<CourierClaim[]>{
    if(USE_REAL_API)return http('GET','/admin/claims');
    await wait(180);return db().claims;
  },

  /* ---------- payouts (Section 3.8) ---------- */
  async payouts():Promise<PayoutLine[]>{
    if(USE_REAL_API)return http('GET','/admin/payouts');
    await wait(300);return payoutLines(db());
  },
  async releasePayout(orderId:string):Promise<PayoutLine>{
    if(USE_REAL_API)return http('POST',`/admin/payouts/${orderId}/release`);
    await wait(520);const d=db();const a=signedIn(d);
    const line=payoutLines(d).find(p=>p.orderId===orderId)||fail('not_found','That payment is not there.');
    if(line.state!=='ready')fail('not_ready',line.blockedBy||'This payment cannot be released yet.');
    d.payouts=[...d.payouts.filter(p=>p.orderId!==orderId),
      {orderId,state:'released',at:now(),adminId:a.id,adminName:a.name}];
    const i=d.orders.findIndex(o=>o.id===orderId);
    if(i>=0)d.orders[i]={...d.orders[i],status:'completed'};
    log(d,'payout_released','Order',orderId,'Seller share '+line.sellerAmount);
    notify(d,'seller',line.sellerId,'payout_released',`Your money for order ${orderId} has been released.`,'#/sell/earnings');
    put(d);
    return payoutLines(db()).find(p=>p.orderId===orderId)!;
  },
  async stopPayout(orderId:string,reason:string):Promise<PayoutLine>{
    if(!reason.trim())fail('reason_required','Write why this payment is being stopped.','reason');
    if(USE_REAL_API)return http('POST',`/admin/payouts/${orderId}/stop`,{reason});
    await wait(420);const d=db();const a=signedIn(d);
    d.payouts=[...d.payouts.filter(p=>p.orderId!==orderId),
      {orderId,state:'stopped',at:now(),adminId:a.id,adminName:a.name,note:reason.trim()}];
    log(d,'payout_stopped','Order',orderId,reason.trim());
    put(d);
    return payoutLines(db()).find(p=>p.orderId===orderId)||fail('not_found','That payment is not there.');
  },

  /* ---------- support tickets (Section 5.1) ---------- */
  async tickets():Promise<{ticket:Ticket,who:string}[]>{
    if(USE_REAL_API)return http('GET','/admin/tickets');
    await wait(260);const d=db();
    return [...d.tickets.map(t=>({ticket:t,who:M.publicSellerName(M.sellerById(d,t.sellerId))+' (seller)'})),
            ...d.buyerTickets.map(t=>({ticket:t,who:(d.buyer?.name||'A buyer')+' (buyer)'}))]
      .sort((a,b)=>b.ticket.createdAt.localeCompare(a.ticket.createdAt));
  },
  async replyTicket(id:string,text:string):Promise<Ticket>{
    if(!text.trim())fail('text_required','Write your reply.','text');
    if(USE_REAL_API)return http('POST',`/admin/tickets/${id}/reply`,{text});
    await wait(400);const d=db();signedIn(d);
    const list=d.tickets.some(t=>t.id===id)?d.tickets:d.buyerTickets;
    const i=list.findIndex(t=>t.id===id);
    if(i<0)fail('not_found','That ticket is not there.');
    const t=list[i];
    list[i]={...t,replies:[...t.replies,{at:now(),from:'team',text:text.trim()}],
      acknowledgedAt:t.acknowledgedAt||now(),status:t.status==='open'?'in_progress':t.status};
    log(d,'ticket_replied','Ticket',id,t.number);
    notify(d,t.from==='buyer'?'buyer':'seller',t.from==='buyer'?undefined:t.sellerId,'support_reply',
      `The team has answered ticket ${t.number}.`,t.from==='buyer'?'#/support':'#/sell/support');
    put(d);return list[i];
  },
  /* Only the team ever sees these notes. */
  async addNote(id:string,text:string):Promise<Ticket>{
    if(!text.trim())fail('text_required','Write the note.','text');
    if(USE_REAL_API)return http('POST',`/admin/tickets/${id}/note`,{text});
    await wait(300);const d=db();const a=signedIn(d);
    const list=d.tickets.some(t=>t.id===id)?d.tickets:d.buyerTickets;
    const i=list.findIndex(t=>t.id===id);
    if(i<0)fail('not_found','That ticket is not there.');
    list[i]={...list[i],notes:[...(list[i].notes||[]),{at:now(),adminName:a.name,text:text.trim()}]};
    put(d);return list[i];
  },
  async setTicketStatus(id:string,status:Ticket['status']):Promise<Ticket>{
    if(USE_REAL_API)return http('POST',`/admin/tickets/${id}/status`,{status});
    await wait(320);const d=db();signedIn(d);
    const list=d.tickets.some(t=>t.id===id)?d.tickets:d.buyerTickets;
    const i=list.findIndex(t=>t.id===id);
    if(i<0)fail('not_found','That ticket is not there.');
    list[i]={...list[i],status,acknowledgedAt:list[i].acknowledgedAt||now(),
      solvedAt:status==='solved'?now():undefined};
    log(d,'ticket_status','Ticket',id,status);
    put(d);return list[i];
  },
  async markCalled(id:string):Promise<Ticket>{
    if(USE_REAL_API)return http('POST',`/admin/tickets/${id}/called`);
    await wait(280);const d=db();signedIn(d);
    const i=d.tickets.findIndex(t=>t.id===id);
    if(i<0)fail('not_found','That ticket is not there.');
    d.tickets[i]={...d.tickets[i],callMeDoneAt:now()};
    put(d);return d.tickets[i];
  },

  /* ---------- community pages (Section 3.9) ---------- */
  async communities():Promise<CommunityPage[]>{
    if(USE_REAL_API)return http('GET','/admin/communities');
    await wait(240);const d=db();
    /* Every community a seller named has a page waiting to be written. */
    const named=new Map<string,string[]>();
    for(const s of d.sellers){
      const c=s.community;if(!c?.name)continue;
      const words=[c.livesIn,c.knownFor,c.materials,c.festivals,c.special,s.craftType]
        .filter(Boolean).map(String);
      named.set(c.name,[...(named.get(c.name)||[]),...words]);
    }
    let changed=false;
    for(const [name,words] of named){
      const page=d.communities.find(p=>p.name===name||p.alsoKnownAs.includes(name));
      if(!page){
        d.communities.push({id:M.nextId(d,'COM'),name,alsoKnownAs:[],keywords:[...new Set(words)],
          draft:'',photos:[],factsChecked:false,published:false,updatedAt:now()});
        changed=true;
      }else{
        const merged=[...new Set([...page.keywords,...words])];
        if(merged.length!==page.keywords.length){page.keywords=merged;changed=true}
      }
    }
    if(changed)put(d);
    return d.communities;
  },
  /* A mock stand-in for the AI draft. It uses ONLY the keywords the sellers gave,
     and the result is always marked "Not checked". */
  async makeDraft(id:string):Promise<CommunityPage>{
    if(USE_REAL_API)return http('POST',`/admin/communities/${id}/draft`);
    await wait(900);const d=db();signedIn(d);
    const i=d.communities.findIndex(c=>c.id===id);
    if(i<0)fail('not_found','That community page is not there.');
    const c=d.communities[i];
    if(!c.keywords.length)fail('no_keywords','There are no seller keywords for this community yet.');
    const k=c.keywords;
    const draft=[
      `The ${c.name} community.`,
      `Words given by the sellers themselves: ${k.join(', ')}.`,
      '',
      'NOT CHECKED. A team member must check every line below against a trusted source before this page is published.',
      '',
      `Sellers from the ${c.name} community describe their work with these words: ${k.slice(0,6).join(', ')}.`,
      'Add the history, the materials and the festivals here, from sources the team has checked.',
      'Do not add anything the sellers did not say and the team has not checked.',
    ].join('\n');
    d.communities[i]={...c,draft,factsChecked:false,checkedBy:undefined,checkedAt:undefined,updatedAt:now()};
    put(d);return d.communities[i];
  },
  async saveCommunity(id:string,patch:Partial<CommunityPage>):Promise<CommunityPage>{
    if(USE_REAL_API)return http('PATCH','/admin/communities/'+id,patch);
    await wait(320);const d=db();const a=signedIn(d);
    const i=d.communities.findIndex(c=>c.id===id);
    if(i<0)fail('not_found','That community page is not there.');
    const wasChecked=d.communities[i].factsChecked;
    d.communities[i]={...d.communities[i],...patch,updatedAt:now(),
      checkedBy:patch.factsChecked&&!wasChecked?a.name:d.communities[i].checkedBy,
      checkedAt:patch.factsChecked&&!wasChecked?now():d.communities[i].checkedAt};
    put(d);return d.communities[i];
  },
  /* Publishing is refused until a team member has ticked the facts box. */
  async publishCommunity(id:string):Promise<CommunityPage>{
    if(USE_REAL_API)return http('POST',`/admin/communities/${id}/publish`);
    await wait(420);const d=db();signedIn(d);
    const i=d.communities.findIndex(c=>c.id===id);
    if(i<0)fail('not_found','That community page is not there.');
    const c=d.communities[i];
    if(!c.factsChecked)fail('not_checked','Tick the box to say a team member has checked the facts.','factsChecked');
    if(!c.draft.trim())fail('empty','There is nothing to publish yet.','draft');
    d.communities[i]={...c,published:true,publishedAt:now(),updatedAt:now()};
    log(d,'community_published','Community',id,c.name);
    put(d);return d.communities[i];
  },
  /* "Gondi" folded into "Gond": one page for all sellers of that community. */
  async mergeCommunity(keepId:string,mergeId:string):Promise<CommunityPage>{
    if(keepId===mergeId)fail('same','Choose two different communities.');
    if(USE_REAL_API)return http('POST','/admin/communities/merge',{keepId,mergeId});
    await wait(420);const d=db();signedIn(d);
    const keep=d.communities.find(c=>c.id===keepId)||fail('not_found','That community page is not there.');
    const gone=d.communities.find(c=>c.id===mergeId)||fail('not_found','That community page is not there.');
    keep.alsoKnownAs=[...new Set([...keep.alsoKnownAs,gone.name,...gone.alsoKnownAs])];
    keep.keywords=[...new Set([...keep.keywords,...gone.keywords])];
    keep.updatedAt=now();
    d.communities=d.communities.filter(c=>c.id!==mergeId);
    log(d,'community_merged','Community',keepId,`${gone.name} folded into ${keep.name}`);
    put(d);return keep;
  },

  /* ---------- reviews and reported products ---------- */
  async reviews():Promise<{review:Review,productName:string}[]>{
    if(USE_REAL_API)return http('GET','/admin/reviews');
    await wait(240);const d=db();
    const name=(slug:string)=>d.products.find(p=>p.id===slug)?.name||slug;
    return d.reviews.map(review=>({review,productName:name(review.productSlug)}));
  },
  async hideReview(id:string,reason:string):Promise<Review>{
    if(!reason.trim())fail('reason_required','Write why this review is being hidden.','reason');
    if(USE_REAL_API)return http('POST',`/admin/reviews/${id}/hide`,{reason});
    await wait(360);const d=db();signedIn(d);
    const i=d.reviews.findIndex(r=>r.id===id);
    if(i<0)fail('not_found','That review is not there.');
    d.reviews[i]={...d.reviews[i],hidden:true,hiddenReason:reason.trim()};
    log(d,'review_hidden','Review',id,reason.trim());
    put(d);return d.reviews[i];
  },
  async showReview(id:string):Promise<Review>{
    if(USE_REAL_API)return http('POST',`/admin/reviews/${id}/show`);
    await wait(300);const d=db();signedIn(d);
    const i=d.reviews.findIndex(r=>r.id===id);
    if(i<0)fail('not_found','That review is not there.');
    d.reviews[i]={...d.reviews[i],hidden:false,hiddenReason:undefined,reported:false};
    put(d);return d.reviews[i];
  },
  async productReports():Promise<ProductReport[]>{
    if(USE_REAL_API)return http('GET','/admin/product-reports');
    await wait(200);return db().productReports;
  },
  async decideProductReport(id:string,decision:'cleared'|'removed',reason:string):Promise<ProductReport>{
    if(!reason.trim())fail('reason_required','Write the reason for this decision.','reason');
    if(USE_REAL_API)return http('POST',`/admin/product-reports/${id}/decide`,{decision,reason});
    await wait(400);const d=db();const a=signedIn(d);
    const i=d.productReports.findIndex(r=>r.id===id);
    if(i<0)fail('not_found','That report is not there.');
    const rep=d.productReports[i];
    d.productReports[i]={...rep,status:decision,decidedAt:now(),decidedBy:a.name};
    if(decision==='removed'){
      const j=d.products.findIndex(p=>p.id===rep.productSlug);
      if(j>=0)d.products[j]={...d.products[j],status:'rejected',rejectReason:reason.trim()};
    }
    log(d,'product_reported_cleared','Product',rep.productSlug,decision+': '+reason.trim());
    put(d);return d.productReports[i];
  },

  /* ---------- reports ---------- */
  /* Every number is counted from the stored records. Nothing here is estimated. */
  async report():Promise<Report>{
    if(USE_REAL_API)return http('GET','/admin/reports');
    await wait(360);const d=db();
    const count=<T,>(list:T[],f:(x:T)=>string)=>list.reduce((m,x)=>{const k=f(x);m[k]=(m[k]||0)+1;return m},{} as Record<string,number>);
    const lines=payoutLines(d);
    const live=d.orders.filter(o=>o.status!=='cancelled');
    const tickets=[...d.tickets,...d.buyerTickets];
    const cats=new Map<string,{products:number,orders:number}>();
    for(const p of d.products){
      const c=cats.get(p.category)||{products:0,orders:0};c.products++;cats.set(p.category,c);
    }
    for(const o of d.orders)for(const it of o.items){
      const p=d.products.find(x=>x.id===it.productId);if(!p)continue;
      const c=cats.get(p.category)||{products:0,orders:0};c.orders++;cats.set(p.category,c);
    }
    return {
      sellers:{total:d.sellers.length,
        waiting:d.sellers.filter(s=>s.status==='waiting').length,
        approved:d.sellers.filter(s=>s.status==='approved').length,
        rejected:d.sellers.filter(s=>s.status==='rejected').length,
        blocked:d.sellers.filter(s=>s.blocked).length},
      products:{total:d.products.length,
        waiting:d.products.filter(p=>p.status==='waiting').length,
        approved:d.products.filter(p=>p.status==='approved').length,
        rejected:d.products.filter(p=>p.status==='rejected').length,
        soldOut:d.products.filter(p=>p.status==='sold_out').length},
      orders:{total:d.orders.length,byStatus:count(d.orders,o=>o.status)},
      money:{
        buyerPaid:live.reduce((s,o)=>s+o.totals.buyerPrice,0),
        commission:live.reduce((s,o)=>s+o.totals.commission,0),
        sellerShare:live.reduce((s,o)=>s+o.totals.sellerAmount,0),
        released:lines.filter(l=>l.state==='released').reduce((s,l)=>s+l.sellerAmount,0),
        onHold:lines.filter(l=>l.state==='on_hold'||l.state==='ready').reduce((s,l)=>s+l.sellerAmount,0)},
      returns:{total:d.returns.length,byStatus:count(d.returns,r=>r.status)},
      tickets:{total:tickets.length,
        open:tickets.filter(t=>t.status==='open').length,
        inProgress:tickets.filter(t=>t.status==='in_progress').length,
        solved:tickets.filter(t=>t.status==='solved').length,
        overdue:tickets.filter(t=>t.status!=='solved'&&new Date(t.acknowledgeBy).getTime()<nowMs()).length},
      topCategories:[...cats.entries()].map(([name,v])=>({name,...v}))
        .sort((a,b)=>b.orders-a.orders||b.products-a.products).slice(0,8),
      generatedAt:now(),
    };
  },

  /* ---------- settings ---------- */
  async settings():Promise<Settings>{
    if(USE_REAL_API)return http('GET','/admin/settings');
    await wait(200);return db().settings;
  },
  /* A new rate prices new and re-approved products only. Orders keep the totals they were placed with. */
  async setCommission(percent:number):Promise<Settings>{
    if(!(percent>=0&&percent<=100))fail('bad_rate','The rate has to be between 0 and 100.','percent');
    if(USE_REAL_API)return http('PATCH','/admin/settings/commission',{percent});
    await wait(420);const d=db();const a=signedIn(d);
    const was=d.settings.commissionPercent;
    d.settings={...d.settings,commissionPercent:Math.round(percent*100)/100,updatedAt:now(),updatedBy:a.name};
    log(d,'settings_changed','Commission','commission',`${was}% changed to ${percent}%`);
    put(d);return d.settings;
  },
  async setCategories(categories:CategorySetting[]):Promise<Settings>{
    if(USE_REAL_API)return http('PATCH','/admin/settings/categories',{categories});
    await wait(360);const d=db();const a=signedIn(d);
    d.settings={...d.settings,categories,updatedAt:now(),updatedBy:a.name};
    log(d,'settings_changed','Categories','categories',`${categories.filter(c=>c.active).length} switched on`);
    put(d);return d.settings;
  },
  async admins():Promise<AdminUser[]>{
    if(USE_REAL_API)return http('GET','/admin/team');
    await wait(200);return db().admins;
  },
  /* Passwords are never written here or anywhere in the browser. The backend sets them. */
  async addAdmin(input:{loginId:string,name:string,phone:string}):Promise<AdminUser>{
    if(!input.loginId.trim()||!input.name.trim())fail('required','Enter the login ID and the name.','loginId');
    if(USE_REAL_API)return http('POST','/admin/team',input);
    await wait(420);const d=db();signedIn(d);
    if(d.admins.some(a=>a.loginId===input.loginId.trim().toLowerCase()))fail('exists','That login ID is already there.','loginId');
    const u:AdminUser={id:M.nextId(d,'ADM'),loginId:input.loginId.trim().toLowerCase(),name:input.name.trim(),
      role:'admin',phone:input.phone.trim(),active:true,createdAt:now()};
    d.admins.push(u);
    log(d,'admin_added','Team member',u.id,u.name);
    put(d);return u;
  },
  async setAdminActive(id:string,active:boolean):Promise<AdminUser>{
    if(USE_REAL_API)return http('PATCH','/admin/team/'+id,{active});
    await wait(320);const d=db();const me=signedIn(d);
    if(id===me.id&&!active)fail('self','You cannot switch off your own login.');
    const i=d.admins.findIndex(a=>a.id===id);
    if(i<0)fail('not_found','That team member is not there.');
    d.admins[i]={...d.admins[i],active};
    log(d,'admin_disabled','Team member',id,active?'switched on':'switched off');
    put(d);return d.admins[i];
  },

  /* ---------- activity log (Section 3.10) ---------- */
  /* ---------- artisan stories ---------- */
  /* Only what sellers wrote about themselves. The team may hide one, never rewrite it. */
  async stories():Promise<{id:string,name:string,craft:string,place:string,story:string,hidden:boolean,reason?:string}[]>{
    if(USE_REAL_API)return http('GET','/admin/stories');
    await wait(220);const d=db();signedIn(d);
    return d.sellers.filter(s=>(s.story||'').trim()).map(s=>({id:s.id,name:M.publicSellerName(s),
      craft:s.craftType,place:[s.district,s.state].filter(Boolean).join(', '),
      story:(s.story||'').trim(),hidden:!!s.storyHidden,reason:s.storyHiddenReason}));
  },
  async setStoryHidden(id:string,hidden:boolean,reason?:string){
    if(USE_REAL_API)return http('POST',`/admin/stories/${id}/visibility`,{hidden,reason});
    await wait(260);const d=db();const a=signedIn(d);
    const s=M.sellerById(d,id)||fail('not_found','We could not find this seller.');
    if(hidden&&!(reason||'').trim())fail('reason_needed','Please write why it is being hidden.','reason');
    M.putSeller(d,{...s,storyHidden:hidden,storyHiddenReason:hidden?reason:undefined});
    log(d,hidden?'story_hidden':'story_shown',M.publicSellerName(s),s.id,hidden?`Story hidden: ${reason}`:'Story shown again');
    notify(d,'seller',s.id,'story',hidden?`Your story is not being shown: ${reason}`:'Your story is being shown again.','#/sell/profile');
    void a;put(d);return {ok:true as const};
  },

  async activity():Promise<Activity[]>{
    if(USE_REAL_API)return http('GET','/admin/activity');
    await wait(240);return db().activity;
  },
  async notices():Promise<Notice[]>{
    if(USE_REAL_API)return http('GET','/admin/notices');
    await wait(180);return db().notices.filter(n=>n.to==='admin');
  },
};

/* The only file the buyer pages talk to. Mock today, real backend when VITE_SELLER_API is set.
   It shares seller/mock.ts, so an approved seller product shows in the shop and a buyer's
   order lands in that seller's Orders page. */
import {PRODUCTS,Product as CatProduct} from '../products';
import * as M from '../seller/mock';
import {API_BASE,USE_REAL_API} from '../seller/config';
import {SellerApiError} from '../seller/types';
import type {Order,ReturnRequest,Ticket,Variant} from '../seller/types';
import {nowIso,nowMs,plusIso,DAY,H} from '../clock';
import {CANCEL_HOURS,DAMAGE_HOURS,GUEST,LOGIN_ENABLED,RETURN_DAYS,deliveryFor,FOOD_CATEGORY} from './config';
import {searchProducts} from './search';
import type {Address,BuyerAccount,BuyerProfile,ProductReport,CartItem,CartLineView,CartTotals,DeliveryQuote,PaymentMethod,PaymentResult,PhotoSearchResponse,Review,ReturnInput,ShopProduct,TrackStep} from './types';

const wait=(ms=260)=>new Promise(r=>setTimeout(r,ms));
const fail=(code:string,message:string,field?:string):never=>{throw new SellerApiError({code,message,field})};
const db=()=>M.load();
const put=(d:M.DB)=>{try{M.save(d)}catch{fail('no_room','This browser has no room left. Remove a few photos and try again.')}
  /* Tells the header (and anything else watching) that the cart may have changed. */
  try{window.dispatchEvent(new Event('vr-store'))}catch{}};

/* Read straight off the saved data, for the small counts the header and cards show.
   There is one cart and one wishlist: these and the pages below read the same place. */
/* The cart and the wishlist belong to the signed-in buyer. Logged out, both read as empty,
   so the header never shows a number for something the visitor cannot open. What was saved
   is kept, and comes back when they log in again. */
export const cartCount=()=>{try{const d=M.load();return d.buyer||!LOGIN_ENABLED?d.cart.reduce((s,x)=>s+x.qty,0):0}catch{return 0}};
export const wishSlugs=()=>{try{const d=M.load();return d.buyer||!LOGIN_ENABLED?d.wish:[]}catch{return []}};

/* Who the buyer is. While login is off there is always one: a guest is made on first use,
   so the cart, the wishlist and orders work without anybody signing in. */
function ensureBuyer(d:M.DB){
  if(d.buyer)return d.buyer;
  if(LOGIN_ENABLED)return null;
  d.buyer={...GUEST};put(d);
  return d.buyer;
}

async function http<T>(method:string,path:string,body?:any):Promise<T>{
  const r=await fetch(API_BASE+path,{method,credentials:'include',
    headers:body instanceof FormData?undefined:{'Content-Type':'application/json'},
    body:body===undefined?undefined:body instanceof FormData?body:JSON.stringify(body)});
  const t=await r.text(),data=t?JSON.parse(t):null;
  if(!r.ok)fail(data?.code||'http_'+r.status,data?.message||'Something went wrong. Please try again.',data?.field);
  return data as T;
}

/* ---------- catalogue ---------- */
/* A seller product the team approved, shown the way the shop shows everything else. */
export function sellerToShop(p:M.DB['products'][0],sellerName?:string):ShopProduct{
  const live=p.photos.find(x=>x.kind==='live'),ups=p.photos.filter(x=>x.kind==='upload');
  const stock=M.totalStock(p);
  return {
    id:p.id,slug:p.id.toLowerCase(),name:p.name,category:p.otherCategory||p.category,
    price:p.buyerPrice,quantity:stock||null,unit:stock?'Piece':null,
    community:null,location:'',about:p.description,
    images:[...ups,...(live?[live]:[])].map(x=>x.cleanedUrl||x.url),
    sellerId:p.sellerId,sellerName,livePhoto:live?.url,variants:p.variants,
    weightGrams:p.weightGrams,material:p.legal.material,
  };
}
export function shopCatalogue():{all:ShopProduct[],map:Record<string,ShopProduct>}{
  const d=db();
  /* A blocked seller's products leave the shop at once. */
  const blocked=new Set(d.sellers.filter(x=>x.blocked).map(x=>x.id));
  const live=d.products.filter(p=>p.status==='approved'&&!blocked.has(p.sellerId))
    .map(p=>{const s=M.sellerById(d,p.sellerId);
      /* The badge is only ever true for a seller the admin has approved. */
      return {...sellerToShop(p,M.publicSellerName(s)),sellerVerified:s?.status==='approved'&&!s.blocked};});
  let all=[...(PRODUCTS as ShopProduct[]),...live];
  /* A buyer's review shows on the product card too, not only in the review list. */
  if(d.reviews.some(r=>!r.hidden)){
    const by=new Map<string,number[]>();
    for(const r of d.reviews){if(r.hidden)continue;by.set(r.productSlug,[...(by.get(r.productSlug)||[]),r.rating])}
    all=all.map(p=>{const rs=by.get(p.slug);if(!rs)return p;
      return {...p,rating:Math.round(rs.reduce((s,x)=>s+x,0)/rs.length*10)/10,reviewCount:rs.length}});
  }
  return {all,map:Object.fromEntries(all.map(p=>[p.slug,p]))};
}
/* Artisan stories: only what an approved seller wrote about themselves.
   Nothing is written on their behalf, so the home page hides the section when there are none. */
export function artisanStories(){
  const d=db();
  return d.sellers.filter(s=>s.status==='approved'&&!s.blocked&&!s.storyHidden&&(s.story||'').trim())
    .map(s=>({id:s.id,name:M.publicSellerName(s),craft:s.craftType,
      place:[s.district,s.state].filter(Boolean).join(', '),story:(s.story||'').trim()}));
}

const findP=(slug:string)=>shopCatalogue().map[slug];
export const variantsOf=(p:ShopProduct):Variant[]=>p.variants?.length?p.variants:[{id:'',stock:p.quantity??99}];
export const variantLabel=(v:Variant)=>[v.colour,v.size].filter(Boolean).join(', ')||'Standard';

/* ---------- money ---------- */
export function quoteDelivery(lines:CartLineView[],toState:string):DeliveryQuote{
  const groups=new Map<string,{name:string,g:number}>();
  for(const l of lines){
    const id=l.product.sellerId||'VR-CATALOGUE';
    const g=groups.get(id)||{name:l.product.sellerName||'VanRozgar',g:0};
    g.g+=(l.product.weightGrams||500)*l.item.qty;groups.set(id,g);
  }
  const perSeller=[...groups].map(([sellerId,v])=>({sellerId,sellerName:v.name,weightGrams:v.g,
    charge:deliveryFor(v.g,!!toState&&/maharashtra/i.test(toState))}));
  return {perSeller,total:perSeller.reduce((s,x)=>s+x.charge,0)};
}

/* ---------- passwords ---------- */
/* A one-way digest of the email and the password together, so the same password on two
   accounts does not look the same. The password itself is never stored or logged.
   This is only how the mock remembers an account in this browser: the real backend must
   hash with bcrypt or argon2 and check it on the server, never in the page. */
async function digest(email:string,password:string){
  const bytes=new TextEncoder().encode(`vanrozgar:${email.trim().toLowerCase()}:${password}`);
  const out=await crypto.subtle.digest('SHA-256',bytes);
  return [...new Uint8Array(out)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
const emailOk=(e:string)=>/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(e.trim());
const accountFor=(d:M.DB,email:string)=>
  d.buyerAccounts.find(a=>a.email===email.trim().toLowerCase());
/* What the rest of the site sees once somebody is signed in. */
const profileOf=(a:BuyerAccount):BuyerProfile=>
  ({id:a.id,phone:'',name:a.name,email:a.email,notifyEmail:true,notifySite:true});

export const buyerApi={
  /* ---------- sign up and log in ---------- */
  /* Sign up with an email and a password made here. Nothing else is asked for. */
  async signUp(input:{name:string,email:string,password:string}){
    const name=input.name.trim(),email=input.email.trim().toLowerCase(),password=input.password;
    if(name.length<2)fail('bad_name','Please write your name.','name');
    if(!emailOk(email))fail('bad_email','Write an email address like name@example.com.','email');
    if(password.length<8)fail('weak_password','Use at least 8 characters, so your account stays safe.','password');
    if(USE_REAL_API)return http<BuyerProfile>('POST','/buyer/signup',{name,email,password});
    await wait(420);const d=db();
    if(accountFor(d,email))
      fail('email_taken','This email is already signed up. Please log in instead.','email');
    const account:BuyerAccount={id:M.nextId(d,'BUY'),email,pass:await digest(email,password),
      name,createdAt:nowIso()};
    d.buyerAccounts.push(account);
    d.buyer=profileOf(account);put(d);
    return d.buyer;
  },
  /* Log in with the email and password made on this site. */
  async logIn(emailIn:string,password:string){
    const email=emailIn.trim().toLowerCase();
    if(!emailOk(email))fail('bad_email','Write the email address you signed up with.','email');
    if(!password)fail('no_password','Please write your password.','password');
    if(USE_REAL_API)return http<BuyerProfile>('POST','/buyer/login',{email,password});
    await wait(420);const d=db();
    const account=accountFor(d,email);
    /* No account with that email: say so plainly and send them to sign up. */
    if(!account)fail('not_signed_up',
      'You have not signed up yet. Please sign up first, then log in.','email');
    if(account.pass!==await digest(email,password))
      fail('wrong_password','That password is not right. Please try again.','password');
    d.buyer=profileOf(account);put(d);
    return d.buyer;
  },
  /* Does this email already have an account? Used to show the right message on the forms. */
  async emailTaken(emailIn:string){
    const email=emailIn.trim().toLowerCase();
    if(USE_REAL_API)return http<{taken:boolean}>('GET',`/buyer/email-taken?email=${encodeURIComponent(email)}`);
    await wait(180);return {taken:!!accountFor(db(),email)};
  },
  /* The server has already checked the password (auth/auth.ts). This only opens the buyer's own pages.
     The id comes from the phone number, so orders and messages are still theirs at the next login. */
  async signIn(u:{phone:string,name?:string,email?:string}){
    if(USE_REAL_API)return;
    const d=db();
    d.buyer={notifyEmail:true,notifySite:true,...(d.buyer?.phone===u.phone?d.buyer:{}),id:'BUY-'+u.phone,phone:u.phone,name:u.name,email:u.email};put(d);
  },
  async me(){if(USE_REAL_API)return http<BuyerProfile|null>('GET','/buyer/me');await wait(120);return ensureBuyer(db())},
  async logout(){const d=db();d.buyer=null;put(d);},
  async updateProfile(patch:Partial<BuyerProfile>){
    if(USE_REAL_API)return http<BuyerProfile>('PATCH','/buyer/me',patch);
    await wait();const d=db();if(!ensureBuyer(d))fail('not_logged_in','Please log in first.');
    d.buyer={...d.buyer,...patch};put(d);return d.buyer;
  },

  /* ---------- shop ---------- */
  async products(){if(USE_REAL_API)return http<ShopProduct[]>('GET','/products');await wait(170);return shopCatalogue().all},
  async product(slug:string){
    if(USE_REAL_API)return http<ShopProduct>('GET','/products/'+slug);
    await wait(150);return findP(slug)||fail('not_found','That product is not there any more.');
  },
  async search(q:string){if(USE_REAL_API)return http<ShopProduct[]>('GET','/products/search?q='+encodeURIComponent(q));
    await wait(170);return searchProducts(shopCatalogue().all,q)},

  /* Photo search. Mock: it reads the picture's size only and picks a plausible type.
     The real one sends the image and gets the same four groups back. */
  async photoSearch(dataUrl:string,hint?:string):Promise<PhotoSearchResponse>{
    if(USE_REAL_API){const fd=new FormData();fd.append('photo',dataUrl);if(hint)fd.append('hint',hint);
      return http('POST','/products/photo-search',fd)}
    await wait(1100);
    if(!dataUrl)fail('no_photo','We could not read that picture. Please take it again.');
    const {all}=shopCatalogue();
    /* Mock guess: the hint if the buyer gave one, else a category picked from the picture's length. */
    const cats=[...new Set(all.map(p=>p.category))];
    const guessCategory=hint&&cats.find(c=>c.toLowerCase().includes(hint.toLowerCase()))||cats[dataUrl.length%cats.length];
    const ofType=all.filter(p=>p.category===guessCategory);
    if(!ofType.length)return {guess:hint||'this product',guessCategory,found:false,
      nearestCategory:cats[0],groups:[]};
    const same=ofType.slice(0,1),others=ofType.slice(1,4),similar=ofType.slice(4,8);
    const groups:PhotoSearchResponse['groups']=[];
    if(same.length)groups.push({key:'same',title:'We found this product',products:same});
    if(others.length)groups.push({key:'other_colours',title:'The same product in other colours',
      note:`Not available in that colour, but we have ${others.length} more like it.`,products:others});
    if(similar.length)groups.push({key:'similar',title:'Similar products',products:similar});
    groups.push({key:'all_of_type',title:`All ${guessCategory}`,products:ofType});
    return {guess:same[0]?.name||guessCategory,guessCategory,found:true,groups};
  },

  /* ---------- wishlist and cart (login needed) ---------- */
  async wishlist(){await wait(120);return db().wish},
  async toggleWish(slug:string){
    if(USE_REAL_API)return http<string[]>('POST','/buyer/wishlist',{slug});
    const d=db();if(!ensureBuyer(d))fail('not_logged_in','Please log in to use your wishlist.');
    d.wish=d.wish.includes(slug)?d.wish.filter(x=>x!==slug):[...d.wish,slug];put(d);return d.wish;
  },
  async cart(){await wait(120);const d=db();return ensureBuyer(d)?d.cart:[]},
  async addToCart(slug:string,variantId:string,qty=1){
    if(USE_REAL_API)return http<CartItem[]>('POST','/buyer/cart',{slug,variantId,qty});
    const d=db();if(!ensureBuyer(d))fail('not_logged_in','Please log in to add things to your cart.');
    const i=d.cart.findIndex(x=>x.slug===slug&&x.variantId===variantId);
    if(i>=0)d.cart[i]={...d.cart[i],qty:d.cart[i].qty+qty};else d.cart.push({slug,variantId,qty});
    put(d);return d.cart;
  },
  async setCartQty(slug:string,variantId:string,qty:number){
    const d=db();
    d.cart=qty<=0?d.cart.filter(x=>!(x.slug===slug&&x.variantId===variantId))
      :d.cart.map(x=>x.slug===slug&&x.variantId===variantId?{...x,qty}:x);
    put(d);return d.cart;
  },
  cartLines(items:CartItem[]):CartLineView[]{
    const {map}=shopCatalogue();
    return items.map(item=>{
      const product=map[item.slug];if(!product)return null;
      const v=variantsOf(product).find(x=>x.id===item.variantId)||variantsOf(product)[0];
      return {item,product,variantLabel:variantLabel(v),stock:v.stock??null,
        unitPrice:product.price,lineTotal:product.price*item.qty};
    }).filter(Boolean) as CartLineView[];
  },
  totals(lines:CartLineView[],delivery:number):CartTotals{
    const products=lines.reduce((s,l)=>s+l.lineTotal,0);
    return {products,delivery,total:products+delivery};
  },

  /* ---------- addresses ---------- */
  async addresses(){await wait(120);return db().addresses},
  async saveAddress(a:Omit<Address,'id'>&{id?:string}){
    if(USE_REAL_API)return http<Address[]>('POST','/buyer/addresses',a);
    const d=db();
    if(a.id)d.addresses=d.addresses.map(x=>x.id===a.id?{...x,...a} as Address:x);
    else d.addresses.push({...a,id:M.nextId(d,'ADR')} as Address);
    if(a.isDefault)d.addresses=d.addresses.map(x=>({...x,isDefault:x.id===(a.id||d.addresses[d.addresses.length-1].id)}));
    put(d);return d.addresses;
  },
  async deleteAddress(id:string){const d=db();d.addresses=d.addresses.filter(x=>x.id!==id);put(d);return d.addresses},

  /* ---------- checkout ---------- */
  async quote(items:CartItem[],toState:string){await wait(200);return quoteDelivery(this.cartLines(items),toState)},
  /* One payment, then one order for each seller (Section 9.2 Q1). */
  async pay(method:PaymentMethod,address:Address,force?:'ok'|'fail'):Promise<PaymentResult>{
    if(USE_REAL_API)return http('POST','/buyer/checkout',{method,addressId:address.id});
    await wait(1200);
    const d=db();
    if(!ensureBuyer(d))fail('not_logged_in','Please log in to pay.');
    if(!d.cart.length)fail('empty_cart','Your cart is empty.');
    if(force==='fail')return {ok:false,orderIds:[],message:'The payment did not go through. No money was taken. Please try again.'};
    const lines=this.cartLines(d.cart);
    const quote=quoteDelivery(lines,address.state);
    const byseller=new Map<string,CartLineView[]>();
    for(const l of lines){const id=l.product.sellerId||'VR-CATALOGUE';byseller.set(id,[...(byseller.get(id)||[]),l])}
    const ids:string[]=[];
    for(const [sellerId,ls] of byseller){
      const del=quote.perSeller.find(x=>x.sellerId===sellerId)?.charge||0;
      const items=ls.map(l=>{
        const seller=d.products.find(p=>p.id===l.product.id);
        const sellerAmount=seller?seller.sellerAmount*l.item.qty:Math.round(l.lineTotal/1.1);
        return {productId:l.product.id,productName:l.product.name,photoUrl:l.product.images[0],
          variant:l.variantLabel,qty:l.item.qty,sellerAmount,
          commission:l.lineTotal-sellerAmount,buyerPrice:l.lineTotal};
      });
      /* A listed product is a promise: the order is confirmed at once and the seller packs it. */
      const o:Order={id:M.nextId(d,'ORD'),sellerId,status:'accepted',acceptedAt:nowIso(),packBy:M.packDeadline(),items,
        placedAt:nowIso(),answerDueAt:plusIso(24*H),pickupNotBefore:plusIso(CANCEL_HOURS*H),
        packing:{},buyerArea:`${address.city}, ${address.state}`,
        totals:{sellerAmount:items.reduce((s,i)=>s+i.sellerAmount,0),
          commission:items.reduce((s,i)=>s+i.commission,0),
          buyerPrice:items.reduce((s,i)=>s+i.buyerPrice,0)+del,delivery:del},isTest:true};
      d.orders.unshift(o);ids.push(o.id);
    }
    d.cart=[];put(d);
    return {ok:true,paymentId:'pay_test_'+Math.random().toString(36).slice(2,10),orderIds:ids};
  },

  /* ---------- orders ---------- */
  async orders(){if(USE_REAL_API)return http<Order[]>('GET','/buyer/orders');await wait(200);return db().orders},
  async order(id:string){await wait(150);return db().orders.find(o=>o.id===id)||fail('not_found','That order is not there any more.')},
  cancelLeftMs(o:Order){return new Date(o.placedAt).getTime()+CANCEL_HOURS*H-nowMs()},
  canCancel(o:Order){return this.cancelLeftMs(o)>0&&!['delivered','completed','cancelled','refunded'].includes(o.status)},
  async cancelOrder(id:string){
    if(USE_REAL_API)return http<Order>('POST',`/buyer/orders/${id}/cancel`);
    await wait(400);const d=db();const i=d.orders.findIndex(o=>o.id===id);
    if(i<0)fail('not_found','That order is not there any more.');
    if(!this.canCancel(d.orders[i]))fail('cancel_closed',`The ${CANCEL_HOURS}-hour cancel time is over, so this order is on its way to you.`);
    d.orders[i]={...d.orders[i],status:'cancelled'};put(d);return d.orders[i];
  },
  /* The delivery address can change until the courier picks the order up. */
  canChangeAddress(o:Order){return ['placed','accepted','packed'].includes(o.status)},
  async changeOrderAddress(id:string,address:Address){
    if(USE_REAL_API)return http<Order>('POST',`/buyer/orders/${id}/address`,{addressId:address.id});
    await wait(300);const d=db();const i=d.orders.findIndex(o=>o.id===id);
    if(i<0)fail('not_found','That order is not there any more.');
    if(!this.canChangeAddress(d.orders[i]))fail('address_closed','This order has been picked up, so the address can no longer change.');
    d.orders[i]={...d.orders[i],buyerArea:`${address.city}, ${address.state}`};put(d);return d.orders[i];
  },
  track(o:Order):TrackStep[]{
    const order=['placed','accepted','packed','picked_up','on_the_way','delivered','completed'];
    const label:Record<string,string>={placed:'Order placed',accepted:'Confirmed',packed:'Packed',
      picked_up:'Picked up',on_the_way:'On the way',delivered:'Delivered',completed:'Completed'};
    const at=order.indexOf(o.status);
    return order.map((s,i)=>({status:s as Order['status'],label:label[s],done:at>=0&&i<=at,
      at:s==='placed'?o.placedAt:s==='accepted'?o.acceptedAt:s==='packed'?o.readyAt:s==='delivered'?o.deliveredAt:undefined}));
  },

  /* ---------- returns ---------- */
  returnWindow(o:Order){
    if(!o.deliveredAt)return {open:false,why:'You can ask for a return once the order has reached you.'};
    const since=nowMs()-new Date(o.deliveredAt).getTime();
    if(since>RETURN_DAYS*DAY)return {open:false,why:`The ${RETURN_DAYS}-day return time is over.`};
    return {open:true,damageOpen:since<=DAMAGE_HOURS*H,why:''};
  },
  isFood(o:Order){const {map}=shopCatalogue();
    return o.items.some(i=>{const p=Object.values(map).find(x=>x.id===i.productId);return p?.category===FOOD_CATEGORY})},
  async requestReturn(input:ReturnInput){
    if(USE_REAL_API)return http<ReturnRequest>('POST','/buyer/returns',input);
    await wait(500);const d=db();const o=d.orders.find(x=>x.id===input.orderId);
    if(!o)fail('not_found','That order is not there any more.');
    const w=this.returnWindow(o);
    if(!w.open)fail('return_closed',w.why);
    if((input.reason==='damaged_packing'||input.reason==='damaged_courier')&&!w.damageOpen)
      fail('damage_late',`Damage has to be told to us within ${DAMAGE_HOURS} hours of delivery.`);
    if(!input.photos.length)fail('photo_required','Please add at least one photo, so the team can see the problem.');
    const r:ReturnRequest={id:M.nextId(d,'RET'),orderId:o.id,sellerId:o.sellerId,status:'open',
      reason:input.reason,note:input.note,buyerPhotos:input.photos,askedAt:nowIso()};
    d.returns.unshift(r);
    d.orders=d.orders.map(x=>x.id===o.id?{...x,status:'return_asked'}:x);
    put(d);return r;
  },
  async myReturns(){await wait(150);return db().returns},

  /* ---------- reviews ---------- */
  async reviews(slug:string){await wait(140);return db().reviews.filter(r=>r.productSlug===slug&&!r.hidden)},
  canReview(o:Order){return o.status==='delivered'||o.status==='completed'},
  async addReview(r:Omit<Review,'id'|'createdAt'|'buyerId'|'buyerName'>){
    if(USE_REAL_API)return http<Review>('POST','/buyer/reviews',r);
    await wait(450);const d=db();
    if(!ensureBuyer(d))fail('not_logged_in','Please log in first.');
    const o=d.orders.find(x=>x.id===r.orderId);
    if(!o||!this.canReview(o))fail('not_delivered','You can write a review once the product has reached you.');
    if(!r.photos.length)fail('photo_required','A photo is needed with every review at the moment.');
    const rev:Review={...r,id:M.nextId(d,'REV'),buyerId:d.buyer.id,
      buyerName:d.buyer.name||'A VanRozgar buyer',createdAt:nowIso()};
    d.reviews.unshift(rev);put(d);return rev;
  },

  /* ---------- notifications ---------- */
  /* What the team has told this buyer: order steps, returns, ticket replies. */
  async notifications(){
    if(USE_REAL_API)return http<any[]>('GET','/buyer/notifications');
    await wait(150);const d=db();
    if(!ensureBuyer(d))return [];
    return d.notices.filter(n=>n.to==='buyer'&&(!n.toId||n.toId===d.buyer!.id));
  },
  async markNotificationsRead(){
    if(USE_REAL_API)return http<{ok:true}>('POST','/buyer/notifications/read');
    const d=db();if(!ensureBuyer(d))return {ok:true as const};
    d.notices=d.notices.map(n=>n.to==='buyer'&&(!n.toId||n.toId===d.buyer!.id)?{...n,read:true}:n);
    put(d);return {ok:true as const};
  },

  /* ---------- report a product ---------- */
  /* The report goes to the team. Nothing is taken off the shop automatically. */
  async reportProduct(input:{slug:string,reason:string,note?:string}){
    if(USE_REAL_API)return http<ProductReport>('POST','/buyer/product-reports',input);
    await wait(380);const d=db();
    if(!ensureBuyer(d))fail('not_logged_in','Please log in so we can come back to you.');
    const rep:ProductReport={id:M.nextId(d,'REP'),productSlug:input.slug,byBuyerId:d.buyer.id,
      reason:input.reason,note:input.note,createdAt:nowIso(),status:'open'};
    d.productReports.unshift(rep);
    d.notices.unshift({id:M.nextId(d,'NTC'),at:nowIso(),to:'admin',event:'product_reported',
      text:`A buyer reported ${input.slug}: ${input.reason}`,link:'#/admin/reviews'});
    put(d);return rep;
  },

  /* ---------- support ---------- */
  async tickets(){await wait(160);const d=db();const me=ensureBuyer(d);return me?d.buyerTickets.filter(t=>t.sellerId===me.id):[]},
  async replyTicket(id:string,text:string){
    if(USE_REAL_API)return http<Ticket>('POST',`/buyer/tickets/${id}/replies`,{text});
    await wait(320);const d=db();
    if(!ensureBuyer(d))fail('not_logged_in','Please log in first.');
    if(!text.trim())fail('empty','Write your message first.','text');
    const i=d.buyerTickets.findIndex(t=>t.id===id);
    if(i<0)fail('not_found','We could not find this message.');
    d.buyerTickets[i]={...d.buyerTickets[i],replies:[...d.buyerTickets[i].replies,{at:nowIso(),from:'buyer',text:text.trim()}]};
    d.notices.unshift({id:M.nextId(d,'NTC'),at:nowIso(),to:'admin',event:'ticket_reply',
      text:`A buyer replied on ${d.buyerTickets[i].number}`,link:'#/admin/tickets'});
    put(d);return d.buyerTickets[i];
  },
  async createTicket(t:{topic:Ticket['topic'],subject:string,message:string,photos?:string[],orderId?:string}){
    if(USE_REAL_API)return http<Ticket>('POST','/buyer/tickets',t);
    await wait(420);const d=db();
    if(!ensureBuyer(d))fail('not_logged_in','Please log in so we can answer you.');
    const tk:Ticket={id:M.nextId(d,'TKT'),number:'VR-'+String(2000+d.buyerTickets.length+1),
      sellerId:d.buyer.id,topic:t.topic,subject:t.subject+(t.orderId?` (${t.orderId})`:''),
      message:t.message,photos:t.photos||[],status:'open',createdAt:nowIso(),
      acknowledgeBy:plusIso(24*H),solveBy:plusIso(30*DAY),from:'buyer',orderId:t.orderId,replies:[],notes:[]};
    d.buyerTickets.unshift(tk);put(d);return tk;
  },
};
export type {CatProduct};

/* Seller onboarding storage.
 *
 * WHERE THIS DATA GOES
 * The website does not talk to a server yet: every form in auth/ ends at the `submitForm` stub and
 * VITE_API_URL is empty by default. So a seller's details and products are kept in this browser, under
 * localStorage, behind the small service below. A real backend already exists in /server
 * (POST /listings, GET /listings/mine, PATCH /admin/listings/:id/status, see server/src/routes), so when
 * the site gets a login token, replace the body of `saveProduct` and `loadAll` with those calls:
 * the shapes here follow server/src/validators/listing.schema.js. Nothing else needs to change.
 */
import {PRODUCTS,Product} from '../products';

export type ProductStatus='pending'|'live'|'rejected';
export const STATUS_LABEL:Record<ProductStatus,string>={pending:'Pending review',live:'Live',rejected:'Rejected'};

export type SellerProfile={
  fullName:string,phone:string,brand:string,community:string,
  village:string,state:string,pincode:string,pickup:string,
  upi:string,bankAcc:string,ifsc:string,
  idProofName:string,gst:string,fssai:string,
  createdAt:string,
};
export type SellerProduct={
  /* filled in automatically, never asked for */
  id:string,sellerId:string,createdAt:string,status:ProductStatus,
  slug:string,
  category:string,name:string,images:string[],
  about:string,voiceNoteName:string,
  material:string,colour:string,
  sizeL:number,sizeW:number,sizeH:number,weightG:number,
  price:number,      /* seller's price: what the seller receives */
  mrp:number,        /* what the buyer pays */
  stock:number,unit:string,
  madeToOrder:boolean,daysToMake:number|null,
  fragile:boolean,care:string,
  /* food only */
  ingredients:string,shelfLife:string,packingDate:string,
};
export type SellerState={profile:SellerProfile|null,products:SellerProduct[]};

export const UNITS=['Piece','Set','Gram','Kg','Pack'];
export const FOOD_CATEGORY='Food & Forest Produce';

const PKEY='vr-seller-profile',LKEY='vr-seller-products';
export const EMPTY:SellerState={profile:null,products:[]};

export function loadAll():SellerState{
  try{
    const p=localStorage.getItem(PKEY),l=localStorage.getItem(LKEY);
    return {profile:p?JSON.parse(p):null,products:l?JSON.parse(l):[]};
  }catch{return EMPTY}
}
/* Throws when the browser's storage is full, so the form can say so instead of losing the entry. */
export function persist(s:SellerState){
  if(s.profile)localStorage.setItem(PKEY,JSON.stringify(s.profile));
  localStorage.setItem(LKEY,JSON.stringify(s.products));
}

/* The next product ID after every VAN-PD-xx already in the catalogue and in this seller's own list. */
export function nextProductId(own:SellerProduct[]):string{
  const num=(s:string)=>{const m=/^VAN-PD-(\d+)$/.exec(s);return m?+m[1]:0};
  const top=Math.max(0,...PRODUCTS.map(p=>num(p.id)),...own.map(p=>num(p.id)));
  return 'VAN-PD-'+(top+1);
}

const slugify=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export function uniqueSlug(name:string,own:SellerProduct[]):string{
  const base=slugify(name)||'product';
  const taken=new Set([...PRODUCTS.map(p=>p.slug),...own.map(p=>p.slug)]);
  if(!taken.has(base))return base;
  let i=2;while(taken.has(`${base}-${i}`))i++;
  return `${base}-${i}`;
}

/* A seller's product as the shop sees it. The buyer-facing price is the MRP. */
export function toCatalogue(p:SellerProduct,profile:SellerProfile|null):Product{
  return {
    id:p.id,slug:p.slug,name:p.name,category:p.category,
    price:p.mrp,
    quantity:p.stock,unit:p.unit,
    community:profile?.community||null,
    location:[profile?.village,profile?.state].filter(Boolean).join(', '),
    about:p.about,
    images:p.images,
  };
}
/* Only approved products reach the shop. Pending and rejected ones stay out. */
export const liveProducts=(s:SellerState):Product[]=>s.products.filter(p=>p.status==='live').map(p=>toCatalogue(p,s.profile));

/* Shrink a photo before it is stored: long edge to 1000px, JPEG. Keeps a 4 MB camera photo near 100 KB. */
export function compressImage(file:File,max=1000,quality=0.7):Promise<string>{
  return new Promise((resolve,reject)=>{
    const url=URL.createObjectURL(file),img=new Image();
    img.onload=()=>{
      URL.revokeObjectURL(url);
      const scale=Math.min(1,max/Math.max(img.width,img.height));
      const c=document.createElement('canvas');
      c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);
      const ctx=c.getContext('2d');
      if(!ctx)return reject(new Error('Could not read that photo.'));
      ctx.drawImage(img,0,0,c.width,c.height);
      resolve(c.toDataURL('image/jpeg',quality));
    };
    img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('That file is not a photo we can read.'))};
    img.src=url;
  });
}

export const upiOk=(s:string)=>/^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z][a-zA-Z0-9.\-]{1,}$/.test(s.trim());
export const ifscOk=(s:string)=>/^[A-Z]{4}0[A-Z0-9]{6}$/.test(s.trim().toUpperCase());
export const accOk=(s:string)=>/^[0-9]{9,18}$/.test(s.trim());

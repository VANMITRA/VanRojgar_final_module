/* Buyer-side shapes. Product, Variant, Order, ReturnRequest, Ticket and Community
   are NOT redefined here: they come from seller/types.ts, so both sides share one set. */
import type {Product as CatalogueProduct} from '../products';
import type {Variant,OrderStatus,ReturnReason,Ticket} from '../seller/types';

/* What the shop shows: a catalogue product, plus the extra details a seller product carries. */
export type ShopProduct=CatalogueProduct&{
  sellerId?:string,
  sellerName?:string,
  /* The original camera photo. Shown next to the cleaned ones. */
  livePhoto?:string,
  variants?:Variant[],
  weightGrams?:number,
  material?:string,
  state?:string,
  rating?:number,
  reviewCount?:number,
  /* True only when the admin has approved this product's seller. */
  sellerVerified?:boolean,
};

export type Address={
  id:string,
  name:string,
  phone:string,
  line:string,
  city:string,
  state:string,
  pincode:string,
  isDefault?:boolean,
};

/* A buyer account made on this site: email and password, nothing from anywhere else.
   `pass` is a one-way digest of the email and password together. The password itself is
   never kept, never sent anywhere else, and never written to the browser. The real backend
   must store a bcrypt or argon2 hash instead and check it on the server. */
export type BuyerAccount={
  id:string,
  email:string,
  pass:string,
  name:string,
  createdAt:string,
};

export type BuyerProfile={
  id:string,
  phone:string,
  name?:string,
  email?:string,
  notifyEmail:boolean,
  notifySite:boolean,
};

export type CartItem={
  /* product slug */
  slug:string,
  /* variant id, or '' when the product has no sizes or colours */
  variantId:string,
  qty:number,
};

/* A line the buyer sees in the cart, with the product filled in. */
export type CartLineView={
  item:CartItem,
  product:ShopProduct,
  variantLabel:string,
  stock:number|null,
  unitPrice:number,
  lineTotal:number,
};

export type DeliveryQuote={
  /* One charge per seller group, and the total. */
  perSeller:{sellerId:string,sellerName:string,charge:number,weightGrams:number}[],
  total:number,
};

export type CartTotals={
  products:number,
  delivery:number,
  total:number,
};

export type PaymentMethod='upi'|'card'|'netbanking';
export type PaymentResult={
  ok:boolean,
  paymentId?:string,
  /* Order ids created, one for each seller in the cart. */
  orderIds:string[],
  message?:string,
};

export type TrackStep={status:OrderStatus,label:string,at?:string,done:boolean};

export type Review={
  id:string,
  productSlug:string,
  orderId:string,
  buyerId:string,
  buyerName:string,
  rating:number,
  text:string,
  /* A photo is compulsory in this early stage. */
  photos:string[],
  createdAt:string,
  /* Set when a buyer or a seller reports the review. The admin decides. */
  reported?:boolean,
  reportReason?:string,
  reportedAt?:string,
  /* A hidden review is kept but no longer shown on the product. */
  hidden?:boolean,
  hiddenReason?:string,
};

/* A complaint about a product itself, not about one review. */
export type ProductReport={
  id:string,
  productSlug:string,
  byBuyerId?:string,
  reason:string,
  note?:string,
  createdAt:string,
  status:'open'|'cleared'|'removed',
  decidedAt?:string,
  decidedBy?:string,
};

export type ReturnInput={
  orderId:string,
  reason:ReturnReason,
  note:string,
  photos:string[],
};

/* Photo search: four groups, in the order Section 4.5 asks for. */
export type PhotoSearchGroup={
  key:'same'|'other_colours'|'similar'|'all_of_type',
  title:string,
  note?:string,
  products:ShopProduct[],
};
export type PhotoSearchResponse={
  /* What the picture was taken to be. */
  guess:string,
  guessCategory:string,
  found:boolean,
  /* Shown when we do not sell this type at all. */
  nearestCategory?:string,
  groups:PhotoSearchGroup[],
};

export type BuyerTicket=Ticket;

/* Shapes the admin side adds. Everything about a seller, product, order, return or ticket
   comes from seller/types.ts: there is no second version of any of them. */
import type {Money,ReturnReason,Seller} from '../seller/types';

/* ---------- team logins (Section 3.1) ---------- */
/* One role for now. Each team member has their own login, so the activity log can name them. */
export type AdminRole='admin';
export type AdminUser={
  id:string,
  loginId:string,
  name:string,
  role:AdminRole,
  phone:string,
  active:boolean,
  createdAt:string,
  lastLoginAt?:string,
};
export type AdminSession={admin:AdminUser};

/* ---------- activity log (Section 3.10) ---------- */
export type ActivityKind=
  |'seller_approved'|'seller_rejected'|'seller_warned'|'seller_blocked'|'seller_unblocked'|'seller_phone_changed'
  |'product_approved'|'product_rejected'
  |'order_status'|'order_cancelled'
  |'return_accepted'|'return_rejected'|'refund_sent'
  |'payout_released'|'payout_stopped'
  |'ticket_replied'|'ticket_status'
  |'community_published'|'community_merged'
  |'review_hidden'|'product_reported_cleared'|'story_hidden'|'story_shown'
  |'settings_changed'|'admin_added'|'admin_disabled'
  |'private_viewed';
export type Activity={
  id:string,
  at:string,
  adminId:string,
  adminName:string,
  kind:ActivityKind,
  /* What it was done to, so the log can link back. */
  subject:string,
  subjectId:string,
  note?:string,
};

/* Who opened a seller's phone, address, bank or PAN, and when (Section 3.10). */
export type PrivateField='phone'|'address'|'bank'|'pan';
export type PrivateView={id:string,at:string,adminId:string,adminName:string,sellerId:string,field:PrivateField};

/* ---------- complaints (Section 3.11) ---------- */
export type Warning={id:string,sellerId:string,at:string,adminId:string,adminName:string,reason:string};
/* Counted from real records only: returns upheld against the seller, tickets about their orders,
   orders they refused or packed late, and reported reviews. Nothing here is estimated. */
export type ComplaintCount={
  sellerId:string,
  returnsUpheld:number,
  tickets:number,
  refused:number,
  latePacking:number,
  reportedReviews:number,
  warnings:number,
  total:number,
};

/* ---------- payouts (Section 3.8) ---------- */
export type PayoutState='on_hold'|'ready'|'released'|'stopped';
export type PayoutRecord={
  orderId:string,
  state:'released'|'stopped',
  at:string,
  adminId:string,
  adminName:string,
  note?:string,
};
/* Worked out for the admin list: nothing here is stored except the released/stopped record. */
export type PayoutLine={
  orderId:string,
  sellerId:string,
  sellerName:string,
  productName:string,
  deliveredAt?:string,
  releaseAt?:string,
  state:PayoutState,
  /* Why it cannot be released yet, in plain words. */
  blockedBy?:string,
  sellerAmount:Money,commission:Money,buyerPrice:Money,delivery:Money,
  isTest:boolean,
  releasedAt?:string,
  releasedBy?:string,
};

/* ---------- returns (Section 3.7) ---------- */
export type ReturnRule={
  reason:ReturnReason,
  label:string,
  reportWithinHours:number,
  result:string,
  costBorneBy:'seller'|'courier'|'vanrozgar',
  refundOnly?:boolean,
};
export type CourierClaim={
  id:string,orderId:string,returnId:string,sellerId:string,
  amount:Money,at:string,adminId:string,adminName:string,status:'open'|'settled'|'refused',note?:string,
};

/* ---------- community pages (Section 3.9) ---------- */
export type CommunityPage={
  id:string,
  name:string,
  /* Other spellings folded into this page, for example Gondi into Gond. */
  alsoKnownAs:string[],
  /* The words the sellers themselves gave. The draft may use only these. */
  keywords:string[],
  draft:string,
  photos:string[],
  /* A draft is "Not checked" until a team member ticks the box. */
  factsChecked:boolean,
  checkedBy?:string,
  checkedAt?:string,
  published:boolean,
  publishedAt?:string,
  updatedAt:string,
};

/* ---------- settings (Section 3.2) ---------- */
export type CategorySetting={name:string,active:boolean,note?:string};
export type Settings={
  commissionPercent:number,
  categories:CategorySetting[],
  updatedAt:string,
  updatedBy?:string,
};

/* ---------- notifications (Section 5.2) ---------- */
export type NoticeAudience='seller'|'buyer'|'admin';
export type Notice={
  id:string,at:string,
  to:NoticeAudience,
  /* Which seller or buyer it is for. Empty for the whole team. */
  toId?:string,
  event:string,
  text:string,
  link?:string,
  read?:boolean,
};

/* ---------- dashboard (Section 3.3) ---------- */
export type AlertKind='sellers_waiting'|'products_waiting'|'sellers_silent'|'orders_late'|'returns_open'
  |'tickets_open'|'tickets_overdue'|'sellers_complaints'|'payouts_ready';
export type Alert={
  kind:AlertKind,
  title:string,
  count:number,
  /* Lower is more urgent. */
  urgency:number,
  link:string,
  detail?:string,
};
export type Dashboard={alerts:Alert[],generatedAt:string};

/* ---------- a seller row in the admin list ---------- */
export type SellerRow={
  seller:Seller,
  products:number,
  orders:number,
  complaints:ComplaintCount,
  lastAnsweredAt?:string,
  /* Hours since an order was placed that this seller has still not answered. */
  silentHours?:number,
};

/* ---------- reports (Section 3.2) ---------- */
/* Every number here is counted from the stored records. Nothing is estimated. */
export type Report={
  sellers:{total:number,waiting:number,approved:number,rejected:number,blocked:number},
  products:{total:number,waiting:number,approved:number,rejected:number,soldOut:number},
  orders:{total:number,byStatus:Record<string,number>},
  money:{buyerPaid:Money,commission:Money,sellerShare:Money,released:Money,onHold:Money},
  returns:{total:number,byStatus:Record<string,number>},
  tickets:{total:number,open:number,inProgress:number,solved:number,overdue:number},
  topCategories:{name:string,products:number,orders:number}[],
  generatedAt:string,
};

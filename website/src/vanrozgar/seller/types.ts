/* Every shape the seller side uses. The backend must return exactly these. */

export type SellerKind='individual'|'business';
export type SellerStatus='waiting'|'approved'|'rejected';
export type BankCheckStatus='pending'|'matched'|'mismatch'|'failed';
export type ProductStatus='draft'|'waiting'|'approved'|'rejected'|'sold_out';
export type OrderStatus='placed'|'accepted'|'packed'|'picked_up'|'on_the_way'|'delivered'|'completed'|'cancelled'|'return_asked'|'refunded';
export type ReturnStatus='open'|'approved'|'rejected'|'collected'|'refunded';
export type ReturnReason='wrong_item'|'not_as_described'|'damaged_packing'|'damaged_courier'|'food_spoiled';
export type TicketStatus='open'|'in_progress'|'solved';
export type PayoutStatus='on_hold'|'released'|'paid';

export type Money=number; /* whole rupees */

export type BankCheck={
  accountLast4:string,ifsc:string,
  status:BankCheckStatus,
  /* Name the bank returned. Never the full account number. */
  nameFromBank?:string,
  checkedAt?:string,
  /* Set when the account belongs to a family member; admin must approve. */
  otherPersonAccount?:boolean,
  message?:string,
};

export type Community={
  id:string,name:string,
  livesIn?:string,knownFor?:string,materials?:string,festivals?:string,special?:string,
  /* true when the seller typed a name that was not in the list */
  isOther?:boolean,
};

export type Seller={
  id:string,
  kind:SellerKind,
  status:SellerStatus,
  rejectReason?:string,
  fullName:string,
  businessName?:string,
  phone:string,
  phoneVerified:boolean,
  email?:string,
  state:string,district:string,pincode:string,
  craftType:string,
  pickupAddress:string,
  /* Optional. Never an Aadhaar number or copy. */
  panLast4?:string,
  photoUrl?:string,
  photoConsent?:boolean,
  /* individual */
  artisanCardNumber?:string,
  /* business. A business must give at least one of gstNumber, panLast4 or tanNumber,
     and companyRegNumber is compulsory. The frontend checks this; the backend must too. */
  gstNumber?:string,tanNumber?:string,companyRegNumber?:string,udyamNumber?:string,
  bank:BankCheck,
  upiId?:string,
  hasCommunity:boolean,
  community?:Community,
  story?:string,
  /* Set by the admin when a story cannot be shown. The seller's words are never edited. */
  storyHidden?:boolean,
  storyHiddenReason?:string,
  badge?:'Verified Seller'|'Verified Business',
  createdAt:string,
  approvedAt?:string,
  /* Set by the admin. A blocked seller cannot sell and their products leave the shop. */
  blocked?:boolean,
  blockReason?:string,
  blockedAt?:string,
  /* Admin may change a lost mobile number only after confirming the bank details (Section 3.4). */
  phoneChangedAt?:string,
  phoneChangedBy?:string,
};

export type Variant={
  id:string,
  size?:string,
  colour?:string,
  stock:number,
};

export type LegalDetails={
  /* All categories */
  noWildAnimalParts:boolean,
  material?:string,
  /* Food & Forest Produce */
  fssaiNumber?:string,ingredients?:string,vegOrNonVeg?:'veg'|'non_veg',netWeight?:string,
  packingDate?:string,bestBefore?:string,labelPhotoUrl?:string,
  /* Toys, Dolls & Gifts */
  isChildrensToy?:boolean,bisLicenceNumber?:string,isiMarkPhotoUrl?:string,
  artisanCardNumber?:string,giAuthorisedUserNumber?:string,
  /* Jewellery */
  hallmarkDetails?:string,
  /* Textiles, Bags: leather */
  leatherAnimal?:string,
  /* Kitchen & Dining */
  foodSafe?:boolean,
};

export type ProductPhoto={id:string,url:string,kind:'upload'|'live',cleanedUrl?:string,aiWarning?:string};

export type Product={
  id:string,
  sellerId:string,
  status:ProductStatus,
  rejectReason?:string,
  name:string,
  description:string,
  tags:string[],
  category:string,
  otherCategory?:string,
  photos:ProductPhoto[],
  legal:LegalDetails,
  /* What the seller wants. The buyer price is worked out from this. */
  sellerAmount:Money,
  commission:Money,
  buyerPrice:Money,
  stockType:'ready'|'single',
  variants:Variant[],
  sizeText?:string,
  /* Answers to the category questions, for example {diameter:"25",material:"Bamboo"}. */
  attributes?:Record<string,string>,
  weightGrams:number,
  createdAt:string,
  updatedAt:string,
  /* Set when an approved product's photos, name or price are changed. The admin sees the old
     values beside the new ones and approves again. A stock change never sets this. */
  previous?:{name:string,sellerAmount:Money,buyerPrice:Money,photos:ProductPhoto[],approvedAt?:string},
  approvedAt?:string,
  approvedBy?:string,
};

export type OrderItem={productId:string,productName:string,photoUrl?:string,variant?:string,qty:number,sellerAmount:Money,commission:Money,buyerPrice:Money};

export type PackingPhotos={beforeClosingUrl?:string,closedBoxUrl?:string};

export type Order={
  id:string,
  sellerId:string,
  status:OrderStatus,
  items:OrderItem[],
  placedAt:string,
  /* Seller has 24 hours from placedAt to answer. */
  answerDueAt:string,
  acceptedAt?:string,
  /* 3 packing days counted from acceptedAt (Section 9.2 question 6). */
  packBy?:string,
  /* Pickup may not start before this. 48 hours from placedAt. */
  pickupNotBefore:string,
  packing:PackingPhotos,
  readyAt?:string,
  deliveredAt?:string,
  buyerArea:string,
  /* buyerPrice is everything the buyer paid for this order, delivery included.
     delivery is kept on its own so the admin can see where the money went. */
  totals:{sellerAmount:Money,commission:Money,buyerPrice:Money,delivery?:Money},
  isTest:boolean,
};

export type ReturnRequest={
  id:string,orderId:string,sellerId:string,
  status:ReturnStatus,
  reason:ReturnReason,
  note?:string,
  buyerPhotos:string[],
  askedAt:string,
  decidedAt?:string,
  /* Who pays the return delivery once admin decides. */
  costBorneBy?:'seller'|'courier'|'vanrozgar',
  adminNote?:string,
  decidedBy?:string,
  /* Food is never returned, only refunded when genuine (Section 3.7). */
  refundOnly?:boolean,
  refundAmount?:Money,
  refundedAt?:string,
  /* Set when VanRozgar refunds first and claims from the courier. */
  claimId?:string,
};

export type EarningLine={
  orderId:string,
  productName:string,
  deliveredAt?:string,
  releaseAt?:string,
  buyerPrice:Money,commission:Money,sellerAmount:Money,
  status:PayoutStatus,
  paidAt?:string,
};

export type Earnings={
  waiting:Money,
  paid:Money,
  lines:EarningLine[],
};

export type Ticket={
  id:string,
  number:string,
  sellerId:string,
  topic:'order'|'payment'|'delivery'|'return'|'damaged'|'account'|'selling'|'seller_help'|'other',
  subject:string,
  message:string,
  photos:string[],
  status:TicketStatus,
  createdAt:string,
  /* Must be acknowledged within 24 hours. */
  acknowledgeBy:string,
  acknowledgedAt?:string,
  /* Rules give one month to solve a complaint. */
  solveBy?:string,
  solvedAt?:string,
  /* Who raised it. Buyer tickets keep the buyer's id in sellerId. */
  from?:'seller'|'buyer',
  orderId?:string,
  replies:{at:string,from:'seller'|'buyer'|'team',text:string}[],
  /* Only the team sees these. They are never shown to a seller or a buyer. */
  notes?:{at:string,adminName:string,text:string}[],
  callMeRequested?:boolean,
  callMePhone?:string,
  callMeDoneAt?:string,
};

/* What the API returns when something goes wrong. */
export type ApiError={code:string,message:string,field?:string};
export class SellerApiError extends Error{
  code:string;field?:string;
  constructor(e:ApiError){super(e.message);this.code=e.code;this.field=e.field}
}

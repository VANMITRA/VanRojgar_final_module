/* One place for the numbers and switches the seller side depends on. */

/* VanRozgar's share, added on top of what the seller asks for. Change it here only. */
export const COMMISSION_PERCENT=10;

export const commissionOn=(sellerAmount:number)=>Math.round(sellerAmount*COMMISSION_PERCENT/100);
export const buyerPriceOf=(sellerAmount:number)=>sellerAmount+commissionOn(sellerAmount);
/* 900 -> {want:900, commission:90, buyer:990} */
export const priceBreakdown=(sellerAmount:number)=>({want:sellerAmount,commission:commissionOn(sellerAmount),buyer:buyerPriceOf(sellerAmount)});

/* Timers the backend owns. The pages only show them. */
export const ANSWER_HOURS=24;      /* seller must say Yes or No within this */
export const PACK_DAYS=3;          /* counted from the moment the seller says Yes */
export const BUYER_CANCEL_HOURS=48;/* pickup may not start before this */
export const RETURN_DAYS=7;        /* payout is released after this */
export const TICKET_ACK_HOURS=24;

export const CATEGORIES=[
  'Home Decor & Showpieces','Paintings & Wall Art','Textiles, Clothing & Footwear','Jewellery & Accessories',
  'Kitchen & Dining','Bags, Baskets & Natural Fibre','Toys, Dolls & Gifts','Food & Forest Produce','Other',
] as const;

/* Switch to the real backend with VITE_SELLER_API=https://... in .env */
const ENV:any=(import.meta as any).env||{};
export const API_BASE:string=String(ENV.VITE_SELLER_API||'').replace(/\/+$/,'');
export const USE_REAL_API=API_BASE.length>0;

/* The dev-only panel must never reach production. It reads `import.meta.env.DEV`
   straight from DevPanel.tsx, so Vite can replace it with `false` and drop the panel. */

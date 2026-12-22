/* Buyer accounts: signing up and logging in with an email and a password made on this site.
   Set this to false to take the login and sign-up pages off again; everything then works
   without an account. Seller registration and the admin login are separate from it. */
export const LOGIN_ENABLED=true;
/* Who the shop treats as the buyer while login is off. Not used while it is on. */
export const GUEST={id:'BYR-GUEST',phone:'',name:'Guest',notifyEmail:false,notifySite:true};

/* Buyer-side numbers. The backend must apply the same ones. */
export const CANCEL_HOURS=48;      /* from the exact second the order is placed */
export const RETURN_DAYS=7;        /* from delivery, for wrong / not as described */
export const DAMAGE_HOURS=48;      /* damage must be reported inside this */
export const REVIEW_PHOTO_REQUIRED=true;

/* Delivery is worked out from weight and distance. One place, so it is easy to change.
   The real charge comes from the courier later; the backend must be the one that decides it. */
export const DELIVERY={base:50,perKg:40,otherState:30,freeAbove:0};
export const deliveryFor=(weightGrams:number,sameState:boolean)=>
  DELIVERY.base+Math.ceil(Math.max(weightGrams,1)/1000)*DELIVERY.perKg+(sameState?0:DELIVERY.otherState);

export const FOOD_CATEGORY='Food & Forest Produce';

export const RETURN_REASONS=[
  ['wrong_item','I got the wrong item'],
  ['not_as_described','It is not as described'],
  ['damaged_packing','It arrived damaged'],
  ['damaged_courier','The courier damaged it'],
  ['food_spoiled','The food was spoiled'],
] as const;

/* "I do not like it" is not a reason we accept (Section 4.10). */
export const NOT_A_REASON='We cannot take a product back only because you do not like it. Returns are for damaged, wrong or not-as-described products.';

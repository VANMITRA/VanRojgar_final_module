/* Admin-side numbers, all in one place. Section numbers refer to the build document. */
import type {ReturnRule} from './types';

/* Section 3.3: the alert thresholds. */
export const SILENT_HOURS=12;      /* seller has not answered an order */
export const AUTO_CANCEL_HOURS=24; /* order is cancelled and refunded in full */
export const LATE_PACK_DAYS=3;     /* accepted but not packed */
export const PICKUP_AFTER_HOURS=48;/* no pickup while the buyer can still cancel */
export const TICKET_ACK_HOURS=24;  /* a complaint must be acknowledged */
export const TICKET_SOLVE_DAYS=30; /* and solved within one month */
export const RETURN_DAYS=7;        /* the return period, also the payout hold */
export const MANY_COMPLAINTS=3;    /* at this many, the seller shows on the dashboard */

/* Section 3.7, exactly as the table reads. */
export const RETURN_RULES:ReturnRule[]=[
  {reason:'wrong_item',label:'Wrong item or not as described',reportWithinHours:7*24,
    result:'Return and refund',costBorneBy:'seller'},
  {reason:'not_as_described',label:'Not as described',reportWithinHours:7*24,
    result:'Return and refund',costBorneBy:'seller'},
  {reason:'damaged_packing',label:"Damaged by the seller's poor packing, or already damaged",reportWithinHours:48,
    result:'Return and refund',costBorneBy:'seller'},
  {reason:'damaged_courier',label:'Damaged by the courier',reportWithinHours:48,
    result:'VanRozgar refunds the buyer first, then claims from the courier',costBorneBy:'courier'},
  {reason:'food_spoiled',label:'Food spoiled or damaged',reportWithinHours:48,
    result:'No return. Refund if genuine. The buyer throws it away.',costBorneBy:'vanrozgar',refundOnly:true},
];
export const ruleFor=(r:string)=>RETURN_RULES.find(x=>x.reason===r);

/* Section 3.5: what the admin ticks off before approving a product. */
export const PRODUCT_CHECKS:[string,string][]=[
  ['angles','Do the 4 photos show the same product from different angles?'],
  ['live','Does the live photo match them?'],
  ['ai','Is there an AI warning that a photo looks fake or copied?'],
  ['category','Is the category correct?'],
  ['words','Are the title and description correct?'],
  ['legal','Are the legal details filled in and valid?'],
  ['allowed','Is it an allowed product?'],
];

/* Section 3.5: the table of products that need care or are not allowed. */
export const PRODUCT_RULES:[string,string][]=[
  ['Wild animal items (ivory, skins, some shells)','Not allowed. Trade is banned or tightly controlled.'],
  ['Ordinary leather, bone or horn','Allowed after a check. The seller must state which animal.'],
  ['Herbal medicines','Not allowed for now. They need a manufacturing licence.'],
  ['Weapons','Not allowed. Decorative items need an admin check.'],
  ['Factory-made goods','Not allowed.'],
  ['Food',"Seller's FSSAI number is needed."],
  ["Children's toys",'BIS/ISI, or artisan card, or GI authorised user.'],
];

/* The side menu, in the order of Section 3.2 with the busiest pages first. */
export const MENU:[string,string,string][]=[
  ['','Dashboard','layout-dashboard'],
  ['sellers','Seller approvals','user-check'],
  ['products','Product approvals','box'],
  ['all-sellers','All sellers','users'],
  ['orders','All orders','receipt'],
  ['returns','Returns and refunds','arrow-back-up'],
  ['payouts','Payouts','wallet'],
  ['tickets','Support tickets','help'],
  ['calls','Call me requests','phone'],
  ['communities','Community pages','building-community'],
  ['reviews','Reviews and reports','star'],
  ['stories','Artisan stories','quote'],
  ['notices','Notifications','bell'],
  ['reports','Reports','chart-bar'],
  ['settings','Settings','settings'],
  ['activity','Activity log','history'],
];

/* Test logins. They exist only when Vite is running in development: the production build
   gets an empty list, and the real backend checks the ID, password and OTP itself. */
export const TEST_LOGINS:{loginId:string,password:string,name:string,phone:string}[]=
  import.meta.env.DEV===true
    ? [{loginId:'ayush',password:'test-admin',name:'Ayush',phone:'9000000001'},
       {loginId:'team1',password:'test-admin',name:'Team member 1',phone:'9000000002'},
       {loginId:'team2',password:'test-admin',name:'Team member 2',phone:'9000000003'}]
    : [];

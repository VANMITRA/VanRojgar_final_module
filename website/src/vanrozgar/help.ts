/* The help text used by the FAQ page, the home page questions and customer care.
   One list, so the same answer is never written twice. */
import type {Ticket} from './seller/types';

/* The only contact we have been given. No phone number is shown anywhere until we get one. */
export const CARE_EMAIL='admin@trebtech.in';
/* The rules require a grievance officer on the site. The name is a visible placeholder. */
export const GRIEVANCE={name:'[Grievance officer name to be given]',post:'Grievance Officer',
  email:CARE_EMAIL,phone:'[phone number to be given]'};

export type Topic=Ticket['topic'];
/* What a buyer can write to us about. */
export const TOPICS:[Topic,string][]=[
  ['order','Order'],['payment','Payment'],['delivery','Delivery'],['return','Return and refund'],
  ['damaged','Damaged item'],['account','Account and login'],['selling','Selling on VanRozgar'],
  ['other','Other'],
];
/* What a seller can write to us about. */
export const SELLER_TOPICS:[Topic,string][]=[
  ['order','An order'],['payment','Payment or payout'],['delivery','Pick-up and delivery'],
  ['return','A return'],['selling','Listing and approval'],['account','My account'],['other','Something else'],
];
export const topicName=(t:Topic)=>(TOPICS.find(x=>x[0]===t)||SELLER_TOPICS.find(x=>x[0]===t))?.[1]||'Other';

/* Question, answer, and the topic it belongs to. */
export const HELP:[Topic,string,string][]=[
  ['order','Who sells on VanRozgar?','Artisans, artisan communities and Gram Sabhas. Every seller is checked by our team before anything of theirs is listed.'],
  ['order','How do I place an order?','Open a product, choose the option you want, add it to your cart and pay online. You need to log in first.'],
  ['order','Can I cancel an order?','Yes, for 48 hours after you order, as long as the seller has not packed it. Open My orders and choose cancel. You get the whole amount back.'],
  ['order','How do I follow my order?','Open My orders from your profile. Every step is shown there, from accepted and packed to delivered.'],
  ['payment','How do I pay?','You pay online when you place the order, by card, netbanking or UPI.'],
  ['payment','Is there cash on delivery?','No. Every order is paid online before it is packed.'],
  ['payment','What does the price mean?','The price on the card is what you pay for the piece. Delivery is shown separately before you confirm.'],
  ['payment','When do I get my money back?','For a cancelled order or an accepted return, the money goes back to the account you paid from. Banks usually take 5 to 7 working days.'],
  ['delivery','How long does delivery take?','The seller has 3 days to pack after accepting the order, and the courier then carries it. Your order page shows where it has reached.'],
  ['delivery','Do you deliver everywhere in India?','We deliver wherever our courier partners reach. If your pincode is not covered, checkout will tell you before you pay.'],
  ['return','Can I return something?','Yes, within 7 days of delivery if it is damaged, wrong or not as described. Open the order and ask for a return with a photo.'],
  ['return','What cannot be returned?','Food and forest produce cannot be returned once delivered, unless it arrives damaged or sealed wrongly.'],
  ['damaged','Something arrived broken. What do I do?','Tell us within 48 hours of delivery and send a photo. We check it and refund you.'],
  ['damaged','Do I have to send the item back?','Not always. For a damaged piece we often settle it from the photo alone. We will tell you on the return page.'],
  ['account','Do I need an account to buy?','Yes. You need to log in to use the cart, the wishlist and checkout. Logging in is by phone number and a one-time code.'],
  ['account','I am not getting the code.','Wait a minute and ask for it again. If it still does not come, write to us from this page and we will help.'],
  ['selling','How do I sell on VanRozgar?','Register as a seller, add your products with 4 photos and 1 live camera photo, and our team approves each one before it goes on the shop.'],
  ['selling','What does VanRozgar take?','A fixed commission on each sale. You set your own amount and the buyer price is shown to you while you add the product.'],
  ['other','Are the pieces identical?','No. Everything is made by hand, so colour, size and finish vary a little from piece to piece.'],
  ['other','In which languages can I get help?','Hindi and English. Write to us from customer care and we answer in your language.'],
];

/* A plain search over the questions and answers. */
export const searchHelp=(q:string)=>{
  const s=q.trim().toLowerCase();
  if(!s)return [] as typeof HELP;
  return HELP.filter(([,question,answer])=>(question+' '+answer).toLowerCase().includes(s));
};

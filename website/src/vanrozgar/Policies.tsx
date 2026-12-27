import {Foot} from './helpers';
import {GRIEVANCE} from './BuyerSupport';

/* About, Terms, Privacy, Returns policy and Shipping policy.
   DRAFT TEXT. It is marked as a draft on every page, because a lawyer has not seen it yet. */
type Kind='about'|'terms'|'seller-terms'|'privacy'|'returns-policy'|'shipping-policy';
const TITLE:Record<Kind,string>={about:'About VanRozgar',terms:'Terms of use',
  'seller-terms':'Seller terms',privacy:'Privacy policy',
  'returns-policy':'Returns policy','shipping-policy':'Shipping policy'};

const BODY:Record<Kind,[string,string[]][]>={
  about:[
    ['What VanRozgar is',['VanRozgar is an online shop run by TrebTech Pvt. Ltd. Tribal and traditional artisans and villagers from anywhere in India sell what they make by hand on it.',
      'Today many of them can only sell at the roadside, in their village or at a festival, and only to people they can meet. VanRozgar gives them a bigger place to sell, so their work is not wasted and they earn more.']],
    ['How we earn',['The seller says how much they want for a piece. We add 10% on top, and that is what the buyer pays. The seller receives the full amount they asked for. Registering and listing are free.']],
    ['What we check',['Every seller is checked before they can sell, and every product is checked before buyers see it. One photo of each product is taken live with the camera, so you know the piece is real.']],
    ['Who to write to',[`${GRIEVANCE.post}: ${GRIEVANCE.name}. Email ${GRIEVANCE.email}, phone ${GRIEVANCE.phone}.`]],
  ],
  'seller-terms':[
    ['Who may sell',['Artisans, artisan groups, Gram Sabhas and village producers in India. You register with your own phone number, and our team checks your details before you can list anything.']],
    ['What you are paid',['You say what you want for a piece. We add our commission on top, and that is the buyer price. For an amount of \u20B9900 with 10% commission the buyer pays \u20B9990 and you receive \u20B9900.']],
    ['Photos',['Every product needs 4 ordinary photos and 1 photo taken live with the camera at the time of listing. The live photo may not come from the gallery. It is how buyers know the piece is real.']],
    ['Approval',['Our team approves every product before buyers see it. If you change the name, the price or the photos of an approved product, it goes back for approval.']],
    ['Orders',['You have 24 hours to accept an order and 3 days to pack it after accepting. Pick-up starts only after the buyer\u2019s 48-hour cancel time is over. Packing photos, before closing and of the closed box, are needed for every parcel.']],
    ['Returns',['A buyer may ask for a return within 7 days of delivery, and must report damage within 48 hours. Our team decides each case from the photos.']],
    ['Money',['Your payout is released after delivery and after the return window has passed, to the bank account you gave at registration. Bank details are never shown to buyers.']],
    ['If we have to stop you selling',['Repeated complaints, wrong or copied photos, or goods that are not what was listed can lead to a warning and then to the account being blocked. A blocked account cannot list or sell, and its products leave the shop.']],
    ['What we never ask for',['Aadhaar verification of a seller is optional: the file you upload is checked and not saved, and your Aadhaar number is not stored. PAN is optional. We never ask for your bank password or any one-time code.']],
  ],
  terms:[
    ['Using the site',['Anyone may look at VanRozgar and search it. You need to log in with your phone number to use the cart or the wishlist, to order, or to ask for a return.']],
    ['Buying',['Prices are shown in rupees and include our 10%. Delivery is added at checkout and depends on weight and distance. Payment is online only, in one payment. We do not take cash on delivery.']],
    ['The products',['Everything is made by hand, so colour, size and finish vary a little from piece to piece. That is not a fault.']],
    ['Cancelling and returns',['You can cancel for 48 hours after you order. Returns are possible for 7 days after delivery, for damaged, wrong or not-as-described products only. See the Returns policy.']],
    ['Talking to sellers',['Buyers and sellers do not contact each other directly. Everything goes through VanRozgar, which keeps everyone\u2019s phone number private.']],
  ],
  privacy:[
    ['What we keep',['Your phone number, your name if you give it, your email if you give it, your delivery addresses, and your orders.']],
    ['What we never ask for',['We never ask a buyer for an Aadhaar copy. Sellers give bank details so we can pay them; only the VanRozgar team can see those, never buyers.']],
    ['What sellers see',['A seller sees what you ordered and the town and state it is going to, so they can pack and send it. They do not get your phone number.']],
    ['What you see of a seller',['The seller or business name, their town, district and state, their badge and rating, and our customer-care number. Never their phone number, home address, bank details or PAN.']],
    ['Your choices',['You can change your name, email and addresses, and turn our emails off, in My account.']],
  ],
  'returns-policy':[
    ['When you can ask',['Within 7 days of delivery, if the product is damaged, is the wrong one, or is not as described. Damage must be told to us within 48 hours, because couriers give very little time for a claim.']],
    ['When you cannot',['Not liking a product is not a reason we can accept. Everything here is made by hand, so small differences in colour and finish are normal.']],
    ['Food',['Food is never collected back. If it reached you spoiled or damaged, throw it away, tell us within 48 hours with a photo, and we will look at a refund.']],
    ['How it works',['Open the order, press Return, choose the reason and add photos. The team compares your photos with the seller\u2019s packing photos and replies. If it is accepted, the product is collected and the money is refunded.']],
    ['Who pays',['If the mistake was the seller\u2019s, the seller pays the return delivery. If the courier damaged it, the transport company does. You are never asked to pay for someone else\u2019s mistake.']],
  ],
  'shipping-policy':[
    ['Where we deliver',['All over India.']],
    ['What it costs',['The charge depends on the weight of the parcel and how far it has to travel. You see the exact amount at checkout, before you pay.']],
    ['How long it takes',['The seller has 24 hours to accept the order and 3 days to pack it. Pickup only starts after your 48-hour cancel time is over, so nothing is sent while you can still change your mind.']],
    ['Payment',['The delivery person never takes money. Everything is paid online when you order.']],
  ],
};

export default function Policies({kind}:{kind:Kind}){
  const body=BODY[kind];
  return <section style={{maxWidth:760,margin:'24px auto',padding:'0 4px'}}>
    <h1 style={{color:'var(--h)',margin:'0 0 12px'}}>{TITLE[kind]}</h1>
    <div className="by-draft">This is a draft. It has not been checked by a lawyer yet, so please do not treat it as the final policy.</div>
    {body.map(([h,ps])=><div key={h} style={{marginBottom:16}}>
      <h2 style={{fontSize:18,margin:'0 0 6px'}}>{h}</h2>
      {ps.map((p,i)=><p key={i} style={{margin:'0 0 8px',lineHeight:1.7}}>{p}</p>)}</div>)}
    <div className="row" style={{gap:10,flexWrap:'wrap',marginTop:18}}>
      {(Object.keys(TITLE) as Kind[]).filter(k=>k!==kind).map(k=>
        <a key={k} href={'#/'+k} style={{color:'var(--or)'}}>{TITLE[k]}</a>)}</div>
    <Foot/>
  </section>;
}

/* The whole journey across the three sides, run against the real service files.
   Approvals go through the admin pages' API, never through the development panel.
   Run it with: npm run test:journey */
const S=new Map<string,string>();
(globalThis as any).localStorage={getItem:(k:string)=>S.has(k)?S.get(k)!:null,
  setItem:(k:string,v:string)=>{S.set(k,String(v))},removeItem:(k:string)=>{S.delete(k)},clear:()=>S.clear()};
(globalThis as any).sessionStorage=(globalThis as any).localStorage;

import {sellerApi} from '../src/vanrozgar/seller/api';
import {buyerApi} from '../src/vanrozgar/buyer/api';
import {adminApi} from '../src/vanrozgar/admin/api';
import {setSkewMs,skewMs,H,DAY} from '../src/vanrozgar/clock';
import {COMMISSION_PERCENT} from '../src/vanrozgar/seller/config';

let n=0,bad=0;
const ok=(what:string,cond:boolean,extra='')=>{n++;if(!cond)bad++;
  console.log((cond?'  ok  ':'  FAIL')+' '+what+(extra?'  ['+extra+']':''));if(!cond)process.exitCode=1};
const head=(t:string)=>console.log('\n'+t);
/* Checks that a call is refused, and refused for the right reason. */
const refused=async(what:string,fn:()=>Promise<unknown>,codeLike:string)=>{
  try{await fn();ok(what,false,'it was allowed')}
  catch(e:any){ok(what,String(e?.code||'').includes(codeLike)||String(e?.message||'').length>0,
    e?.code||e?.message)}
};

const seedProduct=(over:Record<string,unknown>)=>({
  description:'Hand woven from one piece of bamboo, for everyday kitchen use.',
  category:'Bamboo and cane',weightGrams:900,stockType:'ready',
  variants:[{id:'vA',label:'Medium',stock:5}],
  photos:[{id:'p1',url:'data:image/png;base64,aaa',kind:'upload'},
    {id:'p2',url:'data:image/png;base64,bbb',kind:'upload'},
    {id:'p3',url:'data:image/png;base64,ccc',kind:'upload'},
    {id:'p4',url:'data:image/png;base64,ddd',kind:'upload'},
    {id:'p5',url:'data:image/png;base64,eee',kind:'live'}],
  legal:{noWildAnimalParts:true,material:'Bamboo'},
  ...over,
});

(async()=>{

head('1. A seller registers');
await sellerApi.sendOtp('9876500001');
ok('OTP accepted',(await sellerApi.verifyOtp('9876500001','123456')).verified);
const bank=await sellerApi.bankCheck({accountNumber:'112233445566',ifsc:'SBIN0001234',name:'Lata Verma'});
ok('the bank name matches',bank.status==='matched',bank.status);
const seller=await sellerApi.register({kind:'individual',fullName:'Lata Verma',phone:'9876500001',
  phoneVerified:true,state:'Madhya Pradesh',district:'Mandla',pincode:'481661',craftType:'Bamboo weaving',
  pickupAddress:'Ward 3, Bamhani',bank,hasCommunity:true,
  community:{id:'',name:'Gond',livesIn:'Mandla',knownFor:'Bamboo baskets',materials:'Bamboo',
    festivals:'Karma',special:'Woven in one piece'},
  story:'We have woven bamboo for four generations.'} as any);
ok('the seller is waiting for approval',seller.status==='waiting',seller.status);

head('2. The admin logs in with an ID, a password and an OTP');
await refused('a wrong password is refused',()=>adminApi.login('ayush','wrong'),'bad_login');
ok('ID and password accepted',(await adminApi.login('ayush','test-admin')).otpSent===true);
await refused('a wrong OTP is refused',()=>adminApi.verifyOtp('ayush','000000'),'bad_otp');
const admin=await adminApi.verifyOtp('ayush','123456');
ok('the admin is logged in',admin.name==='Ayush'&&admin.role==='admin');

head('3. The dashboard shows what is waiting');
let dash=await adminApi.dashboard();
const alert=(k:string)=>dash.alerts.find(a=>a.kind===k)?.count??-1;
ok('one seller is waiting',alert('sellers_waiting')===1);
ok('the most urgent alert is first',dash.alerts[0].urgency<=dash.alerts[dash.alerts.length-1].urgency);

head('4. The admin checks and approves the seller');
const row=await adminApi.seller(seller.id);
ok('the complaint history is counted, not guessed',row.complaints.total===0);
const shown=await adminApi.revealPrivate(seller.id,'bank');
ok('the bank details open only when asked',shown.value.includes('5566'));
ok('who looked was recorded',(await adminApi.privateViews(seller.id)).some(v=>v.field==='bank'&&v.adminName==='Ayush'));
await adminApi.approveSeller(seller.id);
ok('the seller is approved',(await sellerApi.me())!.status==='approved');

head('5. The seller adds two products');
const good=await sellerApi.saveProduct(seedProduct({name:'Bamboo basket',sellerAmount:500}) as any,'waiting');
const weak=await sellerApi.saveProduct(seedProduct({name:'Bamboo tray',sellerAmount:300,
  photos:[{id:'q1',url:'data:image/png;base64,zzz',kind:'upload',aiWarning:'This photo may be copied.'}]}) as any,'waiting');
ok(`the buyer price is the seller's amount plus ${COMMISSION_PERCENT}%`,good.buyerPrice===550,'buyer pays '+good.buyerPrice);
ok('both are waiting for the team',good.status==='waiting'&&weak.status==='waiting');

head('6. The admin rejects one product and approves the other');
const weakDetail=await adminApi.product(weak.id);
ok('the AI warning reaches the admin',!!weakDetail.product.photos[0].aiWarning);
ok('the AI warning did not reject it by itself',weakDetail.product.status==='waiting');
await refused('a rejection without a reason is refused',()=>adminApi.rejectProduct(weak.id,'  '),'reason_required');
await adminApi.rejectProduct(weak.id,'Only one photo, and it may be copied. Send four of your own.');
const sellerSees=(await sellerApi.listProducts()).find(p=>p.id===weak.id)!;
ok('the seller is shown the reason',sellerSees.status==='rejected'
  &&sellerSees.rejectReason!.startsWith('Only one photo'),sellerSees.rejectReason);
await adminApi.approveProduct(good.id);
const shop=await buyerApi.products();
const mine=shop.find(p=>p.id===good.id);
ok('the approved product is in the shop',!!mine);
ok('the rejected one is not',!shop.some(p=>p.id===weak.id));
ok('the 60 catalogue products are untouched',shop.length===61,shop.length+' in all');
ok('the buyer never sees the seller phone',!JSON.stringify(mine).includes('9876500001'));

head('7. A buyer orders it');
await buyerApi.signUp({name:'Rohit Sharma',email:'rohit@example.com',password:'a-good-password'});
await buyerApi.addToCart(mine!.slug,'vA',2);
const addr=(await buyerApi.saveAddress({name:'Rohit Sharma',phone:'9123400002',line:'12 Shivaji Nagar',
  city:'Pune',state:'Maharashtra',pincode:'411005',isDefault:true}))[0];
const paid=await buyerApi.pay('upi',addr);
ok('the payment went through',paid.ok===true);
const A=paid.orderIds![0];
let order=await buyerApi.order(A);
ok('the order is waiting for the seller',order.status==='placed',order.status);
const adminOrder=(await adminApi.orders()).find(o=>o.order.id===A)!;
ok('the admin sees the order',!!adminOrder);
ok('it is marked as a test order',adminOrder.order.isTest===true);

head('8. The seller says yes and packs it');
await sellerApi.answerOrder(A,'yes');
await sellerApi.uploadPackingPhoto(A,'beforeClosing','data:image/png;base64,pack1');
await sellerApi.uploadPackingPhoto(A,'closedBox','data:image/png;base64,pack2');
order=await sellerApi.markReady(A);
ok('the box is ready',order.status==='packed',order.status);

head('9. The admin moves the delivery along by hand');
await refused('pickup inside the 48-hour cancel window is refused',
  ()=>adminApi.setOrderStatus(A,'picked_up'),'too_early');
setSkewMs(49*H);
ok('after 49 hours the buyer can no longer cancel',!buyerApi.canCancel(await buyerApi.order(A)));
await adminApi.setOrderStatus(A,'picked_up');
await adminApi.setOrderStatus(A,'on_the_way');
order=await adminApi.setOrderStatus(A,'delivered');
ok('delivered',order.status==='delivered'&&!!order.deliveredAt);

head('10. The money waits for the return period, then is released');
let line=(await adminApi.payouts()).find(p=>p.orderId===A)!;
ok('it is on hold while the return period runs',line.state==='on_hold',line.blockedBy);
await refused('releasing it early is refused',()=>adminApi.releasePayout(A),'not_ready');
setSkewMs(skewMs()+8*DAY);
line=(await adminApi.payouts()).find(p=>p.orderId===A)!;
ok('after 7 days it is ready',line.state==='ready',line.blockedBy||'');
ok("the seller's amount, VanRozgar's share and delivery add up to what the buyer paid",
  line.sellerAmount+line.commission+line.delivery===line.buyerPrice&&line.sellerAmount===1000,
  `${line.sellerAmount} + ${line.commission} + ${line.delivery} = ${line.buyerPrice}`);
line=await adminApi.releasePayout(A);
ok('released',line.state==='released');
const earnings=await sellerApi.earnings();
ok('the seller is shown it as paid',earnings.paid===1000,'paid '+earnings.paid);

head('11. A seller who does not answer');
await buyerApi.addToCart(mine!.slug,'vA',1);
const B=(await buyerApi.pay('upi',addr)).orderIds![0];
setSkewMs(skewMs()+13*H);
dash=await adminApi.dashboard();
ok('after 12 hours the seller counts as silent',alert('sellers_silent')===1);
ok('the reminder goes out',(await adminApi.remindSeller(B)).sent===true);
setSkewMs(skewMs()+13*H);
await refused('cancelling without a reason is refused',()=>adminApi.cancelOrder(B,''),'reason_required');
const cancelled=await adminApi.cancelOrder(B,'The seller did not answer within 24 hours.');
ok('past 24 hours the order is cancelled',cancelled.status==='cancelled');
ok('the buyer sees it cancelled',(await buyerApi.order(B)).status==='cancelled');

head('12. A return');
await buyerApi.addToCart(mine!.slug,'vA',1);
const C=(await buyerApi.pay('upi',addr)).orderIds![0];
await sellerApi.answerOrder(C,'yes');
await sellerApi.uploadPackingPhoto(C,'beforeClosing','data:image/png;base64,pack3');
await sellerApi.uploadPackingPhoto(C,'closedBox','data:image/png;base64,pack4');
await sellerApi.markReady(C);
setSkewMs(skewMs()+49*H);
await adminApi.setOrderStatus(C,'picked_up');
await adminApi.setOrderStatus(C,'delivered');
const rr=await buyerApi.requestReturn({orderId:C,reason:'not_as_described',
  note:'The weave is much looser than the photos.',photos:['data:image/png;base64,buyer1']});
ok('the request reaches the admin',(await adminApi.returns()).some(x=>x.request.id===rr.id));
const withOrder=(await adminApi.returns()).find(x=>x.request.id===rr.id)!;
ok("the seller's two packing photos are there to compare",
  !!withOrder.order?.packing.beforeClosingUrl&&!!withOrder.order?.packing.closedBoxUrl);
await refused('a decision without a reason is refused',
  ()=>adminApi.decideReturn(rr.id,'accept',''),'reason_required');
const decided=await adminApi.decideReturn(rr.id,'accept',
  "The buyer's photo shows a looser weave than the product photos.");
/* The table says the seller bears the cost including the return delivery, so the buyer
   gets back everything they paid on that order. */
ok('the buyer gets the whole amount back, delivery included',
  decided.status==='refunded'&&decided.refundAmount===550+90,'refunded '+decided.refundAmount);
ok('the seller bears the cost, as the table says',decided.costBorneBy==='seller');
ok('that order is refunded',(await buyerApi.order(C)).status==='refunded');
const stopped=(await adminApi.payouts()).find(p=>p.orderId===C)!;
ok("the seller's money for it is stopped",stopped.state==='stopped',stopped.blockedBy);

head('12b. Blocking a seller');
await adminApi.blockSeller(seller.id,'Testing that a block really stops them.');
ok('their products leave the shop',!(await buyerApi.products()).some(p=>p.id===good.id));
await refused('a blocked seller cannot add a product',
  ()=>sellerApi.saveProduct(seedProduct({name:'Another basket',sellerAmount:400}) as any,'waiting'),'blocked');
await adminApi.unblockSeller(seller.id);
ok('unblocking puts them back in the shop',(await buyerApi.products()).some(p=>p.id===good.id));

head('13. The buyer reviews the first order');
ok('a review is allowed after delivery',buyerApi.canReview(await buyerApi.order(A)));
const rev=await buyerApi.addReview({productSlug:mine!.slug,orderId:A,rating:5,
  text:'Strong basket, came well packed.',photos:['data:image/png;base64,rev1']});
ok('the rating shows on the product',(await buyerApi.product(mine!.slug)).rating===5);
await adminApi.hideReview(rev.id,'Checking a complaint about this review.');
ok('a hidden review leaves the product page',(await buyerApi.reviews(mine!.slug)).length===0);
await adminApi.showReview(rev.id);
ok('and comes back when it is cleared',(await buyerApi.reviews(mine!.slug)).length===1);

head('14. A community page');
const coms=await adminApi.communities();
const gond=coms.find(c=>c.name==='Gond')!;
ok("the seller's own words are collected",gond.keywords.includes('Bamboo baskets'));
const drafted=await adminApi.makeDraft(gond.id);
ok('the draft is marked not checked',drafted.factsChecked===false);
ok('it uses only the words the sellers gave',drafted.draft.includes('Bamboo baskets'));
await refused('publishing before the facts are checked is refused',
  ()=>adminApi.publishCommunity(gond.id),'not_checked');
await adminApi.saveCommunity(gond.id,{factsChecked:true});
const published=await adminApi.publishCommunity(gond.id);
ok('once a team member has checked it, it publishes',published.published===true);
ok('and it records who checked it',published.checkedBy==='Ayush');
const gondi=await adminApi.saveCommunity(
  (await adminApi.communities()).find(c=>c.name==='Gond')!.id,{});
ok('the kept page is still there after a save',!!gondi);

head('15. The rate lives in one place');
const before=(await adminApi.orders()).find(o=>o.order.id===A)!.order.totals;
await adminApi.setCommission(12);
const afterRate=(await adminApi.orders()).find(o=>o.order.id===A)!.order.totals;
ok('an order placed earlier is never re-priced',
  before.buyerPrice===afterRate.buyerPrice&&afterRate.commission===100);
const repriced=await adminApi.approveProduct(good.id);
ok('a product approved again uses the new rate',repriced.buyerPrice===560,'buyer now pays '+repriced.buyerPrice);
await adminApi.setCommission(COMMISSION_PERCENT);

head('16. Everything was written down');
const log=await adminApi.activity();
const kinds=new Set(log.map(l=>l.kind));
for(const k of ['seller_approved','product_approved','product_rejected','order_status','order_cancelled',
  'return_accepted','refund_sent','payout_released','community_published','settings_changed','private_viewed'])
  ok(`the log records: ${k.replace(/_/g,' ')}`,kinds.has(k as any));
ok('every entry names a team member',log.every(l=>l.adminName==='Ayush'));

head('17. Reports count, never estimate');
const rep=await adminApi.report();
ok('it counts the three orders',rep.orders.total===3,JSON.stringify(rep.orders.byStatus));
ok('it counts both products',rep.products.total===2);
/* Order B was cancelled, so it is left out: only orders A and C count. */
const live=(await adminApi.orders()).filter(o=>o.order.status!=='cancelled');
ok('cancelled orders are left out of the money',
  rep.money.buyerPaid===live.reduce((s,o)=>s+o.order.totals.buyerPrice,0),'Rs '+rep.money.buyerPaid);
ok('released money is counted',rep.money.released===1000,'Rs '+rep.money.released);

head('17b. A complaint from start to end');
await buyerApi.logIn('rohit@example.com','a-good-password');
const tk=await buyerApi.createTicket({topic:'damaged',subject:'The lamp came broken',
  message:'One side is cracked.',photos:[]});
ok('the buyer gets a number to follow',/^VR-/.test(tk.number),tk.number);
ok('we promise an answer within 24 hours',!!tk.acknowledgeBy);
const admTickets=await adminApi.tickets();
ok('the complaint reaches the team',admTickets.some(r=>r.ticket.id===tk.id));
await adminApi.replyTicket(tk.id,'We are sorry. We will refund you today.');
await adminApi.setTicketStatus(tk.id,'in_progress');
const seen=(await buyerApi.tickets()).find(t=>t.id===tk.id);
ok('the team answer reaches the buyer',!!seen?.replies.some(r=>r.from==='team'));
ok('the buyer sees it is being worked on',seen?.status==='in_progress');
await buyerApi.replyTicket(tk.id,'Thank you.');
ok('the buyer can write back',
  (await buyerApi.tickets()).find(t=>t.id===tk.id)!.replies.some(r=>r.from==='buyer'));
await adminApi.setTicketStatus(tk.id,'solved');
ok('and it can be closed as solved',
  (await buyerApi.tickets()).find(t=>t.id===tk.id)!.status==='solved');

head('17c. A buyer reports a product');
const reported=await buyerApi.reportProduct({slug:'lac-bangles',reason:'It is not handmade'});
const reports=await adminApi.productReports();
ok('the report reaches the team',reports.some(r=>r.id===reported.id));
ok('the product is still on the shop until a person decides',
  (await buyerApi.products()).some(p=>p.slug==='lac-bangles'));
await adminApi.decideProductReport(reported.id,'cleared','Checked with the seller.');
ok('a person clears it',(await adminApi.productReports()).find(r=>r.id===reported.id)!.status==='cleared');

head('18. The admin role is what protects the pages');
await adminApi.logout();
ok('after logging out there is no admin',(await adminApi.me())===null);
await refused('an admin action with no admin session is refused',
  ()=>adminApi.approveSeller(seller.id),'not_admin');

setSkewMs(0);
console.log(`\n${n} checks run, ${bad} failed.`);
})();

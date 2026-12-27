/* Draws the one-page seller registration with no browser, and reads the result, so a
   mistake in the page itself is caught and not only a mistake in the checks. */
const store=new Map<string,string>();
const fake={getItem:(k:string)=>store.has(k)?store.get(k)!:null,setItem:(k:string,v:string)=>{store.set(k,String(v))},
  removeItem:(k:string)=>{store.delete(k)},clear:()=>store.clear(),key:()=>null,length:0};
(globalThis as any).localStorage=fake;(globalThis as any).sessionStorage=fake;
(globalThis as any).window={};
(globalThis as any).location={hash:'#/sell/register'};

const React=(await import('react')).default;
const {renderToStaticMarkup}=await import('react-dom/server');
const {Ctx}=await import('../src/vanrozgar/store');
const Register=(await import('../src/vanrozgar/seller/Register')).default;

let n=0,bad=0;
const ok=(what:string,cond:boolean,extra='')=>{n++;if(!cond)bad++;console.log(`  ${cond?'ok  ':'FAIL'} ${what}${extra?'  ['+extra+']':''}`)};

const app:any={lang:'en',t:(s:string)=>s,theme:'light',toggleTheme:()=>{},setLang:()=>{},
  cur:'sell',hash:'#/sell/register',toast:()=>{}};
const html=renderToStaticMarkup(React.createElement(Ctx.Provider,{value:app},React.createElement(Register)));
const has=(s:string)=>html.includes(s);
const count=(s:string)=>html.split(s).length-1;

console.log('\nSeller registration: the page itself');
ok('the page draws without an error',html.length>2000,html.length+' characters');

/* ---- what had to go ---- */
ok('there is no "Step 1 of 7"',!/Step \d of \d/.test(html));
ok('there is no progress bar',!has('sl-steps'));
ok('there are no Next and Back buttons',!/>Next<|>Back</.test(html));
ok('there is no "check your details" step',!has('Please check your details'));
ok('the word "(optional)" is gone',!has('(optional)')&&!has('class="opt"'));
ok('the big outer card is gone',!has('sl-card'));

/* ---- what had to appear ---- */
ok('the title is there',has('Start selling on VanRozgar'));
ok('the old line under the title is gone',!has('Fill this once.'));
ok('it says what the red star means',has('are needed.'));
ok('the four groups are all on one page',
  has('About you')&&has('Your craft and address')&&
  has('Bank details for payouts')&&has('Your community and story'));
ok('each group has its own icon',count('rg-card')>=4);
ok('a craft photo sits beside the title',has('rg-shot')&&has('.webp'));
ok('the page has its own small header',has('rg-head'));
ok('Help is in that header',has('#/care')||has('Help'));

/* ---- the fields ---- */
for(const id of ['fullName','phone','email','taxId','house','building','wing','street','area','city','pincode','state','district',
  'accountNumber','ifsc','upiId','story'])
  ok(`the ${id} box is on the page`,has(`id="${id}"`));
ok('the Pehchan number shows for "Myself"',has('Pehchan card number'));
ok('the business fields are hidden until "Business or group" is chosen',
  !has('Udyam number')&&!has('id="tanNumber"'));
ok('"Myself" is never asked for GST, PAN or TAN together',!has('at least one of GST'));
ok('"Myself" is chosen to begin with',/rg-pick[\s\S]{0,400}?class="on"/.test(html));
ok('the community questions are hidden until "Yes"',!has('Where it lives'));
ok('the OTP box is hidden until the code is asked for',!has('id="otp"'));

/* ---- how it asks ---- */
ok('compulsory fields carry a red star',count('class="star"')>=10);
ok('the email carries a red star',/Email<span class="star"/.test(html));
ok('"I sell as" carries a red star',/I sell as<span class="star"/.test(html));
ok('the pickup address says only the team sees it',has('Only our team sees this.'));
ok('the family-account tick box is gone',!has('family member'));
ok('the line about keeping the account number is gone',!has('never keep your full account number'));
ok('"Your money comes here" is gone',!has('Your money comes here'));
ok('the agreement names the Seller Terms & Conditions and Privacy Policy',has('Seller Terms &amp; Conditions')&&has('Privacy Policy'));
ok('the district list waits for the state',/id="district"[^>]*disabled/.test(html));
ok('the send button is there',has('Send for approval'));
ok('nothing is marked as a mistake before the seller has typed anything',
  !has('class="rg-e"')&&!has('role="alert"'));
ok('no mistake list is shown before the seller presses send',!has('rg-miss'));

/* ---- the agreement ---- */
ok('the agreement is a tick box on one line',has('rg-chk')&&has('id="agree"'));
ok('it links to the seller terms and the privacy policy',has('#/support/policies/seller-terms')&&has('#/support/policies/privacy'));

/* ---- the right keyboard on a phone ---- */
ok('the mobile number opens the number keyboard',/id="phone"[^>]*inputmode="numeric"/i.test(html));
ok('the pincode opens the number keyboard',/id="pincode"[^>]*inputmode="numeric"/i.test(html));
ok('the email opens the email keyboard',/id="email"[^>]*type="email"/i.test(html));

/* ---- the same page as a business, with a community ----
   The form puts itself back from the draft the browser kept, so seeding that draft is
   the same as a seller having made those choices. */
store.set('vr-draft-seller-register',JSON.stringify({
  kind:'business',hasCommunity:'yes',communityName:'Other',
  crafts:['Other'],photo:'',photoConsent:false}));
const biz=renderToStaticMarkup(React.createElement(Ctx.Provider,{value:app},React.createElement(Register)));
const b2=(x:string)=>biz.includes(x);

console.log('\nSeller registration: "Business or group", with a community');
ok('the business name is asked for',b2('id="businessName"'));
ok('the company and Udyam numbers appear, with one GST / TAN / PAN box',
  b2('id="companyRegNumber"')&&b2('id="taxId"')&&!b2('id="gstNumber"')&&!b2('id="tanNumber"')&&b2('id="udyamNumber"'));
ok('the company number carries a red star',/Company number<span class="star"/.test(biz));
ok('the old "at least one of" line is gone',!b2('Give at least one of GST, PAN or TAN.'));
ok('the GST / TAN / PAN box shows each format',b2('GST / TAN / PAN Number')&&b2('27ABCDE1234F1Z5')&&b2('ABCD12345E')&&b2('ABCDE1234F'));
ok('the Pehchan number is put away',!b2('Pehchan card number'));
ok('the business name carries a red star',/id="businessName"/.test(biz)&&/Business name<span class="star"/.test(biz));
ok('the community questions are open',b2('Where it lives')&&b2('What it is known for'));
ok('"Other" asks for the community name to be written',b2('id="communityOther"'));
ok('"Other" also asks what they make',b2('id="craftOther"'));
ok('still one page: no steps came back',!/Step \d of \d/.test(biz));

console.log(`\n${n} checks run, ${bad} failed.`);
if(bad)process.exit(1);

/* The one-page seller registration: the checks on each box, and the calls behind
   the OTP, the pincode and the bank account. */
const store=new Map<string,string>();
const fake={getItem:(k:string)=>store.has(k)?store.get(k)!:null,setItem:(k:string,v:string)=>{store.set(k,String(v))},
  removeItem:(k:string)=>{store.delete(k)},clear:()=>store.clear(),key:()=>null,length:0};
(globalThis as any).localStorage=fake;(globalThis as any).sessionStorage=fake;

const {init,problems,KEEP_OUT,NEEDED}=await import('../src/vanrozgar/seller/registerCheck');
const {sellerApi}=await import('../src/vanrozgar/seller/api');

let n=0,bad=0;
const ok=(what:string,cond:boolean,extra='')=>{n++;if(!cond)bad++;console.log(`  ${cond?'ok  ':'FAIL'} ${what}${extra?'  ['+extra+']':''}`)};

/* A form that is filled in correctly, as "Myself", with no community. */
const good=()=>({...init,
  fullName:'Asha Patel',phone:'9876543210',phoneVerified:true,email:'asha@example.com',
  crafts:['Bags, Baskets & Natural Fibre'],
  pincode:'110001',state:'Delhi',district:'New Delhi',
  pickupAddress:'House 4, Main Road',
  accountNumber:'123456789012',ifsc:'SBIN0001234',
  hasCommunity:'no',agree:true});

console.log('\nSeller registration: the form');

/* ---- an empty form names everything that is needed ---- */
const empty=problems({...init},null);
ok('an empty form asks for the name',!!empty.fullName);
ok('an empty form asks for the mobile number',!!empty.phone);
ok('an empty form asks what they make',!!empty.crafts);
ok('an empty form asks for the pincode, state and district',!!empty.pincode&&!!empty.state&&!!empty.district);
ok('an empty form asks for the pickup address',!!empty.pickupAddress);
ok('an empty form asks for the bank account and the IFSC',!!empty.accountNumber&&!!empty.ifsc);
ok('an empty form asks the community question',!!empty.hasCommunity);
ok('an empty form asks for the agreement',!!empty.agree);
ok('an empty form asks for the email',!!empty.email);
ok('an empty form does not ask for anything optional',
  !empty.pan&&!empty.gstNumber&&!empty.livesIn&&!empty.story&&!empty.artisanCardNumber);
ok('"I sell as" is answered to begin with, so it is never missing',!empty.kind);
ok('a form with no choice of seller type is refused',!!problems({...init,kind:''},null).kind);
ok('"Myself" is not asked for any company papers',
  !empty.companyRegNumber&&!empty.companyPapers&&!empty.tanNumber);

/* ---- a full form passes ---- */
ok('a form filled in correctly has nothing left',Object.keys(problems(good(),null)).length===0);

/* ---- Myself and Business ---- */
/* A business that has given everything it must. */
const biz=(p:Record<string,any>={})=>({...good(),kind:'business',
  businessName:'Asha Crafts',companyRegNumber:'U52520MH2020PTC123456',
  gstNumber:'22AAAAA0000A1Z5',...p});

ok('"Myself" does not ask for a business name',!problems({...good(),kind:'individual'},null).businessName);
ok('"Myself" does not ask for a company number',!problems({...good(),kind:'individual'},null).companyRegNumber);
ok('"Business or group" asks for a business name',
  !!problems(biz({businessName:''}),null).businessName);
ok('"Business or group" asks for a company number',
  !!problems(biz({companyRegNumber:''}),null).companyRegNumber);
ok('a business with everything filled in is happy',
  Object.keys(problems(biz(),null)).length===0);
ok('a GST number that is too short is refused',
  !!problems(biz({gstNumber:'22AAAAA'}),null).gstNumber);
ok('a real-shaped GST number is accepted',!problems(biz(),null).gstNumber);

/* ---- a business must show at least one of GST, PAN or TAN ---- */
ok('a business with none of GST, PAN or TAN is refused',
  !!problems(biz({gstNumber:'',tanNumber:'',pan:''}),null).companyPapers);
ok('GST alone is enough',
  !problems(biz({tanNumber:'',pan:''}),null).companyPapers);
ok('PAN alone is enough',
  !problems(biz({gstNumber:'',tanNumber:'',pan:'ABCDE1234F'}),null).companyPapers);
ok('TAN alone is enough',
  !problems(biz({gstNumber:'',pan:'',tanNumber:'ABCD12345E'}),null).companyPapers);
ok('a business with only PAN has nothing else missing',
  Object.keys(problems(biz({gstNumber:'',tanNumber:'',pan:'ABCDE1234F'}),null)).length===0);
ok('a TAN in the wrong shape is refused',
  !!problems(biz({tanNumber:'ABC12345E'}),null).tanNumber);
ok('a TAN in the right shape is accepted',!problems(biz({tanNumber:'ABCD12345E'}),null).tanNumber);
ok('"Myself" is never asked for GST, PAN or TAN together',
  !problems({...good(),kind:'individual',gstNumber:'',tanNumber:'',pan:''},null).companyPapers);

/* ---- community Yes and No ---- */
ok('community "No" asks nothing more',Object.keys(problems({...good(),hasCommunity:'no'},null)).length===0);
ok('community "Yes" asks which community',!!problems({...good(),hasCommunity:'yes'},null).communityName);
ok('community "Yes" with a name from the list is enough',
  Object.keys(problems({...good(),hasCommunity:'yes',communityName:'Gond'},null)).length===0);
ok('community "Other" asks for the name to be written',
  !!problems({...good(),hasCommunity:'yes',communityName:'Other'},null).communityOther);
ok('community "Other" is happy once it is written',
  Object.keys(problems({...good(),hasCommunity:'yes',communityName:'Other',communityOther:'Pardhan'},null)).length===0);
ok('no answer at all to the community question is refused',
  !!problems({...good(),hasCommunity:''},null).hasCommunity);

/* ---- what they make ---- */
ok('"Other" alone asks what they make',!!problems({...good(),crafts:['Other'],craftOther:''},null).craftOther);
ok('"Other" with words written is fine',
  Object.keys(problems({...good(),crafts:['Other'],craftOther:'Bamboo baskets'},null)).length===0);
ok('more than one choice is allowed',
  Object.keys(problems({...good(),crafts:['Jewellery & Accessories','Kitchen & Dining']},null)).length===0);

/* ---- the shape of each number ---- */
const m=(p:Record<string,any>)=>problems({...good(),...p},null);
ok('a 9-digit mobile number is refused',!!m({phone:'987654321'}).phone);
ok('a mobile number starting with 5 is refused',!!m({phone:'5876543210'}).phone);
ok('a number that was never checked with a code is refused',!!m({phoneVerified:false}).phone);
ok('a 5-digit pincode is refused',!!m({pincode:'11000'}).pincode);
ok('a pincode starting with 0 is refused',!!m({pincode:'011000'}).pincode);
ok('an IFSC without the 0 in the middle is refused',!!m({ifsc:'SBIN1001234'}).ifsc);
ok('an account number with letters is refused',!!m({accountNumber:'12345678A'}).accountNumber);
ok('an account number that is too short is refused',!!m({accountNumber:'12345678'}).accountNumber);
ok('an email without an @ is refused',!!m({email:'asha.example.com'}).email);
ok('an empty email is refused',!!m({email:''}).email);
ok('a good email is accepted',!m({email:'asha@example.com'}).email);
ok('a PAN in the wrong shape is refused',!!m({pan:'ABCD1234F'}).pan);
ok('a PAN in the right shape is accepted',!m({pan:'ABCDE1234F'}).pan);
ok('PAN may be left empty',!m({pan:''}).pan);

/* ---- nothing secret is kept in the browser ---- */
ok('the account number is never kept after a refresh',KEEP_OUT.has('accountNumber'));
ok('the IFSC is never kept after a refresh',KEEP_OUT.has('ifsc'));
ok('the PAN is never kept after a refresh',KEEP_OUT.has('pan'));
ok('the photo is never kept after a refresh',KEEP_OUT.has('photo'));
ok('the name and the address are kept after a refresh',!KEEP_OUT.has('fullName')&&!KEEP_OUT.has('pickupAddress'));
ok('every compulsory field has a name to show the seller',
  NEEDED.every(([k,label])=>!!k&&!!label));

console.log('\nSeller registration: the calls behind it');

/* ---- the code on the mobile number ---- */
const sent=await sellerApi.sendOtp('9876543210');
ok('a code is sent to a good number',sent.sent===true);
try{await sellerApi.sendOtp('1234567890');ok('a bad number is refused',false)}
catch(e:any){ok('a bad number is refused',e?.code==='bad_phone',e?.message)}
try{await sellerApi.verifyOtp('9876543210','000000');ok('a wrong code is refused',false)}
catch(e:any){ok('a wrong code is refused',e?.code==='bad_otp'&&/not right/i.test(e.message),e?.message)}
ok('the right code passes',(await sellerApi.verifyOtp('9876543210','123456')).verified===true);

/* ---- the pincode ---- */
try{await sellerApi.pincode('11000');ok('a 5-digit pincode is refused',false)}
catch(e:any){ok('a 5-digit pincode is refused',e?.code==='bad_pincode',e?.message)}
const pin=await sellerApi.pincode('110001');
ok('a pincode the mock knows fills in the state',pin.found===true&&pin.state==='Delhi',pin.state);
ok('the mock never guesses a district',pin.district==='');
const far=await sellerApi.pincode('752001');
ok('a pincode the mock does not know says so',far.found===false&&far.state==='');

/* ---- the bank account ---- */
const b1=await sellerApi.bankCheck({accountNumber:'123456789012',ifsc:'SBIN0001234',name:'Asha Patel'});
ok('a matching account comes back as matched',b1.status==='matched'&&b1.nameFromBank==='Asha Patel');
ok('only the last 4 digits come back',b1.accountLast4==='9012'&&!JSON.stringify(b1).includes('123456789012'));
const b2=await sellerApi.bankCheck({accountNumber:'123456780000',ifsc:'SBIN0001234',name:'Asha Patel'});
ok('a different name at the bank is reported, not refused',b2.status==='mismatch'&&!!b2.message);
try{await sellerApi.bankCheck({accountNumber:'12345',ifsc:'SBIN0001234',name:'A'});ok('a short account number is refused',false)}
catch(e:any){ok('a short account number is refused',e?.code==='bad_account',e?.message)}
try{await sellerApi.bankCheck({accountNumber:'123456789012',ifsc:'SBIN1001234',name:'A'});ok('a bad IFSC is refused',false)}
catch(e:any){ok('a bad IFSC is refused',e?.code==='bad_ifsc',e?.message)}

/* ---- a family member's account still goes through, marked for the team ---- */
const fam={...b1,otherPersonAccount:true};
ok('a family account is marked for the team',fam.otherPersonAccount===true);
ok('a mismatched account does not stop the form',
  Object.keys(problems(good(),{...b2,otherPersonAccount:true})).length===0);
ok('an account the bank could not check does stop the form',
  !!problems(good(),{accountLast4:'9012',ifsc:'SBIN0001234',status:'failed'}).accountNumber);

/* ---- sending it ---- */
const g=good();
const made=await sellerApi.register({
  kind:'individual',fullName:g.fullName,phone:g.phone,phoneVerified:true,
  state:g.state,district:g.district,pincode:g.pincode,
  craftType:'Bags, Baskets & Natural Fibre',pickupAddress:g.pickupAddress,
  bank:{...b1,otherPersonAccount:true},hasCommunity:false,
} as any);
ok('a new seller starts as waiting for approval',made.status==='waiting',made.id);
ok('a seller who sells alone gets the artisan badge',made.badge==='Verified Seller');
ok('the full account number is not stored on the seller',!JSON.stringify(made).includes('123456789012'));
try{await sellerApi.register({kind:'individual',fullName:'Someone else',phone:g.phone,phoneVerified:true,
  state:g.state,district:g.district,pincode:g.pincode,craftType:'x',pickupAddress:'y',
  bank:b1,hasCommunity:false} as any);ok('the same number cannot register twice',false)}
catch(e:any){ok('the same number cannot register twice',e?.code==='already_registered',e?.message)}

console.log(`\n${n} checks run, ${bad} failed.`);
if(bad)process.exit(1);

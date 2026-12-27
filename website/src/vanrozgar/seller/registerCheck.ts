/* The seller registration form, with no screen in it: what the form holds, the checks
   each box must pass, and what is missing. Kept apart from Register.tsx so it can be
   tested on its own and so the page file stays about the page. */
import type {BankCheck,SellerKind} from './types';

/* ---------- what the form holds ----------------------------------------------------
   One flat object, so a refresh can put it back. The three things that are never kept
   are named in KEEP_OUT below. */
export type V=Record<string,any>;
export const init:V={
  fullName:'',phone:'',phoneVerified:false,email:'',photo:'',photoConsent:false,
  kind:'individual' as SellerKind,artisanCardNumber:'',
  businessName:'',taxId:'',companyRegNumber:'',udyamNumber:'',
  crafts:[] as string[],craftOther:'',
  pincode:'',state:'',district:'',house:'',building:'',wing:'',street:'',area:'',city:'',
  accountNumber:'',ifsc:'',upiId:'',
  hasCommunity:'',communityName:'',communityOther:'',
  livesIn:'',knownFor:'',materials:'',festivals:'',special:'',
  story:'',agree:false,
};
/* The OTP, the bank details and the PAN are never written to the browser. The photo is
   left out too: it is far too big for the small space a browser keeps a draft in. */
export const KEEP_OUT=new Set(['accountNumber','ifsc','taxId','upiId','photo']);

/* ---------- the checks, in one place ---------- */
export const RE={
  phone:/^[6-9][0-9]{9}$/,
  pincode:/^[1-9][0-9]{5}$/,
  ifsc:/^[A-Z]{4}0[A-Z0-9]{6}$/,
  account:/^[0-9]{9,18}$/,
  pan:/^[A-Z]{5}[0-9]{4}[A-Z]$/,
  gst:/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/,
  /* A TAN is four letters, five digits and one letter, as on a TDS certificate. */
  tan:/^[A-Z]{4}[0-9]{5}[A-Z]$/,
  email:/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  upi:/^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,64}$/,
};

/* Every compulsory field, in the order they appear, so a missing one can be named. */
export const NEEDED:[string,string][]=[
  ['fullName','Full name'],['phone','Mobile number'],['email','Email'],
  ['kind','I sell as'],['businessName','Business name'],
  ['taxId','GST / TAN / PAN number'],['companyRegNumber','Company number'],
  ['crafts','What do you make'],['craftOther','What do you make'],
  ['pincode','Pincode'],['state','State'],
  ['district','District'],['house','House number'],['street','Street'],['area','Area / locality'],['city','City'],
  ['accountNumber','Account number'],['ifsc','IFSC'],
  ['hasCommunity','Community question'],['communityName','Community name'],
  ['communityOther','Community name'],['agree','Agreement'],
];

export function problems(v:V,bank:BankCheck|null):Record<string,string>{
  const e:Record<string,string>={};
  if(!v.fullName.trim())e.fullName='Please write your full name.';
  if(!RE.phone.test(v.phone))e.phone='A mobile number has 10 digits and starts with 6, 7, 8 or 9.';
  else if(!v.phoneVerified)e.phone='Please check this number with the code we send.';
  if(!v.email.trim())e.email='Please write your email.';
  else if(!RE.email.test(v.email.trim()))e.email='That email does not look right.';
  if(v.kind!=='individual'&&v.kind!=='business')e.kind='Please choose one.';
  if(v.kind==='business'){
    if(!v.businessName.trim())e.businessName='Please write the name of your business or group.';
    if(!v.companyRegNumber.trim())e.companyRegNumber='Please write your company number.';
  }
  /* One box for GST, TAN or PAN: whichever the seller has, in its own format. */
  if(!String(v.taxId).trim())e.taxId='Please write your GST, TAN or PAN number.';
  else if(!taxKind(v.taxId))e.taxId='This is not a valid GST, TAN or PAN number. Check the format shown.';
  if(!v.crafts.length)e.crafts='Choose at least one.';
  else if(v.crafts.includes('Other')&&!v.craftOther.trim())e.craftOther='Write what you make.';
  if(!RE.pincode.test(v.pincode))e.pincode='A pincode has 6 digits.';
  if(!v.state)e.state='Choose your state.';
  if(!v.district.trim())e.district='Choose your district.';
  if(!v.house.trim())e.house='Write the house or flat number.';
  if(!v.street.trim())e.street='Write the street.';
  if(!v.area.trim())e.area='Write the area or locality.';
  if(!v.city.trim())e.city='Write the city or village.';
  if(!RE.account.test(v.accountNumber))e.accountNumber='Write the account number as it is printed in your passbook.';
  if(!RE.ifsc.test(v.ifsc.toUpperCase()))e.ifsc='An IFSC looks like SBIN0001234.';
  if(String(v.upiId).trim()&&!RE.upi.test(String(v.upiId).trim()))e.upiId='A UPI ID looks like name@okaxis.';
  if(v.hasCommunity!=='yes'&&v.hasCommunity!=='no')e.hasCommunity='Please answer Yes or No.';
  if(v.hasCommunity==='yes'){
    if(!v.communityName)e.communityName='Choose your community, or choose Other.';
    if(v.communityName==='Other'&&!v.communityOther.trim())e.communityOther='Write the name of your community.';
  }
  if(!v.agree)e.agree='Please tick the box to agree.';
  if(bank&&bank.status==='failed')e.accountNumber='We could not check this account. Please look at the numbers again.';
  return e;
}


/* Which tax number this is, from its shape, or '' when it fits none. */
export function taxKind(x:string):'gst'|'tan'|'pan'|''{
  const t=String(x||'').trim().toUpperCase();
  return RE.gst.test(t)?'gst':RE.tan.test(t)?'tan':RE.pan.test(t)?'pan':'';
}
/* The pickup address in one line, from its parts. */
export const pickupLine=(v:V)=>[v.house,v.building,v.wing&&`Wing ${v.wing}`,v.street,v.area,v.city,v.district,v.state,v.pincode]
  .map(x=>String(x||'').trim()).filter(Boolean).join(', ');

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
  businessName:'',gstNumber:'',companyRegNumber:'',udyamNumber:'',
  crafts:[] as string[],craftOther:'',
  pincode:'',state:'',district:'',pickupAddress:'',
  accountNumber:'',ifsc:'',pan:'',familyAccount:false,
  hasCommunity:'',communityName:'',communityOther:'',
  livesIn:'',knownFor:'',materials:'',festivals:'',special:'',
  story:'',agree:false,
};
/* The OTP, the bank details and the PAN are never written to the browser. The photo is
   left out too: it is far too big for the small space a browser keeps a draft in. */
export const KEEP_OUT=new Set(['accountNumber','ifsc','pan','photo']);

/* ---------- the checks, in one place ---------- */
export const RE={
  phone:/^[6-9][0-9]{9}$/,
  pincode:/^[1-9][0-9]{5}$/,
  ifsc:/^[A-Z]{4}0[A-Z0-9]{6}$/,
  account:/^[0-9]{9,18}$/,
  pan:/^[A-Z]{5}[0-9]{4}[A-Z]$/,
  gst:/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/,
  email:/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
};

/* Every compulsory field, in the order they appear, so a missing one can be named. */
export const NEEDED:[string,string][]=[
  ['fullName','Full name'],['phone','Mobile number'],['businessName','Business name'],
  ['crafts','What do you make'],['craftOther','What do you make'],
  ['pincode','Pincode'],['state','State'],
  ['district','District'],['pickupAddress','Pickup address'],
  ['accountNumber','Account number'],['ifsc','IFSC'],
  ['hasCommunity','Community question'],['communityName','Community name'],
  ['communityOther','Community name'],['agree','Agreement'],
];

export function problems(v:V,bank:BankCheck|null):Record<string,string>{
  const e:Record<string,string>={};
  if(!v.fullName.trim())e.fullName='Please write your full name.';
  if(!RE.phone.test(v.phone))e.phone='A mobile number has 10 digits and starts with 6, 7, 8 or 9.';
  else if(!v.phoneVerified)e.phone='Please check this number with the code we send.';
  if(v.email.trim()&&!RE.email.test(v.email.trim()))e.email='That email does not look right.';
  if(v.kind==='business'&&!v.businessName.trim())e.businessName='Please write the name of your business or group.';
  if(v.kind==='business'&&v.gstNumber.trim()&&!RE.gst.test(v.gstNumber.trim().toUpperCase()))
    e.gstNumber='A GST number has 15 letters and digits.';
  if(!v.crafts.length)e.crafts='Choose at least one.';
  else if(v.crafts.includes('Other')&&!v.craftOther.trim())e.craftOther='Write what you make.';
  if(!RE.pincode.test(v.pincode))e.pincode='A pincode has 6 digits.';
  if(!v.state)e.state='Choose your state.';
  if(!v.district.trim())e.district='Write your district.';
  if(!v.pickupAddress.trim())e.pickupAddress='We need the address where the parcel is collected.';
  if(!RE.account.test(v.accountNumber))e.accountNumber='Write the account number as it is printed in your passbook.';
  if(!RE.ifsc.test(v.ifsc.toUpperCase()))e.ifsc='An IFSC looks like SBIN0001234.';
  if(v.pan.trim()&&!RE.pan.test(v.pan.trim().toUpperCase()))e.pan='A PAN looks like ABCDE1234F.';
  if(v.hasCommunity!=='yes'&&v.hasCommunity!=='no')e.hasCommunity='Please answer Yes or No.';
  if(v.hasCommunity==='yes'){
    if(!v.communityName)e.communityName='Choose your community, or choose Other.';
    if(v.communityName==='Other'&&!v.communityOther.trim())e.communityOther='Write the name of your community.';
  }
  if(!v.agree)e.agree='Please tick the box to agree.';
  if(bank&&bank.status==='failed')e.accountNumber='We could not check this account. Please look at the numbers again.';
  return e;
}


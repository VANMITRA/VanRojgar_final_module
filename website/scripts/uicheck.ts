import {readFileSync} from 'fs';
import {createElement as h} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {Ctx} from '../src/vanrozgar/store';
import {NAV} from '../src/vanrozgar/helpers';
import Login from '../src/vanrozgar/auth/Login';
import Signup from '../src/vanrozgar/auth/SignupBuyer';
import Header from '../src/vanrozgar/Header';
import Profile from '../src/vanrozgar/Profile';

let run=0,bad=0;
const ok=(name:string,cond:boolean,extra='')=>{run++;if(!cond)bad++;
  console.log(`  ${cond?'ok  ':'FAIL'} ${name}${extra?'  ['+extra+']':''}`)};

const ctx=(role='out',user:any={})=>({role,setRole(){},menu:false,setMenu(){},cat:'All',setCat(){},
  allP:false,setAllP(){},blk:'All',setBlk(){},srt:'Featured',setSrt(){},q:'',setQ(){},metric:'',setMetric(){},
  faq:-1,setFaq(){},jt:'',setJt(){},sel:'',setSel(){},toast(){},modal:null,setModal(){},openP(){},swapStart(){},
  reqs:[],setReqs(){},seller:{profile:null,products:[]} as any,setSeller:()=>'',user,setUser(){},
  theme:'light',toggleTheme(){},lang:'en',setLang(){},t:(s:string)=>s,hash:'#/',cur:''}) as any;

const page=(node:any,role='out',user:any={})=>render(h(Ctx.Provider,{value:ctx(role,user)},node));

console.log('\nThe top menu');
const names=NAV.map(n=>n[1]);
ok('no "Sell on VanRozgar"',!names.includes('Sell on VanRozgar'),names.join(', '));
for(const k of ['Home','Shop','Categories','Communities'])ok(`keeps ${k}`,names.includes(k));

/* The header asks the server who is logged in, so a server-render shows neither branch
   until that answer arrives. The branches themselves are read from the file instead. */
console.log('\nThe header');
const hd=page(h(Header));
ok('renders with nobody logged in',hd.includes('ti-shopping-cart'));
ok('no Log in button anywhere',!/>Log in</.test(hd));
const src=readFileSync('src/vanrozgar/Header.tsx','utf8');
const authBlock=src.slice(src.indexOf('hd-auth'),src.indexOf('navwrap'));
ok('logged out: one Sign up button',(authBlock.match(/<button/g)||[]).length===1,authBlock.includes("'Sign up'")?'Sign up':'?');
ok('logged out: no Log in button',!authBlock.includes("'Log in'"));
ok('logged in: the profile icon',src.includes('ti ti-user'));

console.log('\nThe login page');
const lg=page(h(Login));
ok('one box: Mobile number or email',lg.includes('Mobile number or email'));
ok('explains the two ways',lg.includes('A mobile number gets a one-time code'));
ok('no separate password box yet',!lg.includes('id="pw"'));
ok('no mention of admin',!/admin/i.test(lg));
ok('no team or admin login offered',!/team login|admin login|#\/admin/i.test(lg));
ok('links to Sign up',lg.includes('href="#/signup"'));

console.log('\nThe sign-up page');
const su=page(h(Signup));
ok('says Already have an account?',su.includes('Already have an account?'));
ok('links to Login',su.includes('href="#/login"'));
ok('no seller sign-up link',!su.includes('#/signup/seller'));
ok('no seller wording',!/sell/i.test(su.replace(/[^]*?<h3>/,'')) ,'');
for(const f of ['Your name','Email address','Mobile number','Password','Password again'])
  ok(`still asks for ${f}`,su.includes(f));

console.log('\nMy profile, logged in');
const pf=page(h(Profile),'buy',{name:'A',phone:'9000000001'});
ok('has a Log out button',pf.includes('Log out'));
ok('no admin link',!pf.includes('#/admin'));

console.log(`\n${run} checks run, ${bad} failed.\n`);
if(bad)process.exit(1);

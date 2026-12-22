/* Signing up and logging in with an email and a password made on this site. */
const store=new Map<string,string>();
const fake={getItem:(k:string)=>store.has(k)?store.get(k)!:null,setItem:(k:string,v:string)=>{store.set(k,String(v))},
  removeItem:(k:string)=>{store.delete(k)},clear:()=>store.clear(),key:()=>null,length:0};
(globalThis as any).localStorage=fake;(globalThis as any).sessionStorage=fake;

const {buyerApi,shopCatalogue,variantsOf}=await import('../src/vanrozgar/buyer/api');

let n=0,bad=0;
const ok=(what:string,cond:boolean,extra='')=>{n++;if(!cond)bad++;console.log(`  ${cond?'ok  ':'FAIL'} ${what}${extra?'  ['+extra+']':''}`)};
const refused=async(what:string,run:()=>Promise<unknown>,code:string,check?:(m:string)=>boolean)=>{
  try{await run();ok(what,false,'it went through')}
  catch(e:any){ok(what,e?.code===code&&(!check||check(e.message||'')),e?.code+': '+e?.message)}
};

console.log('\nBuyer accounts');
const p=shopCatalogue().all[0],v=variantsOf(p)[0];

/* Nobody is logged in yet. */
ok('nobody is logged in to begin with',(await buyerApi.me())===null);
await refused('the cart asks for a login first',()=>buyerApi.addToCart(p.slug,v.id,1),'not_logged_in');
await refused('the wishlist asks for a login first',()=>buyerApi.toggleWish(p.slug),'not_logged_in');

/* Logging in without having signed up. */
await refused('an email with no account is told to sign up first',
  ()=>buyerApi.logIn('nobody@example.com','whatever123'),'not_signed_up',
  m=>/sign up/i.test(m));

/* Signing up. */
await refused('a short password is refused',
  ()=>buyerApi.signUp({name:'Asha',email:'asha@example.com',password:'123'}),'weak_password');
await refused('an address that is not an email is refused',
  ()=>buyerApi.signUp({name:'Asha',email:'asha-at-example',password:'a-good-password'}),'bad_email');
const me=await buyerApi.signUp({name:'Asha Patel',email:'Asha@Example.com ',password:'a-good-password'});
ok('signing up logs them straight in',!!me&&me.email==='asha@example.com',me?.id);
ok('the name is kept for their orders',me.name==='Asha Patel');
await refused('the same email cannot sign up twice',
  ()=>buyerApi.signUp({name:'Asha',email:'asha@example.com',password:'another-password'}),'email_taken',
  m=>/log in/i.test(m));

/* The cart works once they are in. */
await buyerApi.addToCart(p.slug,v.id,1);
ok('now the cart works',(await buyerApi.cart()).length===1);

/* Logging out and back in. */
await buyerApi.logout();
ok('logging out leaves nobody logged in',(await buyerApi.me())===null);
ok('the cart shows nothing while logged out',(await buyerApi.cart()).length===0);
await refused('a wrong password is refused',
  ()=>buyerApi.logIn('asha@example.com','not-the-password'),'wrong_password');
const back=await buyerApi.logIn('asha@example.com','a-good-password');
ok('the right password lets them back in',back.id===me.id);
ok('their cart is waiting for them',(await buyerApi.cart()).length===1);

/* The password itself is never kept. */
ok('no password is written to the browser',!JSON.stringify(store.get('vr-seller-mock-v1')||'').includes('a-good-password'));

console.log(`\n${n} checks run, ${bad} failed.`);

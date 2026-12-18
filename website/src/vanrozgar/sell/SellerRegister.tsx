import {ReactNode,useEffect,useState} from 'react';
import {useApp} from '../store';
import Shell from '../auth/Shell';
import {Chips,Errs,Fw,Head,PHONE_MSG,Sel,Submit,Txt,phoneOk,pinOk,req,useForm} from '../auth/fields';
import {CAT_NAMES} from '../products';
import {STATES} from './states';
import {FOOD_CATEGORY,SellerProduct,SellerProfile,UNITS,accOk,compressImage,ifscOk,nextProductId,uniqueSlug,upiOk} from './sellerStore';
import './sell.css';

const STEPS=['Seller details','Product details'];
const Bar=({n}:{n:number})=><div className="sbar">{STEPS.map((t,i)=><div key={t} className={i<n?'on':''}><i></i>{t}</div>)}</div>;

/* A textarea in the same pill style as the other fields. */
function Area({f,id,label,opt,ph,hint}:{f:any,id:string,label:string,opt?:boolean,ph?:string,hint?:string}){
  const err=f.errs[id];
  return <Fw id={id} label={label} opt={opt} span err={err}>
    <div className="pill ta"><textarea id={id} rows={3} placeholder={ph} value={f.v[id]} onChange={e=>f.set(id)(e.target.value)} aria-invalid={!!err} aria-describedby={err?id+'-e':undefined}/></div>
    {hint&&<div className="hint">{hint}</div>}
  </Fw>;
}
/* A Yes / No pair. */
function YesNo({id,label,value,onPick}:{id:string,label:string,value:boolean,onPick:(b:boolean)=>void}){
  return <Fw id={id} label={label} span>
    <div className="row" role="group" aria-labelledby={id}>
      {[['Yes',true],['No',false]].map(([t,v])=><button key={t as string} type="button" id={v?id:undefined} className={`tc${value===v?' on':''}`} aria-pressed={value===v} onClick={()=>onPick(v as boolean)}>{t as string}</button>)}
    </div></Fw>;
}
const Note=({children}:{children:ReactNode})=><div className="note">{children}</div>;

export default function SellerRegister(){
  const a=useApp();
  const saved=a.seller.profile;
  /* Part A is asked once. A seller who already has a profile starts at Part B. */
  const [step,setStep]=useState(saved?2:1);
  const [done,setDone]=useState<SellerProduct|null>(null);
  const [photos,setPhotos]=useState<string[]>([]);
  const [busyPhotos,setBusyPhotos]=useState(false);
  const [saveErr,setSaveErr]=useState('');

  useEffect(()=>{if(a.role==='out'){a.toast('Log in to register your products.');location.hash='#/login'}},[a.role]);

  const f=useForm({
    /* Part A */
    fullName:saved?.fullName||a.user.name||'',phone:saved?.phone||a.user.phone||'',brand:saved?.brand||'',
    community:saved?.community||'',village:saved?.village||'',state:saved?.state||'',pincode:saved?.pincode||'',
    pickup:saved?.pickup||'',upi:saved?.upi||'',bankAcc:saved?.bankAcc||'',ifsc:saved?.ifsc||'',
    idProof:null as File|null,gst:saved?.gst||'',fssai:saved?.fssai||'',terms:!!saved,
    /* Part B */
    category:'',name:'',about:'',voice:null as File|null,material:'',colour:'',
    sizeL:'',sizeW:'',sizeH:'',weightG:'',price:'',mrp:'',stock:'',unit:'',
    madeToOrder:false,daysToMake:'',fragile:false,care:'',
    ingredients:'',shelfLife:'',packingDate:'',
  });
  if(a.role==='out')return null;
  const isFood=f.v.category===FOOD_CATEGORY;
  const move=(n:number)=>{setStep(n);scrollTo(0,0)};

  /* ---- Part A ---- */
  const nextFromA=()=>{
    const v=f.v,e:Errs={};
    req(e,'fullName',v.fullName);
    if(!phoneOk(v.phone))e.phone=PHONE_MSG;
    req(e,'community',v.community);
    req(e,'village',v.village);
    if(!v.state)e.state='Choose your state.';
    if(!pinOk(v.pincode))e.pincode='Enter a 6-digit PIN code.';
    req(e,'pickup',v.pickup);
    /* UPI or a bank account: one of the two is needed */
    const hasBank=v.bankAcc.trim()||v.ifsc.trim();
    if(!v.upi.trim()&&!hasBank)e.upi='Enter a UPI ID, or fill in your bank account and IFSC below.';
    else if(v.upi.trim()&&!upiOk(v.upi))e.upi='Enter a UPI ID in the form name@bank.';
    if(hasBank){
      if(!accOk(v.bankAcc))e.bankAcc='Enter the account number (9 to 18 digits).';
      if(!ifscOk(v.ifsc))e.ifsc='Enter a valid IFSC, for example SBIN0001234.';
    }
    if(!v.terms)e.terms='Please agree to continue.';
    if(f.focusFirst(e))return;
    move(2);
  };

  /* ---- photos ---- */
  const addPhotos=async(files:File[])=>{
    const room=8-photos.length;
    if(room<=0){f.setErrs(p=>({...p,photos:'You can upload up to 8 photos.'}));return}
    setBusyPhotos(true);
    const next:string[]=[];
    for(const file of files.slice(0,room)){
      if(!file.type.startsWith('image/')){f.setErrs(p=>({...p,photos:'Photos must be jpg or png files.'}));continue}
      try{next.push(await compressImage(file))}catch(err:any){f.setErrs(p=>({...p,photos:err.message}))}
    }
    setBusyPhotos(false);
    if(next.length){setPhotos(p=>[...p,...next]);f.clear('photos')}
  };
  const movePhoto=(i:number,d:number)=>setPhotos(p=>{const n=[...p],j=i+d;if(j<0||j>=n.length)return p;[n[i],n[j]]=[n[j],n[i]];return n});

  /* ---- Part B ---- */
  const validateB=()=>{
    const v=f.v,e:Errs={};
    if(!v.category)e.category='Choose a category.';
    req(e,'name',v.name);
    if(photos.length<3)e.photos='Add at least 3 photos.';
    if(v.about.trim().length<20)e.about='Tell buyers a little more (at least 20 letters).';
    req(e,'material',v.material);
    (['sizeL','sizeW','sizeH'] as const).forEach(k=>{if(!(+v[k]>0))e[k]='Required.'});
    if(!(+v.weightG>0))e.weightG='Enter the weight with packing, in grams.';
    if(!(+v.price>0))e.price="Enter the amount you want to receive.";
    if(!(+v.mrp>0))e.mrp='Enter the MRP.';
    else if(+v.mrp<+v.price)e.mrp='MRP cannot be less than your price.';
    if(!(+v.stock>0))e.stock='Enter how many you have.';
    if(!v.unit)e.unit='Choose a unit.';
    if(v.madeToOrder&&!(+v.daysToMake>0))e.daysToMake='Enter how many days it takes to make.';
    if(isFood){
      req(e,'ingredients',v.ingredients);
      req(e,'shelfLife',v.shelfLife);
      req(e,'packingDate',v.packingDate);
      if(!f.v.fssai.trim())e.fssai='Food sellers need an FSSAI number. Go back and add it.';
    }
    return e;
  };

  const build=(sellerId:string,own:SellerProduct[]):SellerProduct=>{
    const v=f.v;
    return {
      /* filled in automatically, never asked for */
      id:nextProductId(own),sellerId,createdAt:new Date().toISOString(),status:'pending',
      slug:uniqueSlug(v.name,own),
      category:v.category,name:v.name.trim(),images:photos,
      about:v.about.trim(),voiceNoteName:v.voice?.name||'',
      material:v.material.trim(),colour:v.colour.trim(),
      sizeL:+v.sizeL,sizeW:+v.sizeW,sizeH:+v.sizeH,weightG:+v.weightG,
      price:+v.price,mrp:+v.mrp,stock:+v.stock,unit:v.unit,
      madeToOrder:v.madeToOrder,daysToMake:v.madeToOrder?+v.daysToMake:null,
      fragile:v.fragile,care:v.care.trim(),
      ingredients:isFood?v.ingredients.trim():'',shelfLife:isFood?v.shelfLife.trim():'',packingDate:isFood?v.packingDate:'',
    };
  };

  const profileFrom=(v:any):SellerProfile=>({
    fullName:v.fullName.trim(),phone:v.phone,brand:v.brand.trim(),community:v.community.trim(),
    village:v.village.trim(),state:v.state,pincode:v.pincode,pickup:v.pickup.trim(),
    upi:v.upi.trim(),bankAcc:v.bankAcc.trim(),ifsc:v.ifsc.trim().toUpperCase(),
    idProofName:v.idProof?.name||saved?.idProofName||'',gst:v.gst.trim(),fssai:v.fssai.trim(),
    createdAt:saved?.createdAt||new Date().toISOString(),
  });

  /* `again` keeps the seller on the form with an empty Part B. */
  const send=(again:boolean)=>{
    const e=validateB();
    if(f.focusFirst(e))return;
    setSaveErr('');
    f.submit('seller-product',{},()=>{
      const profile=profileFrom(f.v);
      const made=build(profile.phone||'seller',a.seller.products);
      const err=a.setSeller(()=>({profile,products:[made,...a.seller.products]}));
      if(err){setSaveErr(err);return}
      /* Part A is saved, so the account is a seller from now on. */
      a.setRole('sell');
      if(!a.user.name&&f.v.fullName)a.setUser({...a.user,name:f.v.fullName.trim(),phone:f.v.phone});
      if(again){
        ['category','name','about','material','colour','sizeL','sizeW','sizeH','weightG','price','mrp','stock','unit','daysToMake','care','ingredients','shelfLife','packingDate'].forEach(k=>f.set(k)(''));
        f.set('madeToOrder')(false);f.set('fragile')(false);f.set('voice')(null);
        setPhotos([]);setSaveErr('');
        a.toast('Product sent for review. Add the next one.');
        scrollTo(0,0);
      }else setDone(made);
    });
  };

  /* ---- success ---- */
  if(done)return <Shell>
    <div className="ok"><i className="ti ti-check"></i></div>
    <h3>Thank you!</h3>
    <span className="chip2">Pending review</span>
    <div style={{color:'#C7D3B6',margin:'10px 0'}}>Our team will check and list your product within 2–3 days.</div>
    <Note><b style={{display:'block',fontWeight:500,marginBottom:4}}>{done.name}</b>Product ID {done.id} · {done.images.length} photos · ₹{done.mrp.toLocaleString('en-IN')}</Note>
    <button type="button" className="btn" onClick={()=>{setDone(null);setPhotos([]);['category','name','about','material','colour','sizeL','sizeW','sizeH','weightG','price','mrp','stock','unit','daysToMake','care','ingredients','shelfLife','packingDate'].forEach(k=>f.set(k)(''));f.set('madeToOrder')(false);f.set('fragile')(false);move(2)}}>Add another product</button>
    <button type="button" className="btn o" onClick={()=>{location.hash='#/profile'}}>Back to profile</button>
    <div className="center"><a className="lk" href="#/sell/products">See my products</a></div>
  </Shell>;

  /* ---- Part A ---- */
  if(step===1)return <Shell>
    <Head title="Seller details" sub="Asked once. Your next product will go straight to the product form." back="#/profile"/>
    <Bar n={1}/>
    <div className="f2">
      <Txt f={f} id="fullName" label="Full name" span/>
      <Fw id="phone" label="Mobile (WhatsApp)" err={f.errs.phone} span>
        <div className="pill"><span className="pre">+91</span>
          <input id="phone" type="tel" inputMode="numeric" maxLength={10} placeholder="10-digit number" value={f.v.phone} onChange={e=>f.set('phone')(e.target.value.replace(/\D/g,''))} aria-invalid={!!f.errs.phone} aria-describedby={f.errs.phone?'phone-e':undefined}/></div>
      </Fw>
      <Txt f={f} id="brand" label="SHG / brand name" opt span/>
      <Txt f={f} id="community" label="Tribe / community" span/>
      <Txt f={f} id="village" label="Village, Taluka, District" span/>
      <Sel f={f} id="state" label="State" options={STATES}/>
      <Txt f={f} id="pincode" label="Pincode" im max={6} ph="6 digits"/>
    </div>
    <Area f={f} id="pickup" label="Pickup address" ph="Where should we collect the parcel from?"/>

    <div className="pc"><label style={{marginTop:14}}>How you want to be paid</label>
      <Txt f={f} id="upi" label="UPI ID" span ph="name@bank"/>
      <div className="hint">Or give a bank account instead.</div>
      <div className="f2"><Txt f={f} id="bankAcc" label="Bank account number" opt im max={18}/><Txt f={f} id="ifsc" label="IFSC" opt ph="SBIN0001234"/></div>
    </div>

    <div className="pc"><label style={{marginTop:14}}>Papers (optional)</label>
      <Fw id="idProof" label="ID proof photo" opt span err={f.errs.idProof}>
        <label className="file" htmlFor="idProof" style={{margin:0}}><i className="ti ti-upload"></i><span>{f.v.idProof?.name||'Choose a photo (jpg or png)'}</span></label>
        <input id="idProof" type="file" className="sr" accept="image/jpeg,image/png" onChange={e=>{const x=e.target.files?.[0];if(x)f.set('idProof')(x)}}/>
        <div className="hint">Please mask your Aadhaar: show the last 4 digits only.</div>
      </Fw>
      <div className="f2"><Txt f={f} id="gst" label="GST number" opt/><Txt f={f} id="fssai" label="FSSAI number" opt/></div>
      <div className="hint">FSSAI is needed only if you sell food.</div>
    </div>

    <label className="chk"><input type="checkbox" id="terms" checked={!!f.v.terms} onChange={e=>f.set('terms')(e.target.checked)} aria-invalid={!!f.errs.terms}/>
      <span>I agree to the <a href="#/terms" target="_blank" rel="noopener" style={{color:'inherit',textDecoration:'underline'}}>terms of use</a>, the commission on each sale and the return rules.</span></label>
    {f.errs.terms&&<div className="e" role="alert">{f.errs.terms}</div>}
    <button type="button" className="btn" onClick={nextFromA}>Continue to product details</button>
  </Shell>;

  /* ---- Part B ---- */
  return <Shell>
    <Head title="Product details" sub="Tell buyers what you have made." back={saved?'#/profile':()=>move(1)}/>
    <Bar n={2}/>

    <Fw id="category" label="Category" span err={f.errs.category}>
      <Chips id="category" options={CAT_NAMES} value={f.v.category} onPick={f.set('category')}/>
    </Fw>
    <Txt f={f} id="name" label="Product name" span/>

    <Fw id="photos" label="Photos" span err={f.errs.photos}>
      <label className="file" htmlFor="photos" style={{margin:0}}><i className="ti ti-camera"></i><span>{busyPhotos?'Getting photos ready...':`Add photos (${photos.length} of 8, at least 3)`}</span></label>
      <input id="photos" type="file" className="sr" accept="image/jpeg,image/png" multiple onChange={e=>{const l=Array.from(e.target.files||[]);e.target.value='';if(l.length)addPhotos(l)}}/>
      <div className="hint">1 on a plain background, 1 close-up, 1 showing the size. Photos are made smaller before they are saved.</div>
      {photos.length>0&&<div className="ph-g">{photos.map((src,i)=><div key={i} className="ph">
        <img src={src} alt={`Photo ${i+1}`}/>
        {i===0&&<span className="ph-c">Cover</span>}
        <div className="ph-b">
          <button type="button" aria-label="Move left" disabled={i===0} onClick={()=>movePhoto(i,-1)}><i className="ti ti-chevron-left"></i></button>
          <button type="button" aria-label={`Remove photo ${i+1}`} onClick={()=>setPhotos(p=>p.filter((_,j)=>j!==i))}><i className="ti ti-trash"></i></button>
          <button type="button" aria-label="Move right" disabled={i===photos.length-1} onClick={()=>movePhoto(i,1)}><i className="ti ti-chevron-right"></i></button>
        </div></div>)}</div>}
    </Fw>

    <Area f={f} id="about" label="What is it, and how is it made?" ph="For example: hand-woven on a bamboo frame, dyed with natural colours, takes two days to make."/>
    <Fw id="voice" label="Voice note" opt span err={f.errs.voice}>
      <label className="file" htmlFor="voice" style={{margin:0}}><i className="ti ti-microphone"></i><span>{f.v.voice?.name||'Add a voice note instead of writing (optional)'}</span></label>
      <input id="voice" type="file" className="sr" accept="audio/*" onChange={e=>{const x=e.target.files?.[0];if(x)f.set('voice')(x)}}/>
    </Fw>

    <div className="f2"><Txt f={f} id="material" label="Material" ph="Bamboo, brass, cotton..."/><Txt f={f} id="colour" label="Colour" opt/></div>

    <label style={{marginTop:14}}>Size (cm)</label>
    <div className="f3">
      <Txt f={f} id="sizeL" label="Length" im/><Txt f={f} id="sizeW" label="Width" im/><Txt f={f} id="sizeH" label="Height" im/>
    </div>
    <Txt f={f} id="weightG" label="Weight with packing (grams)" im span/>

    <div className="pc"><label style={{marginTop:14}}>Price and stock</label>
      <div className="f2">
        <Txt f={f} id="price" label="Your price ₹" im pre="₹"/>
        <Txt f={f} id="mrp" label="MRP ₹" im pre="₹"/>
      </div>
      <div className="hint">Your price is what you receive. The MRP is what the buyer pays, and cannot be lower.</div>
      <div className="f2"><Txt f={f} id="stock" label="Stock available" im/><Sel f={f} id="unit" label="Unit" options={UNITS}/></div>
    </div>

    <YesNo id="madeToOrder" label="Made to order?" value={f.v.madeToOrder} onPick={f.set('madeToOrder')}/>
    {f.v.madeToOrder&&<Txt f={f} id="daysToMake" label="Days to make" im span/>}
    <YesNo id="fragile" label="Fragile?" value={f.v.fragile} onPick={f.set('fragile')}/>
    <Txt f={f} id="care" label="Care instructions" opt span ph="Wipe with a dry cloth, keep away from water..."/>

    {isFood&&<div className="pc"><label style={{marginTop:14}}>Food details</label>
      <Area f={f} id="ingredients" label="Ingredients"/>
      <div className="f2"><Txt f={f} id="shelfLife" label="Shelf life" ph="6 months"/><Txt f={f} id="packingDate" label="Packing date" type="date"/></div>
      {f.errs.fssai&&<div className="e" role="alert">{f.errs.fssai}</div>}
    </div>}

    <Note>Your product goes to our team for review. It appears in the shop once it is approved.</Note>
    {saveErr&&<div className="e" role="alert">{saveErr}</div>}
    <Submit busy={f.busy} label="Submit for review" onClick={()=>send(false)}/>
    <button type="button" className="btn o" disabled={f.busy} onClick={()=>send(true)}>Save &amp; add next product</button>
  </Shell>;
}

import {useEffect,useState} from 'react';
import {sellerApi} from './api';
import {CATEGORIES} from './config';
import {AttrDef,attributesFor,sizeLine,suggestAttributes} from './attributes';

import type {LegalDetails,Product,Variant} from './types';
import {Chip,ErrBox,LiveCamera,Loading,SellerPage,go,rs,useAction} from './ui';

/* --- mock AI. Each one is a single call the backend can later make real. --- */
const sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms));
const aiWrite=async(name:string,words:string)=>{await sleep(900);
  if(!words.trim())throw new Error('Say a few words about the product first, then ask again.');
  return {description:`${name||'This piece'} is made by hand. ${words.trim().replace(/\s+/g,' ')}. Each piece is a little different, because it is made one at a time.`,
    tags:[name.split(' ')[0]||'handmade','handmade','artisan','India'].filter(Boolean)}};
const aiCategory=async(name:string)=>{await sleep(700);
  const n=name.toLowerCase();
  const hit=CATEGORIES.find(c=>c!=='Other'&&c.toLowerCase().split(/[,&]/).some(w=>w.trim()&&n.includes(w.trim().split(' ')[0])));
  return hit||'Home Decor & Showpieces'};
const aiClean=async(url:string)=>{await sleep(1100);return url};

type Ph={id:string,url:string,kind:'upload'|'live'};
const MAX=4;

/* A phone photo can be 5 MB; saved as it is, five of them fill the browser's storage.
   Each photo is made at most 1000 px on its longest side and saved as a JPEG (about 100-200 KB). */
function shrinkPhoto(f:File,max=1000):Promise<string>{
  return new Promise((ok,bad)=>{
    const src=URL.createObjectURL(f),img=new Image();
    img.onload=()=>{
      const k=Math.min(1,max/Math.max(img.width,img.height));
      const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
      const g=c.getContext('2d');if(!g){URL.revokeObjectURL(src);bad(new Error('no canvas'));return}
      g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);
      URL.revokeObjectURL(src);ok(c.toDataURL('image/jpeg',0.78))};
    img.onerror=()=>{URL.revokeObjectURL(src);bad(new Error('bad image'))};
    img.src=src})}

export default function AddProduct({id}:{id?:string}){
  return <SellerPage tab="products" needApproved title={id?'Edit product':'Add a product'}
    sub="Four simple steps. Finish one to open the next.">
    {()=><Form id={id}/>}</SellerPage>;
}

/* Plain form state, nothing kept between visits. Also removes copies older versions kept. */
function useBlankForm<T extends Record<string,any>>(init:T){
  const [v,setV]=useState<T>(()=>{try{for(const k of Object.keys(sessionStorage))
    if(k.startsWith('vr-draft-add-product'))sessionStorage.removeItem(k)}catch{}return init});
  const set=(k:keyof T)=>(x:any)=>setV(p=>({...p,[k]:x}));
  return {v,setV,set,clear:()=>{}};
}

function Form({id}:{id?:string}){
  /* No saved copy: every visit to this form starts blank (an edit loads the product below). */
  const d=useBlankForm({name:'',words:'',description:'',tags:[] as string[],
    category:'',otherCategory:'',sellerAmount:'',stockType:'ready' as 'ready'|'single',
    sizeText:'',weightGrams:'',stock:'1',attrs:{} as Record<string,string>,legal:{noWildAnimalParts:false} as LegalDetails});
  const {v,set,setV}=d;
  const [photos,setPhotos]=useState<Ph[]>([]);
  const [cam,setCam]=useState(false);
  const [variants,setVariants]=useState<Variant[]>([{id:'v1',stock:1}]);
  const [step,setStep]=useState(1);
  const [defs,setDefs]=useState<AttrDef[]>([]);
  const [suggesting,setSuggesting]=useState(false);
  const [errs,setErrs]=useState<Record<string,string>>({});
  const [ai,setAi]=useState({busy:'',err:''});
  const [loading,setLoading]=useState(!!id);
  const act=useAction();

  useEffect(()=>{if(!id)return;let on=true;
    sellerApi.getProduct(id).then(p=>{if(!on)return;
      setV(x=>({...x,name:p.name,description:p.description,tags:p.tags,category:p.category,
        otherCategory:p.otherCategory||'',sellerAmount:String(p.sellerAmount||''),stockType:p.stockType,
        sizeText:p.sizeText||'',weightGrams:String(p.weightGrams||''),legal:p.legal,
        attrs:p.attributes||{},stock:String(p.variants.reduce((a,b)=>a+(Number(b.stock)||0),0)||1)}));
      setPhotos(p.photos.map(x=>({id:x.id,url:x.url,kind:x.kind})));setVariants(p.variants);
    }).catch(()=>{}).finally(()=>{if(on)setLoading(false)});
    return()=>{on=false}},[id]);

  const uploads=photos.filter(p=>p.kind==='upload'),live=photos.find(p=>p.kind==='live');
  const cat=v.category;
  const setLegal=(k:keyof LegalDetails)=>(x:any)=>set('legal')({...v.legal,[k]:x});

  const addFiles=(files:FileList|null)=>{
    const list=Array.from(files||[]).slice(0,MAX-uploads.length);
    list.forEach(f=>{
      if(!/^image\/(jpeg|png|webp)$/.test(f.type)){setErrs(p=>({...p,photos:'Use jpg, png or webp photos.'}));return}
      if(f.size>5*1024*1024){setErrs(p=>({...p,photos:'Each photo must be 5 MB or less.'}));return}
      shrinkPhoto(f).then(url=>setPhotos(p=>[...p,{id:'u'+Date.now()+Math.random(),url,kind:'upload'}]))
        .catch(()=>setErrs(p=>({...p,photos:'This photo could not be read. Try another one.'})));
    });
    setErrs(p=>({...p,photos:''}));
  };

  /* ---- what each category must ask (PDF 2.3 step 4) ---- */
  const needs=(c:string)=>({
    food:c==='Food & Forest Produce',toy:c==='Toys, Dolls & Gifts',
    jewel:c==='Jewellery & Accessories',leather:c==='Textiles, Clothing & Footwear'||c==='Bags, Baskets & Natural Fibre',
    kitchen:c==='Kitchen & Dining',material:c!==''&&c!=='Food & Forest Produce'&&c!=='Toys, Dolls & Gifts',
  });
  const n=needs(cat);

  /* ---- step 3: the questions for this category. The AI reads the photos and the name,
     fills what it can, and the seller checks every answer. ---- */
  useEffect(()=>{
    if(step!==3||!cat)return;
    const base=attributesFor(cat,v.name);setDefs(base);
    let on=true;setSuggesting(true);
    suggestAttributes(cat,v.name,uploads.map(p=>p.url)).then(r=>{if(!on)return;
      setDefs(r.attributes);
      const filled={...r.values,...Object.fromEntries(Object.entries(v.attrs||{}).filter(([,x])=>String(x).trim()))};
      set('attrs')(filled);
    }).catch(()=>{}).finally(()=>{if(on)setSuggesting(false)});
    return()=>{on=false};
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  },[step,cat]);
  const setAttr=(k:string,x:string)=>{set('attrs')({...v.attrs,[k]:x});setErrs(p=>({...p,['a-'+k]:''}))};

  const errors=():Record<string,string>=>{
    const e:Record<string,string>={};
    if(uploads.length<MAX)e.photos=`Add ${MAX} photos from different angles. You have ${uploads.length}.`;
    else if(!live)e.photos='Take the live photo with the camera.';
    if(!v.name.trim())e.name='Type the product name.';
    if(!cat)e.category='Choose a category.';
    if(cat==='Other'&&!v.otherCategory.trim())e.otherCategory='Type the category.';
    if(!v.description.trim())e.description='Write a few lines about the product.';
    for(const a of defs)if(!String(v.attrs?.[a.key]||'').trim())e['a-'+a.key]=`Please fill in ${a.label.toLowerCase()}.`;
    if(v.stockType==='ready'&&!(Number(v.stock)>0))e.stock='Enter how many pieces you have.';
    if(!(Number(v.weightGrams)>0))e.weightGrams='The weight is needed to work out the delivery charge.';
    if(!v.legal.noWildAnimalParts)e.noWild='Please tick this box. It is required for every product.';
    const L=v.legal,mat=String(v.attrs?.material||'');
    if(n.jewel&&/gold|silver/i.test(mat)&&!L.hallmarkDetails?.trim())e.hallmarkDetails='Gold and silver need hallmark details.';
    if(n.leather&&/leather/i.test(mat)&&!L.leatherAnimal?.trim())e.leatherAnimal='For leather, say which animal it comes from.';
    if(n.kitchen&&L.foodSafe===undefined)e.foodSafe='Say whether it is safe for food use.';
    if(n.food){
      if(!L.fssaiNumber?.trim())e.fssaiNumber='Food needs your FSSAI number.';
      if(!L.ingredients?.trim())e.ingredients='List what is inside.';
      if(!L.vegOrNonVeg)e.vegOrNonVeg='Say veg or non-veg.';
      if(!L.netWeight?.trim())e.netWeight='Give the net weight.';
      if(!L.packingDate)e.packingDate='Give the packing date.';
      if(!L.bestBefore)e.bestBefore='Give the best before date.';
    }
    if(n.toy&&L.isChildrensToy&&!(L.bisLicenceNumber||L.artisanCardNumber||L.giAuthorisedUserNumber))
      e.toy='For a children\u2019s toy give a BIS licence number, an artisan card number or a GI authorised-user number.';
    if(!(Number(v.sellerAmount)>0))e.sellerAmount='Type your price for one piece.';
    return e;
  };
  const STEP_OF=(k:string)=>k==='photos'?1:['name','category','otherCategory','description'].includes(k)?2:k==='sellerAmount'?4:3;
  /* Checks the steps up to `upto`; shows what is missing and jumps to it. */
  const check=(upto:number)=>{
    const all=errors();
    const e=Object.fromEntries(Object.entries(all).filter(([k])=>STEP_OF(k)<=upto));
    setErrs(e);
    const k=Object.keys(e)[0];
    if(k){setStep(STEP_OF(k));setTimeout(()=>document.getElementById(k)?.scrollIntoView({block:'center'}),0)}
    return !k;
  };
  const next=()=>{if(check(step)){setStep(step+1);window.scrollTo({top:0,behavior:'smooth'})}};

  const save=(status:'draft'|'waiting')=>{
    if(status==='waiting'&&!check(4))return;
    if(status==='draft'&&!v.name.trim()){setErrs({name:'Type the product name.'});setStep(2);return}
    const attrs:Record<string,string>=Object.fromEntries(Object.entries(v.attrs||{}).map(([k,x])=>[k,String(x).trim()]).filter(([,x])=>x));
    const stock=v.stockType==='single'?1:Number(v.stock)||0;
    const payload:Partial<Product>&{id?:string}={
      id,name:v.name.trim(),description:v.description.trim(),tags:v.tags,
      category:cat,otherCategory:cat==='Other'?v.otherCategory.trim():undefined,
      photos:photos.map(p=>({id:p.id,url:p.url,kind:p.kind})),
      legal:{...v.legal,material:attrs.material||v.legal.material},sellerAmount:Number(v.sellerAmount)||0,
      stockType:v.stockType,variants:[{...variants[0],colour:attrs.colour,size:attrs.size,stock}],
      attributes:attrs,sizeText:sizeLine(defs,attrs)||undefined,weightGrams:Number(v.weightGrams)||0,
    };
    act.run(()=>sellerApi.saveProduct(payload,status),()=>{d.clear();go('#/profile/sell/products')},
      status==='draft'?'Saved as a draft.':'Sent to the team for approval.');
  };

  const askAi=async(what:'write'|'category'|'clean')=>{
    setAi({busy:what,err:''});
    try{
      if(what==='write'){const r=await aiWrite(v.name,v.words);
        if(confirm('Use this text?\n\n'+r.description))
          {set('description')(r.description);set('tags')(r.tags)}}
      if(what==='category'){const c=await aiCategory(v.name);
        if(confirm(`We think this is "${c}". Use it?`))set('category')(c)}
      if(what==='clean'){
        const nextP=await Promise.all(photos.map(async p=>p.kind==='upload'?{...p,url:await aiClean(p.url)}:p));
        if(confirm('The photos have been cleaned. Keep them?'))setPhotos(nextP)}
    }catch(e:any){setAi({busy:'',err:e?.message||'That did not work. Please try again.'});return}
    setAi({busy:'',err:''});
  };

  if(loading)return <Loading what="Opening the product"/>;

  const E=(k:string)=>errs[k]?<div className="sl-e" role="alert">{errs[k]}</div>:null;
  const F=({k,label,type='text',im,ph}:{k:string,label:string,type?:string,im?:boolean,ph?:string})=>
    <div><label htmlFor={k}>{label}</label>
      <input id={k} type={type} placeholder={ph} inputMode={im?'numeric':undefined} value={(v as any)[k]}
        onChange={e=>{set(k as any)(im?e.target.value.replace(/\D/g,''):e.target.value);setErrs(p=>({...p,[k]:''}))}}/>
      {E(k)}</div>;
  const LF=({k,label,type='text',ph}:{k:keyof LegalDetails,label:string,type?:string,ph?:string})=>
    <div><label htmlFor={k}>{label}</label>
      <input id={k} type={type} placeholder={ph} value={String(v.legal[k]??'')}
        onChange={e=>{setLegal(k)(e.target.value);setErrs(p=>({...p,[k]:''}))}}/>
      {E(k)}</div>;
  const STEPS=['Photos','Basic details','Product details','Price'];
  const Nav=({last}:{last?:boolean})=><div className="row ap-nav">
    {step>1&&<button type="button" className="b2" onClick={()=>setStep(step-1)}><i className="ti ti-arrow-left"></i> Back</button>}
    {!last&&<button type="button" className="b1" onClick={next}>Continue <i className="ti ti-arrow-right"></i></button>}
    {last&&<button type="button" className="b1" disabled={act.busy} onClick={()=>save('waiting')}>{act.busy?'Sending...':'Send for approval'}</button>}
    <button type="button" className="b2" disabled={act.busy} onClick={()=>save('draft')}>Save as a draft</button>
  </div>;

  return <div className="sl-f">
    <ol className="ap-steps">{STEPS.map((t,i)=><li key={t} className={i+1===step?'now':i+1<step?'done':''}>
      <button type="button" disabled={i+1>step} onClick={()=>setStep(i+1)}>
        <span>{i+1<step?<i className="ti ti-check"></i>:i+1}</span>{t}</button></li>)}</ol>

    {step===1&&<div className="sl-card"><h3>Step 1. Product photos</h3>
      <p className="sub">Four photos, each from a different side, and one live photo taken with the camera here.</p>
      <div className="sl-ph" id="photos">
        {Array.from({length:MAX}).map((_,i)=>{const p=uploads[i];
          return <figure key={'u'+i}>{p?<><img src={p.url} alt={`Photo ${i+1}`}/>
            <button type="button" className="x" aria-label="Remove this photo" onClick={()=>setPhotos(x=>x.filter(q=>q.id!==p.id))}>&times;</button></>
            :<span><i className="ti ti-photo"></i><br/>Photo {i+1}</span>}</figure>})}
        <figure className={live?'sl-live':''}>{live?<><img src={live.url} alt="Live photo"/>
          <button type="button" className="x" aria-label="Remove the live photo" onClick={()=>setPhotos(x=>x.filter(q=>q.kind!=='live'))}>&times;</button></>
          :<span><i className="ti ti-camera"></i><br/>Live photo</span>}</figure>
      </div>
      <div className="row" style={{gap:8,marginTop:10,flexWrap:'wrap'}}>
        <label className="b2" style={{cursor:'pointer',display:'inline-flex',alignItems:'center',gap:6,minHeight:44,padding:'0 14px',borderRadius:9}}>
          <i className="ti ti-upload"></i> Upload photos
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr"
            disabled={uploads.length>=MAX} onChange={e=>{addFiles(e.target.files);e.currentTarget.value=''}}/></label>
        <button type="button" className="b1" onClick={()=>setCam(true)}><i className="ti ti-camera"></i> {live?'Take it again':'Take the live photo'}</button>
        <button type="button" className="b2" disabled={!photos.length||ai.busy==='clean'} onClick={()=>askAi('clean')}>
          {ai.busy==='clean'?'Cleaning...':'Clean up the photos'}</button>
      </div>
      {E('photos')}
      {ai.err&&<ErrBox msg={ai.err}/>}
      <Nav/>
    </div>}

    {step===2&&<div className="sl-card"><h3>Step 2. Basic details</h3>
      <div className="sl-f">
        {F({k:'name',label:'Product name',ph:'e.g. Round bamboo fruit basket'})}
        <div><label htmlFor="category">Product category</label>
          <select id="category" value={cat} onChange={e=>{set('category')(e.target.value);set('attrs')({});setErrs(p=>({...p,category:''}))}}>
            <option value="">Choose</option>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select>
          {E('category')}</div>
        {cat==='Other'&&F({k:'otherCategory',label:'Type the category',ph:'e.g. Musical instruments'})}
        <button type="button" className="b2" disabled={ai.busy==='category'||!v.name.trim()} onClick={()=>askAi('category')}>
          {ai.busy==='category'?'Thinking...':'Not sure? Suggest a category'}</button>
        <div><label htmlFor="words">A few words about it</label>
          <input id="words" value={v.words} placeholder="e.g. bamboo basket, two colours, takes three days" onChange={e=>set('words')(e.target.value)}/></div>
        <button type="button" className="b2" disabled={ai.busy==='write'} onClick={()=>askAi('write')}>
          {ai.busy==='write'?'Writing...':'Write the description for me'}</button>
        <div><label htmlFor="description">Product description</label>
          <textarea id="description" value={v.description} placeholder="e.g. A round basket woven by hand from split bamboo. Light and strong, good for fruit or bread."
            onChange={e=>{set('description')(e.target.value);setErrs(p=>({...p,description:''}))}}/>
          {E('description')}</div>
        {v.tags.length>0&&<div className="row" style={{gap:6,flexWrap:'wrap'}}>{v.tags.map((t:string)=><span key={t} className="sl-chip sl-n">{t}</span>)}</div>}
      </div>
      <Nav/>
    </div>}

    {step===3&&<div className="sl-card"><h3>Step 3. Product details for {cat==='Other'?v.otherCategory||'this product':cat}</h3>
      <p className="sub">{suggesting?'Looking at your photos…':'We filled in what we could see in your photos. Please check every answer and correct it if needed.'}</p>
      <div className="ap-attrs">{defs.map(a=><div key={a.key}>
        <label htmlFor={'a-'+a.key}>{a.label}{a.unit?` (${a.unit})`:''}</label>
        {a.type==='select'
          ?<select id={'a-'+a.key} value={v.attrs?.[a.key]||''} onChange={e=>setAttr(a.key,e.target.value)}>
            <option value="">Choose</option>{a.options!.map(o=><option key={o}>{o}</option>)}</select>
          :<input id={'a-'+a.key} inputMode={a.type==='number'?'decimal':undefined} placeholder={a.ph}
            value={v.attrs?.[a.key]||''} onChange={e=>setAttr(a.key,a.type==='number'?e.target.value.replace(/[^0-9.]/g,''):e.target.value)}/>}
        {E('a-'+a.key)}</div>)}</div>

      <h3 style={{marginTop:18}}>Stock</h3>
      <div className="sl-yn">
        <button type="button" className={v.stockType==='ready'?'on':''} onClick={()=>set('stockType')('ready')}>Ready stock</button>
        <button type="button" className={v.stockType==='single'?'on':''} onClick={()=>{set('stockType')('single');set('stock')('1')}}>Only one piece</button>
      </div>
      <div className="ap-attrs" style={{marginTop:10}}>
        {v.stockType==='ready'&&F({k:'stock',label:'Stock quantity (pieces)',im:true,ph:'e.g. 10'})}
        {F({k:'weightGrams',label:'Packed weight (grams)',im:true,ph:'e.g. 450'})}
      </div>

      <div className="sl-f" style={{marginTop:12}}>
        {n.jewel&&/gold|silver/i.test(v.attrs?.material||'')&&LF({k:'hallmarkDetails',label:'Hallmark details',ph:'e.g. BIS 925 HUID AB12CD'})}
        {n.leather&&/leather/i.test(v.attrs?.material||'')&&LF({k:'leatherAnimal',label:'Which animal does the leather come from?',ph:'e.g. Goat'})}
        {n.kitchen&&<div><label htmlFor="foodSafe">Is it safe for food use?</label>
          <div className="sl-yn" id="foodSafe">
            <button type="button" className={v.legal.foodSafe===true?'on':''} onClick={()=>setLegal('foodSafe')(true)}>Yes</button>
            <button type="button" className={v.legal.foodSafe===false?'on':''} onClick={()=>setLegal('foodSafe')(false)}>No</button></div>
          {E('foodSafe')}</div>}
        {n.toy&&<>
          <div><label htmlFor="isChildrensToy">Is this a children&rsquo;s toy?</label>
            <div className="sl-yn" id="isChildrensToy">
              <button type="button" className={v.legal.isChildrensToy===true?'on':''} onClick={()=>setLegal('isChildrensToy')(true)}>Yes</button>
              <button type="button" className={v.legal.isChildrensToy===false?'on':''} onClick={()=>setLegal('isChildrensToy')(false)}>No</button></div></div>
          {v.legal.isChildrensToy&&<><div className="sl-help">Give any one of these three.</div>
            {LF({k:'bisLicenceNumber',label:'BIS licence number (with ISI mark)',ph:'e.g. CM/L-1234567'})}
            {LF({k:'artisanCardNumber',label:'Artisan card number',ph:'e.g. MH/1234/2020'})}
            {LF({k:'giAuthorisedUserNumber',label:'GI authorised-user number',ph:'e.g. AU/123/GI/45/1234'})}
            {errs.toy&&<div className="sl-e" role="alert" id="toy">{errs.toy}</div>}</>}</>}
        {n.food&&<>
          {LF({k:'fssaiNumber',label:'Your FSSAI number',ph:'e.g. 12345678901234'})}
          {LF({k:'ingredients',label:'What is inside?',ph:'e.g. Mahua flower, jaggery'})}
          <div><label htmlFor="vegOrNonVeg">Veg or non-veg?</label>
            <div className="sl-yn" id="vegOrNonVeg">
              <button type="button" className={v.legal.vegOrNonVeg==='veg'?'on':''} onClick={()=>setLegal('vegOrNonVeg')('veg')}>Veg</button>
              <button type="button" className={v.legal.vegOrNonVeg==='non_veg'?'on':''} onClick={()=>setLegal('vegOrNonVeg')('non_veg')}>Non-veg</button></div>
            {E('vegOrNonVeg')}</div>
          <div className="sl-two">{LF({k:'netWeight',label:'Net weight',ph:'e.g. 250 g'})}{LF({k:'packingDate',label:'Packing date',type:'date'})}</div>
          {LF({k:'bestBefore',label:'Best before',type:'date'})}</>}
        <label className="sl-chk" id="noWild"><input type="checkbox" checked={!!v.legal.noWildAnimalParts}
          onChange={e=>{setLegal('noWildAnimalParts')(e.target.checked);setErrs(p=>({...p,noWild:''}))}}/>
          <span>No wild animal parts are used in this product.</span></label>
        {E('noWild')}
      </div>
      <Nav/>
    </div>}

    {step===4&&<div className="sl-card"><h3>Step 4. Price</h3>
      <div className="sl-f">
        <div><label htmlFor="sellerAmount">Your price for one piece (&#8377;)</label>
          <input id="sellerAmount" inputMode="numeric" value={v.sellerAmount} placeholder="e.g. 900"
            onChange={e=>{set('sellerAmount')(e.target.value.replace(/\D/g,''));setErrs(p=>({...p,sellerAmount:''}))}}/>
          {E('sellerAmount')}</div>
        <div className="ap-review">
          <b>{v.name||'Your product'}</b>
          <span>{cat==='Other'?v.otherCategory:cat}</span>
          <span>{defs.filter(a=>v.attrs?.[a.key]).map(a=>`${a.label}: ${v.attrs[a.key]}${a.unit?' '+a.unit:''}`).join(' · ')}</span>
          <span>{v.stockType==='single'?'Only one piece':`${v.stock||0} in stock`}</span>
        </div>
      </div>
      {act.err&&<ErrBox msg={act.err}/>}
      <Nav last/>
      <div className="row" style={{gap:8,marginTop:10}}><Chip s="waiting"/><span className="sub">Every product is checked by the team before buyers see it.</span></div>
    </div>}

    {cam&&<LiveCamera onClose={()=>setCam(false)}
      onShot={u=>{setPhotos(p=>[...p.filter(q=>q.kind!=='live'),{id:'live',url:u,kind:'live'}]);setCam(false);setErrs(p=>({...p,photos:''}))}}/>}
  </div>;
}

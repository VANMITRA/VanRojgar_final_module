import {useEffect,useState} from 'react';
import {sellerApi} from './api';
import {CATEGORIES,priceBreakdown,COMMISSION_PERCENT} from './config';

import type {LegalDetails,Product,Variant} from './types';
import {Chip,ErrBox,LiveCamera,Loading,SellerPage,go,rs,useAction,useDraft} from './ui';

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

export default function AddProduct({id}:{id?:string}){
  return <SellerPage tab="products" needApproved title={id?'Edit product':'Add a product'}
    sub="Four photos from different angles, one live photo, and the details buyers need.">
    {()=><Form id={id}/>}</SellerPage>;
}

function Form({id}:{id?:string}){
  const d=useDraft('add-product'+(id||''),{name:'',words:'',description:'',tags:[] as string[],
    category:'',otherCategory:'',sellerAmount:'',stockType:'ready' as 'ready'|'single',
    sizeText:'',weightGrams:'',legal:{noWildAnimalParts:false} as LegalDetails});
  const {v,set,setV}=d;
  const [photos,setPhotos]=useState<Ph[]>([]);
  const [cam,setCam]=useState(false);
  const [variants,setVariants]=useState<Variant[]>([{id:'v1',stock:1}]);
  const [errs,setErrs]=useState<Record<string,string>>({});
  const [ai,setAi]=useState({busy:'',err:''});
  const [loading,setLoading]=useState(!!id);
  const act=useAction();

  useEffect(()=>{if(!id)return;let on=true;
    sellerApi.getProduct(id).then(p=>{if(!on)return;
      setV(x=>({...x,name:p.name,description:p.description,tags:p.tags,category:p.category,
        otherCategory:p.otherCategory||'',sellerAmount:String(p.sellerAmount||''),stockType:p.stockType,
        sizeText:p.sizeText||'',weightGrams:String(p.weightGrams||''),legal:p.legal}));
      setPhotos(p.photos.map(x=>({id:x.id,url:x.url,kind:x.kind})));setVariants(p.variants);
    }).catch(()=>{}).finally(()=>{if(on)setLoading(false)});
    return()=>{on=false}},[id]);

  const uploads=photos.filter(p=>p.kind==='upload'),live=photos.find(p=>p.kind==='live');
  const cat=v.category;
  const price=priceBreakdown(Number(v.sellerAmount)||0);
  const setLegal=(k:keyof LegalDetails)=>(x:any)=>set('legal')({...v.legal,[k]:x});

  const addFiles=(files:FileList|null)=>{
    const list=Array.from(files||[]).slice(0,MAX-uploads.length);
    list.forEach(f=>{
      if(!/^image\/(jpeg|png|webp)$/.test(f.type)){setErrs(p=>({...p,photos:'Use jpg, png or webp photos.'}));return}
      if(f.size>5*1024*1024){setErrs(p=>({...p,photos:'Each photo must be 5 MB or less.'}));return}
      const r=new FileReader();
      r.onload=()=>setPhotos(p=>[...p,{id:'u'+Date.now()+Math.random(),url:String(r.result),kind:'upload'}]);
      r.readAsDataURL(f);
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

  const check=(forSubmit:boolean)=>{
    const e:Record<string,string>={};
    if(!v.name.trim())e.name='Type the product name.';
    if(forSubmit){
      if(uploads.length<MAX)e.photos=`Add ${MAX} photos from different angles. You have ${uploads.length}.`;
      if(!live)e.photos='The live photo is compulsory. Take it with the camera here.';
      if(!v.description.trim())e.description='Write a few lines about the product.';
      if(!cat)e.category='Choose a category.';
      if(cat==='Other'&&!v.otherCategory.trim())e.otherCategory='Type the category.';
      if(!(Number(v.sellerAmount)>0))e.sellerAmount='Type how much you want for this piece.';
      if(!(Number(v.weightGrams)>0))e.weightGrams='The weight is needed to work out the delivery charge.';
      if(variants.some(x=>Number(x.stock)<0||x.stock===null))e.stock='Stock cannot be less than zero.';
      if(v.stockType==='ready'&&!variants.some(x=>Number(x.stock)>0))e.stock='Enter how many pieces you have.';
      if(!v.legal.noWildAnimalParts)e.noWild='Please tick this box. It is required for every product.';
      const L=v.legal;
      if(n.material&&!L.material?.trim())e.material='Say what it is made of.';
      if(n.jewel&&/gold|silver/i.test(L.material||'')&&!L.hallmarkDetails?.trim())e.hallmarkDetails='Gold and silver need hallmark details.';
      if(n.leather&&/leather/i.test(L.material||'')&&!L.leatherAnimal?.trim())e.leatherAnimal='For leather, say which animal it comes from.';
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
    }
    setErrs(e);
    const k=Object.keys(e)[0];
    if(k)setTimeout(()=>document.getElementById(k)?.scrollIntoView({block:'center'}),0);
    return !k;
  };

  const save=(status:'draft'|'waiting')=>{
    if(!check(status==='waiting'))return;
    const payload:Partial<Product>&{id?:string}={
      id,name:v.name.trim(),description:v.description.trim(),tags:v.tags,
      category:cat,otherCategory:cat==='Other'?v.otherCategory.trim():undefined,
      photos:photos.map(p=>({id:p.id,url:p.url,kind:p.kind})),
      legal:v.legal,sellerAmount:Number(v.sellerAmount)||0,
      stockType:v.stockType,variants:v.stockType==='single'?[{...variants[0],stock:1}]:variants,
      sizeText:v.sizeText.trim()||undefined,weightGrams:Number(v.weightGrams)||0,
    };
    act.run(()=>sellerApi.saveProduct(payload,status),()=>{d.clear();go('#/sell/products')},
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
        const next=await Promise.all(photos.map(async p=>p.kind==='upload'?{...p,url:await aiClean(p.url)}:p));
        if(confirm('The photos have been cleaned. Keep them?'))setPhotos(next)}
    }catch(e:any){setAi({busy:'',err:e?.message||'The AI could not do that. Please try again.'});return}
    setAi({busy:'',err:''});
  };

  if(loading)return <Loading what="Opening the product"/>;

  const F=({k,label,type='text',opt,im,ph}:{k:string,label:string,type?:string,opt?:boolean,im?:boolean,ph?:string})=>
    <div><label htmlFor={k}>{label}{opt&&<span className="opt"> (optional)</span>}</label>
      <input id={k} type={type} placeholder={ph} inputMode={im?'numeric':undefined} value={(v as any)[k]}
        onChange={e=>{set(k as any)(im?e.target.value.replace(/\D/g,''):e.target.value);setErrs(p=>({...p,[k]:''}))}}/>
      {errs[k]&&<div className="sl-e" role="alert">{errs[k]}</div>}</div>;
  const LF=({k,label,type='text',opt,ph}:{k:keyof LegalDetails,label:string,type?:string,opt?:boolean,ph?:string})=>
    <div><label htmlFor={k}>{label}{opt&&<span className="opt"> (optional)</span>}</label>
      <input id={k} type={type} placeholder={ph} value={String(v.legal[k]??'')}
        onChange={e=>{setLegal(k)(e.target.value);setErrs(p=>({...p,[k]:''}))}}/>
      {errs[k]&&<div className="sl-e" role="alert">{errs[k]}</div>}</div>;

  return <div className="sl-f">
    {/* 1. photos */}
    <div className="sl-card"><h3>1. Photos</h3>
      <p className="sub">Four photos you upload, each from a different side, and one live photo taken with the camera here.</p>
      <div className="sl-ph">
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
      <div className="sl-help" id="photos">The live photo can only come from the camera, never from your gallery. It shows buyers the product is real.</div>
      {errs.photos&&<div className="sl-e" role="alert">{errs.photos}</div>}
      {ai.err&&<ErrBox msg={ai.err}/>}
    </div>

    {/* 2. name and description */}
    <div className="sl-card"><h3>2. Name and description</h3>
      <div className="sl-f">
        {F({k:'name',label:'Product name'})}
        <div><label htmlFor="words">Say a few words about it</label>
          <input id="words" value={v.words} placeholder="bamboo basket, two colours, takes three days" onChange={e=>set('words')(e.target.value)}/>
          <div className="sl-help">Write roughly, then ask us to make it neat. You read it before it is used.</div></div>
        <button type="button" className="b2" disabled={ai.busy==='write'} onClick={()=>askAi('write')}>
          {ai.busy==='write'?'Writing...':'Write it for me'}</button>
        <div><label htmlFor="description">Description</label>
          <textarea id="description" value={v.description} onChange={e=>{set('description')(e.target.value);setErrs(p=>({...p,description:''}))}}/>
          {errs.description&&<div className="sl-e" role="alert">{errs.description}</div>}</div>
        {v.tags.length>0&&<div className="row" style={{gap:6,flexWrap:'wrap'}}>{v.tags.map((t:string)=><span key={t} className="sl-chip sl-n">{t}</span>)}</div>}
      </div>
    </div>

    {/* 3. category + 4. legal */}
    <div className="sl-card"><h3>3. Category</h3>
      <div className="sl-f">
        <div><label htmlFor="category">Choose the category</label>
          <select id="category" value={cat} onChange={e=>{set('category')(e.target.value);setErrs(p=>({...p,category:''}))}}>
            <option value="">Choose</option>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select>
          {errs.category&&<div className="sl-e" role="alert">{errs.category}</div>}</div>
        {cat==='Other'&&F({k:'otherCategory',label:'Type the category'})}
        <button type="button" className="b2" disabled={ai.busy==='category'} onClick={()=>askAi('category')}>
          {ai.busy==='category'?'Thinking...':'Not sure? Suggest one'}</button>

        {cat&&<><h3 style={{marginTop:6}}>4. Legal details for {cat}</h3>
          {n.material&&LF({k:'material',label:'What is it made of?',ph:'Bamboo, brass, cotton'})}
          {n.jewel&&/gold|silver/i.test(v.legal.material||'')&&LF({k:'hallmarkDetails',label:'Hallmark details'})}
          {n.leather&&/leather/i.test(v.legal.material||'')&&LF({k:'leatherAnimal',label:'Which animal does the leather come from?'})}
          {n.kitchen&&<div><label htmlFor="foodSafe">Is it safe for food use?</label>
            <div className="sl-yn" id="foodSafe">
              <button type="button" className={v.legal.foodSafe===true?'on':''} onClick={()=>setLegal('foodSafe')(true)}>Yes</button>
              <button type="button" className={v.legal.foodSafe===false?'on':''} onClick={()=>setLegal('foodSafe')(false)}>No</button></div>
            {errs.foodSafe&&<div className="sl-e" role="alert">{errs.foodSafe}</div>}</div>}
          {n.toy&&<>
            <div><label htmlFor="isChildrensToy">Is this a children&rsquo;s toy?</label>
              <div className="sl-yn" id="isChildrensToy">
                <button type="button" className={v.legal.isChildrensToy===true?'on':''} onClick={()=>setLegal('isChildrensToy')(true)}>Yes</button>
                <button type="button" className={v.legal.isChildrensToy===false?'on':''} onClick={()=>setLegal('isChildrensToy')(false)}>No</button></div></div>
            {v.legal.isChildrensToy&&<><div className="sl-help">Give any one of these three.</div>
              {LF({k:'bisLicenceNumber',label:'BIS licence number (with ISI mark)',opt:true})}
              {LF({k:'artisanCardNumber',label:'Artisan card number',opt:true})}
              {LF({k:'giAuthorisedUserNumber',label:'GI authorised-user number',opt:true})}
              {errs.toy&&<div className="sl-e" role="alert" id="toy">{errs.toy}</div>}</>}</>}
          {n.food&&<>
            {LF({k:'fssaiNumber',label:'Your FSSAI number'})}
            {LF({k:'ingredients',label:'What is inside?',ph:'Mahua flower, jaggery'})}
            <div><label htmlFor="vegOrNonVeg">Veg or non-veg?</label>
              <div className="sl-yn" id="vegOrNonVeg">
                <button type="button" className={v.legal.vegOrNonVeg==='veg'?'on':''} onClick={()=>setLegal('vegOrNonVeg')('veg')}>Veg</button>
                <button type="button" className={v.legal.vegOrNonVeg==='non_veg'?'on':''} onClick={()=>setLegal('vegOrNonVeg')('non_veg')}>Non-veg</button></div>
              {errs.vegOrNonVeg&&<div className="sl-e" role="alert">{errs.vegOrNonVeg}</div>}</div>
            <div className="sl-two">{LF({k:'netWeight',label:'Net weight',ph:'250 g'})}{LF({k:'packingDate',label:'Packing date',type:'date'})}</div>
            {LF({k:'bestBefore',label:'Best before',type:'date'})}
            <div className="sl-help">The label photo is uploaded with the product photos above.</div></>}
          <label className="sl-chk" id="noWild"><input type="checkbox" checked={!!v.legal.noWildAnimalParts}
            onChange={e=>{setLegal('noWildAnimalParts')(e.target.checked);setErrs(p=>({...p,noWild:''}))}}/>
            <span>No wild animal parts are used in this product.</span></label>
          {errs.noWild&&<div className="sl-e" role="alert">{errs.noWild}</div>}
          <div className="sl-help">Getting a licence for your product is your responsibility. If a compulsory number is missing you can still save a draft, but you cannot send it for approval.</div>
        </>}
      </div>
    </div>

    {/* 5. price */}
    <div className="sl-card"><h3>5. Price</h3>
      <div className="sl-f">
        <div><label htmlFor="sellerAmount">How much do you want for one piece?</label>
          <input id="sellerAmount" inputMode="numeric" value={v.sellerAmount}
            onChange={e=>{set('sellerAmount')(e.target.value.replace(/\D/g,''));setErrs(p=>({...p,sellerAmount:''}))}}/>
          {errs.sellerAmount&&<div className="sl-e" role="alert">{errs.sellerAmount}</div>}</div>
        <div><div className="sl-row"><span>You want</span><b>{rs(price.want)}</b></div>
          <div className="sl-row"><span>VanRozgar {COMMISSION_PERCENT}%</span><b>{rs(price.commission)}</b></div>
          <div className="sl-row"><span>The buyer pays</span><b style={{fontSize:17}}>{rs(price.buyer)}</b></div>
          <div className="sl-row"><span>Delivery</span><b>Added at checkout</b></div></div>
        <div className="sl-help">You receive {rs(price.want)}, the full amount you asked for.</div>
      </div>
    </div>

    {/* 6. stock */}
    <div className="sl-card"><h3>6. Stock, sizes and colours</h3>
      <div className="sl-f">
        <div className="sl-yn">
          <button type="button" className={v.stockType==='ready'?'on':''} onClick={()=>set('stockType')('ready')}>Ready stock</button>
          <button type="button" className={v.stockType==='single'?'on':''} onClick={()=>{set('stockType')('single');setVariants([{id:'v1',stock:1}])}}>Only one piece</button>
        </div>
        <div className="sl-help">{v.stockType==='single'
          ?'One piece only. When it is sold the page shows Sold.'
          :'Each size and colour has its own stock. Add a line for each one.'}</div>
        {v.stockType==='ready'&&<>
          {variants.map((x,i)=><div key={x.id} className="sl-two" style={{alignItems:'end'}}>
            <div className="sl-two">
              <div><label htmlFor={'c'+i}>Colour</label><input id={'c'+i} value={x.colour||''} placeholder="Red"
                onChange={e=>setVariants(a=>a.map((q,j)=>j===i?{...q,colour:e.target.value}:q))}/></div>
              <div><label htmlFor={'s'+i}>Size</label><input id={'s'+i} value={x.size||''} placeholder="7"
                onChange={e=>setVariants(a=>a.map((q,j)=>j===i?{...q,size:e.target.value}:q))}/></div>
            </div>
            <div className="row" style={{gap:8}}>
              <div style={{flex:1}}><label htmlFor={'n'+i}>How many?</label><input id={'n'+i} inputMode="numeric" value={x.stock}
                onChange={e=>setVariants(a=>a.map((q,j)=>j===i?{...q,stock:Number(e.target.value.replace(/\D/g,''))||0}:q))}/></div>
              {variants.length>1&&<button type="button" className="b2" style={{minHeight:46}}
                onClick={()=>setVariants(a=>a.filter((_,j)=>j!==i))}>Remove</button>}
            </div></div>)}
          <button type="button" className="b2" onClick={()=>setVariants(a=>[...a,{id:'v'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),stock:0}])}>Add another size or colour</button>
          {errs.stock&&<div className="sl-e" role="alert" id="stock">{errs.stock}</div>}</>}
        <div className="sl-two">{F({k:'sizeText',label:'Product size',opt:true,ph:'20 cm x 15 cm'})}{F({k:'weightGrams',label:'Weight in grams',im:true})}</div>
        <div className="sl-help">The weight is used to work out the delivery charge.</div>
      </div>
    </div>

    {act.err&&<ErrBox msg={act.err}/>}
    <div className="row" style={{gap:8,flexWrap:'wrap'}}>
      <button type="button" className="b1" disabled={act.busy} onClick={()=>save('waiting')}>{act.busy?'Sending...':'Send for approval'}</button>
      <button type="button" className="b2" disabled={act.busy} onClick={()=>save('draft')}>Save as a draft</button>
      <button type="button" className="b2" onClick={()=>go('#/sell/products')}>Cancel</button>
    </div>
    <div className="row" style={{gap:8}}><Chip s="waiting"/><span className="sub">Every product is checked by the team before buyers see it.</span></div>

    {cam&&<LiveCamera onClose={()=>setCam(false)}
      onShot={u=>{setPhotos(p=>[...p.filter(q=>q.kind!=='live'),{id:'live',url:u,kind:'live'}]);setCam(false);setErrs(p=>({...p,photos:''}))}}/>}
  </div>;
}

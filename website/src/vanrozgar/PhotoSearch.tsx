import {useRef,useState} from 'react';
import {Foot} from './helpers';
import ProductCard from './Card';
import {buyerApi} from './buyer/api';
import {ErrBox,LiveCamera,Loading,NeedHelp} from './buyer/ui';
import type {PhotoSearchResponse} from './buyer/types';
import {useApp} from './store';

/* #/photo-search — take a photo or upload one. No login needed (Section 4.1). */
export default function PhotoSearch(){
  const a=useApp();
  const [photo,setPhoto]=useState('');
  const [cam,setCam]=useState(false);
  const [busy,setBusy]=useState(false),[err,setErr]=useState('');
  const [res,setRes]=useState<PhotoSearchResponse|null>(null);
  const f=useRef<HTMLInputElement>(null);

  const run=async(url:string)=>{
    setPhoto(url);setRes(null);setErr('');setBusy(true);
    try{setRes(await buyerApi.photoSearch(url))}
    catch(e:any){setErr(e?.message||'We could not search with that picture. Please try again.')}
    finally{setBusy(false)}
  };
  const pick=(file?:File)=>{
    if(!file)return;
    if(!/^image\//.test(file.type)&&!/\.(png|jpe?g|webp|gif|bmp|heic|heif|avif|tiff?)$/i.test(file.name)){setErr('Please choose a photo: PNG, JPG, JPEG, WEBP, GIF, BMP, HEIC or AVIF.');return}
    if(file.size>5*1024*1024){setErr('The picture must be 5 MB or less.');return}
    const r=new FileReader();r.onload=()=>run(String(r.result));r.readAsDataURL(file);
  };

  return <div style={{padding:'20px 0 0'}}>
    <h1 style={{fontSize:26}}>Search with a photo</h1>
    <div className="sub">Take a picture of what you are looking for, or choose one from your phone.</div>

    <div className="by-box" style={{marginTop:12}}>
      {photo&&<img src={photo} alt="What you are looking for" style={{width:140,height:140,objectFit:'cover',borderRadius:10,marginBottom:10}}/>}
      <div className="row" style={{gap:16,flexWrap:'wrap'}}>
        <button type="button" className="b1" onClick={()=>setCam(true)}><i className="ti ti-camera"></i> Take a photo</button>
        <button type="button" className="b2" onClick={()=>f.current?.click()}><i className="ti ti-upload"></i> Choose a photo</button>
        {photo&&<button type="button" className="b2" onClick={()=>{setPhoto('');setRes(null);setErr('')}}>Start again</button>}
      </div>
      <input ref={f} type="file" accept="image/*,.png,.jpg,.jpeg,.webp,.gif,.bmp,.heic,.heif,.avif,.tif,.tiff" className="sr" onChange={e=>{pick(e.target.files?.[0]);e.currentTarget.value=''}}/>
      <div className="sub" style={{marginTop:8}}>PNG, JPG, JPEG, WEBP, GIF, BMP, HEIC and AVIF photos work. One product in the picture, in good light, gives the best result. The colour matters less than the shape.</div>
    </div>

    {busy&&<Loading what="Looking for this product"/>}
    {err&&<ErrBox msg={err} retry={photo?()=>run(photo):undefined}/>}

    {res&&!res.found&&<div className="st" style={{textAlign:'center'}}>
      <b>We do not sell this kind of product yet</b>
      <div className="lc" style={{marginBottom:10}}>Nothing we have matches that picture.{res.nearestCategory?` The closest thing we have is ${res.nearestCategory}.`:''}</div>
      {res.nearestCategory&&<button type="button" className="b1" onClick={()=>{a.setCat(res.nearestCategory!);a.setQ('');location.hash='#/shop'}}>See {res.nearestCategory}</button>}
    </div>}

    {res?.found&&<>
      <div className="sub" style={{marginTop:14}}>We think this is <b>{res.guess}</b>.</div>
      {res.groups.map(g=><div key={g.key} className="by-group">
        <h3>{g.title}</h3>
        {g.note&&<div className="by-note">{g.note}</div>}
        <div className="g4">{g.products.map(p=><ProductCard key={g.key+p.slug} p={p}/>)}</div>
      </div>)}
    </>}

    {cam&&<LiveCamera onClose={()=>setCam(false)} onShot={u=>{setCam(false);run(u)}}/>}
    <NeedHelp/><Foot/>
  </div>;
}

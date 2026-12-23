import {useState} from 'react';
import {STATES} from './sell/states';
import {districtsOf} from './sell/districts';
import {buyerApi} from './buyer/api';
import {ErrBox,useAction} from './buyer/ui';
import type {Address} from './buyer/types';

/* The delivery address, asked in parts and joined into one line when it is saved.
   Used at checkout and in My profile. */
type Form={name:string,phone:string,house:string,building:string,wing:string,street:string,area:string,city:string,state:string,district:string,pincode:string};
const blank=():Form=>({name:'',phone:'',house:'',building:'',wing:'',street:'',area:'',city:'',state:'',district:'',pincode:''});

export default function AddressForm({onSaved,onCancel}:{onSaved:(list:Address[])=>void,onCancel?:()=>void}){
  const [f,setF]=useState(blank());
  const [errs,setErrs]=useState<Record<string,string>>({});
  const act=useAction();
  const save=()=>{
    const e:Record<string,string>={};
    if(!f.name.trim())e.name='Who should we give it to?';
    if(!/^[6-9][0-9]{9}$/.test(f.phone))e.phone='A 10-digit number that starts with 6, 7, 8 or 9.';
    if(!f.house.trim())e.house='Enter the house or flat number.';
    if(!f.street.trim())e.street='Enter the street.';
    if(!f.area.trim())e.area='Enter the area or locality.';
    if(!f.city.trim())e.city='Which town or city?';
    if(!f.state)e.state='Choose the state.';
    if(!f.district)e.district='Choose the district.';
    if(!/^[0-9]{6}$/.test(f.pincode))e.pincode='A PIN code has 6 digits.';
    setErrs(e);if(Object.keys(e).length)return;
    const line=[f.house,f.building,f.wing&&`Wing ${f.wing}`,f.street,f.area,f.district&&`${f.district} district`].map(x=>(x||'').trim()).filter(Boolean).join(', ');
    act.run(()=>buyerApi.saveAddress({name:f.name.trim(),phone:f.phone,line,city:f.city.trim(),state:f.state,pincode:f.pincode,isDefault:true}),
      list=>{setF(blank());onSaved(list)},'Address saved.');
  };
  const F=(k:keyof Form,label:string,extra?:any)=>
    <div><label htmlFor={'ad-'+k}>{label}</label>
      <input id={'ad-'+k} {...extra} value={f[k]} onChange={e=>{setF(p=>({...p,[k]:e.target.value}));setErrs(p=>({...p,[k]:''}))}}/>
      {errs[k]&&<div className="sl-e" role="alert">{errs[k]}</div>}</div>;
  return <div className="sl-f" style={{marginTop:8}}>
    <div className="sl-two">{F('name','Name',{placeholder:'e.g. Asha Patel'})}{F('phone','Phone number',{inputMode:'numeric',maxLength:10,placeholder:'e.g. 9876543210'})}</div>
    <div className="sl-two">{F('house','House / flat number',{placeholder:'e.g. Flat 12'})}{F('building','Building number / name (optional)',{placeholder:'e.g. Sai Krupa Apartment'})}</div>
    <div className="sl-two">{F('wing','Wing number (optional)',{placeholder:'e.g. B'})}{F('street','Street',{placeholder:'e.g. Gandhi Road'})}</div>
    {F('area','Area / locality',{placeholder:'e.g. College Road'})}
    <div className="sl-two">{F('city','City',{placeholder:'e.g. Nashik'})}
      <div><label htmlFor="ad-state">State</label>
        <select id="ad-state" value={f.state} onChange={e=>{setF(p=>({...p,state:e.target.value,district:''}));setErrs(p=>({...p,state:''}))}}>
          <option value="">Choose state</option>{STATES.map((s:string)=><option key={s}>{s}</option>)}</select>
        {errs.state&&<div className="sl-e" role="alert">{errs.state}</div>}</div></div>
    <div className="sl-two"><div><label htmlFor="ad-district">District</label>
      <select id="ad-district" value={f.district} disabled={!f.state} onChange={e=>{setF(p=>({...p,district:e.target.value}));setErrs(p=>({...p,district:''}))}}>
        <option value="">{f.state?'Choose district':'Choose the state first'}</option>
        {districtsOf(f.state).map(x=><option key={x}>{x}</option>)}</select>
      {errs.district&&<div className="sl-e" role="alert">{errs.district}</div>}</div>
    {F('pincode','PIN code',{inputMode:'numeric',maxLength:6,placeholder:'e.g. 422001'})}</div>
    {act.err&&<ErrBox msg={act.err}/>}
    <div className="row" style={{gap:8}}>
      <button type="button" className="b1" disabled={act.busy} onClick={save}>Save address</button>
      {onCancel&&<button type="button" className="b2" onClick={onCancel}>Cancel</button>}</div>
  </div>;
}

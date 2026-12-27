import {useState} from 'react';
import AddressForm from './AddressForm';
import {buyerApi} from './buyer/api';
import {ErrBox,Loading,useAction,useAsync,useBuyer} from './buyer/ui';

/* What used to be the Account page, now inside My profile: saved addresses and how we tell
   the buyer things. Name, phone and email are edited in the profile card above. */
export default function AccountSections(){
  const {me,setMe}=useBuyer();
  const addr=useAsync(()=>buyerApi.addresses(),[]);
  const [adding,setAdding]=useState(false);
  const act=useAction();
  if(!me)return null;
  const saveMe=(patch:any)=>act.run(()=>buyerApi.updateProfile(patch),setMe,'Saved.');
  return <>
    <div className="pf-card pf-wide" id="addresses"><h3>Saved addresses</h3>
      {act.err&&<ErrBox msg={act.err}/>}
      {addr.busy?<Loading/>:!(addr.data||[]).length&&!adding?<div className="lc">No address saved yet.</div>:
        (addr.data||[]).map(x=><div key={x.id} className="sl-it"><div className="m">
          <b>{x.name}</b><span>{x.line}, {x.city}, {x.state} {x.pincode} &middot; +91 {x.phone}</span></div>
          <div className="sl-acts"><button className="b2" onClick={()=>act.run(()=>buyerApi.deleteAddress(x.id),addr.setData)}>Remove</button></div></div>)}
      {!adding?<button className="b2" style={{marginTop:8}} onClick={()=>setAdding(true)}><i className="ti ti-plus"></i> Add new address</button>
      :<AddressForm onSaved={list=>{addr.setData(list);setAdding(false)}} onCancel={()=>setAdding(false)}/>}</div>

    <div className="pf-card pf-wide"><h3>How we tell you things</h3>
      <label className="sl-chk"><input type="checkbox" checked={me.notifySite} onChange={e=>saveMe({notifySite:e.target.checked})}/>
        <span>On the website</span></label>
      <label className="sl-chk"><input type="checkbox" checked={me.notifyEmail} onChange={e=>saveMe({notifyEmail:e.target.checked})}/>
        <span>By email</span></label></div>
  </>;
}

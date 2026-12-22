/* Seller approvals and All sellers (Sections 3.4, 3.10, 3.11). */
import {useState} from 'react';
import {adminApi} from './api';
import type {SellerRow} from './types';
import {AdminPage,Chip,Col,Empty,ErrBox,Filter,Loading,Private,Table,at,go,useAsk,useAsync,useToast,when} from './ui';
import {MANY_COMPLAINTS,SILENT_HOURS} from './config';

const nameOf=(r:SellerRow)=>r.seller.businessName||r.seller.fullName;
const place=(r:SellerRow)=>`${r.seller.district}, ${r.seller.state}`;

function rows(r:SellerRow){
  return [nameOf(r),r.seller.id,r.seller.craftType,place(r),r.seller.status,
    r.seller.community?.name||'',r.seller.kind].join(' ');
}

const statusFilter:Filter<SellerRow>={key:'status',label:'Status',
  options:[['waiting','Waiting'],['approved','Approved'],['rejected','Rejected'],['blocked','Blocked']],
  test:(r,v)=>v==='blocked'?!!r.seller.blocked:r.seller.status===v&&!r.seller.blocked};
const kindFilter:Filter<SellerRow>={key:'kind',label:'Type',
  options:[['individual','Individual'],['business','Business']],test:(r,v)=>r.seller.kind===v};
const bankFilter:Filter<SellerRow>={key:'bank',label:'Bank name',
  options:[['matched','Matches'],['mismatch','Different'],['other','Family member']],
  test:(r,v)=>v==='other'?!!r.seller.bank.otherPersonAccount:r.seller.bank.status===v};

function columns(extra:boolean):Col<SellerRow>[]{
  const base:Col<SellerRow>[]=[
    {key:'name',head:'Seller',sort:(a,b)=>nameOf(a).localeCompare(nameOf(b)),
      cell:r=><><a href={'#/admin/sellers/'+r.seller.id}>{nameOf(r)}</a>
        <div className="lc" style={{fontSize:12}}>{r.seller.id} &middot; {r.seller.kind==='business'?'Business':'Individual'}</div></>},
    {key:'place',head:'Place',sort:(a,b)=>place(a).localeCompare(place(b)),cell:r=>place(r)},
    {key:'craft',head:'Craft',sort:(a,b)=>a.seller.craftType.localeCompare(b.seller.craftType),cell:r=>r.seller.craftType},
    {key:'bank',head:'Bank name',cell:r=><>
      <Chip s={r.seller.bank.status}/>
      {r.seller.bank.otherPersonAccount&&<div className="lc" style={{fontSize:12}}>Family member</div>}</>},
    {key:'status',head:'Status',sort:(a,b)=>a.seller.status.localeCompare(b.seller.status),
      cell:r=>r.seller.blocked?<Chip s="rejected"/>:<Chip s={r.seller.status}/>},
    {key:'when',head:'Registered',sort:(a,b)=>a.seller.createdAt.localeCompare(b.seller.createdAt),
      cell:r=>when(r.seller.createdAt)},
  ];
  if(!extra)return base;
  return [...base,
    {key:'products',head:'Products',sort:(a,b)=>a.products-b.products,cell:r=>r.products},
    {key:'orders',head:'Orders',sort:(a,b)=>a.orders-b.orders,cell:r=>r.orders},
    {key:'complaints',head:'Complaints',sort:(a,b)=>a.complaints.total-b.complaints.total,
      cell:r=>r.complaints.total>=MANY_COMPLAINTS
        ?<b style={{color:'var(--danger)'}}>{r.complaints.total}</b>:r.complaints.total},
  ];
}

/* ---------- waiting for approval ---------- */
export function SellerApprovals(){
  const {data,err,busy,reload}=useAsync(()=>adminApi.sellers(),[]);
  const waiting=(data||[]).filter(r=>r.seller.status==='waiting');
  return <AdminPage tab="sellers" title="Seller approvals" sub="New sellers to check and decide on."
    actions={<button type="button" className="b2" onClick={reload}>Refresh</button>}>
    {busy?<Loading what="Opening the list"/>
      :err?<ErrBox msg={err} retry={reload}/>
      :<Table rows={waiting} cols={columns(false)} search={rows} filters={[kindFilter,bankFilter]}
        empty={<Empty icon="check" title="No seller is waiting"
          text="Every registration has been decided. The whole list is on All sellers."
          action={<button className="b2" onClick={()=>go('#/admin/all-sellers')}>All sellers</button>}/>}/>}
  </AdminPage>;
}

/* ---------- every seller ---------- */
export function AllSellers(){
  const {data,err,busy,reload}=useAsync(()=>adminApi.sellers(),[]);
  return <AdminPage tab="all-sellers" title="All sellers"
    sub="Search, open a seller, and warn, block or unblock them."
    actions={<button type="button" className="b2" onClick={reload}>Refresh</button>}>
    {busy?<Loading what="Opening the list"/>
      :err?<ErrBox msg={err} retry={reload}/>
      :<Table rows={data||[]} cols={columns(true)} search={rows}
        filters={[statusFilter,kindFilter,bankFilter]}
        empty={<Empty icon="users" title="No seller yet"
          text="Sellers show here as soon as they register."/>}/>}
  </AdminPage>;
}

/* ---------- one seller ---------- */
export function SellerDetail({id}:{id:string}){
  const {data,err,busy,reload}=useAsync(()=>adminApi.seller(id),[id]);
  const {data:views}=useAsync(()=>adminApi.privateViews(id),[id]);
  const ask=useAsk();
  const toast=useToast();
  const [phone,setPhone]=useState('');
  const [bankChecked,setBankChecked]=useState(false);
  const [phoneErr,setPhoneErr]=useState('');

  const after=(msg:string)=>{toast(msg);reload()};

  if(busy)return <AdminPage tab="sellers" title="Seller"><Loading what="Opening the seller"/></AdminPage>;
  if(err||!data)return <AdminPage tab="sellers" title="Seller"><ErrBox msg={err||'Not found'} retry={reload}/></AdminPage>;

  const s=data.seller,c=data.complaints,bank=s.bank;
  const mismatch=bank.status==='mismatch'||bank.status==='failed';

  return <AdminPage tab="sellers" title={s.businessName||s.fullName}
    sub={`${s.id} · registered ${when(s.createdAt)}`}
    actions={<button type="button" className="b2" onClick={()=>history.back()}>Back</button>}>
    {ask.node}

    <div className="ad-two">
      <div>
        {/* Anything that needs a clear decision is put at the top. */}
        {s.blocked&&<div className="ad-flag"><i className="ti ti-ban"></i>
          <span><b>This seller is blocked.</b> {s.blockReason} Their products are out of the shop.</span></div>}
        {mismatch&&<div className="ad-flag"><i className="ti ti-alert-triangle"></i>
          <span><b>The bank name is different from the seller's name.</b> The bank returned
            "{bank.nameFromBank||'no name'}". Find out why before approving. {bank.message}</span></div>}
        {bank.otherPersonAccount&&<div className="ad-flag"><i className="ti ti-user-question"></i>
          <span><b>This is a family member's account.</b> It needs your decision here (Section 3.4).</span></div>}
        {!s.phoneVerified&&<div className="ad-flag"><i className="ti ti-phone-off"></i>
          <span><b>The mobile number is not verified.</b> The seller has not finished the OTP step.</span></div>}

        <div className="ad-box">
          <h3>Who they are</h3>
          <dl className="ad-kv">
            <dt>Type</dt><dd>{s.kind==='business'?'Business':'Individual'}{s.badge?` · ${s.badge}`:''}</dd>
            <dt>Full name</dt><dd>{s.fullName}</dd>
            {s.businessName&&<><dt>Business name</dt><dd>{s.businessName}</dd></>}
            <dt>Mobile number</dt><dd>{s.phoneVerified?'Verified by OTP':'NOT verified'} &middot;{' '}
              <Private sellerId={s.id} field="phone" label="the number"/></dd>
            {s.email&&<><dt>Email</dt><dd>{s.email}</dd></>}
            <dt>Place</dt><dd>{s.district}, {s.state} &minus; {s.pincode}</dd>
            <dt>Pickup address</dt><dd><Private sellerId={s.id} field="address" label="the address"/></dd>
            <dt>Craft</dt><dd>{s.craftType}</dd>
            {s.story&&<><dt>Their story</dt><dd>{s.story}</dd></>}
          </dl>
        </div>

        <div className="ad-box">
          <h3>Bank name check</h3>
          <dl className="ad-kv">
            <dt>Result</dt><dd><Chip s={bank.status}/></dd>
            <dt>Name from the bank</dt><dd>{bank.nameFromBank||'Not returned'}</dd>
            <dt>Seller's name</dt><dd>{s.fullName}</dd>
            <dt>Account</dt><dd><Private sellerId={s.id} field="bank" label="the bank details"/></dd>
            <dt>Checked</dt><dd>{at(bank.checkedAt)||'Not checked'}</dd>
            {bank.message&&<><dt>Message</dt><dd>{bank.message}</dd></>}
          </dl>
        </div>

        <div className="ad-box">
          <h3>Papers</h3>
          <dl className="ad-kv">
            <dt>PAN</dt><dd>{s.panLast4?<Private sellerId={s.id} field="pan" label="the PAN"/>:'Not given (it is optional)'}</dd>
            {s.kind==='individual'
              ? <><dt>Artisan / Pehchan card</dt><dd>{s.artisanCardNumber||'Not given'}</dd></>
              : <><dt>GST</dt><dd>{s.gstNumber||'Not given'}</dd>
                  <dt>Company registration</dt><dd>{s.companyRegNumber||'Not given'}</dd>
                  <dt>Udyam</dt><dd>{s.udyamNumber||'Not given'}</dd></>}
          </dl>
          <div className="lc" style={{fontSize:12,marginTop:8}}>Aadhaar copies are never asked for or kept.</div>
        </div>

        <div className="ad-box">
          <h3>Community answers</h3>
          {!s.hasCommunity||!s.community
            ? <div className="lc">This seller did not name a community.</div>
            : <dl className="ad-kv">
                <dt>Community</dt><dd>{s.community.name}{s.community.isOther?' (typed in, not from the list)':''}</dd>
                <dt>Lives in</dt><dd>{s.community.livesIn||'Not given'}</dd>
                <dt>Known for</dt><dd>{s.community.knownFor||'Not given'}</dd>
                <dt>Materials</dt><dd>{s.community.materials||'Not given'}</dd>
                <dt>Festivals</dt><dd>{s.community.festivals||'Not given'}</dd>
                <dt>Anything special</dt><dd>{s.community.special||'Not given'}</dd>
              </dl>}
        </div>

        <div className="ad-box">
          <h3>Complaint history</h3>
          <dl className="ad-kv">
            <dt>Returns upheld</dt><dd>{c.returnsUpheld}</dd>
            <dt>Support tickets</dt><dd>{c.tickets}</dd>
            <dt>Orders refused</dt><dd>{c.refused}</dd>
            <dt>Packed late</dt><dd>{c.latePacking}</dd>
            <dt>Reported reviews</dt><dd>{c.reportedReviews}</dd>
            <dt>Warnings sent</dt><dd>{c.warnings}</dd>
            <dt>Total</dt><dd><b>{c.total}</b>{c.total>=MANY_COMPLAINTS?' — this seller shows on the dashboard':''}</dd>
          </dl>
          <div className="lc" style={{fontSize:12,marginTop:8}}>
            Each number is counted from the records. Nothing here is estimated.</div>
        </div>

        {(data.silentHours||0)>=SILENT_HOURS&&<div className="ad-flag"><i className="ti ti-clock-exclamation"></i>
          <span><b>An order has been waiting {data.silentHours} hours for this seller's answer.</b>{' '}
            Use Call seller and Send again on the order.</span></div>}
      </div>

      <div>
        <div className="ad-box">
          <h3>Decide</h3>
          <div style={{marginBottom:10}}><Chip s={s.status}/>{s.blocked&&<> <Chip s="rejected"/></>}</div>
          {s.rejectReason&&<div className="lc" style={{fontSize:13,marginBottom:10}}>
            Rejected because: {s.rejectReason}</div>}
          <div className="ad-acts">
            {s.status!=='approved'&&<button type="button" className="b1" onClick={()=>ask.open({
              title:'Approve this seller?',
              body:<>They will be able to add products at once. Check the bank name result first.</>,
              confirm:'Approve',
              onYes:()=>adminApi.approveSeller(s.id).then(()=>after('Seller approved.')),
            })}>Approve</button>}
            {s.status!=='rejected'&&<button type="button" className="b2" onClick={()=>ask.open({
              title:'Reject this seller?',
              body:<>The seller is shown your reason exactly as you write it, so they can put it right.</>,
              confirm:'Reject',danger:true,reason:'required',reasonLabel:'Reason the seller will see',
              onYes:r=>adminApi.rejectSeller(s.id,r).then(()=>after('Seller rejected.')),
            })}>Reject</button>}
          </div>
        </div>

        <div className="ad-box">
          <h3>Warn or block</h3>
          <div className="ad-acts">
            <button type="button" className="b2" onClick={()=>ask.open({
              title:'Send a warning?',
              body:<>The seller is told. It is added to their complaint history.</>,
              confirm:'Send the warning',reason:'required',reasonLabel:'What the warning is about',
              onYes:r=>adminApi.warnSeller(s.id,r).then(()=>after('Warning sent.')),
            })}>Warn</button>
            {s.blocked
              ? <button type="button" className="b2" onClick={()=>ask.open({
                  title:'Unblock this seller?',
                  body:<>Their products go back into the shop.</>,
                  confirm:'Unblock',
                  onYes:()=>adminApi.unblockSeller(s.id).then(()=>after('Seller unblocked.')),
                })}>Unblock</button>
              : <button type="button" className="b2" onClick={()=>ask.open({
                  title:'Block this seller?',
                  body:<>They cannot sell, and every product of theirs leaves the shop at once.</>,
                  confirm:'Block',danger:true,reason:'required',reasonLabel:'Reason the seller will see',
                  onYes:r=>adminApi.blockSeller(s.id,r).then(()=>after('Seller blocked.')),
                })}>Block</button>}
          </div>
        </div>

        {/* Section 3.4: a lost mobile number, only after the bank details were checked. */}
        <div className="ad-box">
          <h3>Lost mobile number</h3>
          <p className="lc" style={{fontSize:13,margin:'0 0 8px'}}>
            Change it only after you have checked the bank details with the seller on a call.</p>
          <label className="f" htmlFor="ad-newphone">New number</label>
          <input id="ad-newphone" type="text" inputMode="numeric" maxLength={10} value={phone}
            onChange={e=>{setPhone(e.target.value.replace(/\D/g,''));setPhoneErr('')}}/>
          <label style={{display:'flex',gap:8,alignItems:'flex-start',fontSize:13,marginTop:9}}>
            <input type="checkbox" checked={bankChecked} onChange={e=>setBankChecked(e.target.checked)}/>
            <span>I have checked the bank details with this seller.</span>
          </label>
          {phoneErr&&<div style={{marginTop:9}}><ErrBox msg={phoneErr}/></div>}
          {s.phoneChangedAt&&<div className="lc" style={{fontSize:12,marginTop:8}}>
            Last changed {at(s.phoneChangedAt)} by {s.phoneChangedBy}.</div>}
          <div className="ad-acts">
            <button type="button" className="b2" disabled={phone.length!==10||!bankChecked}
              onClick={()=>ask.open({
                title:'Change the mobile number?',
                body:<>The number becomes {phone} and has to be verified again by OTP.</>,
                confirm:'Change the number',
                onYes:()=>adminApi.changeSellerPhone(s.id,phone,bankChecked)
                  .then(()=>{setPhone('');setBankChecked(false);after('Number changed.')})
                  .catch(e=>{setPhoneErr(e?.message||'That did not work.');throw e}),
              })}>Change the number</button>
          </div>
        </div>

        <div className="ad-box">
          <h3>Who opened private details</h3>
          {!views?.length
            ? <div className="lc">Nobody has opened them yet.</div>
            : <ul className="ad-time">{views.slice(0,8).map(v=><li key={v.id}>
                <i className="ti ti-eye"></i>
                <span>{v.adminName} opened the {v.field}
                  <span className="off" style={{display:'block',fontSize:12}}>{at(v.at)}</span></span>
              </li>)}</ul>}
        </div>
      </div>
    </div>
  </AdminPage>;
}

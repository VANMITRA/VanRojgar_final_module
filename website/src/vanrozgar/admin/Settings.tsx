/* Settings: categories, the commission rate and team logins.
   The rate lives here and the whole site reads it from this one place. Changing it touches
   new and re-approved prices only: an order keeps the totals it was placed with. */
import {useEffect,useState} from 'react';
import {adminApi} from './api';
import type {CategorySetting} from './types';
import {CATEGORIES} from '../seller/config';
import {AdminPage,Chip,ErrBox,Loading,at,rs,useAdmin,useAsk,useAsync,useToast} from './ui';

export function AdminSettings(){
  const {data,err,busy,reload}=useAsync(()=>adminApi.settings(),[]);
  const {data:team,reload:reloadTeam}=useAsync(()=>adminApi.admins(),[]);
  const {me}=useAdmin();
  const ask=useAsk();
  const toast=useToast();
  const [rate,setRate]=useState('');
  const [cats,setCats]=useState<CategorySetting[]>([]);
  const [newCat,setNewCat]=useState('');
  const [who,setWho]=useState({loginId:'',name:'',phone:''});
  const [msg,setMsg]=useState('');

  useEffect(()=>{
    if(!data)return;
    setRate(String(data.commissionPercent));
    /* Categories the seller side already offers, plus anything the team has added. */
    const known=data.categories.length?data.categories
      :CATEGORIES.filter(c=>c!=='Other').map(name=>({name,active:true}));
    setCats(known);
  },[data]);

  const after=(m:string)=>{toast(m);reload();reloadTeam()};
  const example=1000;
  const pct=Number(rate)||0;

  return <AdminPage tab="settings" title="Settings"
    sub="Categories, the rate VanRozgar takes, and team logins."
    actions={<button type="button" className="b2" onClick={reload}>Refresh</button>}>
    {ask.node}
    {busy?<Loading what="Opening the settings"/>
      :err?<ErrBox msg={err} retry={reload}/>
      :!data?null
      :<div className="ad-two">
        <div>
          <div className="ad-box">
            <h3>What VanRozgar takes</h3>
            <p className="lc" style={{fontSize:13,margin:'0 0 8px'}}>
              This number is read by the seller pages, the product pages and the admin pages.
              It is kept in one place, so changing it here changes it everywhere.</p>
            <label className="f" htmlFor="ad-rate">Rate on top of the seller's amount (%)</label>
            <input id="ad-rate" type="number" min={0} max={100} step={0.5} value={rate}
              onChange={e=>setRate(e.target.value)}/>
            <div style={{marginTop:10}}>
              <div className="sl-row"><span>A seller asks for</span><b>{rs(example)}</b></div>
              <div className="sl-row"><span>VanRozgar {pct}%</span><b>{rs(Math.round(example*pct/100))}</b></div>
              <div className="sl-row"><span>The buyer pays</span>
                <b style={{fontSize:17}}>{rs(example+Math.round(example*pct/100))}</b></div>
            </div>
            <div className="ad-flag" style={{marginTop:10}}>
              <i className="ti ti-info-circle"></i>
              <span>A change applies to products priced or approved after it. Orders already placed
                keep the totals they were made with, and are never re-priced.</span>
            </div>
            <div className="ad-acts">
              <button type="button" className="b1"
                disabled={rate===''||Number(rate)===data.commissionPercent}
                onClick={()=>ask.open({
                  title:'Change the rate?',
                  body:<>From {data.commissionPercent}% to {rate}%. New and re-approved prices use the
                    new rate. Orders already placed do not change.</>,
                  confirm:'Change the rate',
                  onYes:()=>adminApi.setCommission(Number(rate)).then(()=>after('Rate changed.')),
                })}>Save the rate</button>
            </div>
            {data.updatedAt&&<div className="lc" style={{fontSize:12,marginTop:8}}>
              Last changed {at(data.updatedAt)}{data.updatedBy?` by ${data.updatedBy}`:''}.</div>}
          </div>

          <div className="ad-box">
            <h3>Categories</h3>
            <p className="lc" style={{fontSize:13,margin:'0 0 8px'}}>
              Switch a category off and sellers can no longer choose it for a new product.
              Products already in it are not touched.</p>
            {cats.map((c,i)=><label key={c.name} style={{display:'flex',gap:9,alignItems:'center',
              padding:'6px 0',borderBottom:'1px solid var(--bd)',fontSize:14}}>
              <input type="checkbox" checked={c.active}
                onChange={e=>setCats(list=>list.map((x,j)=>j===i?{...x,active:e.target.checked}:x))}/>
              <span>{c.name}</span>
              {!c.active&&<span className="sl-chip sl-n" style={{marginLeft:'auto'}}>Off</span>}
            </label>)}
            <label className="f" htmlFor="ad-newcat">Add a category</label>
            <div className="row" style={{gap:8}}>
              <input id="ad-newcat" type="text" value={newCat} onChange={e=>setNewCat(e.target.value)}/>
              <button type="button" className="b2" disabled={!newCat.trim()||cats.some(c=>c.name===newCat.trim())}
                onClick={()=>{setCats(l=>[...l,{name:newCat.trim(),active:true}]);setNewCat('')}}>Add</button>
            </div>
            <div className="ad-acts">
              <button type="button" className="b1"
                onClick={()=>adminApi.setCategories(cats).then(()=>after('Categories saved.'))}>
                Save the categories</button>
            </div>
          </div>
        </div>

        <div>
          <div className="ad-box">
            <h3>Team logins</h3>
            <p className="lc" style={{fontSize:13,margin:'0 0 8px'}}>
              One role for now: Admin. Each team member has their own login, so the activity log
              can name them.</p>
            {!team?.length
              ? <div className="lc">Nobody yet.</div>
              : <div className="ad-wrap" style={{border:0}}>
                  <table className="ad-t" style={{minWidth:0}}>
                    <thead><tr><th>Who</th><th>State</th><th></th></tr></thead>
                    <tbody>{team.map(u=><tr key={u.id}>
                      <td>{u.name}<div className="lc" style={{fontSize:12}}>{u.loginId}
                        {u.lastLoginAt&&` · last in ${at(u.lastLoginAt)}`}</div></td>
                      <td>{u.active?<Chip s="approved"/>:<span className="sl-chip sl-n">Switched off</span>}</td>
                      <td>{u.id===me?.id
                        ? <span className="lc" style={{fontSize:12}}>You</span>
                        : <button type="button" className="b2" style={{padding:'4px 10px',fontSize:13}}
                            onClick={()=>ask.open({
                              title:u.active?'Switch off this login?':'Switch it back on?',
                              body:u.active?<>{u.name} will not be able to log in.</>:<>{u.name} can log in again.</>,
                              confirm:u.active?'Switch it off':'Switch it on',danger:u.active,
                              onYes:()=>adminApi.setAdminActive(u.id,!u.active)
                                .then(()=>after(u.active?'Login switched off.':'Login switched on.')),
                            })}>{u.active?'Switch off':'Switch on'}</button>}</td>
                    </tr>)}</tbody>
                  </table>
                </div>}

            <label className="f" htmlFor="ad-login-id">New login ID</label>
            <input id="ad-login-id" type="text" value={who.loginId}
              onChange={e=>setWho(w=>({...w,loginId:e.target.value}))}/>
            <label className="f" htmlFor="ad-login-name">Their name</label>
            <input id="ad-login-name" type="text" value={who.name}
              onChange={e=>setWho(w=>({...w,name:e.target.value}))}/>
            <label className="f" htmlFor="ad-login-phone">Their mobile number (for the OTP)</label>
            <input id="ad-login-phone" type="text" inputMode="numeric" maxLength={10} value={who.phone}
              onChange={e=>setWho(w=>({...w,phone:e.target.value.replace(/\D/g,'')}))}/>
            {msg&&<div style={{marginTop:9}}><ErrBox msg={msg}/></div>}
            <div className="ad-acts">
              <button type="button" className="b2" disabled={!who.loginId.trim()||!who.name.trim()}
                onClick={()=>{setMsg('');adminApi.addAdmin(who)
                  .then(()=>{setWho({loginId:'',name:'',phone:''});after('Login added.')})
                  .catch(e=>setMsg(e?.message||'That did not work.'))}}>Add the login</button>
            </div>
            <div className="ad-flag" style={{marginTop:10}}>
              <i className="ti ti-key-off"></i>
              <span>No password is set here, and none is kept anywhere in the website code.
                The backend sets the password out of band and the login still needs an OTP.</span>
            </div>
          </div>

          <div className="ad-box">
            <h3>Private details</h3>
            <p className="lc" style={{fontSize:13,margin:0}}>
              A seller's phone, full address, bank and PAN stay hidden until a team member presses
              Show. Every time one is opened, the name and the time are recorded, and the record is
              on that seller's page and in the activity log.</p>
          </div>
        </div>
      </div>}
  </AdminPage>;
}

import {sellerApi} from './api';
import {Chip,Empty,ErrBox,Loading,go,useAsync,when} from './ui';

export default function Status(){
  const {data:s,err,busy,reload}=useAsync(()=>sellerApi.me(),[]);
  if(busy)return <Loading what="Checking your status"/>;
  if(err)return <ErrBox msg={err} retry={reload}/>;
  if(!s)return <Empty icon="lock" title="You have not registered yet"
    action={<button className="b1" onClick={()=>go('#/profile/sell/register')}>Register as a seller</button>}/>;

  const WAIT=s.status==='waiting',OK=s.status==='approved',NO=s.status==='rejected';
  return <div className="sl sl-wide"><div className="sl-main">
    <div className="sl-head"><h2>Your application</h2>{!WAIT&&<Chip s={s.status}/>}</div>
    <div className="sl-card" style={{textAlign:'center'}}>
      <i className={`ti ti-${OK?'circle-check':NO?'circle-x':'clock'}`} style={{fontSize:40,color:OK?'var(--g)':NO?'var(--danger)':'var(--or)'}}></i>
      <h3 style={{margin:'8px 0'}}>{OK?'You are approved':NO?'Your registration was not approved':'Your application is in review!'}</h3>
      <p className="sub" style={{textAlign:'center',maxWidth:560,margin:'0 auto'}}>{OK?'You can add your products now.'
        :NO?(s.rejectReason||'The team could not approve your details.')
        :'Our team will update you once the verification is complete.'}</p>
      <div className="row" style={{gap:8,justifyContent:'center',marginTop:10}}>
        {OK&&<button className="b1" onClick={()=>go('#/profile/sell/products/new')}>Add my first product</button>}
        {NO&&<button className="b1" onClick={()=>go('#/profile/sell/register')}>Correct and send again</button>}
        {WAIT&&<button className="b2" onClick={reload}><i className="ti ti-refresh"></i> Check status</button>}
        <button className="b2" onClick={()=>go('#/profile/sell/support')}>Ask for help</button>
      </div>
    </div>
    <div className="sl-card">
      <h3>What you sent</h3>
      {[['Name',s.fullName],['Phone','+91 '+s.phone],['Type',s.kind==='individual'?'Artisan':'Business or group'],
        ['Place',[s.district,s.state].filter(Boolean).join(', ')],['Craft',s.craftType],
        ['Bank','•••• '+s.bank.accountLast4],['Bank name check',s.bank.status==='matched'?'Name matches':'The team is checking it'],
        ['Sent on',when(s.createdAt)]].map(r=><div key={r[0]} className="sl-row"><span>{r[0]}</span><b>{r[1]||'-'}</b></div>)}
    </div>
  </div></div>;
}

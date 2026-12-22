/* Everything that needs attention today (Section 3.3), most urgent first.
   Every count comes from the records. Nothing on this page is estimated. */
import {adminApi} from './api';
import {AdminPage,Empty,ErrBox,Loading,at,useAsync} from './ui';

export default function AdminDashboard(){
  const {data,err,busy,reload}=useAsync(()=>adminApi.dashboard(),[]);
  const {data:notices}=useAsync(()=>adminApi.notices(),[]);
  return <AdminPage tab="" title="Dashboard" sub="What needs attention today."
    actions={<button type="button" className="b2" onClick={reload}>Refresh</button>}>
    {busy?<Loading what="Counting"/>
      :err?<ErrBox msg={err} retry={reload}/>
      :!data?null
      :<>
        <div className="ad-alerts">
          {data.alerts.map(a=>
            <a key={a.kind} className={`ad-alert ${a.count>0?(a.urgency<=3?'hot':''):'quiet'}`} href={a.link}>
              <span className="n">{a.count}</span>
              <b>{a.title}</b>
              {a.detail&&<small>{a.detail}</small>}
            </a>)}
        </div>
        {data.alerts.every(a=>a.count===0)&&
          <div style={{marginTop:14}}>
            <Empty icon="check" title="Nothing is waiting" text="Every list is clear right now."/>
          </div>}

        <div className="ad-box" style={{marginTop:16}}>
          <h3>Latest for the team</h3>
          {!notices?.length
            ? <div className="lc">Nothing yet. New sellers and returns show here as they come in.</div>
            : <ul className="ad-time">
                {notices.slice(0,12).map(n=><li key={n.id}>
                  <i className="ti ti-bell"></i>
                  <span>{n.link?<a href={n.link}>{n.text}</a>:n.text}
                    <span className="off" style={{display:'block',fontSize:12}}>{at(n.at)}</span></span>
                </li>)}
              </ul>}
        </div>
        <div className="lc" style={{fontSize:12,marginTop:10}}>Counted at {at(data.generatedAt)}.</div>
      </>}
  </AdminPage>;
}

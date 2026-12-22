/* Support tickets (Section 5.1).
   The rules give 24 hours to acknowledge a complaint and one month to solve it, so both
   countdowns are on every ticket. Seller "Call me" requests have their own list. */
import {useState} from 'react';
import {adminApi} from './api';
import type {Ticket} from '../seller/types';
import {AdminPage,Chip,Col,Empty,ErrBox,Filter,Loading,Shots,Table,at,countdown,rs,useAsk,useAsync,useToast} from './ui';

type Row={ticket:Ticket,who:string};
const search=(r:Row)=>[r.ticket.number,r.ticket.subject,r.ticket.topic,r.who,r.ticket.status,r.ticket.orderId||''].join(' ');

const TOPICS:[string,string][]=[['order','Order'],['payment','Payment'],['return','Return'],
  ['damaged','Damaged item'],['seller_help','Seller help'],['other','Other']];

const statusFilter:Filter<Row>={key:'status',label:'Status',
  options:[['open','Open'],['in_progress','In progress'],['solved','Solved']],
  test:(r,v)=>r.ticket.status===v};
const topicFilter:Filter<Row>={key:'topic',label:'Topic',options:TOPICS,
  test:(r,v)=>r.ticket.topic===v};
const whoFilter:Filter<Row>={key:'who',label:'Raised by',
  options:[['seller','Seller'],['buyer','Buyer']],
  test:(r,v)=>(r.ticket.from||'seller')===v};

export function AdminTickets(){
  const {data,err,busy,reload}=useAsync(()=>adminApi.tickets(),[]);
  const [openId,setOpenId]=useState('');
  const [reply,setReply]=useState('');
  const [note,setNote]=useState('');
  const ask=useAsk();
  const toast=useToast();
  const after=(m:string)=>{toast(m);reload()};

  const rows=data||[];
  const calls=rows.filter(r=>r.ticket.callMeRequested&&!r.ticket.callMeDoneAt);

  const cols:Col<Row>[]=[
    {key:'number',head:'Ticket',sort:(a,b)=>a.ticket.number.localeCompare(b.ticket.number),
      cell:r=><><button type="button" className="b2" style={{padding:'2px 8px',fontSize:13}}
        onClick={()=>{setOpenId(r.ticket.id===openId?'':r.ticket.id);setReply('');setNote('')}}>
        {r.ticket.number}</button>
        <div className="lc" style={{fontSize:12}}>{r.ticket.subject}</div></>},
    {key:'who',head:'Raised by',sort:(a,b)=>a.who.localeCompare(b.who),cell:r=>r.who},
    {key:'topic',head:'Topic',sort:(a,b)=>a.ticket.topic.localeCompare(b.ticket.topic),
      cell:r=>TOPICS.find(t=>t[0]===r.ticket.topic)?.[1]||r.ticket.topic},
    {key:'ack',head:'24 hours to answer',cell:r=>{
      if(r.ticket.acknowledgedAt)return <span className="lc">Answered {at(r.ticket.acknowledgedAt)}</span>;
      const c=countdown(r.ticket.acknowledgeBy);
      return <span style={c.late?{color:'var(--danger)',fontWeight:700}:undefined}>{c.text}</span>;
    }},
    {key:'solve',head:'One month to solve',cell:r=>{
      if(r.ticket.solvedAt)return <span className="lc">Solved {at(r.ticket.solvedAt)}</span>;
      const c=countdown(r.ticket.solveBy);
      return <span style={c.late?{color:'var(--danger)',fontWeight:700}:undefined}>{c.text||'—'}</span>;
    }},
    {key:'status',head:'Status',sort:(a,b)=>a.ticket.status.localeCompare(b.ticket.status),
      cell:r=><Chip s={r.ticket.status}/>},
    {key:'when',head:'Raised',sort:(a,b)=>a.ticket.createdAt.localeCompare(b.ticket.createdAt),
      cell:r=>at(r.ticket.createdAt)},
  ];

  const open=rows.find(r=>r.ticket.id===openId);

  return <AdminPage tab="tickets" title="Support tickets"
    sub="A complaint must be acknowledged within 24 hours and solved within one month."
    actions={<button type="button" className="b2" onClick={reload}>Refresh</button>}>
    {ask.node}
    {busy?<Loading what="Opening the tickets"/>
      :err?<ErrBox msg={err} retry={reload}/>
      :<>
        {/* Sellers' "Call me" requests, kept separate so nobody misses them. */}
        {calls.length>0&&<div className="ad-box">
          <h3>Sellers asking for a call ({calls.length})</h3>
          <ul className="ad-time">{calls.map(r=><li key={r.ticket.id}>
            <i className="ti ti-phone-call"></i>
            <span><b>{r.who}</b> &middot; {r.ticket.number} &middot; {r.ticket.callMePhone||'no number given'}
              <span className="off" style={{display:'block',fontSize:12}}>{r.ticket.subject}</span></span>
            <button type="button" className="b2" style={{marginLeft:'auto',padding:'3px 10px',fontSize:13}}
              onClick={()=>adminApi.markCalled(r.ticket.id).then(()=>after('Marked as called.'))}>
              Mark as called</button>
          </li>)}</ul>
        </div>}

        <Table rows={rows} cols={cols} search={search} filters={[statusFilter,topicFilter,whoFilter]}
          empty={<Empty icon="help" title="No ticket yet"
            text="Complaints from buyers and sellers show here."/>}/>

        {open&&<div style={{marginTop:16}} className="ad-two">
          <div>
            <div className="ad-box">
              <h3>{open.ticket.number} &middot; {open.ticket.subject}</h3>
              <dl className="ad-kv">
                <dt>Raised by</dt><dd>{open.who}</dd>
                <dt>Topic</dt><dd>{TOPICS.find(t=>t[0]===open.ticket.topic)?.[1]||open.ticket.topic}</dd>
                {open.ticket.orderId&&<><dt>Order</dt>
                  <dd><a href={'#/admin/orders/'+open.ticket.orderId}>{open.ticket.orderId}</a></dd></>}
                <dt>Raised</dt><dd>{at(open.ticket.createdAt)}</dd>
                <dt>What they said</dt><dd style={{whiteSpace:'pre-wrap'}}>{open.ticket.message}</dd>
              </dl>
              {open.ticket.photos.length>0&&<div style={{marginTop:10}}>
                <Shots items={open.ticket.photos.map((u,i)=>({url:u,caption:`Photo ${i+1}`}))}/></div>}
            </div>

            <div className="ad-box">
              <h3>Replies</h3>
              {!open.ticket.replies.length
                ? <div className="lc">Nothing yet. The first reply also counts as the acknowledgement.</div>
                : <ul className="ad-time">{open.ticket.replies.map((rp,i)=><li key={i}>
                    <i className={`ti ti-${rp.from==='team'?'shield':'user'}`}></i>
                    <span>{rp.text}
                      <span className="off" style={{display:'block',fontSize:12}}>
                        {rp.from==='team'?'VanRozgar team':'They'} &middot; {at(rp.at)}</span></span>
                  </li>)}</ul>}
              <label className="f" htmlFor="ad-reply">Your reply</label>
              <textarea id="ad-reply" value={reply} onChange={e=>setReply(e.target.value)}
                placeholder="They are shown this exactly as you write it."/>
              <div className="ad-acts">
                <button type="button" className="b1" disabled={!reply.trim()}
                  onClick={()=>adminApi.replyTicket(open.ticket.id,reply)
                    .then(()=>{setReply('');after('Reply sent.')})}>Send the reply</button>
              </div>
            </div>

            {/* Internal notes are never shown to the seller or the buyer. */}
            <div className="ad-box">
              <h3>Notes for the team only</h3>
              {!open.ticket.notes?.length
                ? <div className="lc">No notes. These are never shown to the person who asked.</div>
                : <ul className="ad-time">{(open.ticket.notes||[]).map((n,i)=><li key={i}>
                    <i className="ti ti-note"></i>
                    <span>{n.text}<span className="off" style={{display:'block',fontSize:12}}>
                      {n.adminName} &middot; {at(n.at)}</span></span></li>)}</ul>}
              <label className="f" htmlFor="ad-note">Add a note</label>
              <textarea id="ad-note" value={note} onChange={e=>setNote(e.target.value)}/>
              <div className="ad-acts">
                <button type="button" className="b2" disabled={!note.trim()}
                  onClick={()=>adminApi.addNote(open.ticket.id,note)
                    .then(()=>{setNote('');after('Note added.')})}>Add the note</button>
              </div>
            </div>
          </div>

          <div>
            <div className="ad-box">
              <h3>Time left</h3>
              <div className="sl-row"><span>To acknowledge</span>
                <b>{open.ticket.acknowledgedAt?'Done':countdown(open.ticket.acknowledgeBy).text}</b></div>
              <div className="sl-row"><span>To solve</span>
                <b>{open.ticket.solvedAt?'Done':countdown(open.ticket.solveBy).text||'—'}</b></div>
            </div>

            <div className="ad-box">
              <h3>Status</h3>
              <div style={{marginBottom:9}}><Chip s={open.ticket.status}/></div>
              <div className="ad-acts">
                {open.ticket.status!=='in_progress'&&<button type="button" className="b2"
                  onClick={()=>adminApi.setTicketStatus(open.ticket.id,'in_progress')
                    .then(()=>after('Moved to in progress.'))}>In progress</button>}
                {open.ticket.status!=='solved'&&<button type="button" className="b1"
                  onClick={()=>ask.open({
                    title:'Mark this ticket solved?',
                    body:<>The countdown stops. You can open it again if the person comes back.</>,
                    confirm:'Mark solved',
                    onYes:()=>adminApi.setTicketStatus(open.ticket.id,'solved').then(()=>after('Marked solved.')),
                  })}>Mark solved</button>}
                {open.ticket.status==='solved'&&<button type="button" className="b2"
                  onClick={()=>adminApi.setTicketStatus(open.ticket.id,'open').then(()=>after('Opened again.'))}>
                  Open it again</button>}
              </div>
            </div>

            {open.ticket.callMeRequested&&<div className="ad-box">
              <h3>Call me</h3>
              <div style={{fontSize:14}}>{open.ticket.callMePhone||'No number given'}</div>
              <div className="lc" style={{fontSize:13,marginTop:4}}>
                {open.ticket.callMeDoneAt?`Called ${at(open.ticket.callMeDoneAt)}.`:'Not called yet.'}</div>
              {!open.ticket.callMeDoneAt&&<div className="ad-acts">
                <button type="button" className="b2"
                  onClick={()=>adminApi.markCalled(open.ticket.id).then(()=>after('Marked as called.'))}>
                  Mark as called</button></div>}
            </div>}
          </div>
        </div>}

        <div className="ad-box" style={{marginTop:16}}>
          <h3>Grievance officer</h3>
          <div className="lc" style={{fontSize:13}}>
            The rules require the name, contact and post of the grievance officer to be shown on the site.
            The public page is <a href="#/support">#/support</a>. The real name and number have to be filled
            in there before going live: they are not invented here.</div>
        </div>
      </>}
  </AdminPage>;
}

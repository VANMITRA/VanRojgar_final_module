import {useState} from 'react';
import {adminApi} from './api';
import {AdminPage,Col,Table,at,useAsk,useAsync,useToast} from './ui';
import {Empty,ErrBox,Loading} from '../seller/ui';
import type {Notice} from './types';

const go=(h:string)=>{location.hash=h};

/* #/admin/stories — the stories sellers wrote about themselves. The team may hide one,
   with a reason, but never rewrites a seller's words. */
export function AdminStories(){
  const {data,err,busy,reload}=useAsync(()=>adminApi.stories(),[]);
  const ask=useAsk();const toast=useToast();
  const [open,setOpen]=useState('');
  return <AdminPage tab="stories" title="Artisan stories" sub="Only what sellers wrote themselves.">
    {busy?<Loading what="Loading the stories"/>
    :err?<ErrBox msg={err} retry={reload}/>
    :!data?.length?<Empty icon="quote" title="No seller has written a story yet"
      text="A story appears here as soon as a seller writes one in their profile."/>
    :<>{data.map(s=><div key={s.id} className="ad-box" style={{marginBottom:10}}>
      <div className="row" style={{justifyContent:'space-between',alignItems:'flex-start'}}><div><b>{s.name}</b>
        <div className="sub" style={{margin:0}}>{[s.craft,s.place].filter(Boolean).join(' \u00b7 ')}</div></div>
        <span className="sl-chip">{s.hidden?'Hidden':'Showing'}</span></div>
      <p style={{margin:'8px 0',lineHeight:1.7}}>
        {open===s.id||s.story.length<260?s.story:s.story.slice(0,260)+'\u2026'}</p>
      {s.story.length>=260&&<button type="button" className="b2"
        onClick={()=>setOpen(open===s.id?'':s.id)}>{open===s.id?'Show less':'Read all'}</button>}
      {s.hidden&&s.reason&&<div className="sl-help">Hidden because: {s.reason}</div>}
      <div className="ad-acts">
        <button className="b2" onClick={()=>go('#/admin/all-sellers/'+s.id)}>Open the seller</button>
        {s.hidden
          ?<button className="b1" onClick={()=>ask.open({title:'Show this story again?',
            body:'It will appear on the artisan stories page and on the seller\u2019s profile.',
            confirm:'Show it',onYes:async()=>{await adminApi.setStoryHidden(s.id,false);reload();toast('The story is showing again.')}})}>Show it</button>
          :<button className="b2" onClick={()=>ask.open({title:'Hide this story?',
            body:'Write why. The seller is told, and their words are not changed.',
            reason:'required',confirm:'Hide it',
            onYes:async(reason:string)=>{await adminApi.setStoryHidden(s.id,true,reason);reload();toast('The story is hidden.')}})}>Hide it</button>}
      </div></div>)}</>}
    {ask.node}
  </AdminPage>;
}

/* #/admin/calls — the sellers and buyers who asked us to ring them. */
export function AdminCalls(){
  const {data,err,busy,reload}=useAsync(()=>adminApi.tickets(),[]);
  const ask=useAsk();const toast=useToast();
  const rows=(data||[]).filter(r=>r.ticket.callMeRequested);
  const waiting=rows.filter(r=>!r.ticket.callMeDoneAt);
  return <AdminPage tab="calls" title="Call me requests" sub="People who asked us to ring them back.">
    {busy?<Loading what="Loading the requests"/>
    :err?<ErrBox msg={err} retry={reload}/>
    :!rows.length?<Empty icon="phone" title="Nobody is waiting for a call"
      text="A seller can ask for a call from their support page. It shows here."/>
    :<>
      <div className="sub">{waiting.length} waiting, {rows.length-waiting.length} already called.</div>
      <Table rows={rows} empty="Nobody is waiting for a call."
        search={r=>`${r.who} ${r.ticket.number} ${r.ticket.callMePhone||''} ${r.ticket.subject}`}
        cols={[
          {key:'who',head:'Who',cell:r=><><b>{r.who}</b><div className="sub" style={{margin:0}}>{r.ticket.number}</div></>},
          {key:'about',head:'About',cell:r=>r.ticket.subject},
          /* The number is only here because they asked us to ring it. */
          {key:'phone',head:'Number they gave',cell:r=>r.ticket.callMePhone||'no number given'},
          {key:'asked',head:'Asked',cell:r=>at(r.ticket.createdAt),sort:(a,b)=>a.ticket.createdAt.localeCompare(b.ticket.createdAt)},
          {key:'state',head:'State',cell:r=>r.ticket.callMeDoneAt?`Called ${at(r.ticket.callMeDoneAt)}`:'Waiting'},
          {key:'do',head:'',cell:r=><div className="ad-acts">
            <button className="b2" onClick={()=>go('#/admin/tickets')}>Open</button>
            {!r.ticket.callMeDoneAt&&<button className="b1" onClick={()=>ask.open({title:'Mark as called?',
              body:'Only tick this once you have actually spoken to them.',confirm:'Yes, I called',
              onYes:async()=>{await adminApi.markCalled(r.ticket.id);reload();toast('Marked as called.')}})}>Mark as called</button>}
          </div>},
        ] as Col<typeof rows[0]>[]}/>
    </>}
    {ask.node}
  </AdminPage>;
}

/* #/admin/notices — everything the system has told the team. */
export function AdminNotices(){
  const {data,err,busy,reload}=useAsync(()=>adminApi.notices(),[]);
  return <AdminPage tab="notices" title="Notifications" sub="What the system has told the team.">
    {busy?<Loading what="Loading the notifications"/>
    :err?<ErrBox msg={err} retry={reload}/>
    :!data?.length?<Empty icon="bell" title="Nothing yet"
      text="New registrations, products waiting for approval, returns and reports show up here."/>
    :<Table rows={data as Notice[]} empty="Nothing yet."
      search={n=>`${n.event} ${n.text}`}
      cols={[
        {key:'at',head:'When',cell:n=>at(n.at),sort:(a,b)=>a.at.localeCompare(b.at)},
        {key:'event',head:'What',cell:n=>n.event.replace(/_/g,' ')},
        {key:'text',head:'Message',cell:n=>n.text},
        {key:'do',head:'',cell:n=>n.link?<button className="b2" onClick={()=>go(n.link!)}>Open</button>:null},
      ] as Col<Notice>[]}/>}
  </AdminPage>;
}

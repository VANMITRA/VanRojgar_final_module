import {useState} from 'react';
import {goLogin} from './auth/back';
import {buyerApi} from './buyer/api';
import {Chip,Empty,ErrBox,Loading,PhotoPick,useAction,useAsync,useBuyer,when} from './buyer/ui';
import {GRIEVANCE,TOPICS,searchHelp,topicName} from './help';
import type {Ticket} from './seller/types';

export {GRIEVANCE};

const STATUS:Record<string,string>={open:'Open',in_progress:'In progress',solved:'Solved',closed:'Solved'};

/* #/care and #/support — customer care: search the help, pick a topic, raise a complaint,
   then follow it by its number and reply to the team. */
export default function BuyerSupport({orderId}:{orderId?:string}){
  const {me,ready}=useBuyer();
  const tickets=useAsync(()=>buyerApi.tickets(),[]);
  const orders=useAsync(()=>buyerApi.orders(),[]);
  const [q,setQ]=useState('');
  const [topic,setTopic]=useState<Ticket['topic']>(orderId?'order':'other');
  const [order,setOrder]=useState(orderId||'');
  const [subject,setSubject]=useState(orderId?`Problem with order ${orderId}`:'');
  const [message,setMessage]=useState(''),[photos,setPhotos]=useState<string[]>([]);
  const [e,setE]=useState(''),[sent,setSent]=useState('');
  const [open,setOpen]=useState('');
  const [reply,setReply]=useState('');
  const act=useAction(),rep=useAction();
  const found=searchHelp(q);

  const send=()=>{
    if(!subject.trim()){setE('Write one line about the problem.');return}
    if(!order.trim()){setE('Please enter the Order ID.');return}
    if(!message.trim()){setE(topic==='other'?'Please describe the issue.':'Tell us a little more, so we can help.');return}
    setE('');
    act.run(()=>buyerApi.createTicket({topic,subject:subject.trim(),message:message.trim(),photos,orderId:order||undefined}),
      t=>{setSubject('');setMessage('');setPhotos([]);setOrder('');tickets.reload();setSent(t.number)});
  };
  const sendReply=(id:string)=>{
    if(!reply.trim())return;
    rep.run(()=>buyerApi.replyTicket(id,reply),()=>{setReply('');tickets.reload()},'Sent to the team.');
  };

  return <div style={{padding:'20px 0 0'}}>
    <h1>Customer care</h1>
    <div className="sub">Search for an answer, or write to us. Every message gets a number you can follow.</div>

    {/* ---- search the help ---- */}
    <div className="search" style={{maxWidth:560,margin:'0 0 16px'}}>
      <i className="ti ti-search" aria-hidden="true"></i>
      <input aria-label="Search help" placeholder="Search help, for example: return, code, delivery"
        value={q} onChange={ev=>setQ(ev.target.value)}/>
    </div>
    {q.trim()&&<div className="by-box">
      {!found.length?<div className="sub">Nothing matched. Raise a complaint below and we will answer.</div>
      :found.slice(0,6).map(([t,question,answer])=><div key={question} style={{marginBottom:12}}>
        <b>{question}</b><div className="sub" style={{margin:'4px 0 0'}}>{answer}</div>
        <span className="sl-chip">{topicName(t)}</span></div>)}
    </div>}

    {/* ---- topics ---- */}
    <div className="by-box"><h3>What is it about?</h3>
      <div className="by-chips">{TOPICS.map(([k,t])=>
        <button key={k} type="button" className={`fc${topic===k?' on':''}`} aria-pressed={topic===k}
          onClick={()=>{setTopic(k);setSent('')}}>{t}</button>)}</div>
      {topic==='other'&&<div className="sl-f" style={{marginTop:10}}>
        <div><label htmlFor="other">Describe your issue *</label>
          <textarea id="other" value={message} onChange={ev=>{setMessage(ev.target.value);setE('')}}/></div></div>}
    </div>

    {/* ---- raise a complaint ---- */}
    {!ready?<Loading/>:!me
      ?<Empty icon="lock" title="Please log in so we can answer you"
        action={<button className="b1" onClick={()=>goLogin()}>Log in</button>}/>
      :<div className="by-box"><h3>Raise a complaint</h3>
        {sent&&<div className="by-note" role="status">
          Your number is <b>{sent}</b>. We say we have got it within 24 hours and settle it within one month.</div>}
        <div className="sl-f">
          <div><label htmlFor="topic">Topic</label>
            <select id="topic" value={topic} onChange={ev=>setTopic(ev.target.value as Ticket['topic'])}>
              {TOPICS.map(([k,t])=><option key={k} value={k}>{t}</option>)}</select></div>
          <div><label htmlFor="order">Order ID *</label>
            <input id="order" list="my-orders" value={order} placeholder="For example ORD-1001"
              onChange={ev=>{setOrder(ev.target.value);setE('')}}/>
            <datalist id="my-orders">{(orders.data||[]).map(o=><option key={o.id} value={o.id}>{when(o.placedAt)}</option>)}</datalist></div>
          <div><label htmlFor="subject">In one line</label>
            <input id="subject" value={subject} onChange={ev=>{setSubject(ev.target.value);setE('')}}/></div>
          {topic!=='other'&&<div><label htmlFor="message">Tell us more *</label>
            <textarea id="message" value={message} onChange={ev=>{setMessage(ev.target.value);setE('')}}/></div>}
          <PhotoPick photos={photos} setPhotos={setPhotos} label="Add a photo"/>
          {e&&<div className="sl-e" role="alert">{e}</div>}
          {act.err&&<ErrBox msg={act.err}/>}
          <button className="b1" disabled={act.busy} onClick={send}>{act.busy?'Sending...':'Send'}</button>
        </div></div>}

    {/* ---- my tickets ---- */}
    {me&&<div className="by-box"><h3>My complaints</h3>
      {tickets.busy?<Loading what="Loading your messages"/>
      :tickets.err?<ErrBox msg={tickets.err} retry={tickets.reload}/>
      :!tickets.data?.length?<div className="sub">Nothing yet. Anything you send us shows here with its number.</div>
      :tickets.data.map(t=><div key={t.id} className="sl-card" style={{marginBottom:10}}>
        <div className="sl-it"><div className="m"><b>{t.subject}</b>
          <span>{t.number} &middot; {topicName(t.topic)} &middot; {when(t.createdAt)}</span></div>
          <span className="sl-chip">{STATUS[t.status]||t.status}</span></div>
        <button type="button" className="b2" onClick={()=>{setOpen(open===t.id?'':t.id);setReply('')}}>
          {open===t.id?'Hide':'Open'}</button>
        {open===t.id&&<div style={{marginTop:10}}>
          <div className="sub" style={{margin:0}}>{t.message}</div>
          {t.replies.map((r,i)=><div key={i} className="by-note" style={{marginTop:8}}>
            <b>{r.from==='team'?'VanRozgar team':'You'}</b> &middot; {when(r.at)}<div>{r.text}</div></div>)}
          {t.status!=='solved'&&<div className="sl-f" style={{marginTop:8}}>
            <div><label htmlFor={'r'+t.id}>Write back</label>
              <textarea id={'r'+t.id} value={reply} onChange={ev=>setReply(ev.target.value)}/></div>
            {rep.err&&<ErrBox msg={rep.err}/>}
            <button className="b1" disabled={rep.busy} onClick={()=>sendReply(t.id)}>
              {rep.busy?'Sending...':'Send reply'}</button></div>}
        </div>}
      </div>)}
    </div>}

  </div>;
}

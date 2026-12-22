import {useState} from 'react';
import {sellerApi} from './api';
import {TICKET_ACK_HOURS} from './config';
import type {Ticket} from './types';
import {Chip,Empty,ErrBox,Loading,SellerPage,useAction,useAsync,when} from './ui';

import {SELLER_TOPICS as TOPICS} from '../help';

/* Writing back on a ticket the seller already raised. */
function Reply({id,onDone}:{id:string,onDone:()=>void}){
  const [text,setText]=useState('');
  const act=useAction();
  return <div className="sl-f" style={{marginTop:8}}>
    <div><label htmlFor={'sr'+id}>Write back</label>
      <textarea id={'sr'+id} value={text} onChange={e=>setText(e.target.value)}/></div>
    {act.err&&<ErrBox msg={act.err}/>}
    <button className="b2" disabled={act.busy||!text.trim()}
      onClick={()=>act.run(()=>sellerApi.replyTicket(id,text),()=>{setText('');onDone()},'Sent to the team.')}>
      {act.busy?'Sending...':'Send reply'}</button>
  </div>;
}

export default function Support(){
  return <SellerPage tab="support" title="Seller support" sub="Tell us the problem. Every message gets a number you can follow.">
    {s=><Body phone={s.phone}/>}</SellerPage>;
}

function Body({phone}:{phone:string}){
  const {data,err,busy,reload}=useAsync(()=>sellerApi.listTickets(),[]);
  const [topic,setTopic]=useState<Ticket['topic']>('order');
  const [subject,setSubject]=useState(''),[message,setMessage]=useState('');
  const [callMe,setCallMe]=useState(false);
  const [fieldErr,setFieldErr]=useState('');
  const act=useAction();

  const send=()=>{
    if(!subject.trim()){setFieldErr('Write one line about the problem.');return}
    if(!message.trim()){setFieldErr('Tell us a little more, so we can help.');return}
    setFieldErr('');
    act.run(()=>sellerApi.createTicket({topic,subject:subject.trim(),message:message.trim(),callMe,callMePhone:callMe?phone:undefined}),
      t=>{setSubject('');setMessage('');setCallMe(false);reload();alert(`Your number is ${t.number}. We answer within ${TICKET_ACK_HOURS} hours.`)});
  };

  return <>
    <div className="sl-card"><h3>Ask for help</h3>
      <div className="sl-f">
        <div><label htmlFor="topic">What is it about?</label>
          <select id="topic" value={topic} onChange={e=>setTopic(e.target.value as Ticket['topic'])}>
            {TOPICS.map(([k,t])=><option key={k} value={k}>{t}</option>)}</select></div>
        <div><label htmlFor="subject">In one line</label>
          <input id="subject" value={subject} placeholder="The pickup did not come" onChange={e=>{setSubject(e.target.value);setFieldErr('')}}/></div>
        <div><label htmlFor="message">Tell us more</label>
          <textarea id="message" value={message} onChange={e=>{setMessage(e.target.value);setFieldErr('')}}/></div>
        <label className="sl-chk"><input type="checkbox" checked={callMe} onChange={e=>setCallMe(e.target.checked)}/>
          <span>Please call me on +91 {phone}. It is easier than writing.</span></label>
        {fieldErr&&<div className="sl-e" role="alert">{fieldErr}</div>}
        {act.err&&<ErrBox msg={act.err}/>}
        <button className="b1" disabled={act.busy} onClick={send}>{act.busy?'Sending...':'Send'}</button>
        <div className="sl-help">We answer within {TICKET_ACK_HOURS} hours. Help is available in Hindi and English.</div>
      </div>
    </div>

    <div className="sl-card"><h3>Your messages</h3>
      {busy?<Loading what="Loading your messages"/>
      :err?<ErrBox msg={err} retry={reload}/>
      :!data?.length?<Empty icon="message" title="No messages yet" text="Anything you send us appears here with its number."/>
      :data.map(t=><div key={t.id} className="sl-it"><div className="m">
        <b>{t.subject}</b><span>{t.number} &middot; {when(t.createdAt)}{t.callMeRequested?' \u00B7 call me':''}</span>
        {t.replies.map((r,i)=><div key={i} className="sl-help">{r.from==='team'?'VanRozgar: ':'You: '}{r.text}</div>)}
        {t.status!=='solved'&&<Reply id={t.id} onDone={reload}/>}
      </div><Chip s={t.status}/></div>)}
    </div>

    <div className="sl-card"><h3>Common questions</h3>
      {[['When do I get my money?','After the order is delivered and the 7 return days are over, it goes to your bank account.'],
        ['What if I cannot do an order?','Say No within 24 hours. The buyer gets a full refund and nothing happens to you.'],
        ['Can I change the price later?','Yes. Open the product, change it, and the team checks it again.'],
        ['I sold a piece at the market.','Open My products and tap Edit stock. It changes on the site at once.']]
        .map(([q,a])=><div key={q} style={{padding:'8px 0',borderTop:'1px solid var(--bd)'}}>
          <b style={{fontSize:14.5}}>{q}</b><div className="sub">{a}</div></div>)}
    </div>
  </>;
}

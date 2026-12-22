/* Community pages (Section 3.9).
   The keywords come from the sellers. AI only arranges them into a draft, and the draft is
   marked "Not checked" until a team member says the facts are right. AI can invent history
   and traditions, so publishing is refused until that box is ticked. */
import {useEffect,useState} from 'react';
import {adminApi} from './api';
import type {CommunityPage} from './types';
import {AdminPage,Empty,ErrBox,Loading,at,useAsk,useAsync,useToast} from './ui';

export function AdminCommunities(){
  const {data,err,busy,reload}=useAsync(()=>adminApi.communities(),[]);
  const [openId,setOpenId]=useState('');
  const [draft,setDraft]=useState('');
  const [checked,setChecked]=useState(false);
  const [mergeId,setMergeId]=useState('');
  const [preview,setPreview]=useState(false);
  const [busyDraft,setBusyDraft]=useState(false);
  const [msg,setMsg]=useState('');
  const ask=useAsk();
  const toast=useToast();

  const pages=data||[];
  const open=pages.find(c=>c.id===openId);

  /* When a different page is opened, load its text into the editor. */
  useEffect(()=>{
    if(!open)return;
    setDraft(open.draft);setChecked(open.factsChecked);setPreview(false);setMsg('');
  },[openId,open?.updatedAt]);

  const after=(m:string)=>{toast(m);reload()};
  const pick=(c:CommunityPage)=>{setOpenId(c.id===openId?'':c.id);setMergeId('')};

  return <AdminPage tab="communities" title="Community pages"
    sub="One page for every community, written by the team and checked before it goes out."
    actions={<button type="button" className="b2" onClick={reload}>Refresh</button>}>
    {ask.node}
    {busy?<Loading what="Opening the communities"/>
      :err?<ErrBox msg={err} retry={reload}/>
      :!pages.length
      ?<Empty icon="building-community" title="No community yet"
        text="A page appears here as soon as a seller names their community during registration."/>
      :<div className="ad-two">
        <div>
          <div className="ad-box">
            <h3>Communities ({pages.length})</h3>
            <div className="ad-wrap" style={{border:0}}>
              <table className="ad-t" style={{minWidth:0}}>
                <thead><tr><th>Name</th><th>Keywords</th><th>State</th></tr></thead>
                <tbody>{pages.map(c=><tr key={c.id}>
                  <td><button type="button" className="b2" style={{padding:'2px 8px',fontSize:13}}
                    onClick={()=>pick(c)}>{c.name}</button>
                    {c.alsoKnownAs.length>0&&<div className="lc" style={{fontSize:12}}>
                      also {c.alsoKnownAs.join(', ')}</div>}</td>
                  <td>{c.keywords.length}</td>
                  <td>{c.published
                    ? <span className="sl-chip sl-g">Published</span>
                    : c.factsChecked
                      ? <span className="sl-chip sl-w">Checked, not published</span>
                      : <span className="sl-chip sl-r">Not checked</span>}</td>
                </tr>)}</tbody>
              </table>
            </div>
          </div>

          {open&&<div className="ad-box">
            <h3>{open.name}</h3>
            {!open.factsChecked&&open.draft&&<div className="ad-flag">
              <i className="ti ti-alert-triangle"></i>
              <span><b>Not checked.</b> AI can invent history and traditions. A team member has to
                check every fact against a trusted source before this goes out.</span></div>}

            <div className="ad-ai">
              <b>Keywords the sellers gave ({open.keywords.length}):</b>{' '}
              {open.keywords.length?open.keywords.join(', ')
                :'None yet. They come from the community questions during seller registration.'}
              <div style={{marginTop:4}}>The draft may use only these words and sources the team has checked.</div>
            </div>

            <div className="ad-acts" style={{marginTop:0,marginBottom:10}}>
              <button type="button" className="b2" disabled={busyDraft||!open.keywords.length}
                onClick={async()=>{
                  setBusyDraft(true);setMsg('');
                  try{const c=await adminApi.makeDraft(open.id);setDraft(c.draft);setChecked(false);reload()}
                  catch(e:any){setMsg(e?.message||'The draft could not be made.')}
                  finally{setBusyDraft(false)}
                }}>{busyDraft?'Writing...':'Create draft with AI'}</button>
              <button type="button" className="b2" onClick={()=>setPreview(p=>!p)}>
                {preview?'Back to editing':'Preview'}</button>
            </div>
            {msg&&<ErrBox msg={msg}/>}

            {preview
              ? <div style={{border:'1px solid var(--bd)',borderRadius:10,padding:14}}>
                  {!open.factsChecked&&<div className="sl-chip sl-r" style={{marginBottom:9}}>Not checked</div>}
                  <h2 style={{fontSize:21,margin:'0 0 8px'}}>{open.name}</h2>
                  <div style={{whiteSpace:'pre-wrap',fontSize:14}}>{draft||'Nothing written yet.'}</div>
                  <div className="lc" style={{fontSize:12,marginTop:10}}>
                    This is how the page will read. Photos are added below.</div>
                </div>
              : <>
                  <label className="f" htmlFor="ad-draft">The page</label>
                  <textarea id="ad-draft" value={draft} onChange={e=>setDraft(e.target.value)}
                    style={{minHeight:220}}
                    placeholder="Write the page here, or start from the AI draft and correct it."/>
                </>}

            <label style={{display:'flex',gap:8,alignItems:'flex-start',fontSize:13,marginTop:10}}>
              <input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/>
              <span>A team member has checked every fact on this page against a trusted source.</span>
            </label>

            <div className="ad-acts">
              <button type="button" className="b2"
                onClick={()=>adminApi.saveCommunity(open.id,{draft,factsChecked:checked})
                  .then(()=>after('Saved.'))}>Save</button>
              <button type="button" className="b1" disabled={!checked||!draft.trim()}
                onClick={()=>ask.open({
                  title:'Publish this community page?',
                  body:<>It becomes the page every {open.name} seller is linked to. You have said the
                    facts were checked.</>,
                  confirm:'Publish',
                  onYes:async()=>{
                    await adminApi.saveCommunity(open.id,{draft,factsChecked:checked});
                    await adminApi.publishCommunity(open.id);
                    after('Page published.');
                  },
                })}>Publish</button>
            </div>
            {!checked&&<div className="lc" style={{fontSize:12,marginTop:8}}>
              Publishing stays switched off until the box above is ticked.</div>}
            {open.checkedBy&&<div className="lc" style={{fontSize:12,marginTop:6}}>
              Checked by {open.checkedBy} on {at(open.checkedAt)}.</div>}
            {open.publishedAt&&<div className="lc" style={{fontSize:12}}>
              Published {at(open.publishedAt)}.</div>}
          </div>}
        </div>

        <div>
          {/* "Gondi" and "Gond" are the same community: one page serves all its sellers. */}
          <div className="ad-box">
            <h3>Join two communities</h3>
            <p className="lc" style={{fontSize:13,margin:'0 0 8px'}}>
              When the same community was typed two ways, for example Gond and Gondi, fold one into
              the other. The kept page takes the other's name and keywords.</p>
            {!open
              ? <div className="lc">Open a community on the left first. That one is kept.</div>
              : <>
                  <div style={{fontSize:14,marginBottom:6}}>Keep: <b>{open.name}</b></div>
                  <label className="f" htmlFor="ad-merge">Fold in</label>
                  <select id="ad-merge" value={mergeId} onChange={e=>setMergeId(e.target.value)}>
                    <option value="">Choose a community</option>
                    {pages.filter(c=>c.id!==open.id).map(c=>
                      <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <div className="ad-acts">
                    <button type="button" className="b2" disabled={!mergeId} onClick={()=>ask.open({
                      title:'Join these two?',
                      body:<>{pages.find(c=>c.id===mergeId)?.name} is folded into {open.name}.
                        Its keywords move across and its page goes.</>,
                      confirm:'Join them',danger:true,
                      onYes:()=>adminApi.mergeCommunity(open.id,mergeId)
                        .then(()=>{setMergeId('');after('Communities joined.')}),
                    })}>Join them</button>
                  </div>
                </>}
          </div>

          <div className="ad-box">
            <h3>How a page is made</h3>
            <ol style={{margin:0,paddingLeft:18,fontSize:13,lineHeight:1.65}}>
              <li>Collect the keywords the sellers gave.</li>
              <li>AI prepares a draft from those keywords only.</li>
              <li>The team checks every fact.</li>
              <li>Add photos and publish.</li>
            </ol>
          </div>
        </div>
      </div>}
  </AdminPage>;
}

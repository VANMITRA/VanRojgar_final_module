import {Foot} from './helpers';
import ProductCard from './Card';
import {useCatalogue} from './catalogue';
import {communityOf} from './products';
import {COMMUNITY_INFO} from './communities';
import {Empty,NeedHelp} from './buyer/ui';

/* #/community/<name> — the community's story first, then every product from it. */
export default function CommunityPage({name}:{name:string}){
  const {all}=useCatalogue();
  const info=COMMUNITY_INFO[name];
  /* The product names the community itself, or the seller named it and the description says so. */
  const mine=all.filter(p=>communityOf(p)===name||
    ((p.community||'').toLowerCase().startsWith(name.toLowerCase())&&(p.about||'').includes(name)));

  if(!mine.length&&!info)return <div style={{padding:'20px 0'}}>
    <Empty icon="users" title="We do not have a page for this community yet"
      action={<button className="b1" onClick={()=>{location.hash='#/communities'}}>See the communities</button>}/><Foot/></div>;

  return <div className="cm-page">
    <h1>The {name} community</h1>
    {info&&<p className="cm-lead">{info.short}</p>}
    {info?.stories.map(s=><section key={s.title} className="cm-story">
      <h2>{s.title}</h2>{s.text.map(t=><p key={t}>{t}</p>)}</section>)}

    {mine.length>0&&<div className="sec"><h2>Products from the {name} community</h2>
      <div className="g4 cm-products" style={{marginTop:16}}>{mine.map(p=><ProductCard key={p.slug} p={p}/>)}</div></div>}
    <NeedHelp/><Foot/>
  </div>;
}

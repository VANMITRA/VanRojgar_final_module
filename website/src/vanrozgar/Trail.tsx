import {useApp} from './store';
import {bySlug} from './products';
import {trail} from './routes';

/* "Home › Support › Policies › Terms of use": the way from the home page to this page.
   Every step but the last is a link back. */
export default function Trail(){
  const a=useApp();
  const full=location.hash.replace(/^#\/?/,'').split('?')[0];
  if(!full)return null;
  const steps=trail(full,(seg,prev)=>prev==='product'&&bySlug[seg]?bySlug[seg].name
    :prev==='communities'&&seg!=='stories'?decodeURIComponent(seg)
    :(prev==='orders'||prev==='order-success')?decodeURIComponent(seg)
    :undefined);
  return <nav className="trail" aria-label="You are here"><ol>
    {steps.map((s,i)=><li key={i}>{s.link&&i<steps.length-1
      ?<a href={s.link}>{a.t(s.name)}</a>
      :<span aria-current={i===steps.length-1?'page':undefined}>{a.t(s.name)}</span>}</li>)}
  </ol></nav>;
}

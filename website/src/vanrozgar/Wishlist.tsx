import {useApp} from './store';
import {Foot} from './helpers';
import ProductCard from './Card';
import {useCatalogue} from './catalogue';

export default function Wishlist(){
  const a=useApp();
  const {map}=useCatalogue();
  const saved=a.wish.filter(w=>map[w.split('|')[0]]);
  return <div style={{padding:'20px 0 0'}}>
    <h1 style={{fontSize:26}}>Wishlist</h1><div className="sub">Products you saved with the heart.</div>
    {saved.length?<div className="g4" style={{marginTop:12}}>{saved.map(w=><ProductCard key={w} p={map[w.split('|')[0]]}/>)}</div>
    :<div className="st" style={{textAlign:'center',marginTop:12}}><div className="lc" style={{marginBottom:10}}>Nothing saved yet. Tap the heart on a product to save it.</div><button type="button" className="b1" onClick={()=>{location.hash='#/resources'}}>Browse products</button></div>}
    <Foot/>
  </div>;
}

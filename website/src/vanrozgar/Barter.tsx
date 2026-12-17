import {useApp} from './store';
import {Foot} from './helpers';

export default function Barter(){
  const a=useApp();
  const g=a.role==='gs'?['ok','You are logged in as a Gram Sabha member. You can start a swap.']:a.role==='out'?['warn','Log in as a Gram Sabha to start a swap.']:['warn','Barter is for Gram Sabha accounts. You can still send a request from the Shop page.'];
  return <>
    <div className="band" style={{margin:'0 calc(-1 * var(--gut))',padding:'26px var(--gut)'}}><div className="hero"><div><div className="eyebrow">Gram Sabha to Gram Sabha</div><h1>Swap, do not pay</h1><p style={{margin:'0 0 14px'}}>One village gives what it has plenty of and gets what it needs. Gram Sabhas swap forest produce directly with each other.</p><button className="b1" onClick={()=>a.swapStart()}><i className="ti ti-arrows-exchange"></i> Start a swap</button></div></div><div className={`box ${g[0]}`}>{g[1]}</div></div>
    <div className="sec" style={{border:0}}><h2>How a swap works</h2><div className="sub">Four steps, and no money changes hands for the produce.</div><div className="g4">{[['ti-basket','1. Pick what you give','Choose a product from your own village stock.'],['ti-search','2. Pick what you want','Choose a product from another Gram Sabha.'],['ti-users','3. Agree the amounts','Both Gram Sabhas agree how much each gives.'],['ti-truck-delivery','4. Hand over','Pick up yourselves, or use an approved delivery partner.']].map(x=><div key={x[1]} className="st"><div className="ic"><i className={`ti ${x[0]}`}></i></div><b>{x[1]}</b><div className="meaning">{x[2]}</div></div>)}</div></div>
    <div className="sec"><h2>Good to know</h2><div className="st">Only verified Gram Sabha accounts can swap. There is no fixed exchange rate: the two Gram Sabhas agree the amounts. Both must accept before anything moves. Delivery can be pick-up or an approved delivery partner.</div></div>
    
  </>;
}

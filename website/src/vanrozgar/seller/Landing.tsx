import {Foot} from '../helpers';
import {BRASS,CraftShot} from '../crop';
import {COMMISSION_PERCENT} from './config';
import {go} from './ui';

const STEPS=[
  ['user-plus','Fill one simple page','Your name, your mobile number, what you make and your bank account.'],
  ['camera','Add your product','Four photos from different angles and one live photo taken here, so buyers know it is real.'],
  ['receipt','Get orders','Say Yes, pack within three days and print the label. We arrange the pickup.'],
  ['wallet','Get your money','You receive exactly the amount you asked for, in your bank account.'],
];
const POINTS=[
  ['tag','You decide the price','You type what you want. VanRozgar adds its '+COMMISSION_PERCENT+'% on top, so the buyer pays that. You still receive your full amount.'],
  ['gift','Free to join','Registering and listing products cost nothing.'],
  ['map-pin','Sell across India','Not only the people who walk past your stall.'],
  ['language','Hindi and English','The whole site works in both.'],
];

export default function Landing(){
  return <>
    <section className="sec sl-hero" style={{paddingTop:18}}>
      <div>
        <div className="eyebrow">For artisans and makers</div>
        <h1 style={{fontSize:30,margin:'6px 0 10px'}}>Sell your products on VanRozgar</h1>
        <p style={{margin:'0 0 16px',maxWidth:620}}>Tribal and traditional artisans from anywhere in India can sell here. You list what you make, buyers across the country find it, and the money comes straight to your bank account.</p>
        <div className="row" style={{gap:10,flexWrap:'wrap'}}>
          <button className="b1" onClick={()=>go('#/sell/register')}>Register as a seller <i className="ti ti-arrow-right"></i></button>
          <button className="b2" onClick={()=>go('#/sell/dashboard')}>I have already registered</button>
        </div>
      </div>
      <CraftShot p={BRASS} className="sl-hero-shot"/>
    </section>

    <section className="sec"><h2 style={{fontSize:22,marginBottom:12}}>How it works</h2>
      <div className="sl-grid">{STEPS.map((s,i)=><div key={s[1]} className="sl-card">
        <span className="sl-chip sl-o">Step {i+1}</span>
        <h3 style={{marginTop:8}}><i className={`ti ti-${s[0]}`}></i> {s[1]}</h3>
        <div className="sub">{s[2]}</div></div>)}</div>
    </section>

    <section className="sec"><h2 style={{fontSize:22,marginBottom:12}}>Why sell here</h2>
      <div className="sl-grid">{POINTS.map(p=><div key={p[1]} className="sl-card">
        <h3><i className={`ti ti-${p[0]}`}></i> {p[1]}</h3><div className="sub">{p[2]}</div></div>)}</div>
    </section>

    <section className="sec"><div className="sl-card">
      <h3>What the price looks like</h3>
      <div className="sl-row"><span>You want</span><b>&#8377;900</b></div>
      <div className="sl-row"><span>VanRozgar {COMMISSION_PERCENT}%</span><b>&#8377;90</b></div>
      <div className="sl-row"><span>The buyer pays</span><b>&#8377;990</b></div>
      <div className="sl-row"><span>You receive</span><b>&#8377;900</b></div>
      <div className="sl-help">Delivery is added separately at checkout and is paid by the buyer.</div>
    </div></section>

    <section className="sec" style={{textAlign:'center',paddingBottom:24}}>
      <button className="b1" style={{padding:'0 26px'}} onClick={()=>go('#/sell/register')}>Register as a seller <i className="ti ti-arrow-right"></i></button>
    </section>
    <Foot/>
  </>;
}

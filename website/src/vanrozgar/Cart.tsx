import {useApp} from './store';
import {goLogin} from './auth/back';
import {Foot,Pic} from './helpers';
import {buyerApi} from './buyer/api';
import {Empty,ErrBox,Loading,NeedHelp,rs,useAsync,useBuyer} from './buyer/ui';

export default function Cart(){
  const a=useApp();
  const {me,ready}=useBuyer();
  const {data,err,busy,reload}=useAsync(()=>buyerApi.cart(),[]);
  if(busy||!ready)return <Loading what="Opening your cart"/>;
  if(err)return <ErrBox msg={err} retry={reload}/>;
  if(!me)return <div style={{padding:'20px 0'}}><Empty icon="lock" title="Please log in to see your cart"
    action={<button className="b1" onClick={()=>goLogin()}>Log in</button>}/><Foot/></div>;

  const lines=buyerApi.cartLines(data||[]);
  const t=buyerApi.totals(lines,0);
  const step=async(slug:string,vid:string,qty:number)=>{await buyerApi.setCartQty(slug,vid,qty);reload();};

  return <div className="rq-page">
    <h1>Cart</h1>
    {!lines.length
      ?<Empty icon="shopping-cart" title="Your cart is empty"
        action={<button className="b1" onClick={()=>{location.hash='#/shop'}}>Browse products</button>}/>
      :<>
        <div className="rq-card" style={{marginBottom:12}}>
          {lines.map(l=><div key={l.item.slug+l.item.variantId} className="cl">
            <div className="mini" style={{width:56,flex:'0 0 56px'}}><Pic p={l.product}/></div>
            <div style={{flex:1,minWidth:0}}>
              <a className="nm" href={'#/shop/product/'+l.product.slug} style={{textDecoration:'none'}}>{l.product.name}</a>
              <div className="lc">{rs(l.unitPrice)}{l.variantLabel!=='Standard'?` \u00B7 ${l.variantLabel}`:''}</div>
              {l.stock!==null&&l.stock<l.item.qty&&<div className="sl-e">Only {l.stock} left.</div>}
            </div>
            <div className="qs">
              <button type="button" aria-label="Less" onClick={()=>step(l.item.slug,l.item.variantId,l.item.qty-1)}>&minus;</button>
              <span>{l.item.qty}</span>
              <button type="button" aria-label="More" onClick={()=>step(l.item.slug,l.item.variantId,l.item.qty+1)}>+</button></div>
            <div className="nm" style={{minWidth:70,textAlign:'right'}}>{rs(l.lineTotal)}</div>
            <button type="button" className="ib" aria-label={`Remove ${l.product.name}`} onClick={()=>step(l.item.slug,l.item.variantId,0)}><i className="ti ti-trash"></i></button>
          </div>)}
        </div>
        <div className="rq-card">
          <div className="sl-row"><span>Products</span><b>{rs(t.products)}</b></div>
          <div className="sl-row"><span>Delivery</span><b>Based on your address</b></div>
          <button type="button" className="b1 rq-full" style={{marginTop:10}} onClick={()=>{location.hash='#/cart/checkout'}}>Go to checkout</button>
        </div>
      </>}
    <NeedHelp/><Foot/>
  </div>;
}

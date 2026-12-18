/* What the shop shows: the VanRozgar catalogue, plus any seller product our team has approved.
   Products a seller has just registered sit at "Pending review" and are left out until then. */
import {useApp} from './store';
import {PRODUCTS,Product,bySlug} from './products';
import {liveProducts} from './sell/sellerStore';

export function useCatalogue(){
  const a=useApp();
  const live=liveProducts(a.seller);
  if(!live.length)return {all:PRODUCTS,map:bySlug};
  return {
    all:[...PRODUCTS,...live] as Product[],
    map:{...bySlug,...Object.fromEntries(live.map(p=>[p.slug,p]))} as Record<string,Product>,
  };
}

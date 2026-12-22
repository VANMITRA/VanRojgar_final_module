/* What the shop shows: the VanRozgar catalogue, plus any seller product the team has approved.
   Products still waiting for approval are left out. One place, used by every buyer page. */
import {shopCatalogue} from './buyer/api';
export function useCatalogue(){return shopCatalogue()}

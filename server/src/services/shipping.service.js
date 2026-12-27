import { Listing } from '../models/Listing.js';
import { User } from '../models/User.js';
import { AppError, ErrorCodes } from '../core/errors.js';

// Courier charges come from these tables: neither DTDC nor India Post gave us a rate API.
// Rows are [up to grams, local, within state, same zone or metro, rest of India] in rupees.
export const RATES = {
  // Speed Post Parcel retail from 1 Aug 2026, copied from a blog (dopkart.in). NOT confirmed officially: check at the post office.
  speed_post: {
    slabs: [
      [500, 28, 76, 82, 90], [1000, 48, 101, 137, 143], [1500, 60, 130, 182, 228], [2000, 87, 178, 254, 319],
      [3000, 116, 243, 355, 450], [4000, 145, 298, 441, 560], [5000, 174, 361, 539, 686]
    ],
    extraKg: [35, 60, 95, 120],
    gstPercent: 18
  },
  // Fill in the DTDC branch rate card in the same shape. While null, DTDC is not offered.
  dtdc: null
};

const METRO = /^(11|400|500|560|600|700)/;
const WEST = /^(3[0-46-9]|4[0-8])/; // Rajasthan, Gujarat, Maharashtra, Madhya Pradesh
const MAHARASHTRA = /^4(0[0-24-9]|[1-4])/; // 403 is Goa

/** 0 local, 1 within Maharashtra, 2 zone or metro, 3 rest of India. ponytail: judged from pincode prefixes only. */
function zone(from, to) {
  if (from.slice(0, 3) === to.slice(0, 3)) return 0;
  if (MAHARASHTRA.test(from) && MAHARASHTRA.test(to)) return 1;
  if ((WEST.test(from) && WEST.test(to)) || (METRO.test(from) && METRO.test(to))) return 2;
  return 3;
}

export function cheapestRate({ grams, from, to }, rates = RATES) {
  const z = zone(from, to);
  const offers = Object.entries(rates).filter(([, card]) => card).map(([courier, card]) => {
    const last = card.slabs.at(-1);
    const slab = card.slabs.find((s) => grams <= s[0]);
    const rupees = slab ? slab[z + 1] : last[z + 1] + Math.ceil((grams - last[0]) / 1000) * card.extraKg[z];
    return { courier, chargePaise: Math.round(rupees * (100 + card.gstPercent)) };
  });
  return offers.sort((a, b) => a.chargePaise - b.chargePaise)[0];
}

const GRAMS = { g: 1, kg: 1000, quintal: 100000, litre: 1000 };
// ponytail: a piece, jar or bag without a stated weight counts as 500 g. The seller sets weightGrams to be exact.
export const parcelGrams = (listing, quantity) => Math.ceil(quantity * (listing.weightGrams || GRAMS[listing.unit] || 500));

export async function quoteShipping(listing, quantity, pincode) {
  const seller = await User.findById(listing.ownerId).select('pincode');
  if (!/^\d{6}$/.test(seller?.pincode || '')) {
    throw new AppError(ErrorCodes.CONFLICT, 'Courier delivery is not available: the seller has not added a pincode', 409);
  }
  const grams = parcelGrams(listing, quantity);
  return { ...cheapestRate({ grams, from: seller.pincode, to: pincode }), grams };
}

export async function quoteCart(items, pincode) {
  return Promise.all(items.map(async ({ listingId, quantity }) => {
    const listing = await Listing.findById(listingId);
    if (!listing) throw new AppError(ErrorCodes.NOT_FOUND, 'Listing not found', 404);
    return { listingId, ...(await quoteShipping(listing, quantity, pincode)) };
  }));
}

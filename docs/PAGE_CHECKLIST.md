# VanRozgar page checklist

Every page of the frontend, its URL and where it stands. Updated as each group is finished.
Status: **Done** = built and working on mock data · **Incomplete** = exists but something is missing ·
**Missing** = not built yet.

`docs/ui-reference.png` is **not in the repo**. The design follows the written brief: cream page,
dark green, soft gold accents, serif headings, white cards, lots of space.

## Buyer

| Page | URL | Status | Note |
|---|---|---|---|
| Home | `#/` | Done | Rebuilt in the new design |
| Shop | `#/resources` | Done | Search, category, sort and filters |
| Category | `#/resources` (category chosen) | Done | Same page with the filter set |
| Search results | `#/resources` (search typed) | Done | Same page |
| Photo search | `#/photo-search` | Done | Live camera, no gallery |
| Product | `#/product/<slug>` | Done | Photos, options, place, reviews |
| All communities | `#/communities` | Done | New page |
| Community detail | `#/community/<name>` | Done | |
| Artisan stories | `#/stories` | Done | New page; empty state when no seller has written one |
| Seller profile | `#/seller/<id>` | Done | Badge only for an approved seller, no invented rating |
| Login with OTP | `#/login` | Done | |
| Wishlist | `#/wishlist` | Done | Login needed |
| Cart | `#/cart` | Done | Login needed; empty and no badge when logged out |
| Checkout | `#/checkout` | Done | Online payment only, no cash on delivery |
| Payment success | `#/order-success/<ids>` | Done | |
| Payment failed | `#/payment-failed` | Done | |
| My orders | `#/orders` | Done | |
| Order detail and tracking | `#/orders/<id>` | Done | Steps, packing photos, invoice lines |
| Cancel order | `#/orders/<id>` | Done | 48-hour window, inside the order |
| Return or refund request | `#/orders/<id>` | Done | 7 days, photo needed |
| Return status | `#/orders/<id>` | Done | Shown on the order |
| Write review | `#/orders/<id>` | Done | Only after delivery, photo needed |
| Report product | `#/report/<slug>` | Done | New page; goes to admin |
| My account | `#/account` | Done | Name, addresses, language |
| Saved addresses | `#/account` | Done | Part of My account, not a second page |
| Notifications | `#/notifications` | Done | New page |
| My support tickets | `#/care` and `#/support` | Done | Customer care holds the list and the replies |

## Common

| Page | URL | Status | Note |
|---|---|---|---|
| About | `#/about` | Done | |
| How it works | `#/how-it-works` | Done | New page |
| Customer care | `#/care` | Done | New page: search, topics, complaint form, my tickets |
| FAQ | `#/faq` | Done | New page |
| Contact | `#/contact` | Done | Email only. No phone number until you give one |
| Grievance officer | `#/grievance` | Done | Name is a placeholder |
| Terms | `#/terms` | Done | Draft |
| Seller terms | `#/seller-terms` | Done | Draft, new page |
| Privacy | `#/privacy` | Done | Draft |
| Returns policy | `#/returns-policy` | Done | Draft |
| Shipping policy | `#/shipping-policy` | Done | Draft |
| Page not found | any unknown URL | Done | |
| Something went wrong | `#/error` | Done | Also shown by the error boundary |
| No internet | `#/offline` | Done | Shows by itself when the connection drops |
| Access denied | `#/denied` | Done | |

## Seller

| Page | URL | Status | Note |
|---|---|---|---|
| Sell on VanRozgar | `#/sell` | Done | |
| Registration | `#/sell/register` | Done | **One page** (was 7 steps), own small header, no Aadhaar copies |
| Approval status | `#/sell/status` | Done | |
| Dashboard | `#/sell/dashboard` | Done | |
| Add product | `#/sell/products/new` | Done | 4 photos + 1 live photo, 900 + 90 = 990 |
| Edit product | `#/sell/product/<id>` | Done | Edits go back for approval |
| My products | `#/sell/products` | Done | |
| Orders | `#/sell/orders` | Done | |
| Order detail with packing photos | `#/sell/orders/<id>` | Done | |
| Shipping label | `#/sell/label/<id>` | Done | New page, printable |
| Returns | `#/sell/returns` | Done | |
| Earnings | `#/sell/earnings` | Done | |
| Profile | `#/sell/profile` | Done | |
| Notifications | `#/sell/notifications` | Done | New page |
| Support | `#/sell/support` | Done | Own topics and Request a call |
| Seller guide | `#/sell/guide` | Done | New page: photos, pricing, packing, legal |
| Account blocked | `#/sell/blocked` | Done | New page |

## Admin (no public link anywhere)

| Page | URL | Status | Note |
|---|---|---|---|
| Login | `#/admin/login` | Done | ID, password and OTP |
| Dashboard | `#/admin` | Done | |
| Seller approvals | `#/admin/sellers` | Done | |
| Product approvals | `#/admin/products` | Done | |
| All sellers | `#/admin/all-sellers` | Done | |
| Orders | `#/admin/orders` | Done | |
| Returns and refunds | `#/admin/returns` | Done | |
| Payouts | `#/admin/payouts` | Done | |
| Support tickets | `#/admin/tickets` | Done | |
| Call me requests | `#/admin/calls` | Done | New page |
| Community pages | `#/admin/communities` | Done | |
| Artisan stories | `#/admin/stories` | Done | New page: show or hide a seller's story |
| Reviews and reported products | `#/admin/reviews` | Done | |
| Reports | `#/admin/reports` | Done | Only numbers counted from the data |
| Settings | `#/admin/settings` | Done | Commission in one place |
| Activity log | `#/admin/activity` | Done | |
| Notifications | `#/admin/notices` | Done | New page |

## Placeholders still to fill

- Grievance officer: name and post.
- A phone number for customer care (none is shown anywhere until you give one).
- The registered business address and GST number for the policy pages.
- Legal adviser's check on all five policy pages, which are marked as drafts.

## What was added in this round

New API calls (all written into the contracts): buyer notifications and mark-read, buyer product
report, buyer ticket replies, seller notifications and mark-read, seller ticket replies,
admin artisan stories and show/hide.

New pages: `#/communities`, `#/stories`, `#/notifications`, `#/report/<slug>`, `#/care`,
`#/faq`, `#/contact`, `#/grievance`, `#/how-it-works`, `#/seller-terms`, `#/error`, `#/offline`,
`#/denied`, the not-found page, `#/sell/notifications`, `#/sell/guide`, `#/sell/blocked`,
`#/sell/label/<id>`, `#/admin/calls`, `#/admin/stories`, `#/admin/notices`.

Also: a blocked seller is stopped on every seller page and sent to `#/sell/blocked`; the offline
strip appears by itself when the connection drops; the footer and the menu reach every new page;
`#/support` and `#/care` are the same page, so customer care is not duplicated.

## Still to do

- Hindi and Marathi cover every page title, button and label. The long help answers, the seller
  guide and the policy drafts are still English only: they are long and should be translated by a
  person who writes Hindi well.
- The pages were checked by reading the code and by the automated journey, not by screenshots:
  there is no headless browser in this project and none was added.


---

## The one-page seller registration

`#/sell/register` was rebuilt as a single page. What it is made of:

| File | What it holds |
|---|---|
| `website/src/vanrozgar/seller/Register.tsx` | The page: its own small header, four groups, the end |
| `website/src/vanrozgar/seller/registerCheck.ts` | What the form holds and every check, with no screen in it, so it can be tested |
| `website/src/vanrozgar/seller/register.css` | Only the layout. Every colour and size comes from `theme.css` |
| `website/scripts/register.ts` | 63 checks: `npm run test:register` |

Gone: the steps, the progress bar, Next and Back, the "check your details" step and the word
"(optional)". Compulsory fields carry a red `*`; optional ones carry nothing.

Still a mock, waiting for the backend:

- **The pincode lookup** fills the state only for four postal ranges and never fills a district,
  because a guessed district would be printed on a real parcel label. See
  `GET /seller/pincode/:pincode` in `SELLER_API_CONTRACT.md`.
- **The OTP** accepts `123456`. The test code is shown on the page only in a development build.
- **The bank check** reads a name back from a made-up bank. An account ending in `0000` comes
  back with a different name, to test the mismatch message.

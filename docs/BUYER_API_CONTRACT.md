# VanRozgar — Buyer API contract

Companion to `docs/SELLER_API_CONTRACT.md`. **Shapes are not duplicated**: `Product`,
`Variant`, `Order`, `ReturnRequest`, `Ticket` and `Community` come from
`website/src/vanrozgar/seller/types.ts`. Buyer-only shapes (`Address`, `BuyerProfile`,
`CartItem`, `Review`, `DeliveryQuote`, `PaymentResult`, `PhotoSearchResponse`) are in
`website/src/vanrozgar/buyer/types.ts`.

- The only file the buyer pages call: `website/src/vanrozgar/buyer/api.ts`
- Switch to the real backend with the **same** setting the seller side uses: `VITE_SELLER_API`
- Errors use the same envelope as the seller contract: `{ code, message, field? }`

Buyer and seller share one store, so an approved seller product appears in the shop and a
buyer's order appears in that seller's Orders page. The backend must keep that true.

## Rules the BACKEND must enforce itself

| Rule | Where |
|---|---|
| **Price**: `buyerPrice = sellerAmount + 10%`. Never trust a price sent by the client. | every product read, checkout |
| **Delivery charge** is decided by the backend from weight and distance, per seller group | `POST /buyer/checkout/quote` |
| **Stock**: never sell more than the variant holds; decrement on payment | checkout |
| **Payment verification**: confirm with Razorpay server-side before any order exists | `POST /buyer/checkout` |
| **48-hour cancel**, counted from the exact second the order was placed | `POST /buyer/orders/:id/cancel` |
| **Pickup must not start before 48 hours** have passed | order flow |
| **7-day return** from delivery, only for damaged / wrong / not as described | `POST /buyer/returns` |
| **48-hour damage report** | `POST /buyer/returns` |
| **Food is never returned**; a refund may be asked if spoiled | `POST /buyer/returns` |
| **Only a buyer who received the product may review**, and a photo is compulsory | `POST /buyer/reviews` |
| Buyers and sellers never get each other's contact details | every response |
| Login is needed for cart, wishlist, checkout, orders, returns, reviews | all `/buyer/*` except products |

**Never send to a buyer**: the seller's phone, full address, bank details or PAN.
A buyer sees only the seller or business name, the village/town, district and state, the
VanRozgar customer-care number, and the rating and badge.

## 1. Login — pages: Login, every page that needs it

### `POST /buyer/otp/send` — `{ "phone": "9876543210" }` → `{ "sent": true }` · errors `bad_phone`
### `POST /buyer/otp/verify` — `{ "phone": "...", "code": "123456" }` → `BuyerProfile` · errors `bad_otp`
### `GET /buyer/me` → `BuyerProfile | null`
### `PATCH /buyer/me` — name, email, notification choices → `BuyerProfile`

```json
{ "id": "BUY-0001", "phone": "9876543210", "name": "Asha",
  "email": "asha@example.com", "notifyEmail": true, "notifySite": true }
```

OTP login is the same system the seller side uses. Test code while SMS is being approved: `123456`.

## 2. Shop — pages: Home, Shop, Category, Search, Product

### `GET /products` → `ShopProduct[]` (only `approved` seller products, plus the catalogue)
### `GET /products/:slug` → `ShopProduct` · errors `not_found`
### `GET /products/search?q=tokri` → `ShopProduct[]`

Search must cope with **Hindi, Hinglish and spelling mistakes**: `tokri` and `baskit` must both
return baskets. The frontend already does this over the local list
(`buyer/search.ts`); when the backend takes over it must do at least as well.

`ShopProduct` is the catalogue product plus, where known: `sellerId`, `sellerName`,
`livePhoto`, `variants`, `weightGrams`, `material`, `rating`, `reviewCount`.
**Any of these may be missing** — the 60 existing products have no seller and no live photo,
and `community` is `null` where the product is listed by place only. Never invent them.

### `POST /products/photo-search` — page: Photo search
multipart: `photo` (file or data URL), optional `hint`.

```json
{ "guess": "Sabai grass basket", "guessCategory": "Bags, Baskets & Natural Fibre",
  "found": true, "nearestCategory": null,
  "groups": [
    { "key": "same",          "title": "We found this product",              "products": [ ... ] },
    { "key": "other_colours", "title": "The same product in other colours",
      "note": "Not available in black, but we have it in brown and red",     "products": [ ... ] },
    { "key": "similar",       "title": "Similar products",                   "products": [ ... ] },
    { "key": "all_of_type",   "title": "All baskets",                        "products": [ ... ] } ] }
```

Groups come back **in that order**. Colour must matter less than shape and type: a different
colour must never stop a product being found. When we sell nothing of that type, return
`found: false` with `nearestCategory` set, and the page says so plainly.

## 3. Wishlist and cart — login needed

### `GET /buyer/wishlist` → `string[]` of slugs
### `POST /buyer/wishlist` — `{ "slug": "..." }` → the new list (it toggles)
### `GET /buyer/cart` → `CartItem[]`
### `POST /buyer/cart` — `{ "slug": "...", "variantId": "v1", "qty": 1 }` → `CartItem[]`
### `PATCH /buyer/cart` — `{ "slug", "variantId", "qty" }`, `qty: 0` removes → `CartItem[]`

All five return `not_logged_in` when there is no session. The page then sends the buyer to
login and **brings them back to the same product and finishes what they clicked**.

## 4. Addresses — page: Checkout, My account

### `GET /buyer/addresses` → `Address[]`
### `POST /buyer/addresses` → `Address[]` · `DELETE /buyer/addresses/:id` → `Address[]`

## 5. Checkout and payment — pages: Checkout, Order success, Payment failed

### `POST /buyer/checkout/quote`
```json
{ "items": [ { "slug": "...", "variantId": "v1", "qty": 2 } ], "state": "Maharashtra" }
```
→
```json
{ "perSeller": [ { "sellerId": "SLR-0001", "sellerName": "Asha Crafts",
                   "weightGrams": 1200, "charge": 130 } ], "total": 130 }
```

### `POST /buyer/checkout`
```json
{ "method": "upi", "addressId": "ADR-0001", "razorpayPaymentId": "pay_xxx" }
```
→
```json
{ "ok": true, "paymentId": "pay_xxx", "orderIds": ["ORD-0007", "ORD-0008"] }
```
On failure: `{ "ok": false, "orderIds": [], "message": "..." }`.

**One payment, then one order per seller.** Methods: UPI, card, net banking through Razorpay
**test mode**. No cash on delivery. No coupons or discounts. The backend verifies the payment
with Razorpay before creating anything, and it — not the client — decides the delivery charge
and the final amount.

## 6. Orders — pages: My orders, Order detail, Tracking

### `GET /buyer/orders` → `Order[]`, newest first
### `GET /buyer/orders/:id` → `Order`
### `POST /buyer/orders/:id/cancel` → `Order` with `status: "cancelled"`, buyer refunded in full
Errors: `cancel_closed` once 48 hours have passed from `placedAt`.

Statuses shown as a track: `placed → accepted → packed → picked_up → on_the_way → delivered →
completed`; also `cancelled`, `return_asked`, `refunded`.

## 7. Returns — page: Return request

### `POST /buyer/returns`
```json
{ "orderId": "ORD-0007", "reason": "not_as_described",
  "note": "The colour is different from the photos", "photos": ["data:image/jpeg;base64,..."] }
```
→ a `ReturnRequest` with `status: "open"`; the order becomes `return_asked`.

`reason`: `wrong_item`, `not_as_described`, `damaged_packing`, `damaged_courier`,
`food_spoiled`. Errors: `return_closed` (past 7 days, or not delivered),
`damage_late` (damage told after 48 hours), `photo_required`.
**"I do not like it" is not accepted.** Food is never collected; a refund may still be given.

### `GET /buyer/returns` → `ReturnRequest[]`

## 8. Reviews — page: Write a review, Product page

### `GET /products/:slug/reviews` → `Review[]`
### `POST /buyer/reviews`
```json
{ "productSlug": "...", "orderId": "ORD-0007", "rating": 5,
  "text": "Beautiful work", "photos": ["data:image/jpeg;base64,..."] }
```
Errors: `not_delivered`, `photo_required`.

## 9. Support — pages: Buyer support, Need help?, Problem with this order

### `GET /buyer/tickets` → `Ticket[]`
### `POST /buyer/tickets`
```json
{ "topic": "damaged", "subject": "Item arrived broken", "message": "...",
  "photos": [], "orderId": "ORD-0007" }
```
→ a `Ticket` with a `number` shown to the buyer and `acknowledgeBy = createdAt + 24 hours`.
Topics: `order`, `payment`, `return`, `damaged`, `seller_help`, `other`.
Status: `open`, `in_progress`, `solved`.

The grievance officer's name, contact and post must be shown on the site. They are a visible
placeholder in the frontend until you give us the real name.

## Build this first

1. `GET /buyer/me` + OTP send/verify — nothing that needs login works before this.
2. `GET /products`, `GET /products/:slug`, `GET /products/search` — the shop is the front door.
3. Cart, wishlist, addresses.
4. `POST /buyer/checkout/quote` and `POST /buyer/checkout` **with real Razorpay verification** —
   this is the one place money is involved, so it must be server-side and never trusted to the page.
5. `GET /buyer/orders`, cancel with the 48-hour rule.
6. Returns with the 7-day and 48-hour rules, then reviews, then tickets.
7. `POST /products/photo-search` last: the page works with a mock until then.


## Added for the remaining pages (customer care, notifications, reporting)

Every endpoint below needs a logged-in buyer. The backend must check the session itself.

### GET /buyer/notifications
What the team has told this buyer. Used by `#/notifications`.
Response: `[{"id":"NTC-0007","at":"2026-03-04T09:10:00Z","to":"buyer","toId":"BYR-0001","event":"order_packed","text":"Your order ORD-0003 has been packed.","link":"#/orders/ORD-0003","read":false}]`
Errors: `401 not_logged_in`.

### POST /buyer/notifications/read
Marks every notification of this buyer as read. Response `{"ok":true}`.

### POST /buyer/product-reports
A buyer reports a product. Used by `#/report/<slug>`.
Request: `{"slug":"lac-bangles","reason":"It is not handmade","note":"optional"}`
Response: `{"id":"REP-0002","productSlug":"lac-bangles","byBuyerId":"BYR-0001","reason":"It is not handmade","createdAt":"...","status":"open"}`
Errors: `401 not_logged_in`, `404 not_found`.
**The product is never taken off the shop by this call.** A team member decides, on `#/admin/reviews`.

### POST /buyer/tickets/{id}/replies
The buyer writes back on their own complaint. Used by `#/care`.
Request: `{"text":"Thank you."}` · Response: the whole ticket, replies included.
Errors: `401 not_logged_in`, `400 empty`, `404 not_found`.
The backend must refuse a ticket that belongs to somebody else.

### GET /buyer/tickets
Already in this contract. It must now return **only the tickets of the logged-in buyer**.

### Customer care topics
`topic` is one of: `order`, `payment`, `delivery`, `return`, `damaged`, `account`, `selling`, `seller_help`, `other`.
Every ticket is acknowledged within 24 hours (`acknowledgeBy`) and settled within one month (`solveBy`).


## Buyer accounts: email and password (replaces the phone OTP login)

Buyers now sign up and log in with an email address and a password made on this site.
`POST /buyer/otp/send` and `POST /buyer/otp/verify` are **no longer used by the website**.
Seller registration still uses phone and OTP, and the admin login is unchanged.

**The backend owns the password.** It must be hashed with bcrypt or argon2 on the server and never
returned, logged or sent to the browser. The frontend sends it once over HTTPS and keeps nothing.
The session must be a server-set cookie or a token the server issues, never the password.

### POST /buyer/signup
Request: `{"name":"Asha Patel","email":"asha@example.com","password":"a-good-password"}`
Response `201`: the buyer profile — `{"id":"BUY-0001","email":"asha@example.com","name":"Asha Patel","phone":"","notifyEmail":true,"notifySite":true}`
Signing up also logs them in.
Errors:
- `400 bad_name` — field `name`: "Please write your name."
- `400 bad_email` — field `email`: "Write an email address like name@example.com."
- `400 weak_password` — field `password`: at least 8 characters.
- `409 email_taken` — field `email`: "This email is already signed up. Please log in instead."

### POST /buyer/login
Request: `{"email":"asha@example.com","password":"a-good-password"}`
Response `200`: the same buyer profile.
Errors:
- `404 not_signed_up` — field `email`: "You have not signed up yet. Please sign up first, then log in."
- `401 wrong_password` — field `password`: "That password is not right. Please try again."
- `400 bad_email`, `400 no_password`.

**Note on the two messages above.** The website tells the person plainly when an email has no account,
because that is what they asked for and it is how they expect a shop to behave. It does leak whether an
email is registered. If you would rather not, the backend may answer both cases with one message; the
frontend shows whatever message the API sends.

### GET /buyer/email-taken?email=...
`{"taken":true}` — used only to show the right message on the forms. Rate-limit it.

### Where login is asked for
Adding to the cart or the wishlist, checkout, orders, returns, reviews, reporting a product and
customer care all need a session, and the backend must check it. Browsing, searching, the product
pages, communities and the policy pages need none.

---

## Logging in (changed)

One login page for everybody, at `#/login`. The person types a mobile number **or** an email
address in a single box. A mobile number asks for a 6-digit code; an email asks for the password.
The admin uses the same page and the same endpoint. Nothing on the site links to an admin login.

| Call | Body | Answer |
| --- | --- | --- |
| `POST /api/v1/auth/login` | `{phone, password}` — `phone` may be a mobile number or an email | `{token, user}` |
| `POST /api/v1/auth/otp/send` | `{phone}` | `{sent:true, demo?, code?}` |
| `POST /api/v1/auth/otp/verify` | `{phone, code}` | `{token, user, demo?, address?}` |
| `GET  /api/v1/auth/mode` | — | `{demo, otp}`: what the page may offer |
| `GET  /api/v1/auth/session` | — | `{user}` from the session cookie, or `{user:null}` |
| `POST /api/v1/auth/logout` | — | `204`, and the session cookie is cleared |

Rules the backend keeps:

* **The admin email and password live in `server/.env` only** (`ADMIN_EMAIL`, `ADMIN_PASSWORD`).
  They are compared on the server, with a timing-safe compare. They are never sent to the browser,
  never put in the bundle, never written to a log, and never committed.
* A wrong admin password gives **exactly the message a wrong buyer password gives**, so the page
  never reveals that an admin account exists.
* **Five wrong attempts** per IP and login id lock that pair for 15 minutes. The count is kept in
  memory as well as in MongoDB, so the limit still holds when the database is down.
* On success the server sets an **httpOnly** session cookie (`vr_session`), `Secure` and
  `SameSite=None` in production. JavaScript in the page can never read it.
* **Every new account is a buyer.** Selling is asked for later and does not change the account:
  a seller can still buy. The backend must still check the role on every seller and admin endpoint
  — hiding a page in the frontend is not security.
* There is **no SMS service yet**, so `otp/send` answers `501` for every number except the demo one.

### The demo buyer

`DEMO_MODE=true` in `server/.env` lets mobile **9000000001** log in with the code **123456** as
"Demo Buyer", with one saved address, **without MongoDB**. It is forced off whenever
`NODE_ENV=production`. None of the MongoDB code was removed: a real account still goes through it.

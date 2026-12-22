# Backend build order

One order of work covering all three contracts:
[SELLER_API_CONTRACT.md](SELLER_API_CONTRACT.md), [BUYER_API_CONTRACT.md](BUYER_API_CONTRACT.md),
[ADMIN_API_CONTRACT.md](ADMIN_API_CONTRACT.md).

The whole frontend already runs on mock data that follows these contracts exactly. Setting one
environment variable, `VITE_SELLER_API=https://api.example.com`, switches all three sides from the
mock to the real backend. Nothing else in the frontend changes.

Each stage below is usable on its own: when it is done, that part of the site can be switched on
while the rest stays on the mock.

---

## Before anything: four rules that hold everywhere

1. **The server decides, not the browser.** Status, price, payout state, commission and every
   deadline are worked out on the server. Never trust a value the client sends for these.
2. **The admin role is checked on every `/admin/*` endpoint.** Hiding pages in the browser is not
   security. `/admin` is only a URL and anyone can type it.
3. **Private seller details never travel in a list.** Phone, full address, bank and PAN come back
   only from the one reveal endpoint, which writes down who asked and when.
4. **Buyers never receive** a seller's phone, full address, bank or PAN, in any response.

---

## Stage 1 — Identity and sessions

*Nothing else works without this.*

- `POST /seller/otp/send`, `/seller/otp/verify`, `GET /seller/me`
- `POST /buyer/otp/send`, `/buyer/otp/verify`, `GET /buyer/me`, `POST /buyer/logout`
- `POST /admin/login` → `POST /admin/login/otp` → `GET /admin/me`, `POST /admin/logout`

Sellers and buyers log in with a mobile number and an OTP. Admins need an **ID, a password and an
OTP**, with a separate login per team member. Rate-limit all of these. Admin passwords are set out
of band; no endpoint accepts one from the team page.

**Done when:** all three sides can log in and `/me` returns the right person.

## Stage 2 — Sellers, and the admin approval of them

- `POST /seller/register`, `PATCH /seller/me`, `POST /seller/bank-check`
- `GET /admin/sellers`, `GET /admin/sellers/:id`
- `POST /admin/sellers/:id/approve`, `/reject`
- `POST /admin/sellers/:id/reveal` and `GET /admin/private-views`

The bank name check is a real penny-drop or name-match call. Store only the **last 4 digits** of the
account and the IFSC; never the full number, and never an Aadhaar number or copy.

A rejection carries a compulsory reason, and the seller is shown that exact text.

**Done when:** a seller can register and an admin can approve or reject them, and every reveal of a
private field is recorded.

## Stage 3 — Products and their approval

- `POST/PUT /seller/products`, `GET /seller/products`, `GET /seller/products/:id`
- `PATCH /seller/products/:id/stock`
- `GET /admin/products`, `GET /admin/products/:id`, `POST /admin/products/:id/approve`, `/reject`
- `GET /products`, `GET /products/:slug` (the shop)

Three rules the server owns:

- **Commission.** `buyerPrice = sellerAmount + sellerAmount × rate ÷ 100`, worked out server-side
  from the one stored rate. Never take `buyerPrice` from the client.
- **Every product needs approval.** There is no "only the first three" rule.
- **Changes come back.** A photo, name or price change on an approved product sets it back to
  `waiting` and keeps the old values in `previous`. A **stock** change does not.

A blocked seller's products must not appear in the shop, and a blocked seller must not be able to
add or change one.

**Done when:** a seller can list a product, an admin can approve it, and it shows in the shop.

## Stage 4 — Cart, checkout and orders

- `GET/POST/PATCH /buyer/cart`, `/buyer/addresses`, `POST /buyer/quote`
- `POST /buyer/pay` — Razorpay
- `GET /buyer/orders`, `GET /seller/orders`, `GET /admin/orders`
- `POST /seller/orders/:id/answer`, `/packing-photo`, `/ready`
- `POST /admin/orders/:id/status`, `/remind`, `/cancel`
- `POST /buyer/orders/:id/cancel`

**One payment, one order per seller** (Section 9.2 question 1). Delivery is charged per seller and
stored on the order as its own figure, so the money always adds up:
`sellerAmount + commission + delivery = buyerPrice`.

Deadlines, all on the server clock:

| Clock | Length | What happens |
|---|---|---|
| Seller's answer | 24 h from `placedAt` | No answer → cancel the order, refund in full |
| Packing | 3 days from `acceptedAt` | Alert the admin |
| Buyer cancel | 48 h from `placedAt` | The buyer may cancel freely |
| Pickup | not before 48 h | Refuse `picked_up` earlier |

Mark every order `isTest: true` until real payments are switched on.

**Done when:** a buyer can pay, the seller sees the order, and the admin can move it to delivered.

## Stage 5 — Returns and refunds

- `POST /buyer/returns`, `GET /seller/returns`, `GET /admin/returns`
- `POST /admin/returns/:id/decide`, `GET /admin/claims`

Apply the Section 3.7 table on the server: who may ask, within how long, what the result is and who
bears the cost. Food is refunded, never collected. Courier damage refunds the buyer, **still pays
the seller**, and raises a claim against the courier.

**Done when:** a buyer can ask, an admin can decide, and the money moves the way the table says.

## Stage 6 — Payouts

- `GET /admin/payouts`, `POST /admin/payouts/:orderId/release`, `/stop`
- `GET /seller/earnings`

Razorpay Route holds the seller's share and VanRozgar decides when it is released. **The server
works out `ready`**: delivered, the 7-day return period over, no open return, no open ticket, not
refunded, not stopped. Re-check on release and refuse otherwise — the confirmation dialog is not the
check. The gateway charge comes out of VanRozgar's share.

Confirm the Route set-up with Razorpay and a CA before going live.

**Done when:** money can be released only when it is genuinely due, and the seller sees it.

## Stage 7 — Support

- `POST /seller/tickets`, `POST /buyer/tickets`, `GET` for both
- `GET /admin/tickets`, `POST /admin/tickets/:id/reply`, `/note`, `/status`, `/called`

A complaint must be **acknowledged within 24 hours and solved within one month**, and both
countdowns are shown to the admin. Internal notes are never sent to a seller or a buyer. Seller
"Call me" requests are listed on their own. The grievance officer's name, contact and post must be
shown on the public site — fill in the real ones.

**Done when:** both sides can raise a ticket and the team can answer it inside the limits.

## Stage 8 — Everything else

In this order:

1. **Activity log** — `GET /admin/activity`. Append-only; the acting admin comes from the session.
   Write an entry on every approve, reject, block, refund, release and settings change. This can
   ship with Stage 2 if it is easy; nothing else depends on it.
2. **Settings** — `GET /admin/settings`, `PATCH /admin/settings/commission`, `/categories`,
   `GET/POST/PATCH /admin/team`. The rate lives here and the whole site reads it from here. A new
   rate applies to new and re-approved prices only; **orders already placed are never re-priced**.
3. **Reviews** — `POST /buyer/reviews`, `GET /admin/reviews`, `/hide`, `/show`, product reports.
   A hidden review is kept but leaves the product page and stops counting towards the rating.
4. **Community pages** — `GET /admin/communities`, `/draft`, `PATCH`, `/publish`, `/merge`.
   Publishing is refused until a team member has ticked the facts box. If a real model writes the
   draft, call it **server-side**; no key in the browser.
5. **Reports** — `GET /admin/reports`. Counted from the records. If a figure cannot be counted,
   leave it out rather than estimating it.
6. **Notifications** — Section 5.2. Website and email now; SMS and WhatsApp once approved.
7. **Photo search** — `POST /products/photo-search`, the four groups in the buyer contract.
8. **Photo upload** — replace the data URLs the frontend sends now with real uploads, for product
   photos, the live photo, packing photos and return photos.

---

## Not in any contract

- **Part 2: Perishable items.** Not built and not specified.
- A real courier. `POST /admin/orders/:id/status` is the by-hand stand-in until there is one.
- AI photo warnings and AI category suggestions. Both are stubs in the frontend; a warning informs
  the admin and must never reject a product by itself.

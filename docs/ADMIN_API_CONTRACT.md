# VanRozgar admin API contract

What the admin pages send and what they expect back. Source of truth: `docs/VanRozgar_Website_Build_Document.pdf`,
Section 3 (Admin), Section 5 (Support and notifications) and Section 9.2.

The frontend talks to exactly one file, `website/src/vanrozgar/admin/api.ts`. Today it answers from the
browser mock (`seller/mock.ts`), which the seller and buyer sides also read, so an admin approval shows
on the other two sides at once. Set `VITE_SELLER_API=https://api.example.com` and every call below goes
to the real backend instead. The same base URL serves all three contracts.

## Security: read this first

**Hiding the admin pages in the browser is not security.** `/admin` is only a route; anyone can type it.

The backend MUST, on **every** endpoint on this page:

1. Check there is a signed-in session, and that the session belongs to an **admin** account.
2. Check the account is `active`. A switched-off login must be refused even if its session is still valid.
3. Record the acting admin's id on every write, so the activity log can name them. The frontend never
   sends "who I am" — the server knows it from the session.
4. Refuse with `403 not_admin` otherwise. Never return admin data with a 200 and an empty body.

Also:

- Passwords are never sent to, stored in or read from the browser beyond the login form field.
  There are no passwords anywhere in the frontend code. The three development logins in
  `admin/config.ts` exist only when Vite runs in development; the production build gets an empty list.
- Private seller details (phone, full address, bank, PAN) are **not** included in any list response.
  They come back only from `POST /admin/sellers/:id/reveal`, one field at a time, and that call writes
  a `PrivateView` record. Section 3.10 requires knowing which team member opened them.
- Buyer-facing endpoints must never return a seller's phone, full address, bank or PAN.
- Rate-limit the login and OTP endpoints.

## Shapes

Every shape is in `website/src/vanrozgar/seller/types.ts` (Seller, Product, Order, ReturnRequest,
Ticket, Variant, LegalDetails, BankCheck, Community), `buyer/types.ts` (Review, ProductReport) and
`admin/types.ts` (AdminUser, Activity, PrivateView, Warning, ComplaintCount, PayoutLine, PayoutRecord,
CourierClaim, CommunityPage, Settings, Notice, Alert, Dashboard, SellerRow, Report, ReturnRule).
There is no second version of any seller, buyer or product shape.

Money is whole rupees, as a number. Times are ISO 8601 strings in UTC.

## Errors

Same envelope as the seller and buyer contracts:

```json
{ "code": "reason_required", "message": "Write the reason. The seller is shown it.", "field": "reason" }
```

`message` is shown to the admin as written, so the backend should send plain sentences.

| code | HTTP | When |
|---|---|---|
| `not_admin` | 403 | No admin session, or the login is switched off |
| `bad_login` | 401 | ID or password wrong |
| `bad_otp` | 401 | OTP wrong or expired |
| `disabled` | 403 | The login was switched off |
| `not_found` | 404 | No such seller, product, order, return, ticket or page |
| `reason_required` | 400 | A compulsory reason was blank |
| `text_required` | 400 | A compulsory reply or note was blank |
| `bank_not_checked` | 400 | Phone change asked for without confirming the bank check |
| `bad_phone` | 400 | Not a 10-digit Indian mobile number |
| `too_early` | 409 | Pickup asked for inside the 48-hour buyer cancel window |
| `not_ready` | 409 | Payout release asked for before it is allowed |
| `not_checked` | 409 | Publish asked for before a team member ticked the facts box |
| `no_keywords` | 409 | Draft asked for with no seller keywords |
| `empty` | 400 | Publish asked for with an empty draft |
| `exists` | 409 | That admin login ID is taken |
| `self` | 409 | An admin tried to switch off their own login |
| `bad_rate` | 400 | Commission outside 0–100 |
| `same` | 400 | Merge asked for with the same community twice |

---

## 1. Login — page `#/admin/login`

Section 3.1: ID, password **and** an OTP. One role for now (`admin`), a separate login per team member.

### POST /admin/login

```json
{ "loginId": "ayush", "password": "..." }
```

→ `200 { "otpSent": true }` — the backend sends the OTP to the number on that admin account.
In development the mock also returns `devCode` so the form can show it. The real backend must never
return the code.

Errors: `bad_login`, `disabled`.

### POST /admin/login/otp

```json
{ "loginId": "ayush", "code": "123456" }
```

→ `200 AdminUser`, and sets the session cookie.

```json
{ "id": "ADM-0001", "loginId": "ayush", "name": "Ayush", "role": "admin",
  "phone": "9000000001", "active": true, "createdAt": "2026-12-22T09:00:00.000Z",
  "lastLoginAt": "2026-12-22T09:01:00.000Z" }
```

Errors: `bad_otp`, `bad_login`, `disabled`.

### GET /admin/me
→ `200 AdminUser | null`. Used by every admin page to decide whether to show the login screen.

### POST /admin/logout
→ `204`.

---

## 2. Dashboard — page `#/admin`

Section 3.3. One call, everything already counted. The frontend does no arithmetic here.

### GET /admin/dashboard

→ `200 Dashboard`

```json
{
  "alerts": [
    { "kind": "tickets_overdue", "title": "Tickets past the 24-hour answer", "count": 2,
      "urgency": 1, "link": "#/admin/tickets",
      "detail": "The rules give 24 hours to acknowledge a complaint." },
    { "kind": "sellers_silent", "title": "Sellers silent for 12 hours", "count": 1,
      "urgency": 2, "link": "#/admin/orders",
      "detail": "At 24 hours the order is cancelled with a full refund." },
    { "kind": "sellers_waiting", "title": "Sellers waiting for approval", "count": 3,
      "urgency": 5, "link": "#/admin/sellers" }
  ],
  "generatedAt": "2026-12-22T09:05:00.000Z"
}
```

`kind` is one of: `tickets_overdue`, `sellers_silent`, `orders_late`, `returns_open`, `sellers_waiting`,
`products_waiting`, `sellers_complaints`, `tickets_open`, `payouts_ready`.

The server decides the order: anything with a count above zero first, then by `urgency` ascending.
Counts are taken from the records, never estimated.

Thresholds (all in `admin/config.ts`, and the backend must use the same ones):
silent 12 h, auto-cancel 24 h, late packing 3 days, pickup after 48 h, ticket acknowledge 24 h,
ticket solve 30 days, return period 7 days, "many complaints" 3.

---

## 3. Seller approvals and all sellers — pages `#/admin/sellers`, `#/admin/sellers/:id`, `#/admin/all-sellers`

### GET /admin/sellers
→ `200 SellerRow[]` — **no private fields**.

```json
[{
  "seller": {
    "id": "SLR-0001", "kind": "individual", "status": "waiting",
    "fullName": "Lata Verma", "phoneVerified": true,
    "state": "Madhya Pradesh", "district": "Mandla", "pincode": "481661",
    "craftType": "Bamboo",
    "bank": { "accountLast4": "5566", "ifsc": "SBIN0001234", "status": "matched",
              "nameFromBank": "Lata Verma", "checkedAt": "2026-12-20T07:00:00.000Z" },
    "hasCommunity": true,
    "community": { "id": "", "name": "Gond", "livesIn": "Mandla", "knownFor": "Bamboo baskets" },
    "badge": "Verified Seller", "createdAt": "2026-12-20T06:58:00.000Z"
  },
  "products": 4, "orders": 11,
  "complaints": { "sellerId": "SLR-0001", "returnsUpheld": 1, "tickets": 2, "refused": 0,
                  "latePacking": 1, "reportedReviews": 0, "warnings": 1, "total": 5 },
  "silentHours": 0
}]
```

`phone`, `pickupAddress`, `panLast4` and the bank account number must be **left out** of this response.
`bank.accountLast4` and `bank.status` may stay, because the admin needs the name-match result to decide.

`complaints` is counted from records only (Section 3.11): returns upheld against the seller, tickets about
their orders, orders they refused, orders packed after the deadline, reported reviews, and warnings sent.

### GET /admin/sellers/:id
→ `200 SellerRow`. Same rule on private fields.

### POST /admin/sellers/:id/approve
→ `200 Seller` with `status: "approved"` and `approvedAt`.
Writes an `Activity` of kind `seller_approved` and a `Notice` to that seller (Section 5.2).

### POST /admin/sellers/:id/reject
```json
{ "reason": "The bank account name does not match and could not be explained." }
```
→ `200 Seller` with `status: "rejected"` and `rejectReason`. **The seller is shown this exact text**
on `#/sell/status`. Blank reason → `reason_required`.

### POST /admin/sellers/:id/warn
```json
{ "reason": "Three orders packed after the deadline." }
```
→ `200 Warning`. Also notifies the seller.

### POST /admin/sellers/:id/block
```json
{ "reason": "Sold a product that is not allowed." }
```
→ `200 Seller` with `blocked: true`. **The backend must also take that seller's products out of the shop**
at once — the frontend already filters them, but the shop API must not return them either.

### POST /admin/sellers/:id/unblock
→ `200 Seller` with `blocked: false`.

### POST /admin/sellers/:id/phone
Section 3.4: a lost mobile number may be changed **only** after the admin confirms the bank details were checked.

```json
{ "phone": "9876500002", "bankChecked": true }
```
→ `200 Seller` with the new `phone`, `phoneVerified: false`, `phoneChangedAt`, `phoneChangedBy`.
`bankChecked: false` → `bank_not_checked`. The backend must enforce this, not just the form.

### POST /admin/sellers/:id/reveal
Section 3.10. One field at a time. Every call is recorded.

```json
{ "field": "bank" }
```
`field` is `phone`, `address`, `bank` or `pan`.

→ `200 { "value": "SBIN0001234 / account ending 5566" }`

The server writes a `PrivateView` and an `Activity` of kind `private_viewed` before returning.
`pan` returns a masked value (`XXXXXXX1234`); the full PAN is never sent to the browser.

### GET /admin/private-views?sellerId=SLR-0001
→ `200 PrivateView[]` — who opened what, and when.

---

## 4. Product approvals — pages `#/admin/products`, `#/admin/products/:id`

Section 3.5. Every product needs approval. There is no "only the first 3" rule.

### GET /admin/products
→ `200 { product: Product, sellerName: string }[]`

### GET /admin/products/:id
→ `200 { product: Product, seller: Seller | null }`

The `Product` carries everything the admin checks:

- `photos[]` — each `{ id, url, kind: "upload" | "live", cleanedUrl?, aiWarning? }`.
  The page shows `url` (original) and `cleanedUrl` (AI-cleaned) side by side, with the live photo.
- `aiWarning` is **information only**. It must never reject a product by itself.
- `name`, `description`, `tags`, `category`, `otherCategory`
- `legal` — the whole `LegalDetails` block (FSSAI, BIS/ISI, artisan card, GI, hallmark, leather animal, …)
- `variants[]` with per-line stock, `sizeText`, `weightGrams`
- `sellerAmount`, `commission`, `buyerPrice`
- `previous` — set when an **approved** product's photos, name or price were changed
  (Section 9.2 question 3). The page shows old beside new. A stock change never sets it.

### POST /admin/products/:id/approve
→ `200 Product` with `status: "approved"` (or `"sold_out"` when total stock is 0), `approvedAt`,
`approvedBy`, and `previous` cleared.

**Re-pricing rule:** approving prices the product at today's commission rate. Orders already placed keep
the totals they were placed with — the backend must never re-price an existing order.

### POST /admin/products/:id/reject
```json
{ "reason": "The live photo does not match the other four." }
```
→ `200 Product` with `status: "rejected"` and `rejectReason`. The seller sees the reason, corrects the
product and sends it again. Blank reason → `reason_required`.

---

## 5. Orders — pages `#/admin/orders`, `#/admin/orders/:id`

Section 3.6.

### GET /admin/orders
→ `200 { order: Order, sellerName: string, buyerName: string }[]`

### GET /admin/orders/:id
→ `200 { order: Order, seller: Seller | null, buyerName: string, returns: ReturnRequest[] }`

The `seller` here is for the admin only and still follows the reveal rule: send the public fields, and
make the admin call `/reveal` for phone, address, bank or PAN.

`Order` carries the whole timeline: `placedAt`, `answerDueAt` (24 h), `acceptedAt`, `packBy` (3 days from
`acceptedAt`), `pickupNotBefore` (48 h from `placedAt`), `readyAt`, `deliveredAt`, and
`isTest` — **true until real payments are switched on**, and shown as a "Test" mark on every order.

### POST /admin/orders/:id/status
```json
{ "status": "on_the_way" }
```
→ `200 Order`. Until a courier is connected the admin moves the order along by hand.

The backend must refuse `picked_up` before `pickupNotBefore` with `too_early` — the 48-hour window where
the buyer can still cancel. Setting `delivered` or `completed` sets `deliveredAt` if it is not already set,
which starts the 7-day return period and the payout clock.

### POST /admin/orders/:id/remind
→ `200 { "sent": true }` — "Send again" for a silent seller. Writes a `Notice` to that seller.

### POST /admin/orders/:id/cancel
```json
{ "reason": "The seller did not answer within 24 hours." }
```
→ `200 Order` with `status: "cancelled"`. The buyer gets the full amount back.

---

## 6. Returns and refunds — page `#/admin/returns`

Section 3.7. The table below is the rule; the backend must apply it, not trust the frontend.

| Reason (`ReturnReason`) | Report within | Result | Cost borne by |
|---|---|---|---|
| `wrong_item` | 7 days | Return and refund | Seller, including return delivery |
| `not_as_described` | 7 days | Return and refund | Seller |
| `damaged_packing` | 48 hours | Return and refund | Seller |
| `damaged_courier` | 48 hours | VanRozgar refunds the buyer first, then claims from the courier | Transport company |
| `food_spoiled` | 48 hours | No return. Refund if genuine. The buyer throws it away. | Depends on the cause |
| "I do not like it" | — | Not allowed | — |

### GET /admin/returns
→ `200 { request: ReturnRequest, order: Order | null, sellerName: string }[]`

The page puts `request.buyerPhotos[]` beside `order.packing.beforeClosingUrl` and
`order.packing.closedBoxUrl` — the seller's two packing photos — so the admin can compare them.

### POST /admin/returns/:id/decide
```json
{ "decision": "accept", "reason": "The buyer's photo shows the same break as the packing photo." }
```
→ `200 ReturnRequest`

On `accept` the backend must, in one transaction:

1. Set the return to `refunded` with `decidedAt`, `decidedBy`, `adminNote`, `refundAmount`
   (the order's `totals.buyerPrice`), `refundedAt`, and `costBorneBy` from the table.
2. Set the order to `refunded`.
3. For `food_spoiled`, set `refundOnly: true` — nothing is collected, the buyer throws it away.
4. For `damaged_courier`, create a `CourierClaim` and link it as `claimId`, **and leave the seller's
   payout alone**: Section 9.2 question 2 — the seller is not at fault, so the seller is still paid.
5. For every other reason, stop the seller's payout with a `PayoutRecord` of `state: "stopped"`.
6. Notify the buyer and the seller.

On `reject`, set `rejected` with the reason and notify the buyer. Blank reason → `reason_required`.

### GET /admin/claims
→ `200 CourierClaim[]` — claims raised against the transport company.

---

## 7. Payouts — page `#/admin/payouts`

Section 3.8. Razorpay Route holds the seller's share; VanRozgar controls when it is released.

### GET /admin/payouts
→ `200 PayoutLine[]`

```json
[{
  "orderId": "ORD-0007", "sellerId": "SLR-0001", "sellerName": "Lata Verma",
  "productName": "Bamboo basket",
  "deliveredAt": "2026-12-14T10:00:00.000Z", "releaseAt": "2026-12-21T10:00:00.000Z",
  "state": "ready", "sellerAmount": 1000, "commission": 100, "buyerPrice": 1100,
  "isTest": true
}]
```

`state` is `on_hold`, `ready`, `released` or `stopped`. When it is not `ready`, `blockedBy` says why in
plain words. **The backend works `state` out itself** — it must never take it from the client.

`ready` means all of: the order is delivered; the 7-day return period has ended; no return is open on it;
no support ticket is open on it; it has not been refunded or stopped.

### POST /admin/payouts/:orderId/release
→ `200 PayoutLine` with `state: "released"`, `releasedAt`, `releasedBy`. Also sets the order to
`completed` and notifies the seller.

The backend must re-check readiness and refuse with `not_ready` otherwise. The confirmation step in the
UI is not the check.

While `isTest` is true the release is simulated: record it, notify, but move no money.

### POST /admin/payouts/:orderId/stop
```json
{ "reason": "A complaint is being looked into." }
```
→ `200 PayoutLine` with `state: "stopped"`.

---

## 8. Support tickets — page `#/admin/tickets`

Section 5.1. A complaint must be acknowledged within 24 hours and solved within one month, and the
grievance officer's name, contact and post must be shown on the site.

### GET /admin/tickets
→ `200 { ticket: Ticket, who: string }[]` — seller and buyer tickets together, newest first.

`Ticket` carries `number` (shown to the person), `topic` (`order`, `payment`, `return`, `damaged`,
`seller_help`, `other`), `photos[]`, `orderId`, `status` (`open`, `in_progress`, `solved`),
`acknowledgeBy` (24 h), `acknowledgedAt`, `solveBy` (30 days), `solvedAt`, `replies[]`,
`notes[]` (**team only — never send these to a seller or a buyer**),
and `callMeRequested` / `callMePhone` / `callMeDoneAt` for the seller's "Call me" request.

### POST /admin/tickets/:id/reply
```json
{ "text": "We have asked the seller to send a new one." }
```
→ `200 Ticket`. Sets `acknowledgedAt` if it is not set, moves `open` to `in_progress`, and notifies
whoever raised the ticket.

### POST /admin/tickets/:id/note
```json
{ "text": "Courier claim CLM-0002 raised." }
```
→ `200 Ticket`. Internal only.

### POST /admin/tickets/:id/status
```json
{ "status": "solved" }
```
→ `200 Ticket`.

### POST /admin/tickets/:id/called
→ `200 Ticket` with `callMeDoneAt` — the "Call me" request has been answered.

---

## 9. Community pages — page `#/admin/communities`

Section 3.9. One page per community, written by the team, used by all sellers of that community.

### GET /admin/communities
→ `200 CommunityPage[]`

The server collects the keywords the sellers themselves gave (`Seller.community` and `craftType`) and
makes an empty page for any community that does not have one yet.

### POST /admin/communities/:id/draft
→ `200 CommunityPage` with `draft` filled and **`factsChecked: false`**.

The draft may use **only** the seller keywords and sources the team has checked. AI can invent history and
traditions, so the draft always comes back marked "Not checked". Today the frontend calls a mock that
assembles the keywords; when a real model is used it must be called **server-side**, with no API key in
the browser. `no_keywords` when there is nothing to work from.

### PATCH /admin/communities/:id
```json
{ "draft": "...", "photos": ["..."], "factsChecked": true }
```
→ `200 CommunityPage`. Setting `factsChecked` to true records `checkedBy` and `checkedAt` — the team
member who says the facts are right.

### POST /admin/communities/:id/publish
→ `200 CommunityPage` with `published: true`.
Refused with `not_checked` while `factsChecked` is false, and `empty` when the draft is blank.
**The backend must enforce this.** The tick box in the UI is not the check.

### POST /admin/communities/merge
```json
{ "keepId": "COM-0001", "mergeId": "COM-0004" }
```
→ `200 CommunityPage` — "Gondi" folded into "Gond". The kept page gains the other's name in
`alsoKnownAs` and its keywords; the other page goes.

---

## 10. Reviews and reported products — page `#/admin/reviews`

### GET /admin/reviews
→ `200 { review: Review, productName: string }[]`

`Review` has `reported`, `reportReason`, `reportedAt`, `hidden`, `hiddenReason`.

### POST /admin/reviews/:id/hide
```json
{ "reason": "Abusive language." }
```
→ `200 Review` with `hidden: true`. A hidden review is kept but must not be returned by the buyer
product endpoints and must not count towards the product's rating.

### POST /admin/reviews/:id/show
→ `200 Review` with `hidden: false` and `reported` cleared.

### GET /admin/product-reports
→ `200 ProductReport[]`

### POST /admin/product-reports/:id/decide
```json
{ "decision": "removed", "reason": "Factory-made, not allowed." }
```
→ `200 ProductReport`. `removed` also sets that product to `rejected` with the same reason.

---

## 11. Reports — page `#/admin/reports`

### GET /admin/reports
→ `200 Report`

```json
{
  "sellers": { "total": 12, "waiting": 3, "approved": 8, "rejected": 1, "blocked": 0 },
  "products": { "total": 40, "waiting": 5, "approved": 33, "rejected": 1, "soldOut": 1 },
  "orders": { "total": 21, "byStatus": { "placed": 2, "delivered": 9, "completed": 7 } },
  "money": { "buyerPaid": 23100, "commission": 2100, "sellerShare": 21000,
             "released": 14000, "onHold": 7000 },
  "returns": { "total": 3, "byStatus": { "open": 1, "refunded": 2 } },
  "tickets": { "total": 6, "open": 2, "inProgress": 1, "solved": 3, "overdue": 1 },
  "topCategories": [{ "name": "Bamboo and cane", "products": 9, "orders": 5 }],
  "generatedAt": "2026-12-22T09:10:00.000Z"
}
```

**Every number here is counted from stored records.** Nothing is estimated, projected or rounded up.
If a figure cannot be counted, leave it out rather than inventing it.

---

## 12. Settings — page `#/admin/settings`

### GET /admin/settings
→ `200 Settings`

```json
{ "commissionPercent": 10,
  "categories": [{ "name": "Bamboo and cane", "active": true }],
  "updatedAt": "2026-12-22T09:00:00.000Z", "updatedBy": "Ayush" }
```

### PATCH /admin/settings/commission
```json
{ "percent": 12 }
```
→ `200 Settings`.

**The rate lives in one place and the whole site reads it from there.** A change applies to products
priced or re-approved after it. It must never change an order that has already been placed: each order
keeps the `totals` it was created with. Outside 0–100 → `bad_rate`.

### PATCH /admin/settings/categories
```json
{ "categories": [{ "name": "Food & Forest Produce", "active": false, "note": "Needs FSSAI" }] }
```
→ `200 Settings`.

### GET /admin/team
→ `200 AdminUser[]` — never with passwords or password hashes.

### POST /admin/team
```json
{ "loginId": "team3", "name": "Team member 3", "phone": "9000000004" }
```
→ `200 AdminUser`. The backend sets the password out of band (an invite link or the team lead) and
never accepts one from this call. `exists` when the login ID is taken.

### PATCH /admin/team/:id
```json
{ "active": false }
```
→ `200 AdminUser`. An admin may not switch off their own login → `self`.

---

## 13. Activity log — page `#/admin/activity`

Section 3.10: the log records who approved, rejected, blocked, refunded, released money or changed settings.

### GET /admin/activity
→ `200 Activity[]`, newest first.

```json
[{ "id": "ACT-0012", "at": "2026-12-22T09:08:00.000Z",
   "adminId": "ADM-0001", "adminName": "Ayush",
   "kind": "payout_released", "subject": "Order", "subjectId": "ORD-0007",
   "note": "Seller share 1000" }]
```

`kind` is one of: `seller_approved`, `seller_rejected`, `seller_warned`, `seller_blocked`,
`seller_unblocked`, `seller_phone_changed`, `product_approved`, `product_rejected`, `order_status`,
`order_cancelled`, `return_accepted`, `return_rejected`, `refund_sent`, `payout_released`,
`payout_stopped`, `ticket_replied`, `ticket_status`, `community_published`, `community_merged`,
`review_hidden`, `product_reported_cleared`, `settings_changed`, `admin_added`, `admin_disabled`,
`private_viewed`.

**The log is append-only.** There is no endpoint to edit or delete an entry, and there must never be one.
The acting admin comes from the session, never from the request body.

### GET /admin/notices
→ `200 Notice[]` for `to: "admin"`.

---

## 14. Notifications (Section 5.2)

Now: on the website and by email. Later: SMS and WhatsApp, once those accounts are approved.

| Event | Who is told | Written by |
|---|---|---|
| Seller approved or rejected | Seller | `/admin/sellers/:id/approve`, `/reject` |
| Product approved or rejected | Seller | `/admin/products/:id/approve`, `/reject` |
| New order and reminders | Seller | buyer checkout, `/admin/orders/:id/remind` |
| Seller silent for 12 hours | Admin | dashboard alert |
| Order accepted, shipped or delivered | Buyer | `/admin/orders/:id/status` |
| Order cancelled or refunded | Buyer and seller | `/admin/orders/:id/cancel`, `/admin/returns/:id/decide` |
| Return asked | Admin and seller | buyer return request |
| Money released | Seller | `/admin/payouts/:orderId/release` |
| Support reply | The person who asked | `/admin/tickets/:id/reply` |

A `Notice` is `{ id, at, to: "seller" | "buyer" | "admin", toId?, event, text, link?, read? }`.

---

## What is NOT in this contract

- **Part 2: Perishable items** — not built, not specified here.
- Razorpay itself. The payout endpoints record a decision; connecting Razorpay Route is backend work.
  Confirm the set-up with Razorpay and a CA before going live (Section 3.8).
- A real courier integration. `#/admin/orders/:id/status` is the by-hand stand-in until one exists.
- A real AI model for photo warnings or community drafts. Both are mocked in the frontend; when they
  are real, they must be called **server-side only**. There are no API keys in the frontend.


## Added for the remaining pages (artisan stories, call me, notifications)

Every endpoint below needs an admin session. **The backend must check the admin role on every one of them.**

### GET /admin/stories
Every story a seller has written about themselves. Used by `#/admin/stories`.
Response: `[{"id":"SLR-0001","name":"Meera Crafts","craft":"Gond painting","place":"Bhopal, Madhya Pradesh","story":"...","hidden":false,"reason":null}]`

### POST /admin/stories/{sellerId}/visibility
Show or hide one story. The seller's words are never edited, only hidden.
Request: `{"hidden":true,"reason":"It names another shop."}` · Response `{"ok":true}`
Errors: `403 not_admin`, `404 not_found`, `400 reason_needed` when hiding without a reason.
The seller is told, and the action is written to the activity log as `story_hidden` or `story_shown`.

### GET /admin/tickets  (call me requests)
`#/admin/calls` uses the same list, filtered to `callMeRequested`. `POST /admin/tickets/{id}/called`
(already in this contract) marks one as called.

### GET /admin/notices
Already in this contract. `#/admin/notices` shows it as a table.

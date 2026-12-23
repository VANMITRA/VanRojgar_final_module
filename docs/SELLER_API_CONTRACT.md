# VanRozgar — Seller API contract

Frontend is built and working against a mock. This document is what the backend must return
so the frontend keeps working unchanged.

- Types: `website/src/vanrozgar/seller/types.ts` (the single source of truth for shapes)
- The only file that calls the API: `website/src/vanrozgar/seller/api.ts`
- To switch from mock to real: set `VITE_SELLER_API=https://api.example.com` in `website/.env`.
  Nothing else changes.

All paths below are relative to `VITE_SELLER_API`.
All requests send cookies (`credentials: include`). Money is **whole rupees, integers**.
Dates are **ISO 8601 strings in UTC**.

## Errors

Every failure returns a non-2xx status and this body:

```json
{ "code": "bad_otp", "message": "That code is not right. Ask for a new one and try again.", "field": "code" }
```

`message` is shown to the seller as written, so write it in plain words. `field` is optional and
highlights one form field. Codes used by the frontend today: `bad_phone`, `bad_otp`, `bad_account`,
`bad_ifsc`, `already_registered`, `not_registered`, `not_found`, `already_answered`,
`photos_missing`, `no_room`.

## Rules the BACKEND must enforce itself

The frontend shows these but must never be trusted for them.

| Rule | Where it matters |
|---|---|
| **Price**: `commission = round(sellerAmount * 10 / 100)`, `buyerPrice = sellerAmount + commission` | Recompute on every product write. Ignore any `commission`/`buyerPrice` sent by the client. |
| **10% rate** lives in one config value | Frontend copy is `COMMISSION_PERCENT` in `seller/config.ts`. Keep both in step. |
| **Stock** never goes below 0; each variant has its own stock | `PATCH /seller/products/:id/stock`, and at order time |
| **Permissions**: a seller may only read/write their own sellers, products, orders, returns, tickets | every `/seller/*` route |
| **Add product only when the seller is `approved`** | `POST /seller/products` |
| **24-hour timer**: no answer → order cancelled, buyer refunded in full | `answerDueAt` |
| **3 packing days** counted **from the moment the seller says Yes** (Section 9.2 Q6) | `packBy` set on accept |
| **48-hour buyer cancel**: pickup must not start before `pickupNotBefore` | order flow |
| **7-day return window** before payout release | earnings |
| **Ticket acknowledged within 24 hours** | `acknowledgeBy` |
| **Every product needs admin approval**; stock edits do not | product status |
| Bank account number, IFSC and PAN are **never returned** — only `accountLast4` / `panLast4` | all seller reads |

## Photo uploads

Two ways, both supported by `api.ts`:

1. **Data URL** (what the mock uses, and what the live-camera photo produces):
   the string is sent as a normal JSON field.
2. **multipart/form-data** for the real backend: `api.ts` sends `FormData` when `VITE_SELLER_API`
   is set, so set `Content-Type` yourself — do not force JSON.

The backend stores the file and returns a **public URL** in the object it sends back.
Limits to enforce: jpg/png/webp, 5 MB each.

Photo kinds on a product: `upload` (4, different angles) and `live` (exactly 1, camera-only).
The backend must reject a submit that does not have 4 uploads + 1 live.

---

## 1. Registration and the seller record

### `POST /seller/otp/send`
Used by: **Seller registration**, step 1.
```json
{ "phone": "9876543210" }
```
→ `200 { "sent": true }`  (the mock also returns `devCode: "123456"`; the real one must not)
Errors: `bad_phone`.

### `POST /seller/otp/verify`
Used by: **Seller registration**, step 1.
```json
{ "phone": "9876543210", "code": "123456" }
```
→ `200 { "verified": true }` · Errors: `bad_otp`.

One phone number is one seller account. Same number from another phone is allowed (family member).

### `GET /seller/pincode/:pincode`
Used by: **Seller registration**, "Your craft and address". **New in this round.**
The seller types six digits and the state and the district fill themselves in. The seller can
change both afterwards, so a wrong answer here is never final.
→ `200`:
```json
{ "state": "Odisha", "district": "Puri", "found": true }
```
`found: false` with two empty strings when the pincode is not in the list: the page then asks the
seller to choose the state and write the district. Errors: `bad_pincode` (not six digits, or it
starts with 0).

Notes for the backend:
- Answer from the India Post list. **Never guess a district**: a wrong district is printed on a
  real parcel label.
- `state` must be spelt exactly as in `website/src/vanrozgar/sell/states.ts`, or the page cannot
  select it in the dropdown.
- This call needs no login: it is used before the seller account exists. Rate-limit it.
- The mock in `seller/api.ts` knows only four postal ranges (Delhi, Haryana, Punjab, Himachal
  Pradesh) and never returns a district. It is a stand-in until this endpoint exists.

### `POST /seller/bank-check`
Used by: **Seller registration**, "Where should we send your money?".
The page now calls this **by itself**, about half a second after both the account number and the
IFSC are complete. There is no "Check this account" button any more, so expect repeat calls while
someone corrects a digit: make it cheap and rate-limit per phone or per IP.
```json
{ "accountNumber": "123456789012", "ifsc": "SBIN0001234", "name": "Sita Devi" }
```
→ `200` a `BankCheck`:
```json
{ "accountLast4": "9012", "ifsc": "SBIN0001234", "status": "matched",
  "nameFromBank": "Sita Devi", "checkedAt": "2026-12-22T10:00:00Z",
  "message": "The bank name matches your name." }
```
`status`: `pending | matched | mismatch | failed`. On `mismatch` the seller still continues; the
admin decides. **Never return the full account number.** Errors: `bad_account`, `bad_ifsc`.

### `POST /seller/register`
Used by: **Seller registration**, the "Send for approval" button.
Body: a `Seller` without `id`, `status`, `createdAt`, `badge`.
→ `201` the full `Seller` with `status: "waiting"` and the badge
(`Verified Seller` for `individual`, `Verified Business` for `business`).
Errors: `already_registered`.

### `GET /seller/me`
Used by: **every seller page** (to know login and status).
→ `200` `Seller` or `null`.

### `PATCH /seller/me`
Used by: **My profile**. Body: partial `Seller`. → `200` `Seller`.
The backend must ignore `status`, `badge` and bank fields here.

**Seller statuses:** `waiting` → `approved` | `rejected` (with `rejectReason`).

---

## 2. Products

### `GET /seller/products`
Used by: **My products**, **Dashboard** (low stock). → `200` `Product[]`.

### `GET /seller/products/:id`
Used by: **Edit product**. → `200` `Product`. Errors: `not_found`.

### `POST /seller/products` · `PUT /seller/products/:id`
Used by: **Add product** / **Edit product**.
Body: a `Product` plus `status`, which is either `"draft"` or `"waiting"`.

- `draft` — save with anything missing.
- `waiting` — the backend must check: 4 upload photos + 1 live photo, name, description, category,
  `sellerAmount > 0`, `weightGrams > 0`, at least one variant, and **every compulsory legal field
  for that category** (below). If one is missing, reject with the field name.

→ `200/201` the saved `Product`, with `commission` and `buyerPrice` recomputed by the backend.

**Legal details by category** (`legal` object), from Section 2.3 Step 4:

| Category | Compulsory |
|---|---|
| Food & Forest Produce | `fssaiNumber`, `ingredients`, `vegOrNonVeg`, `netWeight`, `packingDate`, `bestBefore`, `labelPhotoUrl` |
| Toys, Dolls & Gifts | `isChildrensToy`; if true, one of `bisLicenceNumber`(+`isiMarkPhotoUrl`), `artisanCardNumber`, `giAuthorisedUserNumber` |
| Jewellery & Accessories | `material`; for gold/silver also `hallmarkDetails` |
| Textiles, Clothing & Footwear; Bags, Baskets & Natural Fibre | `material`; for leather also `leatherAnimal` |
| Home Decor & Showpieces; Paintings & Wall Art | `material` |
| Kitchen & Dining | `material`, `foodSafe` |
| **All** | `noWildAnimalParts` must be `true` |

### `PATCH /seller/products/:id/stock`
Used by: **My products** (quick Edit stock) and **Edit product**.
```json
{ "variants": [ { "id": "v1", "size": "7", "colour": "Red", "stock": 3 } ] }
```
→ `200` `Product`. **Goes live at once, no approval.** When total stock hits 0 an `approved`
product becomes `sold_out`, and back to `approved` when stock returns.

**Product statuses:** `draft`, `waiting`, `approved`, `rejected` (+`rejectReason`), `sold_out`.
Only `approved` products appear in the shop.

---

## 3. Orders

### `GET /seller/orders`
Used by: **Orders**, **Dashboard**. → `200` `Order[]`, newest first.

### `GET /seller/orders/:id`
Used by: **Order detail**. → `200` `Order`.

### `POST /seller/orders/:id/answer`
Used by: **Order detail** (the Yes / No buttons).
```json
{ "answer": "yes" }
```
→ `200` `Order`.
- `yes` → `status: "accepted"`, `acceptedAt = now`, **`packBy = now + 3 days`**.
- `no` → `status: "cancelled"`, buyer refunded in full at once, admin told.
Errors: `already_answered`.

### `POST /seller/orders/:id/packing-photo`
Used by: **Order detail**, packing step. `which` is `beforeClosing` or `closedBox`.
multipart: `which`, `photo`. → `200` `Order` with `packing.beforeClosingUrl` / `packing.closedBoxUrl`.

### `POST /seller/orders/:id/ready`
Used by: **Order detail**, "Ready for pickup".
→ `200` `Order` with `status: "packed"`, `readyAt`.
Errors: `photos_missing` when either packing photo is absent.

**Order statuses:** `placed`, `accepted`, `packed`, `picked_up`, `on_the_way`, `delivered`,
`completed`; also `cancelled`, `return_asked`, `refunded`.
`isTest: true` until real payments are switched on.

---

## 4. Returns

### `GET /seller/returns`
Used by: **Returns**. → `200` `ReturnRequest[]`.
The seller only **sees** these; the admin decides. `reason` is one of
`wrong_item`, `not_as_described`, `damaged_packing`, `damaged_courier`, `food_spoiled`.
`costBorneBy` (`seller` | `courier` | `vanrozgar`) is filled by the admin and shown to the seller.

---

## 5. Earnings

### `GET /seller/earnings`
Used by: **Earnings**, **Dashboard**.
```json
{ "waiting": 1800, "paid": 900,
  "lines": [ { "orderId": "ORD-0001", "productName": "Warli painting",
    "deliveredAt": "2026-12-20T10:00:00Z", "releaseAt": "2026-12-27T10:00:00Z",
    "buyerPrice": 990, "commission": 90, "sellerAmount": 900,
    "status": "on_hold" } ] }
```
`status`: `on_hold` (not delivered, or inside the 7 days) → `released` → `paid`.
`waiting` and `paid` are sums of `sellerAmount`, computed by the backend.

---

## 6. Support

### `GET /seller/tickets` → `200` `Ticket[]`
### `POST /seller/tickets`
Used by: **Seller support**.
```json
{ "topic": "order", "subject": "Order not picked up", "message": "...",
  "photos": [], "callMe": true, "callMePhone": "9876543210" }
```
→ `201` `Ticket` with a `number` shown to the seller (for example `VR-1001`) and
`acknowledgeBy = createdAt + 24 hours`.
`status`: `open`, `in_progress`, `solved`. `topic`: `order`, `payment`, `return`, `damaged`,
`seller_help`, `other`.

---

## Build this first

1. `GET /seller/me`, `POST /seller/otp/send`, `POST /seller/otp/verify`, `POST /seller/register`
   — nothing else works until a seller can exist and be recognised.
2. `POST /seller/bank-check` — can return a simulated result at first, as the mock does.
3. `GET/POST/PUT /seller/products` + `PATCH .../stock` — with the price and legal rules enforced.
4. `GET /seller/orders`, `POST .../answer`, `.../packing-photo`, `.../ready` — with the 24-hour
   and 3-day timers.
5. `GET /seller/earnings`, `GET /seller/returns`, tickets.

Admin endpoints are **not** in this document: no admin page exists in the website yet. Until one
does, a development-only panel in the website moves the mock statuses so the whole seller journey
can be walked end to end.


## Added for the remaining pages (notifications, replies)

### GET /seller/notifications
What the team has told this seller: approvals, orders, returns, payouts. Used by `#/sell/notifications`.
Response: same shape as the buyer's notifications, with `"to":"seller"`.
Errors: `401 not_logged_in`.

### POST /seller/notifications/read
Marks them all as read. Response `{"ok":true}`.

### POST /seller/tickets/{id}/replies
The seller writes back on their own ticket. Used by `#/sell/support`.
Request: `{"text":"I have sent the photos."}` · Response: the whole ticket.
Errors: `401 not_logged_in`, `400 empty`, `404 not_found`. A ticket of another seller must be refused.

### Blocked sellers
`GET /seller/me` must return `blocked`, `blockReason` and `blockedAt`. The frontend shows `#/sell/blocked`
and stops every selling action. The backend must refuse those actions as well: hiding them is not security.


---

## The one-page registration form (new in this round)

The seven-step registration was replaced by a single page. **No request or response shape
changed**, so nothing already built on the backend has to move. These are the only differences
worth knowing:

1. **One new call**, `GET /seller/pincode/:pincode`, written above. Until it exists the page
   falls back to a mock and asks the seller to fill the state and the district by hand.
2. **`POST /seller/bank-check` is now called automatically**, not from a button. Same body, same
   answer; just called more often. Rate-limit it.
3. **`POST /seller/register` body: two fields are now sent that the old form never filled.**
   Both are already in the `Seller` shape, so this is not a change to the contract:
   - `photoUrl` — the seller's own photo, as a small data URL (a 320x320 JPEG). Treat it the
     same way as a product photo: store it, return a URL, never trust the bytes.
   - `photoConsent` — `true` only when the seller ticked the box allowing the photo to be shown
     on their public seller page. **If this is false or missing, the photo must never appear
     anywhere a buyer can see.**
4. **`craftType`** now carries one or more choices joined with `", "` (for example
   `"Jewellery & Accessories, Kitchen & Dining"`), with anything typed under "Other" added at
   the end. It is still one string.
5. **`bank.otherPersonAccount`** is set from the "This is a family member's account" tick box.
   When it is true the page never shows a name match, and the admin must approve the account by
   hand, as before.
6. **The browser still never keeps** the account number, the IFSC, the PAN or the photo. A
   refresh brings back everything else the seller had typed.

### What is compulsory now (changed)

| Field | Compulsory | Note |
|---|---|---|
| `email` | **Always** | Was optional. Still checked for the shape of an address. |
| `kind` | **Always** | "Myself" is chosen when the page opens, so this can never arrive empty. |
| `businessName` | When `kind` is `business` | Unchanged. |
| `companyRegNumber` | **When `kind` is `business`** | Was optional. |
| `gstNumber` / `panLast4` / `tanNumber` | **At least one, when `kind` is `business`** | Any one of the three is enough. |

**`tanNumber` is a new field on `Seller`.** Four letters, five digits and one letter, as printed
on a TDS certificate, for example `ABCD12345E`. It is sent in full, the same as `gstNumber`,
because a TAN is a public tax number; the PAN is still reduced to `panLast4` and never sent whole.
Only a business sends it.

The frontend checks all of these before it will send the form. **The backend must check them
again** — a form posted straight to the endpoint can carry anything.

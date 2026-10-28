# PHASE 6 PROMPT: CART AND CHECKOUT for the VanMitra app

You are working in this folder only. Read this whole file before you touch anything, then follow it step by step.

## 0. Who and what

VanMitra is a shop app for forest produce from Community Forest Rights (CFR) villages in Nashik, India. Sellers are Gram Sabhas and
CFR holders. Buyers are wholesalers and businesses. It is a Flutter Android app. We are building a NEW UI as a demo inside
`app/lib/ui_v2/` (run with `flutter run -t lib/ui_v2/main_demo.dart`). All data in the demo is SAMPLE data (made up, shown as "Sample").
Nothing talks to a server yet. Three languages: English, Hindi, Marathi (never mixed on one screen, never auto-changed).
The demo is shown to people tomorrow, so quality and "no crashes, no overflow" matter more than extra features.

Another engineer (Claude) works IN PARALLEL on Phase 5 (the Product page) in a different copy of this project. Your work will be
merged with his. That is why the file rules in section 1 are strict.

## 1. Rules (read carefully)

1. Work ONLY inside this folder. Do not read, open, list or change anything outside it. This folder has NO git remote: never add one,
   never push. You MAY use `git add` and `git commit` here to save your work (small commits, clear messages).
2. Do not use the network. Do not look for, open, print or create `.env`, keys, tokens, passwords, keystores or any secret.
3. Commands you may run (inside `app/`): `flutter pub get`, `flutter analyze`, `flutter test`. Do NOT run `flutter build`, do NOT touch
   anything under `app/android`, `app/ios`, `app/web`, and do NOT edit `app/pubspec.yaml` except to add NOTHING (no new packages).
   Allowed packages: only the ones already in pubspec (flutter, flutter_riverpod, go_router, and what `ui_v2` already imports).
4. Anything made up is labelled "Sample". Never invent claims: no ratings, no "verified", "organic", "free", "fast", "guaranteed",
   no delivery times, no delivery fees, no discounts that are not in the data, no helplines. Never print real-looking UPI IDs.
5. FILE OWNERSHIP (very important, to avoid merge conflicts):
   - You OWN and may create or edit: `app/lib/ui_v2/shell/cart_page.dart`, everything new under `app/lib/ui_v2/shell/checkout/`,
     `app/lib/ui_v2/providers/checkout_providers.dart` (new), `app/lib/ui_v2/l10n/checkout_strings.dart` (new),
     `app/lib/ui_v2/widgets/checkout/` (new folder), and your own tests `app/test/ui_v2_checkout_*.dart`.
   - You MAY make ONE small edit in `app/lib/ui_v2/shell/app_shell.dart`: add the routes `/checkout` and `/checkout/done` as top-level
     routes (next to the existing `/cart`, `/signin` routes), inside a block marked `// PHASE 6 ROUTES`. Nothing else in that file.
   - You MUST NOT edit any other existing file. In particular NOT: `providers/catalog_providers.dart`, `models/catalog_models.dart`,
     `shell/product_page.dart`, `widgets/product_card.dart`, `widgets/quantity_stepper.dart`, `widgets/quantity_picker_sheet.dart`,
     `widgets/floating_cart_pill.dart`, `widgets/min_order_dialog.dart`, `shell/auth_pages.dart`, `shell/category_*`, `shell/categories_page.dart`,
     `shell/landing_*`, `l10n/app_strings.dart`, `l10n/shop_extra_strings.dart`, `data/*`, `theme/*`, `assets/*`, and the existing tests.
   - If you need a change in a file you must not edit, DO NOT edit it. Write the request into `CHANGE_REQUESTS.md` (file, what, why)
     and work around it inside your own files.
6. New strings: create `l10n/checkout_strings.dart` with `extension CheckoutStrings on AppStrings` (same style as `l10n/shop_extra_strings.dart`:
   a private `_t(en, hi, mr)` helper switching on `language`). EVERY new getter or method name must start with `co` (for example
   `coTitle`, `coSendRequest`) so it can never clash with the other engineer's strings. The Hindi and Marathi texts are machine drafts
   (note that in a comment). In Hindi and Marathi no English word may be visible (the word "UPI" and brand/place names are allowed).
7. Do not leave debug prints, TODO-less stubs, commented-out code or unused files. `flutter analyze` must report "No issues found".

## 1b. THE APP NAME CHANGED: it is now VanMitra (Hindi and Marathi: वनमित्र), no longer VanRozgar

The product name was changed from "VanRozgar" / "वनरोजगार" to **"VanMitra" / "वनमित्र"**. The round VanMitra logo is the new logo. A rename of the VISIBLE
text was already applied to this folder by a script before you started (English `VanRozgar` -> `VanMitra`, `Van Rozgar` -> `Van Mitra`, Hindi/Marathi `वनरोजगार` -> `वनमित्र`).
Your FIRST job (before Step 0) is to double-check that rename and finish it in the files YOU own, then leave the rest alone:
1. Search this whole folder (case-sensitive) for `VanRozgar`, `Van Rozgar`, `वनरोजगार`, `वन रोजगार`, `Rozgar`, and the Marathi/Hindi variants with a different spelling of the same name.
2. These are CODE NAMES and must NOT be renamed, because renaming them breaks imports, the build and the live servers: `VanRozgarTokens`, `VanRozgarColorTokens`,
   `VanRozgarTheme`, `VanRozgarDemoApp`, `VanRozgarApp`, the Dart package name `vanrozgar` (every `package:vanrozgar/...` import), file names `van_rozgar_*.dart`,
   the Android application id `in.vanrozgar.app` and `app/android/**`, `pubspec.yaml`, database or service names such as `vanrozgar`, `vanrozgar-api`, and anything in `docs/DEPLOY.md`.
3. Everything else that a user can SEE (screen texts, comments that describe the app, test group names, semantic labels, strings in your own new files) must say VanMitra / वनमित्र.
   In your own new strings (`checkout_strings.dart`) and tests never write the old name. If you find a visible old name in a file you must not edit, do NOT edit it; list it in `CHANGE_REQUESTS.md`.
4. Make this check as its own small commit (message: `Check: brand name is VanMitra`) even if it changes nothing in your files, then go on to Step 0.

## 2. Step 0: get your bearings (do this first)

1. `cd app`, run `flutter pub get`, `flutter analyze lib/ui_v2 test`, and `flutter test` for the ui_v2 tests:
   `flutter test test/ui_v2_smoke_test.dart test/ui_v2_landing_geometry_test.dart test/ui_v2_shop_data_test.dart test/ui_v2_real_catalog_test.dart test/ui_v2_cart_product_auth_test.dart test/ui_v2_category_test.dart`
   All 63 tests must pass before you change anything. If they do not, STOP and write that in `CHANGE_REQUESTS.md`.
2. Read these files fully before designing: `lib/ui_v2/main_demo.dart`, `shell/app_shell.dart`, `shell/cart_page.dart`,
   `shell/product_page.dart`, `shell/auth_pages.dart`, `providers/catalog_providers.dart`, `models/catalog_models.dart`,
   `widgets/product_card.dart`, `widgets/quantity_stepper.dart`, `widgets/min_order_dialog.dart`, `widgets/floating_cart_pill.dart`,
   `theme/van_rozgar_tokens.dart`, `theme/van_rozgar_theme.dart`, `l10n/shop_extra_strings.dart`, `data/villages.dart`,
   `data/shop_repository.dart`, `assets/catalog/sample_catalog.json` (look at the first 2 products), and the tests
   `test/ui_v2_cart_product_auth_test.dart` and `test/ui_v2_category_test.dart` (they show the test style to copy).
3. Read `docs/BACKEND.md` section 10 (the shop API) so your screens match the real server later.

## 3. What already exists (do not rebuild it)

- Shell: bottom navigation with 4 tabs (Home, Categories, Orders, Profile). There is NO cart tab. A floating "View cart" pill
  (`FloatingCartPill`) hovers above the bottom bar when the cart is not empty and opens `/cart`.
- Routes (go_router, `shell/app_shell.dart`): `/landing`, `/cart` (top-level, `CartPage`), `/product/:code`, `/signin`, `/signup`, and the shell tabs
  `/`, `/categories` (+ `/categories/:slug`), `/orders` (still a placeholder), `/profile`.
- Cart state (in memory, in `providers/catalog_providers.dart`):
  - `cartQuantitiesProvider`: `StateProvider<Map<String,int>>`, productCode -> quantity (insertion ordered). Its notifier has the
    helpers `add(code, minOrder)` (sets the quantity), `increment(code)`, `decrement(code, minOrder)` (removes below the minimum), `remove(code)`.
  - `cartSellerChoiceProvider`: `StateProvider<Map<String,String>>`, productCode -> chosen LISTING id. No entry = the cheapest listing.
  - `cartLinesProvider`: `FutureProvider<List<CartLine>>`. A `CartLine` has `product`, `quantity`, `listing` (the chosen listing, or the cheapest),
    `unitPricePaise`, `lineTotalPaise`, `sellerId`. Use `ref.watch(cartLinesProvider).valueOrNull ?? const []`.
  - `lastAddedImageProvider` (picture of the last added product, used by the pill).
- Models (`models/catalog_models.dart`): `ShopProduct` (productCode, categorySlug, imageAsset, title en/hi/mr, unit en/hi/mr, notForEating,
  isIllustration, `listings`, `cheapestListing`, `localizedTitle(lang)`, `localizedUnit(lang)`) and `ShopListing` (id, sellerId, sellerName,
  sellerType 'gramsabha' | 'cfrholder', fulfilment 'pickup' | 'delivery' | 'both', pricePerUnitPaise, mrpPerUnitPaise, quantityTotal,
  quantitySold, quantityAvailable, minOrderQuantity, discountPaise, discountPercent, isSample). Money is always an integer in PAISE.
  `formatRupees(int paise)` formats it ("₹99", "₹1,20,000").
- Sample data: 29 products have sellers. There are 6 sample sellers (`seller-1` .. `seller-6`, names like "Sample Gram Sabha 1"); each seller owns 8 to 12
  listings across different products, so a cart with several products usually contains several sellers.
- Sign-in (demo, in memory): `authUserProvider` (`AuthUser` name, role 'buyer' | 'gramsabha' | 'cfrholder', phone, villageId; null = guest).
  Pages `/signin` and `/signup` exist (`shell/auth_pages.dart`).
- Village list: `data/villages.dart` -> `pilotVillages` (14 villages, `label(lang)`).
- The minimum-order rule: pressing "-" at the seller's minimum order opens a dialog (Keep in cart / Remove). Use the existing helper
  `decrementWithMinOrderCheck(context, ref, productCode:, title:, minOrder:, unit:, strings:)` from `widgets/min_order_dialog.dart` for every "-" you add.
- Existing widgets to reuse: `QuantityStepper`, `AppBackground` (full-screen painted background), the product picture panel colour
  `VanRozgarTokens.picturePanel`, the tokens via `Theme.of(context).extension<VanRozgarColorTokens>()` (fields: page, card, heading, bodyText,
  mutedText, primaryGreen, onPrimaryGreen, orange, chipBg, chipText, borders, outlinedControl, ...). Orange is ONLY for prices and tiny highlights,
  never a button fill. Buttons are `tokens.primaryGreen` with `tokens.onPrimaryGreen` text.

## 4. Design rules for every screen you build (these decide whether it passes review)

- Look: match the existing screens (same cards: `tokens.card`, radius 16 * s, 1 dp `tokens.borders` border, no shadows on cards; same fonts and weights as
  `cart_page.dart` and `product_page.dart`). Scale factor `s = (MediaQuery.sizeOf(context).width / 360).clamp(0.85, 1.25)`.
- NO fixed heights for text content. Rows and cards take their height from their content. Use `IntrinsicHeight`, `Flexible`, `Expanded`, `maxLines` +
  `TextOverflow.ellipsis`, `FittedBox(fit: BoxFit.scaleDown)` for numbers and buttons. Everything must work with large system fonts (textScaler 1.5)
  and with long Hindi / Marathi words.
- Anything that shows a touch ripple (ListTile, SwitchListTile, ChoiceChip, InkWell on a coloured Container) must sit on a `Material`
  (a plain `Container` with a `BoxDecoration` colour hides the ripple and Flutter asserts). Modal sheets: use `Material` as the sheet surface.
- Tap targets at least 48 x 48 dp. Give every interactive element a `Key` (tests need them) and `Semantics` labels where the icon has no text.
- Safe areas: use `SafeArea`; keep bottom bars above the gesture/navigation bar. Never put important content under the status bar or camera hole.
- No spinners. While data loads show an empty transparent area. No animations except simple ones (sheet slide, 200 ms fades).
- Both themes (light and dark) and all 3 languages must look right. Light mode and dark mode use the tokens, never hard-coded colours except
  white on pictures.
- Phones from 320 x 568 up to tablets 800 x 1280 must work, portrait only.

## 5. THE FEATURE: Phase 6, Cart and checkout

The real server checkout (`POST /shop/cart/checkout`, needs sign-in) takes:
`items: [{listingId, quantity}]`, `deliveryPref: 'pickup' | 'delivery'`, `paymentMethod: 'upi' | 'cod'`, `dropVillage` (a village name, used for delivery) and
`reason` (a free note to the seller). It creates ONE REQUEST PER SELLER LISTING; each seller approves, rejects or counters on their own, and is paid on their own.
UPI is paid after the seller approves (the buyer reports the payment, the seller confirms). Cash on delivery is paid in cash on receipt. Mirror this in the UI.

### 5.1 Cart page (extend `shell/cart_page.dart`, you own it)

Keep: back arrow, title, empty state ("Your cart is empty." + "Continue shopping"), line cards with picture, title, Sample badge, stepper, line total.
Add:
1. GROUP THE LINES BY SELLER. Each group has a header card: seller name (`listing.sellerName`), the seller type ("Gram Sabha" / "CFR holder"),
   the text "Sample village" (use the existing strings `sampleVillageValue`, `sellerGramSabha`, `sellerCfrHolder` from `AppStrings`), small chips for
   what the seller offers ("Pickup", "Delivery", or both), and the seller subtotal. Groups are ordered by the first time one of their lines was added.
2. On each line show the CHOSEN seller's price (`line.unitPricePaise`), the unit, and a "Change seller" text button. It opens a bottom sheet listing every
   seller (listing) of that product, cheapest first: seller name, type, price (+ crossed-out MRP if discounted), "N kg left", the minimum order, the
   "Lowest price" tag on the cheapest, and the currently chosen one marked. Choosing one writes the listing id into `cartSellerChoiceProvider`.
   If the new seller's minimum order is higher than the current quantity, raise the quantity to that minimum and show a short SnackBar-free inline note
   (do not use SnackBar; show a small message line inside the sheet before it closes, or a one-line note on the line). If the quantity is higher than the new seller's
   stock, lower it to the available stock. Never let the quantity go below the chosen seller's minimum or above its stock.
3. The "-" on a line uses `decrementWithMinOrderCheck`; its `minOrder` must be the CHOSEN listing's `minOrderQuantity` (not the cheapest's).
4. A sticky bottom bar (above the gesture bar, `Material` surface, top border): left the grand total ("Total ₹X" in orange) and under it
   "N sellers · N separate requests"; right a green "Continue" button that opens `/checkout` (`context.push('/checkout')`). Disabled look not needed: the cart is
   never empty when the bar shows.
5. Under the list, one muted note: "Each seller approves your request, or counters with another quantity or price. Each seller is paid separately."
   (Hindi/Marathi translations in your strings file.)

### 5.2 Checkout page `/checkout` (new, `shell/checkout/checkout_page.dart`)

- If the cart is empty, redirect to `/cart` (use `WidgetsBinding.instance.addPostFrameCallback` + `context.go('/cart')`, not a flash of content).
- Sections, top to bottom (one scrolling page, back arrow, title "Checkout"):
  1. "Your requests": a compact summary per seller group: seller name + type, the lines (title x quantity unit = line total), the seller total.
  2. "How do you want to receive it?": two big selectable cards "Pickup" and "Delivery" (single choice for the whole checkout, default Pickup).
     Availability rule from the data: a listing with `fulfilment == 'pickup'` cannot be delivered; one with `'delivery'` cannot be picked up; `'both'` allows both.
     Disable (grey, with a short reason line "Not offered by: <seller names>") a choice that some chosen seller does not offer. If BOTH choices are disabled
     (the cart mixes a pickup-only seller with a delivery-only seller), show a clear message "These sellers need different ways of receiving. Remove one product or change
     the seller." and disable "Send request".
     When Delivery is selected show a village dropdown "Deliver to village" (`pilotVillages`, label in the current language) that is REQUIRED (error text if empty).
  3. "How will you pay?": two selectable cards "UPI" and "Cash on delivery" (single choice, default Cash on delivery to match the server default). Under the choice a
     one-line explanation: UPI: "You pay by UPI after the seller approves your request."; Cash: "You pay in cash when you receive your order." Do NOT show any UPI ID, QR code or
     payment form. Cash on delivery text must read "Cash when you receive" if Pickup is selected (it is still the same server value 'cod'); keep it simple: one fixed text per method.
  4. "Note for the seller (optional)": a multiline text field, max 300 characters, with a counter.
  5. "Total": the grand total, and under it "N sellers · N separate requests". No tax, no delivery fee, no discount lines that are not in the data.
- Bottom bar: green "Send request" button (minimum 52 dp high), above the gesture bar.
- GUEST GATE: if `authUserProvider` is null when "Send request" is pressed, do not send. Open a bottom sheet "Sign in to send your request" with two buttons "Sign in" and
  "Create account" (they `context.push('/signin')` / `context.push('/signup')`) and a text button "Not now". Keep all checkout choices (use state held in a Riverpod
  provider in `checkout_providers.dart`, not only in widget State) so after signing in and coming back nothing is lost. After a successful sign-in the user lands on
  `/profile` (that is how the existing pages work); that is acceptable, but make the checkout state survive, so pressing the pill -> `/cart` -> Continue shows the same choices.
- Validation before sending: delivery needs a village; at least one line; quantities within each seller's min order and stock (clamp silently only on the Cart page, here just block with
  a message if something changed).

### 5.3 Sending the request (demo, in memory) and the success page `/checkout/done`

- In `providers/checkout_providers.dart` (new) create the model `OrderRequest` (immutable): `id` (e.g. `req-<increasing int>`), `sellerId`, `sellerName`, `sellerType`,
  `lines` (productCode, listingId, title en/hi/mr, unit en/hi/mr, quantity, unitPricePaise), `totalPaise`, `deliveryPref`, `paymentMethod`, `dropVillageId?`, `note`,
  `status` ('pending'), `createdAt` (DateTime), `buyerName`, `buyerPhone`; and `requestsProvider = StateProvider<List<OrderRequest>>`. Also the checkout choices provider
  (`checkoutChoicesProvider`: deliveryPref, paymentMethod, dropVillageId, note) with a `reset()`.
- "Send request" creates ONE `OrderRequest` PER SELLER GROUP (the server makes one per listing; grouping by seller is the buyer-facing view; keep the listing ids inside),
  appends them to `requestsProvider`, then CLEARS the cart (`cartQuantitiesProvider` = {}, `cartSellerChoiceProvider` = {}, `lastAddedImageProvider` = null) and resets the
  checkout choices. Build the lines BEFORE clearing. Then `context.go('/checkout/done')`.
- Success page: a big check icon, the title "Request sent", the text "Each seller will approve your request, or counter with another quantity or price." and one card per request:
  seller name + type, the lines summary, the total, a status chip "Waiting for the seller" (Sample), the chosen delivery/payment words. Buttons: "View my requests"
  (`context.go('/orders')`, the Orders tab is a placeholder for now: that is fine) and "Continue shopping" (`context.go('/')`). If `/checkout/done` is opened with no new
  requests (for example after a restart), show the empty state with "Continue shopping".
- Everything is labelled as demo: a small muted line "Demo: nothing is sent to a server yet." (same wording style as the sign-in page; reuse `strings.demoNote` from
  `shop_extra_strings.dart`, it already exists).

### 5.4 Pill and other entry points

- The floating pill and the Cart page already link to `/cart`. Do not change the pill. After a successful send the cart is empty, so the pill disappears by itself.
- Leave the Product page alone. Claude is adding there: seller selection (it writes `cartSellerChoiceProvider`) and a "Buy now" button that adds the product and
  calls `context.push('/checkout')`. So `/checkout` MUST exist and must work when opened straight from a product page with a one-product cart.

## 6. Strings to write (all in `l10n/checkout_strings.dart`)

You choose the exact names (prefix `co`). You need at least: cart note about approval, "Change seller", "Choose a seller", "N sellers · N separate requests"
(singular "1 seller · 1 request"), "Total", "Continue", "Checkout", "Your requests", "How do you want to receive it?", "Pickup", "Delivery",
"Not offered by: ...", "These sellers need different ways of receiving...", "Deliver to village", "Choose a village" (error), "How will you pay?", "UPI",
"Cash on delivery", the two one-line payment explanations, "Note for the seller (optional)", "Send request", "Sign in to send your request", "Sign in",
"Create account", "Not now", "Request sent", "Each seller will approve ...", "Waiting for the seller", "View my requests", "Continue shopping" (exists already as
`continueShopping`, reuse), "Minimum order", "N kg left" (exists: `qtyLeft`), "Lowest price" (exists: `lowestPrice`), "Offers: Pickup / Delivery". Reuse existing getters
wherever they exist (`strings.perUnit`, `strings.minOrderText`, `strings.sellerGramSabha`, `strings.sellerCfrHolder`, `strings.sampleBadge`, `strings.sampleVillageValue`,
`strings.cartItems`, `strings.navCart`, `strings.signInTitle`, `strings.createAccountTitle`, `strings.demoNote`). Write good plain Hindi and Marathi (machine draft is OK).

## 7. Tests you must write (new files `test/ui_v2_checkout_*.dart`, copy the style of `test/ui_v2_cart_product_auth_test.dart`)

Use small inline JSON data (like those tests) with at least 3 products and 3 sellers where one seller owns two products and one seller is pickup-only and one is delivery-only.
Never read asset files in tests. Use the same helpers pattern (`_app`, `_tall`, `_open`: set `uiV2LandingSeen.value = true`, `uiV2Router.go(path)`,
`pumpWidget(SizedBox())` then `pumpWidget(app)` so provider overrides are not reused). Cover:
1. Cart groups lines by seller (two products of the same seller sit under ONE header; the header shows the seller subtotal), the grand total, "2 sellers · 2 separate requests".
2. "Change seller" sheet lists sellers cheapest first with "Lowest price"; choosing another seller changes the line price, the groups and the totals; raising to that seller's
   minimum order works; lowering to stock works; "-" at the chosen seller's minimum opens the minimum-order dialog.
3. Checkout: Pickup/Delivery availability from `fulfilment` (disabled with the reason line), the mixed pickup-only + delivery-only message and disabled "Send request";
   Delivery requires a village (error shown); payment cards and their one-line texts; note counter.
4. Guest gate: a guest pressing "Send request" gets the sign-in sheet, nothing is sent, choices are still there after dismissing it; after creating an account (use the
   existing `/signup` flow with keys `signup_name`, `signup_phone`, `signup_pin`, `signup_submit`) the checkout choices survive.
5. Sending as a signed-in user (set `authUserProvider` through a ProviderScope override): creates one request per seller with the right totals, clears the cart and the seller choices,
   the pill disappears, `/checkout/done` shows one card per request with "Waiting for the seller"; "Continue shopping" goes home; opening `/checkout` with an empty cart redirects to `/cart`.
6. Direct entry: with a one-product cart (what "Buy now" will do) `/checkout` renders.
7. Hindi and Marathi: no English text on the cart summary, the sheet, checkout, the gate sheet and the success page (except "UPI").
8. No overflow (`expect(tester.takeException(), isNull)`) on `/cart`, `/checkout`, the change-seller sheet, the guest sheet and `/checkout/done`
   at 320x568, 360x800 and 430x932, in light and dark, English/Hindi/Marathi, with `textScaler` 1.5 (copy the helper that wraps `MediaQuery` in `builder`).
9. Unit tests for any pure function you write (grouping by seller, totals, availability rules, building requests).
After you finish, ALL tests (the 63 existing ones plus yours) must pass and `flutter analyze lib/ui_v2 test` must say "No issues found".

## 8. Order of work

1. Step 0 (section 2). 2. First commit: add the routes `/checkout` and `/checkout/done` with a minimal working `CheckoutPage` (it renders the cart summary and a back arrow) so the
Product page can already link to it. 3. Strings + providers + pure functions with their unit tests. 4. Cart page changes. 5. Change-seller sheet. 6. Checkout page. 7. Guest gate.
8. Send + success page. 9. All tests, analyze, fix. 10. Final commit and the report.

## 9. Deliverables

- Your commits in this folder's local git (`git log` shows them). Do not rewrite or delete the baseline commit.
- `PHASE6_REPORT.md` in this folder: (a) the list of files you created or changed, (b) design decisions you made, (c) things you could NOT do or that need the other engineer
  (copy the same text into `CHANGE_REQUESTS.md`), (d) the exact output summary of `flutter analyze` and `flutter test` that you really ran (never claim what you did not run),
  (e) a short list of what to check by eye on a real phone (you cannot see a screen).
- Never say "verified" or "tested on a phone". You can only run analyze and the widget tests.

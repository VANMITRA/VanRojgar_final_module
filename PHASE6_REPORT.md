# Phase 6 Report: Cart and Checkout (VanMitra)

## (a) Files Created or Changed

### Modified (within Phase 6 file ownership rules)
- `app/lib/ui_v2/shell/app_shell.dart` — Added top-level routes `/checkout` and `/checkout/done` inside `// PHASE 6 ROUTES` block, plus import of `checkout/checkout_page.dart`.
- `app/lib/ui_v2/shell/cart_page.dart` — Grouped cart lines by seller (`SellerCartGroup`) in first-added order with seller header cards (seller name, seller type, Sample village, Pickup/Delivery offer chips, seller subtotal), per-line chosen seller price and "Change seller" button, inline quantity-clamp notices, chosen listing's `minOrderQuantity` for `-` decrement checks, approval/payment muted note under the list, and sticky bottom bar with grand total ("Total ₹X"), "N sellers · N separate requests", and "Continue" button to `/checkout`.

### Created
- `app/lib/ui_v2/l10n/checkout_strings.dart` — `extension CheckoutStrings on AppStrings` with all new getters/methods prefixed with `co` in English, Hindi, and Marathi (machine drafts).
- `app/lib/ui_v2/providers/checkout_providers.dart` — Pure domain functions (`groupCartLinesBySeller`, `computeCartGrandTotalPaise`, `sortListingsCheapestFirst`, `clampQuantityForListing`, `validateCartQuantitiesWithinBounds`, `evaluateFulfilmentAvailability`, `buildOrderRequests`), models (`SellerCartGroup`, `FulfilmentAvailability`, `CheckoutChoices`, `OrderRequestLine`, `OrderRequest`), and Riverpod providers (`cartLineClampNoticeProvider`, `checkoutChoicesProvider`, `requestsProvider`, `lastSentRequestsProvider`).
- `app/lib/ui_v2/widgets/checkout/change_seller_sheet.dart` — Modal bottom sheet (`Material` surface) listing every seller of a product sorted cheapest first with "Lowest price" tag, selected indicator, discounted MRP strikethrough, available stock, minimum order, fulfilment offers, and automatic quantity clamping to the new seller's minimum order or available stock.
- `app/lib/ui_v2/widgets/checkout/guest_gate_sheet.dart` — Modal bottom sheet (`Material` surface) shown when a guest taps "Send request", with "Sign in" (`/signin`), "Create account" (`/signup`), and "Not now" actions while keeping checkout state in `checkoutChoicesProvider`.
- `app/lib/ui_v2/shell/checkout/checkout_page.dart` — Full-screen `/checkout` page with empty-cart redirect to `/cart`, per-seller request summaries, Pickup/Delivery selectable cards with availability rules and unsupported seller reasons, mixed-fulfilment warning and button disable, required village dropdown (`pilotVillages`) when Delivery is selected, UPI / Cash on delivery selectable cards with one-line explanations, 300-character seller note with counter, grand total card, guest gate trigger, and order request submission.
- `app/lib/ui_v2/shell/checkout/checkout_done_page.dart` — Full-screen `/checkout/done` confirmation page with check icon, "Request sent" header, per-seller `OrderRequest` cards with "Waiting for the seller" and "Sample" chips, delivery/payment summary, "View my requests" (`/orders`) and "Continue shopping" (`/`) buttons, demo notice, and empty state when opened with no session requests.
- `app/test/ui_v2_checkout_unit_test.dart` — 7 unit tests for all pure grouping, sorting, clamping, availability, request-building, and seller-name localization functions.
- `app/test/ui_v2_checkout_test.dart` — 8 widget test suites covering Cart grouping, Change-seller sheet + clamping + min-order dialog, Checkout availability + village validation + payment texts + note counter, Guest gate + survival of choices across `/signup`, signed-in submission + `/checkout/done` + empty-cart redirect, direct 1-product `/checkout` entry, Hindi/Marathi localization checks, and the 3-size × 3-language × 2-theme × `textScaler: 1.5` zero-overflow matrix.
- `CHANGE_REQUESTS.md` — Change requests and integration notes for files outside Phase 6 ownership.
- `PHASE6_REPORT.md` — This report.

---

## (b) Design Decisions Made

1. **Preserving Checkout State Across Guest Sign-In / Sign-Up:**
   All buyer selections on `/checkout` (`deliveryPref`, `paymentMethod`, `dropVillageId`, `note`) are stored in `checkoutChoicesProvider` (`StateNotifierProvider<CheckoutChoicesNotifier, CheckoutChoices>`). When a guest opens the Guest Gate sheet and navigates to `/signin` or `/signup`, the existing auth pages navigate to `/profile` upon completion; when the buyer returns via the floating cart pill -> `/cart` -> `Continue`, all checkout selections and the note text are intact.
2. **Localizing Sample Seller Names in Hindi and Marathi (`coSellerName`):**
   In `assets/catalog/sample_catalog.json`, `listing.sellerName` is stored in English (e.g. `"Sample Gram Sabha 1"`, `"Sample CFR holder 3"`). Because we must not edit `sample_catalog.json` or `catalog_models.dart` and Hindi/Marathi screens must not display English words (except `"UPI"`), `coSellerName` returns `rawName` in English and translates sample English seller names into Devanagari in Hindi (`नमूना ग्राम सभा 1`) and Marathi (`नमुना ग्रामसभा 1`).
3. **Inline SnackBar-Free Quantity Clamping Feedback:**
   When a buyer switches to a seller whose `minOrderQuantity` is higher than the current cart quantity (or whose `quantityAvailable` is lower), `change_seller_sheet.dart` updates `cartQuantitiesProvider` and records the clamp reason in `cartLineClampNoticeProvider` so a one-line notice (`Quantity raised to minimum order...` / `Quantity lowered to available stock...`) renders directly inside the cart line card without using a `SnackBar`.
4. **Preventing Premature Empty-Cart Redirect on Submission:**
   `CheckoutPage` redirects to `/cart` via `addPostFrameCallback` when `cartQuantitiesProvider` is empty. A local `_submitted` flag in `_CheckoutPageState` prevents this redirect from firing during the frame where "Send request" clears the cart and navigates to `/checkout/done`.
5. **Responsive Layout for `textScaler: 1.5` at `320x568`:**
   Every card, row, chip group, button label, and modal bottom sheet uses content-driven heights, `Wrap`, `Expanded`/`Flexible`, `FittedBox(fit: BoxFit.scaleDown)`, `isExpanded: true` on `DropdownButtonFormField`, and `Material` surfaces for all ink ripples.

---

## (c) Things We Could Not Do / Need From the Other Engineer (Copied from `CHANGE_REQUESTS.md`)

### 1. Brand Rename Double-Check (Section 1b)

- **File:** `app/lib/features/auth/register_portal_screen.dart` (line 101)
  - **What:** Replace `'वनरोज़गार सीएफआर बाज़ार में अपनी भूमिका चुनें।'` with `'वनमित्र सीएफआर बाज़ार में अपनी भूमिका चुनें।'`
  - **Why:** Visible Hindi string in the legacy auth screen still uses the old name `वनरोज़गार` spelled with a nukta (`ज़`), which the automated rename script missed. Left untouched per Phase 6 file ownership rules.

### 2. Phase 5 / Future Integration Notes

- **File:** `app/lib/ui_v2/shell/product_page.dart` (owned by Phase 5 engineer)
  - **What:** Connect the new "Buy now" button to `cartQuantitiesProvider`, `cartSellerChoiceProvider` (optional), and `context.push('/checkout')`.
  - **Why:** `/checkout` and `/checkout/done` are now registered in `app/lib/ui_v2/shell/app_shell.dart` and accept direct entry from a 1-product cart.

- **File:** `app/lib/ui_v2/shell/auth_pages.dart` (lines 192 and 394)
  - **What:** Optional: if `context.canPop()` is true after `SignInPage` / `SignUpPage` succeeds, pop back to the caller instead of always calling `context.go('/profile')`.
  - **Why:** Currently `SignInPage` and `SignUpPage` navigate to `/profile` on submit. As noted in Section 5.2 of `PHASE6_PROMPT.md`, we preserved all checkout choices in `checkoutChoicesProvider` (Riverpod state) so returning via the floating cart pill -> `/cart` -> `Continue` restores the exact selections, village, payment method, and seller note.

- **File:** `app/lib/ui_v2/shell/placeholder_pages.dart` (`OrdersPlaceholderPage`)
  - **What:** In a future phase, read `requestsProvider` from `app/lib/ui_v2/providers/checkout_providers.dart` to display submitted `OrderRequest` cards in the `/orders` tab.
  - **Why:** `OrdersPlaceholderPage` is outside Phase 6 file ownership (`shell/placeholder_pages.dart`), and Section 5.3 notes that `/orders` remaining a placeholder for now is expected.

### 3. Specification Clarifications & Safe Choices

- **Section 5.1.1 & Section 7.7 (`sellerName` in Hindi and Marathi):**
  - **Issue:** In `assets/catalog/sample_catalog.json`, `listing.sellerName` is an English string (`"Sample Gram Sabha 1"`, `"Sample CFR holder 3"`, etc.), while Section 7.7 requires no English text on the Cart, Seller sheet, Checkout, Guest sheet, and Success pages in Hindi and Marathi (except `"UPI"`).
  - **Resolution:** Added `AppStrings.coSellerName(rawName, sellerType, sellerId)` in `l10n/checkout_strings.dart`, which returns `rawName` in English and localizes sample English seller names into Hindi (`नमूना ग्राम सभा 1`) and Marathi (`नमुना ग्रामसभा 1`) without touching `sample_catalog.json` or `catalog_models.dart`.

- **Section 5.2.3 & Section 6 (Cash on delivery label):**
  - **Issue:** Section 5.2.3 states: `Cash on delivery text must read "Cash when you receive" if Pickup is selected (it is still the same server value 'cod'); keep it simple: one fixed text per method.` Section 6 also lists only `"Cash on delivery"` and the two one-line payment explanations.
  - **Resolution:** Followed the concluding instruction (`keep it simple: one fixed text per method`) and Section 6 by using `"Cash on delivery"` as the fixed card title and `"You pay in cash when you receive your order."` as the fixed one-line explanation for `'cod'`.

---

## (d) Exact Output Summary of `flutter analyze` and `flutter test` Run

Commands run inside `app/`:
```powershell
flutter analyze --no-pub lib/ui_v2 test
flutter test --no-pub test/ui_v2_smoke_test.dart test/ui_v2_landing_geometry_test.dart test/ui_v2_shop_data_test.dart test/ui_v2_real_catalog_test.dart test/ui_v2_cart_product_auth_test.dart test/ui_v2_category_test.dart test/ui_v2_checkout_unit_test.dart test/ui_v2_checkout_test.dart
```

Exact output summary:
```text
Analyzing 2 items...
No issues found! (ran in 15.4s)

00:50 +78: All tests passed!
```
- **Existing `ui_v2` tests:** 63 passed (0 failed)
- **New Phase 6 tests (`ui_v2_checkout_unit_test.dart` + `ui_v2_checkout_test.dart`):** 15 passed (0 failed)
- **Total:** 78 passed, 0 failed.

---

## (e) Short Checklist to Check by Eye on a Real Phone

1. **Cart Seller Grouping & Sticky Bottom Bar (`/cart`):**
   - Add 3–4 products from Home/Categories and open the Cart page via the floating pill.
   - Check that products belonging to the same sample seller sit under one seller header card showing the seller's subtotal, and that the sticky bottom bar sits cleanly above the Android gesture navigation bar.
2. **Change Seller Sheet:**
   - Tap "Change seller" on a product with multiple sellers (e.g. Bamboo or Mango).
   - Check the bottom sheet spacing, "Lowest price" green pill on the first seller, and the inline orange notice on the cart line when switching to a seller with a higher minimum order.
3. **Checkout Fulfilment & Village Dropdown (`/checkout`):**
   - Check how disabled Pickup/Delivery cards look in both Light and Dark themes when a cart contains a pickup-only or delivery-only seller, and check that the "Deliver to village" dropdown menu opens cleanly when Delivery is selected.
4. **Keyboard & Note Field Interaction:**
   - Tap the "Note for the seller (optional)" field on `/checkout` with the on-screen keyboard open and check that scrolling and the `0/300` character counter feel natural.
5. **Guest Gate -> Sign In / Create Account -> Checkout Flow:**
   - As a guest, tap "Send request", tap "Create account" in the bottom sheet, create a sample buyer account, then tap the floating cart pill -> Continue and confirm your checkout choices are still selected, then tap "Send request" to view `/checkout/done`.
6. **Hindi and Marathi Readability:**
   - Switch to हिंदी and मराठी in Profile and visually inspect `/cart`, the Change-seller sheet, `/checkout`, and `/checkout/done` for line wrapping and Devanagari typography.


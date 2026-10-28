# Change Requests (Files Outside Phase 6 Ownership)

## 1. Brand Rename Double-Check (Section 1b)

- **File:** `app/lib/features/auth/register_portal_screen.dart` (line 101)
  - **What:** Replace `'वनरोज़गार सीएफआर बाज़ार में अपनी भूमिका चुनें।'` with `'वनमित्र सीएफआर बाज़ार में अपनी भूमिका चुनें।'`
  - **Why:** Visible Hindi string in the legacy auth screen still uses the old name `वनरोज़गार` spelled with a nukta (`ज़`), which the automated rename script missed. Left untouched per Phase 6 file ownership rules.

## 2. Phase 5 / Future Integration Notes

- **File:** `app/lib/ui_v2/shell/product_page.dart` (owned by Phase 5 engineer)
  - **What:** Connect the new "Buy now" button to `cartQuantitiesProvider`, `cartSellerChoiceProvider` (optional), and `context.push('/checkout')`.
  - **Why:** `/checkout` and `/checkout/done` are now registered in `app/lib/ui_v2/shell/app_shell.dart` and accept direct entry from a 1-product cart.

- **File:** `app/lib/ui_v2/shell/auth_pages.dart` (lines 192 and 394)
  - **What:** Optional: if `context.canPop()` is true after `SignInPage` / `SignUpPage` succeeds, pop back to the caller instead of always calling `context.go('/profile')`.
  - **Why:** Currently `SignInPage` and `SignUpPage` navigate to `/profile` on submit. As noted in Section 5.2 of `PHASE6_PROMPT.md`, we preserved all checkout choices in `checkoutChoicesProvider` (Riverpod state) so returning via the floating cart pill -> `/cart` -> `Continue` restores the exact selections, village, payment method, and seller note.

- **File:** `app/lib/ui_v2/shell/placeholder_pages.dart` (`OrdersPlaceholderPage`)
  - **What:** In a future phase, read `requestsProvider` from `app/lib/ui_v2/providers/checkout_providers.dart` to display submitted `OrderRequest` cards in the `/orders` tab.
  - **Why:** `OrdersPlaceholderPage` is outside Phase 6 file ownership (`shell/placeholder_pages.dart`), and Section 5.3 notes that `/orders` remaining a placeholder for now is expected.

## 3. Specification Clarifications & Safe Choices

- **Section 5.1.1 & Section 7.7 (`sellerName` in Hindi and Marathi):**
  - **Issue:** In `assets/catalog/sample_catalog.json`, `listing.sellerName` is an English string (`"Sample Gram Sabha 1"`, `"Sample CFR holder 3"`, etc.), while Section 7.7 requires no English text on the Cart, Seller sheet, Checkout, Guest sheet, and Success pages in Hindi and Marathi (except `"UPI"`).
  - **Resolution:** Added `AppStrings.coSellerName(rawName, sellerType, sellerId)` in `l10n/checkout_strings.dart`, which returns `rawName` in English and localizes sample English seller names into Hindi (`नमूना ग्राम सभा 1`) and Marathi (`नमुना ग्रामसभा 1`) without touching `sample_catalog.json` or `catalog_models.dart`.

- **Section 5.2.3 & Section 6 (Cash on delivery label):**
  - **Issue:** Section 5.2.3 states: `Cash on delivery text must read "Cash when you receive" if Pickup is selected (it is still the same server value 'cod'); keep it simple: one fixed text per method.` Section 6 also lists only `"Cash on delivery"` and the two one-line payment explanations.
  - **Resolution:** Followed the concluding instruction (`keep it simple: one fixed text per method`) and Section 6 by using `"Cash on delivery"` as the fixed card title and `"You pay in cash when you receive your order."` as the fixed one-line explanation for `'cod'`.

# UI Round 3 Report

## (a) Files Created or Changed

### 1. New Core UI & Localization Files
- `app/lib/ui_v2/widgets/data_states.dart`: Shared UI state components containing `DataProblemCard` (centered icon, headline, supportive calm message, retry button with key `data_problem_retry`) and `EmptyStateCard` (flexible illustration/icon, title, supportive body, optional role-aware action button).
- `app/lib/ui_v2/l10n/round3_strings.dart`: Complete localization strings in English, Hindi, and Marathi for Round 3 features, including error states, pull-to-refresh hints, empty shop states, sustainable harvesting declarations, honesty notices, and take-down semantics with 0 English words in Hindi and Marathi (except "UPI").

### 2. Screen Files Updated with Error Handling, Pull-to-Refresh & Empty States
- `app/lib/ui_v2/shell/home_demo_page.dart`: Wired `RefreshIndicator` (`pull_refresh`), `DataProblemCard` on catalog error, and role-aware `EmptyStateCard` when `catalog.items.isEmpty` with buttons for Guest (`/signup`), Seller (`/sell/new`), and none for Buyer.
- `app/lib/ui_v2/shell/categories_page.dart`: Added `RefreshIndicator` (`pull_refresh`), `DataProblemCard` on categories error, and `EmptyStateCard` when categories list is empty.
- `app/lib/ui_v2/shell/category_page.dart`: Added `RefreshIndicator` (`pull_refresh`), `DataProblemCard` on category products error, `EmptyStateCard` when category produce is empty, and suppressed "0 products" counter when `products.isEmpty`.
- `app/lib/ui_v2/shell/product_page.dart`: Added `DataProblemCard` for missing/error product by code with retry handler, and polished fallback image display with centered icon on `VanRozgarTokens.picturePanel`.
- `app/lib/ui_v2/shell/cart_page.dart`: Wrapped cart contents with `RefreshIndicator` (`pull_refresh`) and added clear empty cart state.
- `app/lib/ui_v2/shell/orders/orders_page.dart`: Added `RefreshIndicator` (`pull_refresh`) and `DataProblemCard` on orders stream/future error.
- `app/lib/ui_v2/shell/delivery/delivery_page.dart`: Added `RefreshIndicator` (`pull_refresh`) and `DataProblemCard` on delivery jobs error.
- `app/lib/ui_v2/shell/messages/messages_page.dart`: Added `RefreshIndicator` (`pull_refresh`) and `DataProblemCard` on threads error.
- `app/lib/ui_v2/shell/barter/barter_page.dart`: Added `RefreshIndicator` (`pull_refresh`) and `DataProblemCard` on barter listings error.
- `app/lib/ui_v2/shell/sell/sell_page.dart`: Connected `ref.watch(liveSellSyncProvider)`, added `RefreshIndicator` (`pull_refresh`), `DataProblemCard` on seller listings error, and honest "Take down" dialog semantics.
- `app/lib/ui_v2/shell/sell/sell_form_page.dart`: Connected `ref.watch(liveSellSyncProvider)`, added mandatory sustainable harvesting checkbox (`sell_sustainable_checkbox`), validation error indicator (`sell_error_sustainable`), auto-scroll to checkbox on publish attempt, and honest picture note.
- `app/lib/ui_v2/shell/livelihood/livelihood_report_page.dart`: Added `RefreshIndicator` (`pull_refresh`) and `DataProblemCard` on livelihood report error.
- `app/lib/ui_v2/shell/livelihood/livelihood_resources_page.dart`: Added `RefreshIndicator` (`pull_refresh`) and `DataProblemCard` on resources error.
- `app/lib/ui_v2/shell/livelihood/livelihood_schemes_page.dart`: Added `RefreshIndicator` (`pull_refresh`) and `DataProblemCard` on schemes error.

### 3. Widget Polishing
- `app/lib/ui_v2/widgets/app_shell_top_area.dart`: Updated location indicator to a non-interactive pill without chevron dropdown, showing "Nashik" pilot coverage area stably without tap ripple.
- `app/lib/ui_v2/widgets/sell/my_listing_card.dart`: Replaced "Remove" action with honest "Take down" action and confirmation dialog.
- `app/lib/ui_v2/widgets/community/community_widgets.dart`: Polished fallback styling and ensured clean localized rendering.

### 4. Test Files Added or Updated
- `app/test/ui_v2_data_states_test.dart` (new): 13 tests checking `DataProblemCard` presentation, retry execution (`data_problem_retry`), and pull-to-refresh (`pull_refresh`) across all 13 core screens.
- `app/test/ui_v2_empty_shop_test.dart` (new): 5 tests verifying empty shop presentation across Guest, Seller, and Buyer roles in English, Hindi, and Marathi, plus layout verification at 320x568 under `textScaler: 1.5`.
- `app/test/ui_v2_sell_live_test.dart` (new): 4 tests verifying `liveSellSyncProvider` watching, create call with sustainable confirmation, pause call upon take-down confirmation, and form block when declaration checkbox is unselected.
- `app/test/ui_v2_error_sweep_smoke_test.dart` (new): 13 tests performing comprehensive error sweeping across Home, Categories, Category, Product, Cart, Orders, Sell, Delivery, Messages, Barter, Livelihood Report, Resources, and Schemes at 320x568 with `textScaler: 1.5`.
- `app/test/ui_v2_category_test.dart`: Updated empty state assertions and removed rigid `IntrinsicHeight` on category rows.
- `app/test/ui_v2_smoke_test.dart`: Updated location indicator assertions for the non-interactive pill.
- `app/test/ui_v2_sell_form_test.dart`: Updated publish flow to check sustainable harvesting declaration.
- `app/test/ui_v2_sell_page_test.dart`: Updated listing take-down semantics assertions.
- `CHANGE_REQUESTS.md`: Logged out-of-scope backend requests (photo upload endpoint, multi-district GPS).

---

## (b) Design Decisions

1. **Shared State Components (`DataProblemCard` & `EmptyStateCard`)**:
   Instead of ad-hoc error widgets or intrusive dialogs, created unified components styled with `VanRozgarTokens`. `DataProblemCard` displays an amber cloud/offline icon, clear title, supportive calm explanation ("Please check your connection and try again"), and a retry button with key `data_problem_retry`. `EmptyStateCard` accommodates role-specific primary actions while maintaining clean layout on small screens.

2. **Pull-to-Refresh Contract**:
   Every data-driven route wraps its primary scrollable view in a `RefreshIndicator` (`key: const Key('pull_refresh')`). When triggered, the handler invalidates both the underlying repository and the screen's specific Riverpod provider, then awaits resolution.

3. **Role-Aware Empty Shop Experience**:
   When the shop contains zero listings (`openListings == 0`):
   - Empty carousels, deal banners, and tab strips are omitted completely.
   - Counter "0 products" is hidden when empty.
   - For an unauthenticated guest, a "Create an account" button routes to `/signup`.
   - For a Gram Sabha or CFR holder, a "List your produce" button routes to `/sell/new`.
   - For a buyer, no action button is displayed.

4. **Live Server Sync & Honest Sell Semantics**:
   - Both `SellPage` and `SellFormPage` call `ref.watch(liveSellSyncProvider)`, synchronizing local state with remote server mutations.
   - A required checkbox declares: *"I confirm this produce was collected sustainably from my community forest"*. If skipped on listing creation, publishing is blocked, the field is highlighted, and the form scrolls directly to the checkbox.
   - "Remove" action was replaced with honest "Take down" wording, clarifying that the listing is paused/hidden from buyers rather than deleted from community records.
   - Added a clear notice: *"Your listing uses the product picture of the app."*

5. **Location Pill Honesty**:
   The top app shell location indicator ("Nashik") was previously styled like an interactive drop-down picker but lacked tap functionality. It was updated to a static pill displaying the pilot area without a chevron or touch feedback.

---

## (c) What Could NOT Be Done (Logged in `CHANGE_REQUESTS.md`)

1. **Custom Photo Upload for Produce Listings**:
   The current server listing contract (`POST /api/listings`) only accepts item metadata and maps photos from predefined assets via `productPicturePath`. Camera/gallery image upload requires a backend multipart upload endpoint (`POST /api/listings/:id/photo`) and cloud storage integration.
2. **Dynamic Location Picker & GPS Geolocation**:
   The app's pilot region is currently scoped to Nashik district. Selecting other districts or automatic GPS geocoding requires server support for regional clusters and geocoding services.
3. **Live WebSockets / Push Notifications for Delivery, Barter, and Messages**:
   Community features currently operate through local Riverpod mock repositories; full backend services for WebSocket-based live barter negotiation and push notification delivery require dedicated backend implementations.

---

## (d) Exact Output Summary of `flutter analyze` and `flutter test`

### `flutter analyze --no-pub`
```
Analyzing app...
No issues found! (ran in 47.3s)
```

### `flutter test --no-pub`
```
02:34 +529 ~4: All tests passed!
```
- **Total tests**: 533 test cases (529 passed, 4 skipped, 0 failed).
- **Success rate**: 100% passing tests.

---

## (e) What to Check by Eye on a Real Phone

1. **Location Pill at App Header**:
   - Inspect the top bar on the Home screen.
   - Confirm that the "Nashik" pill appears cleanly as a stable label without a chevron arrow or ripple effect when tapped.

2. **Empty Shop State & Role Actions**:
   - When launching with an empty catalog or clearing listings:
     - As a Guest, verify the card displays "No produce is listed yet" with a "Create an account" button that opens `/signup`.
     - As a Gram Sabha seller, verify the card displays a "List your produce" button that opens `/sell/new`.
     - As a Buyer, verify that no action button appears under the message.
   - Check that empty carousels and "0 products" counters do not appear.

3. **Data Error Card & Pull-to-Refresh**:
   - Turn on Airplane mode or disable Wi-Fi/cellular data.
   - Navigate to any tab (Home, Categories, Orders, Sell, Delivery, Barter, Messages, Livelihood).
   - Check that `DataProblemCard` appears centered with calm supportive text and a retry button.
   - Pull down from the top to trigger pull-to-refresh; re-enable data, tap Retry, and confirm data reloads smoothly.

4. **Sell Form Sustainable Harvesting Checkbox**:
   - Open `/sell/new` to create a new produce listing.
   - Fill out produce type, quantity, and price, but leave the sustainability checkbox unchecked.
   - Tap "Publish listing"; verify the form scrolls smoothly down to the checkbox, displays an amber warning message, and prevents form submission.
   - Check the checkbox and verify that submission proceeds.
   - Verify the honest notice *"Your listing uses the product picture of the app."* is displayed above the publish action.

5. **Listing Take-Down Confirmation**:
   - On the Sell tab, tap the three dots or action on an active listing.
   - Verify the option reads "Take down" rather than "Remove".
   - Tap "Take down" and observe the dialog: confirm it states the listing will be hidden from buyers rather than deleted.

6. **Missing Image Fallback Appearance**:
   - View a produce detail page for an item lacking an image file.
   - Confirm the fallback icon is neatly centered on the soft tinted `picturePanel` background.

7. **Multilingual Consistency**:
   - Switch language between English, Hindi, and Marathi in profile settings.
   - Review the new error cards, empty states, sustainability declaration, and take-down dialog.
   - Confirm all Devanagari text renders cleanly without English words (except "UPI").

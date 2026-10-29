# UI ROUND 3 PROMPT: the app on real servers (loading, empty and error states, Sell confirmation, final polish)

You are working in this folder only. Read this whole file before you touch anything, then follow it step by step. The rules of Round 1 and Round 2 still apply; the changes are written here. This is the LAST round before the app is submitted today, so quality and "nothing can crash or look broken" matter most. Be fast and careful.

## 0. What changed

The app now reads REAL data from servers: products, sellers, stock, orders, delivery jobs, messages, barter offers, the seller's own listings. Until now the screens only ever saw instant, made-up in-memory data. With real servers:
- data takes time to arrive (loading), can be empty (a new shop has NO products at first), and can fail (no internet, server asleep, server refused).
- The shop starts EMPTY. Real Gram Sabhas and CFR holders will list the first products. An empty shop must look intentional and helpful, never broken.
The main engineer (Claude) has already written the data code (`providers/`, `data/`, `api/`). You build only the screens. Read `docs/API_CONTRACT_UI.md` once to understand the data.

## 1. Rules

1. Work ONLY inside this folder. No git remote: never add one, never push. You MAY `git add` and `git commit` (small commits). Never `git add -A` at the folder root.
2. No network. No secrets. Commands: `flutter pub get`, `flutter analyze`, `flutter test` (inside `app/`). NOT `flutter build`; do not touch `app/android`, `app/ios`, `app/web`, `app/pubspec.yaml`.
3. No invented claims (no ratings, "verified", "organic", "fast", delivery times, helplines). No "Sample", "Demo", "Opens in the full app" anywhere a user can see.
4. FILE OWNERSHIP: you OWN and may edit `app/lib/ui_v2/shell/`, `widgets/`, `l10n/`, `theme/` and all tests under `app/test/`. You MUST NOT edit `app/lib/ui_v2/providers/`, `models/`, `data/`, `api/`, `app/assets/`, `server/`, `docs/`. If you need a change there, write it in `CHANGE_REQUESTS.md` and work around it.
5. Strings: same style (`_t(en, hi, mr)`), Hindi and Marathi are machine drafts, no English words visible in Hindi/Marathi (except "UPI", "Google", brand and place names). New getters must start with `rt` (for example `rtRetry`) so they never clash. Already existing, reuse them: `lvNetworkError`, `lvActionFailed`, `lvSendFailed`, `lvSomeNotSent`, `lvSignInFailed`, `lvSignUpFailed`, and `strings.lvErrorText(error)` in `l10n/live_strings.dart`.
6. Design rules as before: tokens only, no fixed heights for text, textScaler 1.5 and long Hindi/Marathi must work, `Material` under ripples, 48 dp tap targets, a `Key` on every interactive element, both themes, phones 320x568 to 800x1280, NO spinners (a loading state is an empty transparent area or a quiet skeleton of plain cards).
7. `flutter analyze` must say "No issues found" and ALL tests must pass at the end.

## 2. Step 0

`cd app`; `flutter pub get`; `flutter analyze`; `flutter test` (all must pass first; about 494 tests). Read `shell/app_shell.dart`, `shell/home_demo_page.dart`, `shell/categories_page.dart`, `shell/category_page.dart`, `shell/product_page.dart`, `shell/cart_page.dart`, `shell/orders/orders_page.dart`, `shell/sell/*`, the Delivery, Messages, Barter and Livelihood pages, `providers/catalog_providers.dart`, `providers/orders_providers.dart`, `providers/community_providers.dart`, `providers/sell_live.dart`, `l10n/live_strings.dart`, `api/v2_api_client.dart` (the two error types `V2NetworkException` and `V2ApiException`).

## 3. THE WORK (in this order, commit after each task)

### Task 1: One shared "problem" and "empty" look, used everywhere data is loaded
Create `widgets/data_states.dart` with two small widgets:
- `DataProblemCard`: a card with an icon, the message (from `strings.lvErrorText(error)`; a network error says the network message, anything else the generic "That did not go through. Please try again."), and a green "Try again" button (`Key('data_problem_retry')`) that calls a callback. Never show a stack trace or a raw server message.
- `EmptyStateCard`: an icon, a title, one plain sentence and an optional single button.
Use `AsyncValue.when(loading: empty transparent area, error: DataProblemCard with retry = ref.invalidate(...), data: ...)` (or `valueOrNull` plus `hasError`) in EVERY screen that reads a FutureProvider: Home (`shopHomeProvider`), Categories, Category page (`categoryProductsProvider`), Product page (`productByCodeProvider`), Cart (`cartLinesProvider`), Orders (`liveOrdersLoadProvider` for the load, `visibleOrdersProvider` for the list), Delivery (`deliveryProfileProvider`, `deliveryOpenJobsProvider`, `deliveryMyJobsProvider`), Messages, Barter, Sell (`sellCatalogProvider`), Livelihood (`reportProvider`, `profileProvider`, `schemesProvider`).
The retry action: for shop screens `ref.invalidate(shopRepositoryProvider)` (that makes the shop reload from the server); for the others `ref.invalidate(<that provider>)`.
Add pull-to-refresh (`RefreshIndicator`, `Key('pull_refresh')`) on Home, Category, Orders, Messages, Delivery lists with the same invalidate calls (a scroll view with `AlwaysScrollableScrollPhysics`).
Tests: for each screen, override its provider with one that throws `V2NetworkException(Exception('x'))` and assert the retry card shows and no overflow; then tap retry and assert the provider was asked again (use a counter in the override). Also one test per screen for the empty list.

### Task 2: The shop starts empty
When the shop has no products at all (Home with `openListings == 0` and no deals/best sellers/new arrivals; Categories with no categories; a Category page with no products):
- Home shows the normal header and search, and instead of the product sections one `EmptyStateCard`: title "No produce is listed yet", sentence "Gram Sabhas and CFR holders from the pilot villages will list their produce here." (Hindi and Marathi too). Buttons: for a guest "Create an account" (`/signup`), for a Gram Sabha or CFR holder "List your produce" (`/sell/new`), for a buyer none.
- Never show empty carousels, empty tab strips (the Top Deals strip must not appear without deals), or "0 products" counters.
- Search and filter with no result: "No produce matches" plus a "Clear filters" button (exists already; keep it).
Tests for guest, buyer, seller, in 3 languages, plus no overflow at 320x568 and textScaler 1.5.

### Task 3: Sell page and Sell form on the real server
- In `SellPage.build` and `SellFormPage.build` add exactly `ref.watch(liveSellSyncProvider);` (from `providers/sell_live.dart`). That loads the seller's listings from the server and sends every change (add, edit, pause, remove) to it; a refusal is undone automatically and a message is shown.
- In the form add a REQUIRED checkbox row near the publish button: "I confirm this produce was collected sustainably from my community forest" (3 languages), bound to `sellSustainableDeclaredProvider`. Publishing without it is blocked with an inline error under the checkbox and the screen scrolls to it. (When editing an existing listing the checkbox is not shown.)
- "Remove" on a listing is described honestly: "Take down" (it is hidden from buyers, not deleted). Update the confirmation text and strings.
- Show the two honest facts in one muted line on the form: "Your listing uses the product picture of the app." (there is no photo upload yet).
Tests: publishing without the checkbox is blocked, with it works; the sync provider is watched (override `listingsRepositoryProvider` with a fake that records calls: create is called once with the confirmation; pause is called when "Take down" is confirmed).

### Task 4: Small honesty and polish fixes
- The location pill at the top of Home ("Nashik") has an empty tap action and looks like a picker. Make it a plain, non-interactive label (no chevron, no ripple) saying the app's area, or remove it if it does not fit; keep the layout stable.
- Search the whole `lib/ui_v2/shell` and `widgets` for any text that is still not real: "coming soon" is allowed ONLY on the Google sign-in button (it is not built); anything else that promises something that does not exist must go.
- Product pages for products with no picture file: the fallback icon must look intentional (centered icon on `VanRozgarTokens.picturePanel`).
- Hindi/Marathi: product names or seller names that come from the server may be English; that is data, not a bug. Everything else must be in the language chosen.

### Task 5: Full sweep
Run the complete test suite, fix anything that broke, and add one smoke test that walks Home, Categories, a Category, Product, Cart, Checkout, Orders, Sell, Delivery, Messages, Barter, Livelihood home and Profile, with a provider override that makes every data provider return an error, and asserts: no exception, no overflow, a retry card is shown where data is expected.

## 4. Deliverables
- Commits in this folder's local git (do not rewrite the baseline).
- `UI_ROUND3_REPORT.md`: (a) files created or changed, (b) design decisions, (c) what you could NOT do (also in `CHANGE_REQUESTS.md`), (d) the exact output summary of `flutter analyze` and `flutter test` that you really ran, (e) what to check by eye on a real phone.
- Never say "verified" or "tested on a phone".

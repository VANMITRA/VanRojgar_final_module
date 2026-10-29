import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:vanrozgar/ui_v2/api/v2_api_client.dart';
import 'package:vanrozgar/ui_v2/data/live_listings_repository.dart';
import 'package:vanrozgar/ui_v2/data/sell_catalog.dart';
import 'package:vanrozgar/ui_v2/models/catalog_models.dart';
import 'package:vanrozgar/ui_v2/models/sell_models.dart';
import 'package:vanrozgar/ui_v2/providers/catalog_providers.dart';
import 'package:vanrozgar/ui_v2/providers/sell_live.dart';
import 'package:vanrozgar/ui_v2/providers/sell_providers.dart';
import 'package:vanrozgar/ui_v2/shell/sell/sell_form_page.dart';
import 'package:vanrozgar/ui_v2/shell/sell/sell_page.dart';
import 'package:vanrozgar/ui_v2/theme/van_rozgar_theme.dart';

class _FakeListingsRepo extends LiveListingsRepository {
  _FakeListingsRepo() : super(V2ApiClient(baseUrl: 'http://localhost'));

  final List<String> calls = [];
  bool? lastSustainableDeclared;
  List<MyListing> initialListings = [];

  @override
  Future<List<MyListing>> mine() async {
    calls.add('mine');
    return initialListings;
  }

  @override
  Future<MyListing> create({
    required ShopProduct product,
    required int quantity,
    required int mrpPaise,
    required int pricePaise,
    required int minOrderQuantity,
    required String fulfilment,
    required bool sustainableDeclared,
  }) async {
    calls.add('create');
    lastSustainableDeclared = sustainableDeclared;
    return MyListing(
      id: 'server-1',
      productCode: product.productCode,
      quantityTotal: quantity,
      quantitySold: 0,
      mrpPaise: mrpPaise,
      pricePaise: pricePaise,
      minOrderQuantity: minOrderQuantity,
      fulfilment: fulfilment,
      status: 'active',
      createdAt: DateTime.now(),
      isSample: false,
    );
  }

  @override
  Future<void> pause(String id) async {
    calls.add('pause:$id');
  }

  @override
  Future<void> resume(String id) async {
    calls.add('resume:$id');
  }
}

const _sampleProduct = ShopProduct(
  productCode: 'fruit_mango',
  categorySlug: 'fruit',
  imageAsset: 'assets/catalog/fruit_mango.jpg',
  title: {'en': 'Mango', 'hi': 'आम', 'mr': 'आंबा'},
  unit: {'en': 'kg', 'hi': 'किग्रा', 'mr': 'किलो'},
  notForEating: false,
  listings: [],
);

Widget _wrap(
  Widget child, {
  required _FakeListingsRepo repo,
  AuthUser? user = const AuthUser(name: 'Seller', role: 'gramsabha', phone: '9876543210'),
}) {
  return ProviderScope(
    overrides: [
      authUserProvider.overrideWith((ref) => user),
      listingsRepositoryProvider.overrideWith((ref) => repo),
      sellCatalogProvider.overrideWith((ref) async => [_sampleProduct]),
    ],
    child: MaterialApp(
      theme: VanRozgarTheme.lightTheme,
      home: Scaffold(body: child),
    ),
  );
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('Task 3: Sell Live and Sustainable Declaration', () {
    testWidgets('Publishing without checkbox is blocked; with checkbox it calls create with confirmation',
        (tester) async {
      tester.view.physicalSize = const Size(1080, 5000);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      final repo = _FakeListingsRepo();

      await tester.pumpWidget(_wrap(const SellFormPage(), repo: repo));
      await tester.pumpAndSettle();

      // Checkbox is present on new listing
      expect(find.byKey(const Key('sell_sustainable_checkbox')), findsOneWidget);
      expect(
        find.text('I confirm this produce was collected sustainably from my community forest'),
        findsOneWidget,
      );

      // Fill in valid form fields
      await tester.tap(find.byKey(const Key('sell_product_option_fruit_mango')));
      await tester.pumpAndSettle();

      await tester.enterText(find.byKey(const Key('sell_quantity_input')), '50');
      await tester.enterText(find.byKey(const Key('sell_mrp_input')), '120');
      await tester.enterText(find.byKey(const Key('sell_price_input')), '100');
      await tester.enterText(find.byKey(const Key('sell_min_order_input')), '2');
      await tester.pumpAndSettle();

      // Tap publish WITHOUT ticking checkbox
      await tester.ensureVisible(find.byKey(const Key('sell_publish_button')));
      await tester.tap(find.byKey(const Key('sell_publish_button')));
      await tester.pumpAndSettle();

      // Must be blocked with inline error
      expect(find.byKey(const Key('sell_error_sustainable')), findsOneWidget);
      expect(find.text('Please confirm sustainable collection to publish'), findsOneWidget);
      expect(repo.calls.contains('create'), isFalse);

      // Now tick the checkbox
      await tester.ensureVisible(find.byKey(const Key('sell_sustainable_checkbox')));
      await tester.tap(find.byKey(const Key('sell_sustainable_checkbox')));
      await tester.pumpAndSettle();

      // Tap publish again
      await tester.ensureVisible(find.byKey(const Key('sell_publish_button')));
      await tester.tap(find.byKey(const Key('sell_publish_button')));
      await tester.pumpAndSettle();

      // create must be called and sustainableDeclared must be true
      expect(repo.calls.contains('create'), isTrue);
      expect(repo.lastSustainableDeclared, isTrue);
    });

    testWidgets('Editing an existing listing does not show the sustainable checkbox', (tester) async {
      final repo = _FakeListingsRepo();
      final existing = MyListing(
        id: 'server-existing',
        productCode: 'fruit_mango',
        quantityTotal: 40,
        quantitySold: 10,
        mrpPaise: 12000,
        pricePaise: 9000,
        minOrderQuantity: 1,
        fulfilment: 'both',
        status: 'active',
        createdAt: DateTime.now(),
        isSample: false,
      );

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            authUserProvider.overrideWith((ref) => const AuthUser(name: 'Seller', role: 'gramsabha', phone: '9876543210')),
            listingsRepositoryProvider.overrideWith((ref) => repo),
            sellCatalogProvider.overrideWith((ref) async => [_sampleProduct]),
            myListingsProvider.overrideWith((ref) => [existing]),
          ],
          child: MaterialApp(
            theme: VanRozgarTheme.lightTheme,
            home: const Scaffold(body: SellFormPage(editingId: 'server-existing')),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Checkbox must NOT be shown when editing
      expect(find.byKey(const Key('sell_sustainable_checkbox')), findsNothing);
    });

    testWidgets('SellPage shows Take down button and confirmation dialog triggers pause on server', (tester) async {
      final repo = _FakeListingsRepo();
      final existing = MyListing(
        id: 'server-item-1',
        productCode: 'fruit_mango',
        quantityTotal: 50,
        quantitySold: 5,
        mrpPaise: 10000,
        pricePaise: 8000,
        minOrderQuantity: 1,
        fulfilment: 'both',
        status: 'active',
        createdAt: DateTime.now(),
        isSample: false,
      );
      repo.initialListings = [existing];

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            authUserProvider.overrideWith((ref) => const AuthUser(name: 'Seller', role: 'gramsabha', phone: '9876543210')),
            listingsRepositoryProvider.overrideWith((ref) => repo),
            sellCatalogProvider.overrideWith((ref) async => [_sampleProduct]),
            myListingsProvider.overrideWith((ref) => [existing]),
          ],
          child: MaterialApp(
            theme: VanRozgarTheme.lightTheme,
            home: const Scaffold(body: SellPage()),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Button says "Take down"
      expect(find.text('Take down'), findsOneWidget);

      // Tap Take down button
      await tester.tap(find.text('Take down'));
      await tester.pumpAndSettle();

      // Dialog appears with honest title and body
      expect(find.byKey(const Key('remove_listing_dialog')), findsOneWidget);
      expect(find.text('Take down this listing?'), findsOneWidget);
      expect(find.text('This will hide the listing from buyers. You can reactivate it later.'), findsOneWidget);

      // Confirm dialog
      await tester.tap(find.byKey(const Key('remove_dialog_confirm')));
      await tester.pumpAndSettle();

      // Server repo pause was called
      expect(repo.calls.contains('pause:server-item-1'), isTrue);
    });

    testWidgets('SellFormPage shows honest picture note', (tester) async {
      final repo = _FakeListingsRepo();
      await tester.pumpWidget(_wrap(const SellFormPage(), repo: repo));
      await tester.pumpAndSettle();

      expect(find.text('Your listing uses the product picture of the app.'), findsOneWidget);
    });
  });
}

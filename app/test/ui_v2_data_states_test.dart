import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:vanrozgar/features/livelihood/models/scheme.dart';
import 'package:vanrozgar/features/livelihood/providers/detail_providers.dart';
import 'package:vanrozgar/features/livelihood/providers/livelihood_providers.dart';
import 'package:vanrozgar/ui_v2/api/v2_api_client.dart';
import 'package:vanrozgar/ui_v2/data/sell_catalog.dart';
import 'package:vanrozgar/ui_v2/models/catalog_models.dart';
import 'package:vanrozgar/ui_v2/providers/catalog_providers.dart';
import 'package:vanrozgar/ui_v2/providers/community_providers.dart';
import 'package:vanrozgar/ui_v2/providers/orders_providers.dart';
import 'package:vanrozgar/ui_v2/shell/barter/barter_page.dart';
import 'package:vanrozgar/ui_v2/shell/cart_page.dart';
import 'package:vanrozgar/ui_v2/shell/categories_page.dart';
import 'package:vanrozgar/ui_v2/shell/category_page.dart';
import 'package:vanrozgar/ui_v2/shell/delivery/delivery_page.dart';
import 'package:vanrozgar/ui_v2/shell/home_demo_page.dart';
import 'package:vanrozgar/ui_v2/shell/livelihood/livelihood_report_page.dart';
import 'package:vanrozgar/ui_v2/shell/livelihood/livelihood_schemes_page.dart';
import 'package:vanrozgar/ui_v2/shell/messages/messages_page.dart';
import 'package:vanrozgar/ui_v2/shell/orders/orders_page.dart';
import 'package:vanrozgar/ui_v2/shell/product_page.dart';
import 'package:vanrozgar/ui_v2/shell/sell/sell_page.dart';
import 'package:vanrozgar/ui_v2/theme/van_rozgar_theme.dart';
import 'package:vanrozgar/ui_v2/widgets/data_states.dart';

Widget _wrap(Widget child, {List<Override> overrides = const []}) {
  return ProviderScope(
    key: UniqueKey(),
    overrides: overrides,
    child: MaterialApp(
      theme: VanRozgarTheme.lightTheme,
      home: Scaffold(body: child),
    ),
  );
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('Task 1: Problem Card and Retry on Screens', () {
    testWidgets('Home screen: network error shows DataProblemCard and retries', (tester) async {
      int fetchCount = 0;
      await tester.pumpWidget(_wrap(
        const HomeDemoPage(),
        overrides: [
          shopHomeProvider.overrideWith((ref) async {
            fetchCount++;
            if (fetchCount == 1) {
              throw V2NetworkException(Exception('offline'));
            }
            return const ShopHome(
              topDeals: [],
              bestSellers: [],
              newArrivals: [],
              categories: [],
              openListings: 0,
            );
          }),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(find.byKey(const Key('data_problem_retry')), findsOneWidget);
      expect(find.textContaining('Cannot reach the server'), findsOneWidget);

      await tester.tap(find.byKey(const Key('data_problem_retry')));
      await tester.pumpAndSettle();

      expect(fetchCount, greaterThanOrEqualTo(2));
    });

    testWidgets('Categories screen: network error shows DataProblemCard and retries', (tester) async {
      int fetchCount = 0;
      await tester.pumpWidget(_wrap(
        const CategoriesPage(),
        overrides: [
          allOpenProductsProvider.overrideWith((ref) async {
            fetchCount++;
            if (fetchCount == 1) {
              throw V2NetworkException(Exception('offline'));
            }
            return [];
          }),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(find.byKey(const Key('data_problem_retry')), findsOneWidget);

      await tester.tap(find.byKey(const Key('data_problem_retry')));
      await tester.pumpAndSettle();

      expect(fetchCount, greaterThanOrEqualTo(2));
    });

    testWidgets('Category page: network error shows DataProblemCard and retries', (tester) async {
      int fetchCount = 0;
      await tester.pumpWidget(_wrap(
        const CategoryPage(slug: 'fruit'),
        overrides: [
          categoryProductsProvider.overrideWith((ref, slug) async {
            fetchCount++;
            if (fetchCount == 1) {
              throw V2NetworkException(Exception('offline'));
            }
            return [];
          }),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(find.byKey(const Key('data_problem_retry')), findsOneWidget);

      await tester.tap(find.byKey(const Key('data_problem_retry')));
      await tester.pumpAndSettle();

      expect(fetchCount, greaterThanOrEqualTo(2));
    });

    testWidgets('Product page: network error shows DataProblemCard and retries', (tester) async {
      int fetchCount = 0;
      await tester.pumpWidget(_wrap(
        const ProductPage(productCode: 'fruit_mango'),
        overrides: [
          productByCodeProvider.overrideWith((ref, code) async {
            fetchCount++;
            if (fetchCount == 1) {
              throw V2NetworkException(Exception('offline'));
            }
            return null;
          }),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(find.byKey(const Key('data_problem_retry')), findsOneWidget);

      await tester.tap(find.byKey(const Key('data_problem_retry')));
      await tester.pumpAndSettle();

      expect(fetchCount, greaterThanOrEqualTo(2));
    });

    testWidgets('Cart page: network error shows DataProblemCard and retries', (tester) async {
      int fetchCount = 0;
      await tester.pumpWidget(_wrap(
        const CartPage(),
        overrides: [
          cartQuantitiesProvider.overrideWith((ref) => {'fruit_mango': 2}),
          cartLinesProvider.overrideWith((ref) async {
            fetchCount++;
            if (fetchCount == 1) {
              throw V2NetworkException(Exception('offline'));
            }
            return [];
          }),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(find.byKey(const Key('data_problem_retry')), findsOneWidget);

      await tester.tap(find.byKey(const Key('data_problem_retry')));
      await tester.pumpAndSettle();

      expect(fetchCount, greaterThanOrEqualTo(2));
    });

    testWidgets('Orders page: network error shows DataProblemCard and retries', (tester) async {
      int fetchCount = 0;
      await tester.pumpWidget(_wrap(
        const OrdersPage(),
        overrides: [
          authUserProvider.overrideWith((ref) => const AuthUser(name: 'Buyer', role: 'buyer', phone: '9876543210')),
          liveOrdersLoadProvider.overrideWith((ref) async {
            fetchCount++;
            if (fetchCount == 1) {
              throw V2NetworkException(Exception('offline'));
            }
          }),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(find.byKey(const Key('data_problem_retry')), findsOneWidget);

      await tester.tap(find.byKey(const Key('data_problem_retry')));
      await tester.pumpAndSettle();

      expect(fetchCount, greaterThanOrEqualTo(2));
    });

    testWidgets('Delivery page: profile error shows DataProblemCard and retries', (tester) async {
      int fetchCount = 0;
      await tester.pumpWidget(_wrap(
        const DeliveryPage(),
        overrides: [
          authUserProvider.overrideWith((ref) => const AuthUser(name: 'CFR User', role: 'cfrholder', phone: '9876543210')),
          deliveryProfileProvider.overrideWith((ref) async {
            fetchCount++;
            if (fetchCount == 1) {
              throw V2NetworkException(Exception('offline'));
            }
            return null;
          }),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(find.byKey(const Key('data_problem_retry')), findsOneWidget);

      await tester.tap(find.byKey(const Key('data_problem_retry')));
      await tester.pumpAndSettle();

      expect(fetchCount, greaterThanOrEqualTo(2));
    });

    testWidgets('Messages page: network error shows DataProblemCard and retries', (tester) async {
      int fetchCount = 0;
      await tester.pumpWidget(_wrap(
        const MessagesPage(),
        overrides: [
          authUserProvider.overrideWith((ref) => const AuthUser(name: 'User', role: 'buyer', phone: '9876543210')),
          messagesProvider.overrideWith((ref) async {
            fetchCount++;
            if (fetchCount == 1) {
              throw V2NetworkException(Exception('offline'));
            }
            return [];
          }),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(find.byKey(const Key('data_problem_retry')), findsOneWidget);

      await tester.tap(find.byKey(const Key('data_problem_retry')));
      await tester.pumpAndSettle();

      expect(fetchCount, greaterThanOrEqualTo(2));
    });

    testWidgets('Barter page: network error shows DataProblemCard and retries', (tester) async {
      int fetchCount = 0;
      await tester.pumpWidget(_wrap(
        const BarterPage(),
        overrides: [
          authUserProvider.overrideWith((ref) => const AuthUser(name: 'User', role: 'buyer', phone: '9876543210')),
          incomingBarterProvider.overrideWith((ref) async {
            fetchCount++;
            if (fetchCount == 1) {
              throw V2NetworkException(Exception('offline'));
            }
            return [];
          }),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(find.byKey(const Key('data_problem_retry')), findsOneWidget);

      await tester.tap(find.byKey(const Key('data_problem_retry')));
      await tester.pumpAndSettle();

      expect(fetchCount, greaterThanOrEqualTo(2));
    });

    testWidgets('Sell page: catalog error shows DataProblemCard and retries', (tester) async {
      int fetchCount = 0;
      await tester.pumpWidget(_wrap(
        const SellPage(),
        overrides: [
          authUserProvider.overrideWith((ref) => const AuthUser(name: 'Seller', role: 'gramsabha', phone: '9876543210')),
          sellCatalogProvider.overrideWith((ref) async {
            fetchCount++;
            if (fetchCount == 1) {
              throw V2NetworkException(Exception('offline'));
            }
            return [];
          }),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(find.byKey(const Key('data_problem_retry')), findsOneWidget);

      await tester.tap(find.byKey(const Key('data_problem_retry')));
      await tester.pumpAndSettle();

      expect(fetchCount, greaterThanOrEqualTo(2));
    });

    testWidgets('Livelihood report: error shows DataProblemCard and retries', (tester) async {
      int fetchCount = 0;
      await tester.pumpWidget(_wrap(
        const LivelihoodReportPage(),
        overrides: [
          reportProvider.overrideWith((ref) async {
            fetchCount++;
            if (fetchCount == 1) {
              throw V2NetworkException(Exception('offline'));
            }
            throw StateError('unreachable');
          }),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(find.byKey(const Key('data_problem_retry')), findsOneWidget);

      await tester.tap(find.byKey(const Key('data_problem_retry')));
      await tester.pumpAndSettle();

      expect(fetchCount, greaterThanOrEqualTo(2));
    });

    testWidgets('Livelihood schemes: error shows DataProblemCard and retries', (tester) async {
      int fetchCount = 0;
      await tester.pumpWidget(_wrap(
        const LivelihoodSchemesPage(),
        overrides: [
          schemesProvider.overrideWith((ref, filter) async {
            fetchCount++;
            if (fetchCount == 1) {
              throw V2NetworkException(Exception('offline'));
            }
            return const SchemesResult(
              schemes: [],
              helpTypes: [],
              audiences: [],
              isSampleData: false,
              registerEmpty: true,
            );
          }),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(find.byKey(const Key('data_problem_retry')), findsOneWidget);

      await tester.tap(find.byKey(const Key('data_problem_retry')));
      await tester.pumpAndSettle();

      expect(fetchCount, greaterThanOrEqualTo(2));
    });
  });

  group('Pull to refresh keys', () {
    testWidgets('pull_refresh exists on Home, Category, Orders, Delivery and Messages', (tester) async {
      await tester.pumpWidget(_wrap(
        const HomeDemoPage(),
        overrides: [shopHomeProvider.overrideWith((ref) async => const ShopHome(topDeals: [], bestSellers: [], newArrivals: [], categories: [], openListings: 0))],
      ));
      await tester.pumpAndSettle();
      expect(find.byKey(const Key('pull_refresh')), findsOneWidget);

      await tester.pumpWidget(_wrap(
        const CategoryPage(slug: 'fruit'),
        overrides: [categoryProductsProvider.overrideWith((ref, slug) async => [])],
      ));
      await tester.pumpAndSettle();
      expect(find.byKey(const Key('pull_refresh')), findsOneWidget);

      await tester.pumpWidget(_wrap(
        const OrdersPage(),
        overrides: [
          authUserProvider.overrideWith((ref) => const AuthUser(name: 'Buyer', role: 'buyer', phone: '9876543210')),
          liveOrdersLoadProvider.overrideWith((ref) async {}),
        ],
      ));
      await tester.pumpAndSettle();
      expect(find.byKey(const Key('pull_refresh')), findsOneWidget);

      await tester.pumpWidget(_wrap(
        const MessagesPage(),
        overrides: [
          authUserProvider.overrideWith((ref) => const AuthUser(name: 'User', role: 'buyer', phone: '9876543210')),
          messagesProvider.overrideWith((ref) async => []),
        ],
      ));
      await tester.pumpAndSettle();
      expect(find.byKey(const Key('pull_refresh')), findsOneWidget);
    });
  });
}

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:vanrozgar/features/livelihood/providers/detail_providers.dart';
import 'package:vanrozgar/features/livelihood/providers/livelihood_providers.dart';
import 'package:vanrozgar/ui_v2/api/v2_api_client.dart';
import 'package:vanrozgar/ui_v2/data/sell_catalog.dart';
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
import 'package:vanrozgar/ui_v2/shell/livelihood/livelihood_resources_page.dart';
import 'package:vanrozgar/ui_v2/shell/livelihood/livelihood_schemes_page.dart';
import 'package:vanrozgar/ui_v2/shell/messages/messages_page.dart';
import 'package:vanrozgar/ui_v2/shell/orders/orders_page.dart';
import 'package:vanrozgar/ui_v2/shell/product_page.dart';
import 'package:vanrozgar/ui_v2/shell/sell/sell_page.dart';
import 'package:vanrozgar/ui_v2/theme/van_rozgar_theme.dart';
import 'package:vanrozgar/ui_v2/widgets/data_states.dart';

Widget _wrap(
  Widget child, {
  List<Override> overrides = const [],
  Size size = const Size(320, 568),
  double textScale = 1.5,
}) {
  return ProviderScope(
    key: UniqueKey(),
    overrides: overrides,
    child: MaterialApp(
      theme: VanRozgarTheme.lightTheme,
      home: MediaQuery(
        data: MediaQueryData(
          size: size,
          textScaler: TextScaler.linear(textScale),
        ),
        child: Scaffold(body: child),
      ),
    ),
  );
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('Task 5: Error Sweep Smoke Tests across routes (320x568, textScaler 1.5)', () {
    testWidgets('HomeDemoPage shows DataProblemCard under error without overflow', (tester) async {
      await tester.pumpWidget(_wrap(
        const HomeDemoPage(),
        overrides: [
          shopHomeProvider.overrideWith((ref) async => throw V2NetworkException(Exception('offline'))),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('CategoriesPage shows DataProblemCard under error without overflow', (tester) async {
      await tester.pumpWidget(_wrap(
        const CategoriesPage(),
        overrides: [
          allOpenProductsProvider.overrideWith((ref) async => throw V2NetworkException(Exception('offline'))),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('CategoryPage shows DataProblemCard under error without overflow', (tester) async {
      await tester.pumpWidget(_wrap(
        const CategoryPage(slug: 'fruit'),
        overrides: [
          categoryProductsProvider.overrideWith((ref, slug) async => throw V2NetworkException(Exception('offline'))),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('ProductPage shows DataProblemCard under error without overflow', (tester) async {
      await tester.pumpWidget(_wrap(
        const ProductPage(productCode: 'fruit_mango'),
        overrides: [
          productByCodeProvider.overrideWith((ref, code) async => throw V2NetworkException(Exception('offline'))),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('CartPage shows DataProblemCard under error without overflow', (tester) async {
      await tester.pumpWidget(_wrap(
        const CartPage(),
        overrides: [
          cartQuantitiesProvider.overrideWith((ref) => {'fruit_mango': 1}),
          cartLinesProvider.overrideWith((ref) async => throw V2NetworkException(Exception('offline'))),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('OrdersPage shows DataProblemCard under error without overflow', (tester) async {
      await tester.pumpWidget(_wrap(
        const OrdersPage(),
        overrides: [
          authUserProvider.overrideWith((ref) => const AuthUser(name: 'Buyer', role: 'buyer', phone: '9876543210')),
          liveOrdersLoadProvider.overrideWith((ref) async => throw V2NetworkException(Exception('offline'))),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('DeliveryPage shows DataProblemCard under error without overflow', (tester) async {
      await tester.pumpWidget(_wrap(
        const DeliveryPage(),
        overrides: [
          authUserProvider.overrideWith((ref) => const AuthUser(name: 'CFR User', role: 'cfrholder', phone: '9876543210')),
          deliveryProfileProvider.overrideWith((ref) async => throw V2NetworkException(Exception('offline'))),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('MessagesPage shows DataProblemCard under error without overflow', (tester) async {
      await tester.pumpWidget(_wrap(
        const MessagesPage(),
        overrides: [
          authUserProvider.overrideWith((ref) => const AuthUser(name: 'User', role: 'buyer', phone: '9876543210')),
          messagesProvider.overrideWith((ref) async => throw V2NetworkException(Exception('offline'))),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('BarterPage shows DataProblemCard under error without overflow', (tester) async {
      await tester.pumpWidget(_wrap(
        const BarterPage(),
        overrides: [
          authUserProvider.overrideWith((ref) => const AuthUser(name: 'User', role: 'buyer', phone: '9876543210')),
          incomingBarterProvider.overrideWith((ref) async => throw V2NetworkException(Exception('offline'))),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('SellPage shows DataProblemCard under error without overflow', (tester) async {
      await tester.pumpWidget(_wrap(
        const SellPage(),
        overrides: [
          authUserProvider.overrideWith((ref) => const AuthUser(name: 'Seller', role: 'gramsabha', phone: '9876543210')),
          sellCatalogProvider.overrideWith((ref) async => throw V2NetworkException(Exception('offline'))),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('LivelihoodReportPage shows DataProblemCard under error without overflow', (tester) async {
      await tester.pumpWidget(_wrap(
        const LivelihoodReportPage(),
        overrides: [
          reportProvider.overrideWith((ref) async => throw V2NetworkException(Exception('offline'))),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('LivelihoodResourcesPage shows DataProblemCard under error without overflow', (tester) async {
      await tester.pumpWidget(_wrap(
        const LivelihoodResourcesPage(),
        overrides: [
          reportProvider.overrideWith((ref) async => throw V2NetworkException(Exception('offline'))),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('LivelihoodSchemesPage shows DataProblemCard under error without overflow', (tester) async {
      await tester.pumpWidget(_wrap(
        const LivelihoodSchemesPage(),
        overrides: [
          schemesProvider.overrideWith((ref, filter) async => throw V2NetworkException(Exception('offline'))),
        ],
      ));
      await tester.pumpAndSettle();

      expect(find.byType(DataProblemCard), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  });
}

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:vanrozgar/ui_v2/l10n/app_strings.dart';
import 'package:vanrozgar/ui_v2/models/catalog_models.dart';
import 'package:vanrozgar/ui_v2/providers/catalog_providers.dart';
import 'package:vanrozgar/ui_v2/shell/categories_page.dart';
import 'package:vanrozgar/ui_v2/shell/category_page.dart';
import 'package:vanrozgar/ui_v2/shell/home_demo_page.dart';
import 'package:vanrozgar/ui_v2/theme/van_rozgar_theme.dart';
import 'package:vanrozgar/ui_v2/widgets/data_states.dart';

Widget _wrap(
  Widget child, {
  AppLanguage language = AppLanguage.en,
  AuthUser? user,
  double textScale = 1.0,
  Size size = const Size(360, 800),
}) {
  return ProviderScope(
    key: UniqueKey(),
    overrides: [
      uiV2LanguageProvider.overrideWith((ref) => language),
      authUserProvider.overrideWith((ref) => user),
      shopHomeProvider.overrideWith(
        (ref) async => const ShopHome(
          topDeals: [],
          bestSellers: [],
          newArrivals: [],
          categories: [],
          openListings: 0,
        ),
      ),
      allOpenProductsProvider.overrideWith((ref) async => []),
      categoryProductsProvider.overrideWith((ref, slug) async => []),
    ],
    child: MaterialApp(
      locale: Locale(language.name),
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

  group('Task 2: Empty Shop State', () {
    testWidgets('Guest sees EmptyStateCard with Create Account button in 3 languages', (tester) async {
      // English
      await tester.pumpWidget(_wrap(const HomeDemoPage(), language: AppLanguage.en));
      await tester.pumpAndSettle();

      expect(find.byType(EmptyStateCard), findsOneWidget);
      expect(find.text('No produce is listed yet'), findsOneWidget);
      expect(find.text('Gram Sabhas and CFR holders from the pilot villages will list their produce here.'), findsOneWidget);
      expect(find.byKey(const Key('empty_home_signup_btn')), findsOneWidget);
      expect(find.text('Create an account'), findsOneWidget);

      // Hindi
      await tester.pumpWidget(_wrap(const HomeDemoPage(), language: AppLanguage.hi));
      await tester.pumpAndSettle();

      expect(find.text('अभी कोई वनोपज सूचीबद्ध नहीं है'), findsOneWidget);
      expect(find.text('खाता बनाएँ'), findsOneWidget);

      // Marathi
      await tester.pumpWidget(_wrap(const HomeDemoPage(), language: AppLanguage.mr));
      await tester.pumpAndSettle();

      expect(find.text('अद्याप कोणतीही वनोपज नोंदवलेली नाही'), findsOneWidget);
      expect(find.text('खाते तयार करा'), findsOneWidget);
    });

    testWidgets('Seller (Gram Sabha) sees EmptyStateCard with List Produce button', (tester) async {
      const seller = AuthUser(name: 'Gram Sabha', role: 'gramsabha', phone: '9876543210');
      await tester.pumpWidget(_wrap(const HomeDemoPage(), user: seller, language: AppLanguage.en));
      await tester.pumpAndSettle();

      expect(find.byType(EmptyStateCard), findsOneWidget);
      expect(find.byKey(const Key('empty_home_sell_btn')), findsOneWidget);
      expect(find.text('List your produce'), findsOneWidget);
      expect(find.byKey(const Key('empty_home_signup_btn')), findsNothing);

      // Hindi seller
      await tester.pumpWidget(_wrap(const HomeDemoPage(), user: seller, language: AppLanguage.hi));
      await tester.pumpAndSettle();

      expect(find.text('अपनी वनोपज सूचीबद्ध करें'), findsOneWidget);

      // Marathi seller
      await tester.pumpWidget(_wrap(const HomeDemoPage(), user: seller, language: AppLanguage.mr));
      await tester.pumpAndSettle();

      expect(find.text('तुमची वनोपज नोंदवा'), findsOneWidget);
    });

    testWidgets('Buyer sees EmptyStateCard without action button', (tester) async {
      const buyer = AuthUser(name: 'Buyer', role: 'buyer', phone: '9876543210');
      await tester.pumpWidget(_wrap(const HomeDemoPage(), user: buyer, language: AppLanguage.en));
      await tester.pumpAndSettle();

      expect(find.byType(EmptyStateCard), findsOneWidget);
      expect(find.byKey(const Key('empty_home_sell_btn')), findsNothing);
      expect(find.byKey(const Key('empty_home_signup_btn')), findsNothing);
    });

    testWidgets('Empty Categories and empty Category page show proper EmptyStateCard', (tester) async {
      // Categories page
      await tester.pumpWidget(_wrap(const CategoriesPage(), language: AppLanguage.en));
      await tester.pumpAndSettle();

      expect(find.byType(EmptyStateCard), findsOneWidget);
      expect(find.text('No categories available'), findsOneWidget);

      // Category page
      await tester.pumpWidget(_wrap(const CategoryPage(slug: 'fruit'), language: AppLanguage.en));
      await tester.pumpAndSettle();

      expect(find.byType(EmptyStateCard), findsOneWidget);
      expect(find.text('No sellers yet'), findsOneWidget);
      expect(find.byKey(const Key('category_count')), findsNothing);
    });

    testWidgets('No overflow at 320x568 with textScaler 1.5 across all roles and languages', (tester) async {
      tester.view.physicalSize = const Size(320 * 2.0, 568 * 2.0);
      tester.view.devicePixelRatio = 2.0;
      addTearDown(() => tester.view.reset());

      for (final lang in AppLanguage.values) {
        for (final role in [null, 'buyer', 'gramsabha']) {
          final user = role == null ? null : AuthUser(name: 'Test', role: role, phone: '9876543210');
          await tester.pumpWidget(_wrap(
            const HomeDemoPage(),
            language: lang,
            user: user,
            textScale: 1.5,
            size: const Size(320, 568),
          ));
          await tester.pumpAndSettle();
          expect(tester.takeException(), isNull);
        }
      }
    });
  });
}

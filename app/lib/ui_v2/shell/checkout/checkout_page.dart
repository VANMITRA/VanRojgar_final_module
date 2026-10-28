import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../l10n/app_strings.dart';
import '../../l10n/shop_extra_strings.dart';
import '../../models/catalog_models.dart';
import '../../providers/catalog_providers.dart';
import '../../theme/van_rozgar_tokens.dart';
import '../../widgets/app_background.dart';

export 'checkout_done_page.dart';

/// Initial minimal `/checkout` page rendering the cart summary and a back arrow.
class CheckoutPage extends ConsumerWidget {
  const CheckoutPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final tokens = theme.extension<VanRozgarColorTokens>() ??
        (isDark ? VanRozgarColorTokens.dark : VanRozgarColorTokens.light);
    final language = ref.watch(uiV2LanguageProvider);
    final strings = AppStrings.of(language);
    final cart = ref.watch(cartQuantitiesProvider);
    final lines = ref.watch(cartLinesProvider).valueOrNull ?? const <CartLine>[];
    final s = (MediaQuery.sizeOf(context).width / 360.0).clamp(0.85, 1.25);

    if (cart.isEmpty) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (context.mounted) {
          context.go('/cart');
        }
      });
      return Scaffold(
        body: AppBackground(
          categorySlug: 'forest-produce',
          useSafeArea: true,
          child: const SizedBox.shrink(),
        ),
      );
    }

    void goBack() {
      if (context.canPop()) {
        context.pop();
      } else {
        context.go('/cart');
      }
    }

    return Scaffold(
      body: AppBackground(
        categorySlug: 'forest-produce',
        useSafeArea: true,
        child: Column(
          children: [
            Padding(
              padding: EdgeInsets.fromLTRB(4.0 * s, 4.0 * s, 16.0 * s, 4.0 * s),
              child: Row(
                children: [
                  IconButton(
                    tooltip: strings.backLabel,
                    onPressed: goBack,
                    icon: Icon(Icons.arrow_back, color: tokens.heading),
                  ),
                  Expanded(
                    child: Text(
                      strings.navCart,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 20.0 * s,
                        fontWeight: FontWeight.w800,
                        color: tokens.heading,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            Expanded(
              child: ListView.separated(
                padding: EdgeInsets.fromLTRB(16.0 * s, 8.0 * s, 16.0 * s, 24.0 * s),
                itemCount: lines.length,
                separatorBuilder: (context, index) => SizedBox(height: 12.0 * s),
                itemBuilder: (context, index) {
                  final line = lines[index];
                  final unit = line.product.localizedUnit(language);
                  return Container(
                    padding: EdgeInsets.all(12.0 * s),
                    decoration: BoxDecoration(
                      color: tokens.card,
                      borderRadius: BorderRadius.circular(16.0 * s),
                      border: Border.all(color: tokens.borders),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: Text(
                            '${line.product.localizedTitle(language)} × ${line.quantity} $unit',
                            style: TextStyle(
                              fontSize: 14.0 * s,
                              fontWeight: FontWeight.w600,
                              color: tokens.heading,
                            ),
                          ),
                        ),
                        SizedBox(width: 8.0 * s),
                        Text(
                          formatRupees(line.lineTotalPaise),
                          style: TextStyle(
                            fontSize: 14.0 * s,
                            fontWeight: FontWeight.w800,
                            color: tokens.orange,
                          ),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}

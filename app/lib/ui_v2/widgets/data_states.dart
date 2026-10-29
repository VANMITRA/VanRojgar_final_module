import 'package:flutter/material.dart';
import '../l10n/app_strings.dart';
import '../l10n/live_strings.dart';
import '../l10n/round3_strings.dart';
import '../theme/van_rozgar_tokens.dart';

/// Standard problem card shown when loading data fails.
/// Uses [LiveStrings.lvErrorText] to show honest, friendly messages without raw traces.
class DataProblemCard extends StatelessWidget {
  final Object error;
  final VoidCallback onRetry;
  final IconData icon;

  const DataProblemCard({
    super.key,
    required this.error,
    required this.onRetry,
    this.icon = Icons.cloud_off_outlined,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final tokens = theme.extension<VanRozgarColorTokens>() ??
        (isDark ? VanRozgarColorTokens.dark : VanRozgarColorTokens.light);
    final s = (MediaQuery.sizeOf(context).width / 360.0).clamp(0.85, 1.25);
    final strings = AppStrings.of(Localizations.localeOf(context).languageCode == 'hi'
        ? AppLanguage.hi
        : Localizations.localeOf(context).languageCode == 'mr'
            ? AppLanguage.mr
            : AppLanguage.en);

    final message = strings.lvErrorText(error);

    return Center(
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: 16.0 * s, vertical: 12.0 * s),
        child: Material(
          color: tokens.card,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16.0 * s),
            side: BorderSide(color: tokens.borders),
          ),
          clipBehavior: Clip.antiAlias,
          child: Padding(
            padding: EdgeInsets.all(20.0 * s),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Center(
                  child: Container(
                    width: 52.0 * s,
                    height: 52.0 * s,
                    decoration: BoxDecoration(
                      color: tokens.chipBg,
                      shape: BoxShape.circle,
                    ),
                    child: Icon(icon, size: 28.0 * s, color: tokens.mutedText),
                  ),
                ),
                SizedBox(height: 14.0 * s),
                Text(
                  message,
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 14.5 * s,
                    fontWeight: FontWeight.w600,
                    color: tokens.heading,
                    height: 1.35,
                  ),
                ),
                SizedBox(height: 18.0 * s),
                Center(
                  child: FilledButton(
                    key: const Key('data_problem_retry'),
                    onPressed: onRetry,
                    style: FilledButton.styleFrom(
                      backgroundColor: tokens.primaryGreen,
                      foregroundColor: tokens.onPrimaryGreen,
                      minimumSize: Size(130.0 * s, 48.0 * s),
                      padding: EdgeInsets.symmetric(horizontal: 24.0 * s, vertical: 12.0 * s),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12.0 * s)),
                    ),
                    child: Text(
                      strings.rtRetry,
                      style: TextStyle(fontSize: 14.5 * s, fontWeight: FontWeight.w700),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Standard empty card shown when a list or section has no items.
class EmptyStateCard extends StatelessWidget {
  final IconData icon;
  final String title;
  final String body;
  final String? buttonLabel;
  final VoidCallback? onButtonPressed;
  final Key? buttonKey;

  const EmptyStateCard({
    super.key,
    required this.icon,
    required this.title,
    required this.body,
    this.buttonLabel,
    this.onButtonPressed,
    this.buttonKey,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final tokens = theme.extension<VanRozgarColorTokens>() ??
        (isDark ? VanRozgarColorTokens.dark : VanRozgarColorTokens.light);
    final s = (MediaQuery.sizeOf(context).width / 360.0).clamp(0.85, 1.25);

    return Center(
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: 16.0 * s, vertical: 16.0 * s),
        child: Material(
          color: tokens.card,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16.0 * s),
            side: BorderSide(color: tokens.borders),
          ),
          clipBehavior: Clip.antiAlias,
          child: Padding(
            padding: EdgeInsets.all(22.0 * s),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Center(
                  child: Container(
                    width: 56.0 * s,
                    height: 56.0 * s,
                    decoration: BoxDecoration(
                      color: tokens.chipBg,
                      shape: BoxShape.circle,
                    ),
                    child: Icon(icon, size: 30.0 * s, color: tokens.primaryGreen),
                  ),
                ),
                SizedBox(height: 14.0 * s),
                Text(
                  title,
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 16.0 * s,
                    fontWeight: FontWeight.w800,
                    color: tokens.heading,
                    height: 1.3,
                  ),
                ),
                SizedBox(height: 8.0 * s),
                Text(
                  body,
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 13.5 * s,
                    fontWeight: FontWeight.w500,
                    color: tokens.mutedText,
                    height: 1.4,
                  ),
                ),
                if (buttonLabel != null && onButtonPressed != null) ...[
                  SizedBox(height: 18.0 * s),
                  Center(
                    child: FilledButton(
                      key: buttonKey ?? const Key('empty_state_action'),
                      onPressed: onButtonPressed,
                      style: FilledButton.styleFrom(
                        backgroundColor: tokens.primaryGreen,
                        foregroundColor: tokens.onPrimaryGreen,
                        minimumSize: Size(140.0 * s, 48.0 * s),
                        padding: EdgeInsets.symmetric(horizontal: 24.0 * s, vertical: 12.0 * s),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12.0 * s)),
                      ),
                      child: Text(
                        buttonLabel!,
                        textAlign: TextAlign.center,
                        style: TextStyle(fontSize: 14.5 * s, fontWeight: FontWeight.w700),
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

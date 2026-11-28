# Rules for Gemini in this folder

This is a separate copy of the VanRozgar project on the `redesign` branch. You are building only the new UI, in a new folder.

- Create and edit files ONLY inside `app/lib/ui_v2/`. Do not edit any other file, including `app/pubspec.yaml` (the header
  assets are already declared there).
- Do not touch `server/`, `livelihood_server/`, `website/`, `app/lib/core`, `app/lib/features`, `app/lib/l10n`.
- Do not run `git commit`, `git push`, `git checkout`, `git reset` or any other git command that changes anything.
- Do not run anything that contacts a server or a database. No network calls in the app code.
- Allowed commands: `flutter pub get` and `flutter analyze` inside `app/`, and reading files.
- `ui_reference/` holds look-and-feel pictures to read. Do not copy them into the app and do not edit them.
- The two header pictures are already at `app/assets/backgrounds/header_light.png` and `header_dark.png`.
- Nothing invented is shown as real: anything made up is labelled "Sample". No ratings, reviews, phone numbers,
  helplines or delivery-time claims.

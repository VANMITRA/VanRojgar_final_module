# Change Requests (Files Outside Phase 6 Ownership)

## 1. Brand Rename Double-Check (Section 1b)

- **File:** `app/lib/features/auth/register_portal_screen.dart` (line 101)
  - **What:** Replace `'वनरोज़गार सीएफआर बाज़ार में अपनी भूमिका चुनें।'` with `'वनमित्र सीएफआर बाज़ार में अपनी भूमिका चुनें।'`
  - **Why:** Visible Hindi string still uses the old name `वनरोज़गार` spelled with a nukta (`ज़`), which the automated rename script missed. Left untouched per Phase 6 file ownership rules.

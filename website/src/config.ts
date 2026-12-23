/**
 * Build-time settings. Nothing secret belongs here: everything in `import.meta.env` ends up in the public bundle.
 *   VITE_API_URL  the marketplace server, e.g. https://vanrozgar-api.onrender.com (empty = show sample listings)
 *   VITE_APK_URL  where the Android app can be downloaded
 *   DEMO_MODE     true shows the demo buyer's number and code on the login page (local only).
 *                 The server decides whether that login works; this only changes what is shown.
 */
declare const __DEMO_MODE__: boolean;
const DEFAULT_APK_URL = 'https://github.com/VANMITRA/VanRojgar_final_module/releases/latest';

const clean = (value: unknown): string => String(value ?? '').trim().replace(/\/+$/, '');

export const API_URL: string = clean(import.meta.env.VITE_API_URL);
export const APK_URL: string = clean(import.meta.env.VITE_APK_URL) || DEFAULT_APK_URL;
/* Set in vite.config.ts from website/.env. Never true in a production build of the real site,
   because DEMO_MODE is not set there. */
export const DEMO_MODE: boolean = typeof __DEMO_MODE__ === 'boolean' ? __DEMO_MODE__ : false;

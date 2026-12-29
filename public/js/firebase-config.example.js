/**
 * Firebase Configuration Template (SAFE TO COMMIT)
 * ------------------------------------------------
 * SETUP INSTRUCTIONS:
 * 1. Make a copy of this file in the same folder (`public/js/`).
 * 2. Rename the copy to `firebase-config.js`.
 * 3. Replace the placeholder strings below with the config values
 *    from your Firebase Console:
 *    Project Settings -> General -> Your apps -> Web app (</>)
 *
 * SECURITY NOTE:
 * - Never put passwords, admin keys, or service-account JSON files here.
 * - `firebase-config.js` is listed in `.gitignore` so it stays local.
 * - Real data protection comes from `firestore.rules` (each student can
 *   only read and write their own `users/{uid}` documents).
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

/**
 * Checks whether the placeholder values have been replaced with real
 * Firebase project settings. Used to show a friendly setup banner
 * instead of cryptic runtime errors.
 */
export const isFirebaseConfigured = !Object.values(firebaseConfig).some(
  (value) => !value || String(value).trim().startsWith("YOUR_")
);

// Initialize the Firebase app and services when configured
export const app = isFirebaseConfigured ? initializeApp(firebaseConfig) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;

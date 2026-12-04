# AURUM frontend

React and Vite frontend for the AURUM simulated banking workspace. Signed-in users see empty personal financial pages; sample INR balances appear only in the demo.

## Local setup

Run `npm ci`. Create `.env.local` from `.env.example` with the Firebase web app configuration. Enable Email/Password and Google providers in Firebase Authentication, and authorize `localhost` for local sign-in. The Vite `VITE_` values are public browser configuration; never put service account keys in this repository. Start the API on port 18081, then run `npm run dev` and open `http://localhost:5173`.

## Checks

Run `npm run typecheck`, `npm test`, `npm run build`, and `npm audit --omit=dev`. CI runs the first three. The browser test covers the guest entry and demo; real Firebase registration, Google popup, verification email, password recovery and MFA still require end-to-end acceptance checks. Keep Phase 2 uncommitted and unpushed until review.

## Current limitations

The authenticated workspace has no bank connections, cards, payments or balances. Firebase handles login, email verification and password reset. Authenticator MFA requires the Firebase Identity Platform upgrade and is currently unavailable. AURUM uses a browser Firebase session; production deployment needs a reviewed session and revocation design.

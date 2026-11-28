# AURUM frontend — Phase 1

Run `npm ci` and `npm run dev -- --host localhost`. The Java API and Keycloak are configured in the backend repository. Use `http://localhost:5173` so the OIDC redirect matches the local Keycloak client.

**Sign in or create account** redirects to Keycloak using authorization code with PKCE. After authentication, the app calls `/api/v1/system` and only the signed-in user's `/api/v1/me` workspace. The workspace starts empty.

**Explore demo** is a separate in-memory preview with simulated INR balances. It never sends a demo identity to the API. No real financial data or payment actions are available.

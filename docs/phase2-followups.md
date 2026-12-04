# Phase 2 acceptance follow-ups

- [ ] Enable Firebase Identity Platform and implement a verified MFA enrollment and challenge flow. The current Spark project does not expose the required MFA capability; the UI accurately labels it unavailable.
- [ ] Run the full registration, Google sign-in, verification email, password reset, refresh, logout and sign-in-again journey with a real Firebase account.
- [ ] Verify all six signed-in pages on desktop and mobile, including API errors and session expiry.
- [ ] Run both hosted CI workflows after approved commit and push; local runs do not establish hosted CI status.
- [ ] Review Firebase browser session persistence and refresh-token revocation policy before any production deployment.

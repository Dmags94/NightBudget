NightBudget v1.5.3 - Authentication & onboarding polish (TEST BUILD)

Deploy together: index.html, style.css, script.js, payroll-engine.js, account.js.
Do not upload the SQL file to GitHub Pages as an application file.

Changes:
- Explicit email confirmation and password-reset redirect to NightBudget.
- Auth feedback cards: success in teal, errors in amber, no alarming red for routine messages.
- Better mobile registration controls, show/hide password, busy button feedback.
- More opaque guided setup with step progress bar and clearer contrast.
- Signed-in change password action.
- Offline/save retry status and clearer network errors.
- Secure account deletion button calls an opt-in server-side RPC (see SQL file).

IMPORTANT: To enable Delete my account, review and execute the included
SUPABASE-account-deletion.sql in your project's Supabase SQL Editor.
Until installed, deletion fails safely and leaves the account untouched.
This is not a client-side account deletion; never expose service-role keys.

Before public release:
- Verify database RLS with direct cross-user API tests.
- Test password reset and confirmation emails on the live URL.
- Configure custom SMTP for external testers.
- Test offline saving and simultaneous-device editing; last-write-wins remains.
- Back up user budgets before deploying.
- Browser sessions are still held in localStorage; avoid shared devices.
- Test the account deletion RPC using disposable test accounts only.

Existing budget and payroll calculations are unchanged.

Authentication rebuild: one async submit handler with try/catch/finally; resets busy state on success/error, sign-out and view change. Stale responses ignored.

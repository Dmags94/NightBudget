NightBudget v1.5.0 - Accounts & Guest Mode (TEST BUILD)

FILES TO DEPLOY TOGETHER:
index.html
style.css
script.js
payroll-engine.js
account.js

WHAT CHANGED
- Supabase email/password sign-up, sign-in, verification return and password recovery
- Guest mode keeps budget data only in memory (refresh clears it)
- Signed-in budgets use public.user_budgets with user_id and budget_data
- Existing local budget is offered for explicit import when the cloud account has no budget
- Sign out clears the displayed budget
- Save status displays cloud success or failure
- Signed-in reset deletes the saved cloud budget, not the login identity

IMPORTANT BEFORE PUBLIC RELEASE
1. Keep a backup of v1.4.2 and any important financial information.
2. Do NOT add your database password or Supabase secret/service-role key to any file.
3. Verify user_budgets RLS and grants in Supabase, including cross-account tests.
4. Configure production SMTP. Supabase default email service restricts recipients.
5. Test email confirmation and password recovery using the live HTTPS site.
6. Test real cloud saves and reloads with two separate test accounts.
7. Guest work is not guaranteed to survive email confirmation if it opens in a new tab.
8. This is a prototype. No live Supabase authentication or database requests were executed during local tests.
9. Users must avoid using shared browsers: auth session tokens are held in browser localStorage.
10. Multiple tabs/devices editing simultaneously may overwrite each other's budget; no conflict-resolution UI yet.

DEPLOYMENT
Upload all five files to the root of the GitHub Pages NightBudget repository.
Ensure the configured Supabase Site URL and allowed redirect URL match your live HTTPS address.
This build uses the publishable key only and does not contain a Supabase secret key.

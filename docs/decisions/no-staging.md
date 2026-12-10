# No staging database

**Chosen:** two databases, the local stack (`supabase start`, made-up demo data) and the live
project. The app knows `APP_ENV` local and production; the EAS profiles `preview` and `production`
both read the EAS environment `production`.

**Why:** the free Supabase plan allows two active projects per person. The account has two (the live
project and one other, checked with `supabase projects list` on 2026-12-10), so a staging project
means pausing the other one or paying: Pro costs about 35 USD a month. What staging would prove is mostly covered for free: every PR applies all
migrations to a fresh database and runs the pgTAP tests in `check`.

**What would change it:** outside testers who should not use live data, or a migration that works
locally and fails on Supabase's servers.

# The account screens on the web are the app itself, on app.eparadar.se

**Chosen:** the app's own screens run on the web through Expo web, on their own Vercel project at
app.eparadar.se. Only the account screens are open there (Profil, Inställningar, the cars, delete
account, the legal texts, sign-in and sign-up), in one column up to 600 px with a slim top bar; any other route
says "Finns i appen". The allowlist is `apps/mobile/src/lib/web-routes.ts`. The site at eparadar.se
stays Astro, and its "Skapa konto" buttons lead to sign-up here. Sign-up replaced the waitlist:
an account made before the app is out gets one mail when it is.

**Why:** the big apps put account settings on the web so people can export or delete their data
without the phone, and both stores want account deletion reachable from the web. Expo web reuses the
screens, the data calls and the tests the phone already has, so a change lands in both at once; new
Astro pages would copy every form. A subdomain, not eparadar.se/konto, keeps the session in local
storage apart from the site's own scripts, and fits a fuller web app later, as the big apps do.

The Playwright smoke test (`mise run e2e:web`) builds the web app and needs Supabase's auth and
Storage, so it runs in the nightly e2e workflow with the Maestro flows, not in `check`, which starts
only the database.

**What would change it:** the map on the web (it needs location, which the web can't share in the
background), or a screen that needs a native module.

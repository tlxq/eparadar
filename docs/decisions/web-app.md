# The app's own screens run on the web at app.eparadar.se, minus everything that needs a place

**Chosen:** the app's own screens run on the web through Expo web, on their own Vercel project at
app.eparadar.se, in one column up to 600 px with a slim top bar and a row of links (Flöde, Träffar,
Profil). Open there:

- Flöde, with the posts and the reactions (the app has reactions, not comments).
- Träffar, a list of current meetups built from the same row as the app, and the meetup screen with
  "Jag vill med".
- The profiles of other people (the page and the sheet), and the cars.
- The account: Profil, Inställningar, export, delete account, the legal texts, sign-in and sign-up.

Every other route says "Finns i appen": the map, location sharing, check-ins, chat, polare, and
making a new post or träff. The allowlist is `apps/mobile/src/lib/web-routes.ts`. The screens are the
app's own, so the data calls, the row level security and block and report on every screen with
other people's content are the same as on the phone; nothing new is public.

Inside the open screens the web hides what would reveal where someone is: friend locations are not
fetched, "Här nu" and the live banner on a träff are not shown, a träff's check-in is never sent,
and "Visa på karta", the place button on a post, chat and share are left out. Location stays opt-in
and friends-only, and the web never asks for it.

The site at eparadar.se stays Astro, and its "Skapa konto" buttons lead to sign-up here. Sign-up
replaced the waitlist: an account made before the app is out gets one mail when it is.

**Why:** the big apps put account settings on the web so people can export or delete their data
without the phone, and both stores want account deletion reachable from the web. They also let you
read the feed and see events and profiles in a browser, but keep the map, live location and
check-ins in the phone app or behind a strong limit. We follow that split: reading and answering
needs no location, so it is safe on the web; anything that shows or sends a position stays on the
phone. Expo web reuses the screens, the data calls and the tests the phone already has, so a change
lands in both at once; new Astro pages would copy every list and form. A subdomain, not
eparadar.se/konto, keeps the session in local storage apart from the site's own scripts.

The Playwright smoke test (`mise run e2e:web`) builds the web app and needs Supabase's auth and
Storage, so it runs in the nightly e2e workflow with the Maestro flows, not in `check`, which starts
only the database.

**What would change it:** the map or chat on the web (location can't be shared in the background
from a browser, and chat needs push to be useful), or a screen that needs a native module.

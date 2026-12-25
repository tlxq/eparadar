# The app's own screens run on the web at app.eparadar.se, growing towards what the app does

**Chosen:** the app's own screens run on the web through Expo web, on their own Vercel project at
app.eparadar.se, in one column up to 600 px with a slim top bar and a row of links (Flöde, Karta,
Häng, Polare, Profil). The goal is that the web does what the app does, one screen at a time, as long as
each screen keeps the same privacy rules there. Open today:

- Flöde, with the posts and the reactions (the app has reactions, not comments), and a new post with a
  picture. The switch that puts a post on the map stays in the app.
- Häng, a list of current meetups built from the same row as the app, and the meetup screen with
  "Jag vill med". A häng is put out from Karta, and its maker can edit it and invite polare.
- Polare: the list, accepting friend requests and adding one by exact username or a shared link
  (`www.eparadar.se/u/<name>` points an iPhone user to `app.eparadar.se/u/<name>`, which opens the
  profile with "Lägg till"; signed out, the visitor logs in and comes back to it). Skanna kod needs
  the camera and stays in the app: the web hides the button and `friends/scan` sends you to adding by name
  (`add-polare-by-request.md`).
- The profiles of other people (the page and the sheet), and the cars, with adding and editing your own.
- The account: Profil, Inställningar, blocked people, change password and e-mail, export, delete
  account, the legal texts, sign-in and sign-up. Where the browser can't share, the invite link is
  copied instead.
- Admin: new members and reports, for admins only.
- Chatt: the chat list, 1:1 and group chats, new chats and adding members, with an unread count on
  Chatt in the top bar while the tab is open. There is no push on the web.
- Karta: the same map as the app, with friends who share their place, in a sandboxed frame
  (see below).
- Location sharing, from the same "Dela plats" switch in Inställningar, but only while the tab is
  open and showing (see below).

Every other route says "Finns i appen": check-ins. The
allowlist is `apps/mobile/src/lib/web-routes.ts`. The screens are the app's own, so the data calls,
the row level security and block and report on every screen with other people's content are the
same as on the phone; nothing new is public.

Outside Karta the web still hides what would show where someone else is: "Här nu" and the live banner on a häng are not shown, a häng's check-in
is never sent, and the place button on a post and share are left out.

**Sharing from the web is foreground only.** With "Dela plats" on, the browser watches the position
while the tab is open and visible and sends it at most every 30 seconds, the same as the app in the
foreground. When the tab is hidden or closed it stops; nothing runs in the background. Sharing stays
opt-in, off by default and friends-only. Closing the tab does not turn sharing off: friends see the last
spot with its age, as from a phone with the app closed, and a position not updated for 8 hours is deleted. Göm dig
hides it at once. The
browser asks for location only when the switch is turned on.

**Why:** the big apps put account settings, the feed, events, profiles and friends on the web, so
people can use them from a computer, and both stores want account deletion reachable from the web.
They keep live location mostly in the phone app; where a browser can share, it only does so while
the page is open. We follow that: browsers can't keep sending a position from a closed or hidden
tab, and a page that stops sharing when you leave it is the safer rule for an app where most users
are minors. Expo web reuses the screens, the data calls and the tests the phone already has, so a
change lands in both at once; new Astro pages would copy every list and form. A subdomain, not
eparadar.se/konto, keeps the session in local storage apart from the site's own scripts.

Every page of the web app is `noindex` (a meta tag in `+html.tsx` and an `X-Robots-Tag` header in
`vercel.json`) and the page is `lang="sv"`, so the app stays out of Google while the site is found.

The site at eparadar.se stays Astro, and its "Skapa konto" buttons lead to sign-up here. An account
made before the app is out gets one mail when it is.

The Playwright smoke test (`mise run e2e:web`) builds the web app and needs Supabase's auth and
Storage, so it runs in the e2e workflow with the Maestro flows, not in `check`, which starts
only the database.

**The map runs in a sandboxed frame.** On the web the map page the phone loads into its WebView
goes into an `<iframe sandbox="allow-scripts" srcdoc>` (`map-frame.web.tsx`), so the map's code
cannot reach the app, its session or its storage, and talks to it only through `postMessage`. A
srcdoc frame takes the app's CSP, so the map's inline scripts are allowed by their hash, and
`worker-src` allows `blob:` and `data:` (MapLibre makes its worker from a `data:` URL in a frame
with no origin). `map-frame-web.test.ts` fails when a map script changes and `vercel.json` lacks
its hash. The map seen on the web shows the same friends the app shows, under the same row level
security, the same expiry and the same ghost mode.

**What would change it:** push on the web, a browser that can share location in the background (we
would still keep it foreground only), or a screen that needs a native module.

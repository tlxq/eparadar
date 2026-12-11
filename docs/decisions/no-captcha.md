# No captcha

**Chosen:** sign-up, login, password reset, resend and account deletion carry no captcha. Cloudflare
Turnstile is removed from the app, the website, the edge function and the Supabase config.

**Why:** the live server never checked the token, so it protected nothing. It also popped up
unexplained in the alpha test, and the big apps show no captcha in sign-up or login. A captcha asks
more of a 15-year-old than it takes from a bot.

**What stops abuse instead:**

- Supabase auth rate limits (`email_sent`, and one mail per address every 60 seconds).
- Email confirmation by code, so an account without a real inbox never gets in.
- The per-IP limit in `check-sign-up-age`.

**Revisit:** only if the auth logs show bot sign-ups. Then turn on Supabase's captcha setting and add
the token back in the five auth calls.

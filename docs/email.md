# Email

## Addresses

- `contact@eparadar.se` is the only public address: store listings, the privacy policy, the Play
  developer email, and the sender of every mail epaRadar sends (sign-up codes, new passwords,
  the launch mail, reports). Replies reach a real inbox.
- No `no-reply@`: users reply to sign-up mails, and those replies must not get lost.
- Accounts with services (Google Play, Apple, Resend, Supabase, Vercel, the domain) each use their
  own private alias outside this domain. The aliases are not written in this repo.

## Sending

- All mail goes through Resend. The domain is verified with DKIM (`resend._domainkey`), SPF and
  bounces on `send.eparadar.se`, and DMARC. Incoming mail for `eparadar.se` goes to Proton.
- The live auth mails (sign-up code, new password) use Resend SMTP, set in `supabase/config.toml`
  under `[remotes.production]`. The SMTP password is a send-only Resend key, read from
  `SUPABASE_AUTH_SMTP_PASS` at push time and never stored in the repo.
- Sign-up with an email that already has a confirmed account: Supabase sends nothing and returns a user with no
  identities. The app then says the address already has an account, with a Logga in button that opens the login
  screen with the address filled in. `check-sign-up-age`
  mails the owner a "Du har redan ett konto" note with Logga in and Glömt lösenordet? links,
  at most once per address every 10 minutes (`claim_existing_account_mail`), sent after the reply. A failed send still uses up the 10 minutes; it needs `RESEND_API_KEY`, which the auth functions already share.
- Change a live auth setting: edit `[remotes.production]`, run
  `supabase config diff --project-ref irdwhxbruxdbjfsmwcnp` (read-only), get Tom's OK on the diff,
  then `SUPABASE_AUTH_SMTP_PASS="$(cat ~/.config/eparadar/resend-smtp-key)" supabase config push
--project-ref irdwhxbruxdbjfsmwcnp`. Without that variable the push sends an empty SMTP password
  and live mail stops. `config push` always writes; it is never a dry run.
- Phone sign-in is off on live. Twilio stays the chosen SMS provider there, which `config push`
  can't change, so `config diff` always shows `auth.sms.twilio.enabled`; nothing sends SMS.

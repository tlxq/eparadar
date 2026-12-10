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
- Change a live auth setting: edit `[remotes.production]`, run
  `supabase config diff --project-ref irdwhxbruxdbjfsmwcnp` (read-only), get Tom's OK on the diff,
  then `supabase config push --project-ref irdwhxbruxdbjfsmwcnp`. `config push` always writes;
  it is never a dry run.
- Twilio SMS is still on in the live project but unused (phone sign-in is off). `config push` can't
  turn it off; the dashboard can.

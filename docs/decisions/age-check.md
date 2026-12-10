# Age check

**Chosen:** the phone is asked first (`expo-age-range`: Apple Declared Age Range, Google Play Age
Signals) and can only refuse; without a refusal the app asks for the full birth date, neutrally.
The server checks the date (`check-sign-up-age`, `set_my_birth_date`). For a signed-in user, under
15 is final and the date can't be changed. The e-mail is kept as a sha256
hash in `age_refusals` only when a signed-in user with a confirmed e-mail is refused
(`set_my_birth_date`). The pre-sign-up check only compares the date and never reads or writes `age_refusals`, so
nobody can lock an e-mail out, or probe whether its owner was refused. The lock is read only by
`set_my_birth_date`, for a signed-in user with a confirmed e-mail, and the answer goes only to
that user. Only the birth year is kept (`user_ages`), the full date is dropped.

**Order, like the big social apps:** the app opens on a start page (Skapa konto, Logga in). Sign-up asks
the birth date first, on day, month and year wheels titled "Födelsedatum", without saying the
limit. Under 15 before an account exists shows a calm explanation and "Till start"; nothing is
saved on the device, so someone who typed the wrong date can start over. A refusal of a
signed-in user stays final through `set_my_birth_date`. The limit isn't shown beforehand, so
a child isn't told which date to pick.

**Confirming the e-mail:** one mail with a 6-digit code (typed in the app, iOS fills it in) and
a "Bekräfta i appen" button to `eparadar.se/bekrafta`. That page confirms only when its button
is pressed, so a mail scanner that opens links can't use the token up. The app's code screen
logs the user in at once; the web page says to log in in the app.

**Why:** no BankID and no paid service. The phone answer is not trusted when positive (iOS before
26 answers 18 for everyone, and in Sweden the OS usually gives no regulated answer), so the date
is the main path. A refusal can't be saved inside the sign-up trigger, since an error there rolls
everything back, so the app calls an edge function before `signUp`.

**Known gap:** before an account exists nothing blocks a second try with another date. Accepted: a false date can't be told from a
true one, and the alternative lets a classmate lock out a friend's e-mail. The edge function is rate
limited per client IP (20 calls per 10 minutes, `hit_rate_limit`, the same shared counter as the waitlist, the IP kept only as a sha256 hash for 10 minutes); past that it answers 429.

**Store app until the new build:** the app already in the stores sends only a birth year and
inserts it into `user_ages` itself. Both stay accepted, held to the old year check, so sign-up and
the age screen keep working there. A later migration drops the year path, the insert policy and the
year trigger once every store build sends the full date.

**What would change it:** a store or law asking for a verified age, or abuse of
`check-sign-up-age` (tighten the limit then).

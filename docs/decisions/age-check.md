# Age check

**Chosen:** the phone is asked first (`expo-age-range`: Apple Declared Age Range, Google Play Age
Signals) and can only refuse; without a refusal the app asks for the full birth date, neutrally.
The server checks the date (`check-sign-up-age`, `set_my_birth_date`). Under 15 is final: the
device gets a flag in AsyncStorage, and the date can't be changed. The e-mail is kept as a sha256
hash in `age_refusals` only when a signed-in user with a confirmed e-mail is refused
(`set_my_birth_date`). The pre-sign-up check only compares the date and never reads or writes `age_refusals`, so
nobody can lock an e-mail out, or probe whether its owner was refused. The lock is read only by
`set_my_birth_date`, for a signed-in user with a confirmed e-mail, and the answer goes only to
that user. Only the birth year is kept (`user_ages`), the full date is dropped.

**Order and one correction:** sign-up asks the birth date first, before name, e-mail and password.
A refusal before an account exists lets the device correct the date once ("Jag skrev fel datum"):
the flag goes `first` -> `retry` -> final. A second refusal, a refusal from the phone's own age
answer, or a refusal of a signed-in user is final at once. A typo no longer locks someone out
for good, and a real under-15 gets one extra try, no more than clearing app data gave already.

**Why:** no BankID and no paid service. The phone answer is not trusted when positive (iOS before
26 answers 18 for everyone, and in Sweden the OS usually gives no regulated answer), so the date
is the main path. A refusal can't be saved inside the sign-up trigger, since an error there rolls
everything back, so the app calls an edge function before `signUp`.

**Known gap:** the pre-sign-up check only blocks the device, so someone who clears app data can try
again with another date before the account exists. Accepted: a false date can't be told from a
true one, and the alternative lets a classmate lock out a friend's e-mail. The edge function has no
rate limit yet (the only existing one is in the web API, in memory); it is listed under A7.

**Store app until the new build:** the app already in the stores sends only a birth year and
inserts it into `user_ages` itself. Both stay accepted, held to the old year check, so sign-up and
the age screen keep working there. A later migration drops the year path, the insert policy and the
year trigger once every store build sends the full date.

**What would change it:** a store or law asking for a verified age, or abuse of
`check-sign-up-age` (add rate limiting then).

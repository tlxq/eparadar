# UX rules

How every screen in the app behaves and reads. The UX reviewer holds each new or changed screen to this page.
Built on Material 3, WCAG 2.2 AA and the reference apps. How the
code does it (tokens, components, file places): `.claude/rules/design.md`.

A common pattern that meets WCAG better than ours replaces ours: this page changes first, in its own PR, then the
screens.

## The quality bar

What a senior on a small team holds an app for 15-year-olds to. Each line links to the rule that says how.

- No dead taps: every control does something or is hidden, and shows it was pressed ([Tap size](#tap-size), [Showing that something worked](#showing-that-something-worked)).
- No lost typing: a failed save, a back swipe or a lost connection keeps what you typed ([Errors](#errors)).
- Every error says what to do next ([Errors](#errors)).
- Nothing waits without showing it ([Waiting](#waiting)).
- Works in dark and light, and at the largest font ([Colour and contrast](#colour-and-contrast), [Text size and screen reader](#text-size-and-screen-reader)).
- Works for someone brand new, and with no connection ([Empty screens](#empty-screens)).
- Nothing that can't be undone happens by one stray tap ([Asking first](#asking-first)).
- Anything that shows other people's content can block and report, and anything about location says who sees it and how to turn it off ([Words](#words)).
- It feels the same as the big apps: before a choice, look at what they do ([The whole flow](#the-whole-flow)).
- A PR says where it still falls short: the "Senior bar" line in the PR template.

## The whole flow

- A change starts with the whole task, from where it begins to where it ends, on the phone. The taps are counted on the
  real screen, never guessed, and the new way has no more of them than the old.
- One tap per real decision. A screen opens on the next thing to do, not the last thing done.
- Every fact and every action has one home. Another screen links there; it never gets its own copy or a second set of
  buttons.
- One word per thing, everywhere. No title that repeats the tab, no sentence that repeats the status.
- No dead ends: every state has a next step. What only waits carries on by itself and moves you on when it is done.
- No internal names in text people read: no ids, error codes, table names or tool names.

## Fields

- The label stays visible above the field. The field is empty until you type.
- A placeholder only in search boxes ("Sök i chattar") and the message, post and comment boxes ("Skriv ett meddelande…", "Vad händer med kärran?", "Skriv en kommentar…"), like the big apps' composers. Never an
  example value (a name, a car, a year, an email). A hint goes below the field when one is needed. The lint
  stops a placeholder outside those files (`apps/mobile/eslint.config.js`).
- A form shows the chosen value, not every option: one row with the current value, a tap opens a sheet with the
  choices. When the app can pick a good default (a time zone, a sound on), it does, and the row only
  changes it. The parts: `.claude/rules/design.md`.
- Editing: one thing (a group name, a status, a name and a bio) opens a sheet (`FormSheet`) with Avbryt at the top
  left and Spara at the top right. A form with many fields, a photo or steps (a car, a häng, the email change)
  is a full screen. Never edit in place on the screen. The row shows the current value; a tap opens the edit.
- A code from a mail goes on by itself once the last digit is typed or pasted; the button stays for a shorter
  code. The mail card under it has Öppna mejlappen, and a step that sent the mail has a way back to fix the address.

## Tap size

- Everything you can tap is at least 48 × 48 dp. A small icon keeps its look; its tap area grows (`hitSlop`). Two exceptions, as in WCAG 2.5.8: a link inside a sentence, and a name beside an avatar that opens the same thing (screen readers skip the name and read the avatar).

## Links in people's texts

- Chat messages, inlägg and comments make `http://`, `https://` and `www.` addresses tappable through `LinkifiedText` (`src/lib/links.ts` decides what is a link). The text shown is exactly what was written. An address with a user part, hidden or direction-changing characters, lookalike letters in the host (also written as `xn--`), an IP number or a very long address stays plain text, and so does every other scheme. A link that cannot open gives a toast. A screen reader opens the addresses in a message from the bubble's own actions. The quoted text in a reply and the chat list preview stay plain.

## Showing that something worked

- Show it where it changed: the switch moves, the row says "Sparad".
- A toast only when the thing leaves the screen or happens somewhere else (sent, posted, removed), with "Ångra"
  when it can be undone. Toasts are playful and end with "." or "!".

## Asking first

- Only for what can't be undone. The app's bottom sheet (`confirm`): a question as the title ("Radera posten?"),
  one line of what happens, "Avbryt" and the red verb. The red button is never the default.
- Anything that can be undone just happens and offers "Ångra". One exception: Blockera asks first, as a safety
  step for 15-year-olds, and its line says what the other person loses and that their group messages go too.
- A choice before an action (how long to share) is a bottom sheet with the options and "Avbryt" (`choose`).
  Avbryt changes nothing.

## Going back and menus

- A pushed screen has the back arrow (chevron) at the top left, sign-in steps too. A tab root has none.
- A modal with something to fill in has "Avbryt" at the top left and its verb at the top right. A modal that only
  shows something (a code, the scanner, a häng) has the X ("Stäng"). The button stays the same while
  the screen loads or fails.
- The ⋯ next to a title opens a menu at the button (`DropdownButton`). A big button at the bottom of the screen
  opens a bottom sheet (`ActionSheet`), where the thumb already is.

## Waiting

- Under 1 s: nothing. 1 to 3 s: the busy button names its work ("Sparar…") or a spinner says what loads.
  Over 3 s: say which step it is on, with Avbryt where stopping is safe.
- Screens that load data show placeholder bars, never a blank screen or a lone spinner.

## Errors

- "Kunde inte <vad>. <varför, om det är känt>. Testa igen." Next to the problem, what you typed kept.
- Never "Något gick fel", "hoppsan", "vi" or blame on the user. The lint stops "Försök igen", "Något gick fel" and "hoppsan".
- Without a connection a pill at the top says so ("Ingen anslutning") over what was last loaded; when the net is
  back, the open screens reload by themselves, like the big chat apps.

## Empty screens

- Say why it's empty and give one action: "Inga polare än" + "Lägg till polare".
- Your own things that failed to load say they couldn't load, never that they are empty. A missing number is
  hidden, never 0 or "?".
- Every screen works for someone brand new: no polare, no inlägg, no EPA.

## Text size and screen reader

- Works at the phone's largest font: text wraps, rows grow, buttons stay on one line, no fixed heights around
  text. No cap on font scaling.
- Every control and picture has a Swedish label that says what it does; decorative pictures are hidden from
  TalkBack and VoiceOver. The reading order follows the screen. Each new screen gets a TalkBack pass.
- A chat message can be answered three ways, each leading to the same reply bar above the message box: swipe it left,
  hold it and pick Svara, or the Svara action in the screen reader's action menu (on text, pictures, posts and
  Häng alike). The quote sits above the reply, a tap on it jumps to the original; if the original is further up than
  what is loaded, a toast says so, and if it is unsent the reply stays without a quote.
- Every toast is read aloud (a live region on Android, an announcement on iOS), so a result like "Du är gömd" is
  never only seen.

## Colour and contrast

- Text 4.5:1, controls and icons 3:1, in light and dark (the colour test in `check` measures every pair).
- Colour is never the only sign: always with a word or an icon ("Delar inte" with its icon, not a red dot).

## Motion

- Tokens in `packages/theme/src/motion.ts`, read through `useMotion` (never a reduced-motion check of its own): 150, 200
  or 250 ms eases; sheets use one gentle spring without overshoot and follow the finger when dragged down by the handle; under reduced motion every change is a plain 150 ms fade (a sheet still closes by swipe).
- Photos: one `Photo` component fades a picture in over 150 ms and keeps it on the phone (photos that expire, such as a Ställe's, only in memory; the phone's photo cache has one owner and is cleared when the signed-in account is not it); one full-screen viewer (`useImageViewer`) opens from the photo's own place, closes by swipe down, pinches, double-taps to zoom and pages with "N av M"; under reduced motion it is a plain fade.
- Press, through `Pressed` in `constants/theme`: a control dims and shrinks a little, content dims, a list row
  or sheet item fills its background.
- Scrolling: a tap on the tab you are already on scrolls its screen to the top (never when it switches tab). On the four
  scrolling tabs the big title shrinks into a compact bar as the list scrolls and grows back at the top; under reduced
  motion the bar keeps its size and its background switches in at a short distance with a plain fade. The compact bar
  takes touches itself, so a tap on it never opens a row hidden under it.
- Feel, all through `haptic(moment)` in `lib/haptics`, only at key moments: sharing on, ghost mode on, a sent post or
  message, a swipe far enough to reply, joining a Häng, a friend accepted, a pull-to-refresh catching, an error toast.
  Ordinary taps, switches, tabs, scrolling and navigation never vibrate.

## Times

- "nu", "3 min", "2 h", then "i går", the weekday ("mån"), then "26 okt" (24-hour clock). A chat day line adds the clock: "I går 14:20". The exact time on long press.
- A pin has an accent ring only while the position is fresh (updated within 5 minutes); no ring means just the photo. The ring shows state, never a chosen colour, and colour is not the only sign: the tapped label says how old an old position is.
- Where a friend is stays relative ("nyss", "för 3 min sedan", "för 2 h sedan"), so you see how fresh it is.
- Two words for days: "i dag", "i går", "i morgon", "i kväll", never "idag".
- A time something ends is a clock time ("Till 14:20", "Gömd till 14:20"), never a countdown. What tells where
  someone was (status, Ställe, post places, the evening glow) ends "till 05:00".
- Synlig or Gömd is set in one place, the me menu: a tap on your pin or on the ghost button. Its first line says who
  sees you and when it updates ("4 polare ser dig här · uppdateras när appen är öppen"). Inställningar only links
  there.
- Never show Gömd or Synlig unless the server has said so: while it is loading or failed the ghost button is a neutral
  question mark ("Vi vet inte än om du syns"), your pin has no ghost and no glow, and the menu only offers Göm dig.

## Words

- Buttons and labels start with the verb, sentence case, no full stop: "Lägg till polare".
- One meaning per verb: "Radera" is gone for good, "Ta bort" takes it off a list (the thing stays), "Avbryt"
  leaves without doing anything, "Stäng" leaves a view, "Ångra" undoes the last action, "Testa igen" after an
  error, "Slå på" / "Slå av" for switches. Never "OK", "Ja" or "Nej" for an action.
- A label says what it does: "Göm dig", not "Platsläge".
- Text about location says who can see it and how to turn it off.

### Swedish

The app talks like the big apps do in Swedish: short, plain, spoken.

- No exclamation marks. No filler ("just nu", "när du vill", "när som helst").
- Swedish quotes ”…”, an ellipsis with no space before it ("Sparar…"), "än" not "ännu", "håll in" not "håll inne".
- "fungerar", not "funkar". Errors start "Kunde inte …", never "Det gick inte att …".
- The words teens use (#282): "polare", "Kolla" and "Fattar" are the app's voice. "Blockera", "är ute" and
  "status" stay.
- A meetup (place, time, sign-ups) is "Häng", a neuter word: "ett häng", "hänget", plural "häng". The 24-hour
  hangout pin is "Ställe". "träffa" as a verb and "träffar" for search hits stay.
- "pin" only where the thing has no name yet and in counts ("Sätt ut pin", "Radera pin", "3 pins"). A sentence
  about a placed pin uses its name in ”…” ("”Macken” ligger på kartan"). Never "pinnen" or "pinen".

| Use                                                  | Not                                   |
| ---------------------------------------------------- | ------------------------------------- |
| plats                                                | position                              |
| Synlig / Gömd (state), Göm dig / Visa dig (actions)  | Spökläge, Dela min plats, Slå på Gömd |
| Blockera, Avblockera                                 | Spärra                                |
| Acceptera, Neka (a friend request)                   | Godkänn, Avvisa                       |
| Aviseringar                                          | Notifikationer                        |
| Integritet                                           | Sekretess                             |
| e-post (the address), mejl (a message)               | mail, email                           |
| profilbild in Profil, bild on the map                | avatar                                |
| telefonen                                            | mobilen, enheten                      |
| Testa igen                                           | Försök igen                           |
| bil in labels, EPA only in the brand and chatty text | kärran                                |
| polare                                               | kompisar                              |
| inlägg, Dela (to publish one)                        | post, Posta                           |
| Redigera, ändrad (an edited inlägg)                  | Ändra, uppdaterad                     |
| Sätt ut (on the map)                                 | Placera, Släpp                        |
| pin (the thing on the map), its name                 | spot, ställe                          |
| projekt (work on the EPA)                            | bygge                                 |
| säger till (we tell you)                             | pingar                                |

---
paths:
  - 'apps/mobile/src/**/*.tsx'
  - 'apps/web/src/**'
  - 'packages/theme/**'
---

# Design rules

The app and the website share one look, defined in `packages/theme`. How screens behave and read
(fields, tap size, feedback, waiting, errors, motion, times, words): `docs/ux.md`. This file says how
the code does it.

## Tokens

- Colors come from `useTheme()` in the app and from the CSS variables in
  `apps/web/src/layouts/BaseLayout.astro` on the web. No hex values in screens or
  components. A new color is added to `packages/theme/src/colors.ts` for both
  `light` and `dark`.
- Spacing uses `Spacing` and corners use `Radius` from `packages/theme`.
- Text goes through `ThemedText` with a `type`. Do not set font sizes by hand.
- `Typography` from `packages/theme/src/typography.ts` is used directly only for the sizes
  `ThemedText` has no type for: text inputs (`input`), buttons (`button`, `buttonSmall`), the tab
  bar (`tabLabel`), badges, emoji, `display` and `lead`. A new size is added there, never in a
  component. The one exception is the initials in `Avatar`, which scale with the avatar's size.
- Colours that exist in one mode only: `MapColors` (one dark palette for the map parts that do not change with the mode; the map style itself follows light and dark from `MapPalette` in `@eparadar/theme/map`, `docs/decisions/map-3d-on-openfreemap.md`), `CarPaint` (real
  paint colours) and `AvatarPalette`. Everything else has a `light` and a `dark` value.
- ESLint enforces this in `apps/mobile/src/app` and `src/features`: no raw `Pressable`/`TouchableOpacity`/`Button`, no number literals for font size, padding, margin, gap or corners, no hex colours. The number-literal and hex rules also cover `src/components`. A tap surface that is not a button, row or chip uses `Tappable`.
- The app follows the phone's light or dark setting. Screens are designed and checked in dark
  first, and must work in both.

## Components

Use what exists in `apps/mobile/src/components` before building something new: `Button`,
`ListRow`, `ActionSheet`, `DropdownButton` (instead of a row of several buttons), `TextField`,
`Tappable` (a tappable card, tile or picture), `Skeleton`/`EmptyState`/`ErrorState`, `showToast` and the rest of that folder.
A new bottom sheet is built on `Sheet` (dim background, handle, safe-area padding; it slides up on the spring and a swipe down on the handle, a tap outside or the back button closes it, so keep scrolling content below the handle); a list of
choices is an `ActionSheet`.
A form shows the chosen value, not every option: one `ListRow` with the current value, and a tap opens an
`ActionSheet` or a `Sheet` with the choices. When the app can pick a good default (the ring colour from the car
photo), it does, and the row only changes it.
Editing follows `docs/ux.md` (Fields): one thing is a `FormSheet` (title, Avbryt, Spara, the field with `autoFocus`), many fields or steps are a pushed screen. No inline edit mode on a screen.

Tab icons are Phosphor through `Icon` (regular, fill when active; sizes 16, 20, 24; `docs/decisions/icons.md`). A new icon is added to `names.json`, never as another icon set. Waiting spinners are `Loader`.

## New screen

Build from the shared parts in `apps/mobile/src/components`:

- Bottom sheet: `Sheet`; a list of choices: `ActionSheet`.
- The one edit pattern: a row with the current value (`ListRow`); a tap opens `FormSheet` for one thing, or a pushed screen with `FormScreen` for many.
- Form fields: `TextField` (also `PasswordField`, `SearchField`).
- Pictures of people: `Avatar`.
- The person row: `ListRow` with `Avatar` as `leading` (see `app/chat/new.tsx`); there is no separate person-row component.

Order: `/impeccable shape` → build → `/impeccable polish` → `eparadar-verify` → one phone look before merge. It reads
`PRODUCT.md` (who and why) and `DESIGN.md` (the look); `docs/ux.md` wins when they disagree.

- Before building: walk the whole flow (`docs/ux.md`), then ask 3–4 taste questions together in one picker, each option
  with a short reason and the recommended one first. An option that moves something says what else it touches.
- Show it as the real component on a preview screen, with every value at its longest, and build the rest only after a pick.
- A new look for the website is compared side by side with its reference page, on laptop and phone, before it is shown.
- Check new words against the glossary in `docs/ux.md`.
- Impeccable's edit hook reads web code only. In the app, ESLint and the phone look do that job.

## Swedish text

- Words and the glossary: `docs/ux.md` (Words, Swedish). Check new text against the glossary before adding it to `sv.json`.

## App-wide patterns

- Tabs: Flöde · Chatt · Karta · Polare · Profil. Karta stays in the middle.
- Loading: placeholder bars are `Skeleton` and `SkeletonList`.
- Load errors: when a query fails and there is nothing to show, render
  `<ErrorState message={loadError("flödet")} onRetry={refetch} />` ("Kunde inte ladda flödet. Kolla nätet och testa igen.")
  in place of the content. `useQueryErrorToast` is only for failed refetches when data is
  already on screen (`isError && !!data`).
- Confirm: `await confirm({ title, message, confirmLabel, cancelLabel?, destructive?, icon? })`
  from `lib/confirm` opens the app's own bottom sheet and resolves `true`/`false`.
  `confirmDestructive(...)` is the same with `destructive: true`. Never use `Alert.alert`.
  Open it after a sheet or menu has closed (`ActionSheet` and `DropdownButton` already delay
  `onPress` for that).
- Deleting: small stuff (status, photo, reaction) goes at once with `showUndoToast` from
  `store/toast`; your own content (inlägg, pin, häng, EPA) through a `⋯` menu, then
  `confirmDestructive`, no big red buttons; an account only on `/delete-account`.

## Text

- All app text is Swedish, informal and short. Address the user as "du".
- App text lives in `apps/mobile/src/i18n/sv.json`, one key per text, read with `t('…')` from
  `@/i18n` (plurals as `_one`/`_other` keys with `count`). Shared words (`Avbryt`, `Spara`,
  `Ta bort`) are under `common`, app words under `words`. Why: `docs/decisions/i18n.md`.
- The word list lives only in `docs/ux.md` (Words, Swedish). Check new text against it; do not copy it here.

## Accessibility and motion

- Pressables have an `accessibilityRole`, and an `accessibilityLabel` when the
  visible text does not describe the action. Lint stops a tap control with no text inside and no
  `accessibilityLabel` (a local rule in `apps/mobile/eslint.config.js`).
- Animations take durations, easings and the sheet spring from `useMotion` (tokens in `packages/theme/src/motion.ts`), which also holds the reduced-motion check. Haptics go through `haptic(moment)` in `lib/haptics`.

## Where UI code goes

- Screens: `apps/mobile/src/app` (Expo Router). Keep them thin.
- Feature parts and hooks: `apps/mobile/src/features/<feature>`.
- Shared UI: `apps/mobile/src/components`.

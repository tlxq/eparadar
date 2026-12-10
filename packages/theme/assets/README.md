# epaRadar mark

The slow-vehicle triangle as three rounded stripes, and the wordmark EP▲RADAR with the triangle in
place of the A. The name is written epaRadar everywhere else; the capitals are only in the mark.

| File             | What                                                                              |
| ---------------- | --------------------------------------------------------------------------------- |
| `mark.svg`       | The triangle, stripe width 12, for large sizes (app icon, splash)                 |
| `mark-small.svg` | The triangle, stripe width 17, for 16, 24 and 32 px (favicons)                    |
| `wordmark.svg`   | EP▲RADAR, letters as outlines in `currentColor`, the triangle in orange `#FF8A3D` |

The marks draw in `currentColor` on a 100 × 100 grid. Orange is `#FF8A3D` on dark and `#B35214` on
white. The wordmark's letters are Familjen Grotesk Bold (SIL Open Font License), turned into paths
with fontTools so no font is needed to show it; the triangle fills the cap height.

`scripts/build-icons.mjs` makes everything else from these three:

```sh
mise exec -- npm run build-icons --workspace packages/theme
mise exec -- npm run generate-og-image --workspace apps/web
```

It writes the app icon and the dev build's green one, the Android adaptive icon (background,
foreground, monochrome), the splash image, the iOS icon layer, the app's web favicon, the
website's `favicon.svg` and `wordmark.svg`, and the Play feature graphic
(`docs/assets/feature-graphic.png`). The OG image is made from the website's `wordmark.svg`, so run
the second command after the first.

`scripts/build-store-pictures.mjs` frames the dark e2e pictures of a release with a headline in Inter
ExtraBold into the Play listing's phone pictures (`docs/assets/store/`, 1080 × 1920, no alpha):

```sh
mise run release:pictures [tag]
```

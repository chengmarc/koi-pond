# Chrome Web Store

The name and summary aren't fields here: the store takes them, in each language, from `packaging/_locales/` (`appName` and `appDescription`).

## Store listing

### Description

[description.md](description.md), each language into its own listing.

### Category

Just for Fun

### Language

English (the listing's default; the package's other languages come from `packaging/_locales/`)

### Store icon (128x128)

```text
packaging/icons/icon-128.png
```

### Screenshots (1280x800)

```text
promo/out/store/en/screenshot-1-en.png
promo/out/store/en/screenshot-2-en.png
```

Those are the global ones, in English. Each other language has its own two, under Localized screenshots, with the language picked
there; the store shows them before the global ones. At most 5.

```text
promo/out/store/<language>/screenshot-1-<language>.png, screenshot-2-<language>.png
<language>: es, fr, pt-BR, de, ru, zh-CN, ja
```

The promo tiles can't be localized.

### Small promo tile (440x280)

```text
promo/out/store/promo-440x280.png
```

### Marquee promo tile (1400x560)

```text
promo/out/store/promo-1400x560.png
```

### Global promo video

https://www.youtube.com/watch?v=BfvEPJHBFoA

### Official URL

koi-pond.chengmarc.com

### Home Page URL

https://koi-pond.chengmarc.com/

### Support URL

https://koi-pond.chengmarc.com/

## Privacy

### Single purpose description

```text
Shows animated koi swimming over the web pages the user visits.
```

### Permission justification

```text
`activeTab` — puts the koi on the page where the user opens Koi Pond, also when the user has limited its site access in Chrome's settings.
`scripting` — adds the script that draws the koi to the page, and hands the fish from tab to tab.
`offscreen` — plays a short chime when a rare koi appears; a page can't play sound before it has been clicked.
`storage` — remembers the number and size of the fish, whether they're on, and where they are between tabs.
Access to all sites — so the same fish can follow the user to other tabs and pages, and be drawn over whatever page is in front. The page's content is never read or changed. If the user limits it in Chrome's settings, the koi stay in the tab where they were opened.
```

### Privacy policy URL

https://github.com/chengmarc/koi-pond/blob/main/promo/listing/PRIVACY.md

## Distribution

### Price

Free

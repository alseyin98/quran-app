# Quran App (مصحف المدينة)

Ali's personal Quran reader: Uthmani script, Hafs. Current version: **0.6.0**. Reply to Ali in the language he writes in (mostly Arabic). The app's interface is in Arabic, right to left.

## Rules that never bend
1. **The Quran text is sacred. Never type, edit, "fix", normalise or regenerate it.** It comes only from `source/hafs-3.0.zip` (King Fahd Complex, KFGQPC Hafs v3.0, sent by Ali), through `app/data/pages.json`. No other site, package or AI output may supply Quran text.
2. Never change `app/data/` or `source/`. If a task seems to need it, stop and ask Ali.
3. Pages and line breaks follow the official file. Some other apps differ on 25 pages by one ayah: that is expected (for example page 121 starts at 5:78).
4. quran.com is a reference for interface and layout only.
5. Do not modify or sell the fonts. The printed-mushaf fonts (QCF V4) must not be redistributed without the Complex's permission: keep any repository **private**, and ask Ali before anything is shared or published.

## Files
- `app/index.html`: the whole app (HTML, CSS, plain JavaScript, no build step). `app/search.js`: search in everyday spelling
- `app/data/pages.json`: 604 pages; each page is a list of lines `[kind, text]`, kind `s` = surah title, `b` = basmala, `t` = text
- `app/data/kfgqpc-hafs-v30.ttf`: "خط حفص", the default font. Use the text only with this font
- `app/data/qcf4.json` + `app/data/qcf4/01–47.woff2`: "المصحف المطبوع" (QCF V4, Madinah mushaf 1441 AH), optional font for mushaf pages. One code = one drawn word. Copy, search and labels always use the official text
- `source/hafs-3.0.zip`: the official file. `tests/`: see below
- `tools/build-android.mjs`: makes `www/` (goes into the APK) and `live/` (the update) from `app/`, without changing it. `native/res/`: the icon (chosen by Ali 2026-12-30: closed mushaf with a star, colours of his app Ali'm; drawing in `native/icon.svg`). `native/java/`: the only Android code of our own, `BarColor` (colour of the phone's top and bottom bars)

## Run
`python -m http.server 8000 --directory app` then open http://localhost:8000 (`python3` on Mac/Linux). Opening `index.html` directly does not work, because the page loads its data files.

## Version: raise it with every edit
Ali wants a new version number after each edit to the app. Run `python tools/bump.py "what changed"` (`--minor` for a new feature): it updates the settings panel, this file and `CHANGELOG.md`. Then commit the edit and the new number together, and tag the commit `vX.Y.Z`. Never change the number by hand.

## Release only when Ali says so
Ali (2026-12-30): when he asks for an edit, do not update the app itself until he tells you to. Make the edit, test it, show him the result, then wait. Without his word: no push to `main` (it releases at once to installed apps) and no update of the live copy. Several edits may go out together in one release. This replaces his earlier wish to update after every edit. A push to `android-test` releases nothing.

## Test after every change
- `python tests/test_text.py`: text and font identical to the official file
- `python tests/test_app.py`: real browser, all 604 pages in both fonts, flip mode, tapping, search (needs `pip install playwright` and `playwright install chromium`)
Tests do not see everything: also look at screenshots of the pages you changed, in light and night colours. Reversed word order was once caught only by looking.

## Traps already met
- QCF codes are left-to-right characters by default. `.gl` forces right-to-left; without it the words show reversed
- QCF's long basmala (U+F8D6) shows streaks on Ali's computer, so surahs use the short one (U+F8DD). Surahs 95 and 97 keep the Hafs font because their ba has a shadda in the official text
- Switch the page mode before measuring page width: the vertical scrollbar takes room and the error adds up over hundreds of pages
- Android browser part older than 140: the page does not reach behind the phone's bars, and Capacitor paints them after the phone's theme, not the app's. `bars()` in `index.html` sends the page colour to `BarColor`
- Each mushaf line must stay one line; it is fitted by scaling and word gaps

## Behaviour Ali chose
- One tap = light highlight, tap again removes it. Long press (or right click) = bookmark / copy
- Navigation panel under the top bar with four tabs: surah, ayah, juz, page
- Saved data: `localStorage` key `mushaf`, one entry per key as `{v, at}`. `pos` page, `apos` ayah, `p#`/`a#` bookmarks, `set-*` settings. Keep these keys, or old bookmarks are lost

## Android app and its updates
- Ali wants updates to happen inside the app, and a new APK to install over the old one. Every push to `main` builds a signed APK (a release `vX.Y.Z`) and puts the app's code on the branch `live`, which installed apps read
- `tools/shell.html` is the first page in the APK. It opens the APK's own code (`app.html`) or a newer one saved by an update, and goes back to its own if an update fails to start twice. Updates carry code only: Quran text and fonts always come from inside the APK
- `minNative` in `package.json`: the oldest APK that can take an update inside the app. Raise it to the new version when anything outside `app/index.html` and `app/search.js` changes (plugins, shell, icon, `capacitor.config.json`, data); the app then sends Ali to the new APK
- Fixed download link, always the newest APK: https://github.com/alseyin98/quran-app/releases/latest/download/quran-app.apk (only when signed in to GitHub as Ali, the repository is private). Keep `quran-app.apk` attached to every release
- Signing key: repository secret `SIGNING_KEYSTORE`, Ali keeps a copy. Never commit it, never replace it: another key means uninstalling the app
- The repository is private, so the app needs Ali's read-only GitHub code (fine-grained token, Contents: read, this repository only), pasted once in the app's settings. Never put it in the repository
- App id `com.ali.quran`: never change it. Test on an emulator: push to the branch `android-test`, results land on `android-test-results-34` and `-36`

## The copy for sharing
Ali (2026-12-30) wants a link he can send to other people. They get a separate edition, `EDITION=share` in `tools/build-android.mjs`:
- **Without the printed-mushaf font** (QCF V4: all rights reserved, naming the owner is not a permission). The Hafs font may be copied and distributed free of cost, not sold or modified: its licence is inside the font file
- Its own app id `com.ali.quran.share`, same signing key; updates need no code. APK and `live` branch are in the **public** repository `quran-app-download`, which never gets the source, `qcf4` or any secret
- Push to the branch `share-build` builds it (result on the branch `share-out`). Releasing it in the public repository (release `vX.Y.Z` with `quran-app.apk`, then branch `live`) is a separate step, only when Ali says so
- Link for people: https://github.com/alseyin98/quran-app-download/releases/latest/download/quran-app.apk
- The "حول التطبيق" page names the sources and rights. Keep it right when a font or source changes

## The live copy
The version Ali uses is a private Claude artifact: https://claude.ai/artifact/VvDBRmKvNQwnnvd1vAAUMD. Sync between devices (`window.claude`) works only there; run locally, data stays in the browser. The live copy may have been changed elsewhere, so compare it with the last released `app/index.html` before replacing it. Update it only when Ali says so (see above): publish the new version there, then send him the version number and the link so he can check it. It has several files (`index.html`, `search.js`, `data/`): update only `index.html` or `search.js`, and never publish `index.html` alone in a way that drops `data/`. If your tool cannot do that, tell Ali and stop. The version number goes up with every edit, not only with a release (see below).

## Open
- Ali wants the text to look like the King Fahd Complex mushaf used in the Haram in Makkah (font and layout only, no decorated frame)
- Before 1.0.0 (suggested to Ali): the Android app proven on his phone, the Haram mushaf look, a week of use without errors. The basmala streaks are gone (Ali, 2026-12-25)
- Not tested: Ali's phone, and sync between two devices
- Ideas: Android app that works offline, khatma plan, recitation audio, tafsir (sources to be chosen by Ali)

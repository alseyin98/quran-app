# Quran App (مصحف المدينة)

Ali's personal Quran reader: Uthmani script, Hafs. Current version: **0.9.3**. Reply to Ali in the language he writes in (mostly Arabic). The app's interface is in Arabic, right to left.

## Rules that never bend
1. **The Quran text is sacred. Never type, edit, "fix", normalise or regenerate it.** It comes only from `source/hafs-3.0.zip` (King Fahd Complex, KFGQPC Hafs v3.0, sent by Ali), through `app/data/pages.json`. No other site, package or AI output may supply Quran text.
2. Never change `app/data/` or `source/`. If a task seems to need it, stop and ask Ali.
3. Pages and line breaks follow the official file. Some other apps differ on 25 pages by one ayah: that is expected (for example page 121 starts at 5:78).
4. quran.com is a reference for interface and layout only.
5. Do not modify or sell the fonts. Always name the King Fahd Complex as the owner (see "Public repository"), and ask Ali before anything is shared or published elsewhere.

## Files
- `app/index.html`: the whole app (HTML, CSS, plain JavaScript, no build step). `app/search.js`: search in everyday spelling
- `app/data/pages.json`: 604 pages; each page is a list of lines `[kind, text]`, kind `s` = surah title, `b` = basmala, `t` = text
- `app/data/kfgqpc-hafs-v30.ttf`: "خط حفص", the default font. Use the text only with this font
- `app/data/qcf4.json` + `app/data/qcf4/01–47.woff2`: "المصحف المطبوع" (QCF V4, Madinah mushaf 1441 AH), optional font for mushaf pages. One code = one drawn word. Copy, search and labels always use the official text
- `app/fonts/`: IBM Plex Sans Arabic, the interface font, with its licence
- `source/hafs-3.0.zip`: the official file. `tests/`: see below. `docs/`: icon and screenshots for `README.md`, which visitors read first
- `tools/build-android.mjs`: makes `www/` (goes into the APK) and `live/` (the update) from `app/`, without changing it. `native/res/`: the icon (chosen by Ali 2026-12-30: closed mushaf with a star, colours of his app Ali'm; drawing in `native/icon.svg`). Background navy #1E3560 since 0.9.0. `native/java/`: the only Android code of our own, `BarColor` (colours of the phone's top and bottom bars) and `Files` (saves the backup through the phone's own "save as" screen)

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
- Android browser part older than 140: the page does not reach behind the phone's bars, and Capacitor paints them after the phone's theme, not the app's. `bars()` in `index.html` sends the colours of the app's bars, or the page colour while they are hidden, to `BarColor`. Never set the window's background from a plugin: Android then drops the padding that keeps the page clear of the clock
- Each mushaf line must stay one line; it is fitted by scaling and word gaps

## Behaviour Ali chose
- One tap = light highlight, tap again removes it. Long press (or right click) = bookmark / copy
- Navigation panel under the top bar with four tabs: surah, ayah, juz, page. Ali likes it: never remove it
- Since 0.9.0 (Ali, 2026-12-31): the same look and way of use as his other apps (Dala'il, Ali'm), which stay separate apps. Navy #1E3560 and gold #E6B85C for bars, buttons and titles, a lighter navy at night; the three page colours stay as they are. Bottom bar: menu right, home middle, saved left, sizes and icons from Dala'il. The app opens on home (`screen()`, `open()`, `home()`); both bars hide while reading down. The menu follows the finger, left opens and right closes, never in sideways flip
- Home follows the sizes and spaces of Dala'il's home page (Ali, 2026-12-31): tall title 108 that scrolls away under a slim bar, search 50, cards 65, side margins 18
- Back button: closes what is open, then the screen before, then home, then leaves with a second press
- Settings in this order: appearance, font size, reading, backup, updates, about
- Backup: one file with bookmarks, khatma, place and settings. Restoring deletes nothing, adds what is missing, and asks "mine or the file's" where khatma, place or settings differ
- Words: «أتممت», «تراجع», «تحديث», «لاحقًا», «لا تُظهر مرة أخرى», «المحفوظات», «سيبيا»
- Since 0.7.0 (asked for by Ali, from Dala'il): gold highlight, bookmarked ayahs lightly gold in both views; top bar hides while reading down (not in sideways flip); screen stays on; khatma (`k*` keys, page counts, default 30 days) opened from the menu, from home, or from under the surah name; a jump offers the way back and a look under 15 seconds does not replace the place
- Range of the mushaf pages (`set-scope`: all, s, j, p; Ali made it himself in the web page, 2026-12-31): choosing in the navigation panel narrows the pages to that surah, juz or page. These are always read by scrolling down, the scrolling ends with them, and buttons to the one before and after stand at the end (Ali, 2026-12-31: movement and end of scrolling as on quran.com, nothing else taken from it). Sideways flip is for the whole mushaf only; search, bookmarks and khatma go back to the whole mushaf
- Ali also edits the web page from inside it: always compare it with the last released file (`list_files` gives the hash) and join his changes, never overwrite them
- Saved data: `localStorage` key `mushaf`, one entry per key as `{v, at}`. `pos` page, `apos` ayah, `p#`/`a#` bookmarks, `set-*` settings. Keep these keys, or old bookmarks are lost

## Android app and its updates
- Ali wants updates to happen inside the app, and a new APK to install over the old one. Every push to `main` builds a signed APK (a release `vX.Y.Z`) and puts the app's code on the branch `live`, which installed apps read
- `tools/shell.html` is the first page in the APK. It opens the APK's own code (`app.html`) or a newer one saved by an update, and goes back to its own if an update fails to start twice. Updates carry code only: Quran text and fonts always come from inside the APK
- Going back: an update keeps the version it replaces (`app-prev`), and the settings offer it, or the APK's own code. It cannot go below the APK. `update-skip` is the version not to announce again. All of this is in `updates()`, not in the shell
- `minNative` in `package.json`: the oldest APK that can take an update inside the app. Raise it to the new version when anything outside `app/index.html` and `app/search.js` changes (plugins, shell, icon, `capacitor.config.json`, data); the app then sends Ali to the new APK
- Fixed download link, always the newest APK: https://github.com/alseyin98/quran-app/releases/latest/download/quran-app.apk (works for everyone once the repository is public). Keep `quran-app.apk` attached to every release
- Signing key: repository secret `SIGNING_KEYSTORE`. Never commit it, never replace it: another key means uninstalling the app
- Updates inside the app need no code since 0.6.1: they are read from the public branch `live`. Older versions ask for a read-only GitHub code
- App id `com.ali.quran`: never change it. Test on an emulator: push to the branch `android-test`, results land on `android-test-results-34` and `-36`

## Public repository
Ali decided (2026-12-30) to make this repository public, with the rights named, so that he can send people one download link. The Complex's terms (https://dm.qurancomplex.gov.sa/copyright-2/) allow free use of its digital mushaf, TrueType fonts included, in websites and software; they do not speak of passing on the font files themselves. The QCF V4 files were prepared by Ahmad ElGharib (package `quran-qcf4`, whose note asks for permission to redistribute)
- The page "عن التطبيق" follows one format in all of Ali's apps (Ali, 2026-12-31): name with version and date, about, sources and rights, made by (Ali, GitHub, repository, link for remarks), privacy. Keep the privacy text true when the app stores or sends something new
- `README.md` and that page name the sources and rights: keep both right when a font or source changes
- Everything pushed here is public: no secrets, no private notes about Ali
- An earlier plan, a separate copy without the printed font in a second repository, was dropped

## The live copy
The version Ali uses is a private Claude artifact: https://claude.ai/artifact/VvDBRmKvNQwnnvd1vAAUMD. Sync between devices (`window.claude`) works only there; run locally, data stays in the browser. The live copy may have been changed elsewhere, so compare it with the last released `app/index.html` before replacing it. Update it only when Ali says so (see above): publish the new version there, then send him the version number and the link so he can check it. It has several files (`index.html`, `search.js`, `fonts/`, `data/`): update only what changed outside `data/`, and never publish `index.html` alone in a way that drops `data/`. If your tool cannot do that, tell Ali and stop. The version number goes up with every edit, not only with a release (see below).

## Open
- Ali wants the text to look like the King Fahd Complex mushaf used in the Haram in Makkah (font and layout only, no decorated frame)
- Before 1.0.0 (suggested to Ali): the Android app proven on his phone, the Haram mushaf look, a week of use without errors. The basmala streaks are gone (Ali, 2026-12-25)
- Not tested: Ali's phone, and sync between two devices
- Saving a backup file from the web page needs the artifact's `downloads` capability (declare it before publishing 0.9.0)
- Ideas: recitation audio, tafsir (sources to be chosen by Ali)

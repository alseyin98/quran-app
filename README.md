<div align="center">

<img src="docs/icon.png" width="112" alt="أيقونة التطبيق">

# القرآن الكريم

تطبيق غير ربحي لقراءة القرآن الكريم بالرسم العثماني، برواية حفص

### [تنزيل آخر إصدار لأندرويد](https://github.com/alseyin98/quran-app/releases/latest/download/quran-app.apk)

هذا الرابط يعطي أحدث إصدار دائمًا

[الإصدارات السابقة](https://github.com/alseyin98/quran-app/releases) · [سجل التغييرات](CHANGELOG.md) · [English](#english)

<img src="docs/screenshots/home.png" width="200" alt="الرئيسية"> <img src="docs/screenshots/menu.png" width="200" alt="القائمة"> <img src="docs/screenshots/page-white.png" width="200" alt="صفحة باللون الأبيض"> <img src="docs/screenshots/page-night.png" width="200" alt="صفحة باللون الليلي وخط المصحف المطبوع"> <img src="docs/screenshots/navigation.png" width="200" alt="لوحة التنقل"> <img src="docs/screenshots/settings.png" width="200" alt="الإعدادات">

</div>

<div dir="rtl">

## المزايا

- **604 صفحات** كما في الملف الرسمي لمجمع الملك فهد، وكل سطر كما هو فيه
- **عرضان:** صفحات المصحف، أو آية آية
- **الانتقال** إلى السورة أو الآية أو الجزء أو الصفحة
- **نطاق العرض:** المصحف كاملًا، أو سورة، أو جزء، أو صفحة
- **البحث** بالإملاء المعتاد دون تشكيل، أو برقم الآية مثل <bdi>`2:255`</bdi>
- **محفوظات** للآيات والصفحات، ونسخ الآية، ومتابعة القراءة من آخر موضع
- **الختمة والورد:** توزيع الصفحات على الأيام التي تختارها، مع زر الإتمام والتراجع
- **خطّان:** خط حفص، وخط المصحف المطبوع
- **ألوان الصفحة:** أبيض وسيبيا وليلي، وتلقائي حسب الجهاز
- **النسخ الاحتياطي:** المحفوظات والختمة والإعدادات في ملف، مع استعادتها
- **يعمل دون إنترنت**، والتحديث من داخل التطبيق مع إمكانية الرجوع إلى النسخة السابقة

## التثبيت

1. نزّل ملف التطبيق من [هذا الرابط](https://github.com/alseyin98/quran-app/releases/latest/download/quran-app.apk)، وفيه آخر إصدار دائمًا.
2. افتح الملف، واسمح بالتثبيت من هذا المصدر إذا طلب الهاتف ذلك.
3. الإصدارات الجديدة تُثبَّت فوق القديمة، وتبقى المحفوظات.

## الحقوق والمصادر

هذا المشروع مستقل وغير تابع لمجمع الملك فهد لطباعة المصحف الشريف.

| | المصدر والحقوق |
|---|---|
| **نص القرآن الكريم** | الملف الرسمي «خط حفص، الإصدار 3.0» الصادر عن مجمع الملك فهد لطباعة المصحف الشريف بالمدينة المنورة، دون أي تعديل |
| **خط حفص** | حقوقه محفوظة لمجمع الملك فهد © 2010. تسمح رخصته باستعماله ونسخه وتوزيعه مجانًا، ولا تسمح ببيعه ولا تعديله |
| **خط المصحف المطبوع** <bdi>(QCF V4)</bdi> | جميع حقوقه محفوظة لمجمع الملك فهد، بخط الخطاط عثمان طه. جهّز ملفات الخط <bdi>Ahmad ElGharib</bdi>، من حزمة <bdi>[quran-qcf4](https://github.com/MohamadHajjRabee/quran-qcf4)</bdi> |
| **خط الواجهة** <bdi>IBM Plex Sans Arabic</bdi> | حقوقه لشركة <bdi>IBM</bdi> © 2019، برخصة <bdi>SIL Open Font License 1.1</bdi> |

لا يمنح هذا المشروع أي ترخيص للنص أو الخطوط. من أراد استعمالها فليرجع إلى [شروط المجمع](https://dm.qurancomplex.gov.sa/copyright-2/).

</div>

---

## English

A non-profit Android app for reading the Quran in Uthmani script (Hafs). It works offline and is independent of, and not affiliated with, the King Fahd Glorious Quran Printing Complex.

**[Download the latest APK](https://github.com/alseyin98/quran-app/releases/latest/download/quran-app.apk)** (this link always gives the newest version). Older versions are on the [Releases](https://github.com/alseyin98/quran-app/releases) page.

### Rights

The Quran text and the Hafs font come unmodified from the official KFGQPC Hafs v3.0 file. The Hafs font (© 2010) and the QCF V4 page fonts belong to the King Fahd Glorious Quran Printing Complex; the QCF V4 files were prepared by Ahmad ElGharib and taken from [quran-qcf4](https://github.com/MohamadHajjRabee/quran-qcf4). The interface font, IBM Plex Sans Arabic, is © 2019 IBM Corp., SIL OFL 1.1. This project grants no licence to the text or the fonts.

### Repository

| Path | Contents |
|---|---|
| `app/` | The app: one HTML page, search, the interface font, and the data files (text and fonts) |
| `source/` | The official file the text and the Hafs font come from |
| `native/` | Android parts: icon, system bar colours, saving the backup file |
| `tools/` | Version bump and Android build |
| `tests/` | Text check against the official file, browser test, Android emulator test |
| `docs/` | Pictures used on this page |

### Run and test

```sh
python3 -m http.server 8000 --directory app   # then open http://localhost:8000
python3 tests/test_text.py                    # text and font identical to the official file
pip install playwright && playwright install chromium
python3 tests/test_app.py                     # all 604 pages in a real browser
```

Never edit the files in `app/data/` or `source/`: `test_text.py` and every build check the Quran text against the official file.

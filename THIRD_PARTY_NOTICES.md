# Third-party notices

Quran Subtitles is released under the MIT License (see `LICENSE`). It includes and builds on the following work, each under its own license.

## Recognition

| What | Source | License |
|---|---|---|
| Recognition engine (`@tilawa/core`) | [Tilawa](https://github.com/yazinsai/tilawa) | MIT |
| Recognition model `tilawa-v3-lite-c16-l256-int8` (the file in `shared/models/`) | Tilawa project | **CC BY 4.0**, https://creativecommons.org/licenses/by/4.0/ |
| Quran reference text (`ref-v3.json`, Hafs, Uthmani) | [Tanzil](https://tanzil.net) through Tilawa and quran-transcript | MIT (data); Tanzil asks that the text be reproduced verbatim with Tanzil credited and linked |
| ONNX Runtime Web | Microsoft | MIT |

The model was trained on openly licensed recitation data (including Tarteel's `tlog`, CC BY 4.0). The full list of training sources and their licenses is in the Tilawa project's
[NOTICE.md](https://github.com/yazinsai/tilawa/blob/main/NOTICE.md) and
[model card](https://github.com/yazinsai/tilawa/blob/main/docs/model-card.md).

**Attribution (CC BY 4.0):** the speech model used here was made by the Tilawa project and is used without changes. This project's license does not apply to it.

## Interface

| What | Source | License |
|---|---|---|
| Amiri Quran font | [Amiri Quran](https://github.com/aliftype/amiri-quran) by Khaled Hosny, through `@fontsource/amiri-quran` | SIL Open Font License 1.1 (copy shipped as `fonts/LICENSE.txt` in each app) |
| Surah names and verse counts | [quran-json](https://github.com/risan/quran-json); transliteration from Tanzil | CC BY 4.0 |

## Desktop app runtime

The Windows app is built with [Electron](https://www.electronjs.org/) (MIT) and Chromium. Their license files (`LICENSE.electron.txt`, `LICENSES.chromium.html`) are included in every build.

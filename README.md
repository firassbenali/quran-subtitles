<p align="center"><img src="docs/images/banner.png" alt="Quran Subtitles" width="100%"></p>

# Quran Subtitles

Live, word-by-word subtitles for Quran recitation. Play a recitation anywhere, and the words appear on your screen with the current word highlighted, so you can read and recite along.

- **Follows the sound, not a timer.** It listens to the recitation and finds the surah, the verse and the word by itself.
- **Highlights the word being recited.** Words already read, the current word and the next words each look different.
- **Shows the verse number** at the end of every verse, and the next verse faintly below it.
- **Works two ways:** a **Windows app** that floats above every program, and a **browser extension** for Chrome and Edge.
- **Private.** All listening and recognition happen on your computer. Nothing is uploaded.
- **Yours to style:** size, colors, themes and transparency.

## Download

| | Download | For |
|---|---|---|
| **Windows app** (recommended) | [**Quran-Subtitles-Setup.exe**](../../releases/latest/download/Quran-Subtitles-Setup.exe) | Windows 10 and 11, 64-bit. Installs like any program. |
| Windows app, no install | [Quran-Subtitles-Portable.exe](../../releases/latest/download/Quran-Subtitles-Portable.exe) | The same app in one file. Just double-click it. |
| **Browser extension** | [Quran-Subtitles-Extension.zip](../../releases/latest/download/Quran-Subtitles-Extension.zip) | Chrome or Edge 116 or newer, on any computer. |

All files are on the [Releases page](../../releases/latest).

## Which one should I use?

| | Windows app | Browser extension |
|---|---|---|
| Listens to | **Everything** your computer plays (browser, VLC, Spotify...) | Only the browser tab you start it on |
| Subtitles appear | In their own window **above every program**, even full-screen ones | On every web page, or in a small floating window |
| Transparent background | Yes | On the page: yes. In the floating window: no |
| Works on | Windows | Windows, macOS, Linux (Chrome or Edge) |

## Install and use: Windows app

1. Download **Quran-Subtitles-Setup.exe** from the link above and run it.
2. Windows may say **"Windows protected your PC"**. This app is not signed with a paid certificate yet, so Windows warns about every new program. Click **More info**, then **Run anyway**.
3. Open **Quran Subtitles** from the Start menu.
4. Play a recitation anywhere on your computer.
5. In the app, press **Start listening**.

<p align="center"><img src="docs/images/desktop-controls.png" alt="The control window" width="300"></p>

The subtitles appear in a window above everything else:

<p align="center"><img src="docs/images/desktop-subtitles.png" alt="Subtitles window" width="760"></p>

- **Move it:** drag it anywhere. It remembers where you left it.
- **Make it wider:** drag its left or right edge. Its height follows the text.
- **Stop:** press **Stop** in the app, or the **✕** on the subtitles.
- **Choose the surah (optional):** it finds the surah by itself, but choosing it from the list makes the start faster.

The first words can take a few seconds to appear while it finds its place.

## Install and use: browser extension

Chrome does not let you install an extension from a downloaded file by double-clicking, so it takes a minute and four steps:

1. Download **Quran-Subtitles-Extension.zip** and extract it (right-click, **Extract All**). Keep the extracted folder; Chrome reads the extension from it.
2. Open `chrome://extensions` (in Edge: `edge://extensions`).
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose the extracted folder (the one that contains `manifest.json`).

Then click the puzzle icon in the toolbar and pin **Quran Subtitles**.

To use it: play a recitation in a tab, click the extension icon and press **Start listening**.

<p align="center"><img src="docs/images/extension-popup.png" alt="The extension popup" width="300"></p>

<p align="center"><img src="docs/images/extension-page.png" alt="Subtitles over a web page" width="760"></p>

- It reads the tab's title: if it names a surah (for example "Surah Al-Kahf"), the popup offers to use it, and a well-known reciter's name is shown on the subtitles. The reciter is only read from the title, never recognized by voice.
- Press **⧉** on the subtitles to move them into a small floating window that stays above other programs. Chrome does not allow transparency in that window, so its background is solid.
- Chrome may show a reminder about developer mode extensions when it starts. That is normal for extensions installed this way.
- It cannot listen to Chrome's own pages (new tab, settings) or the Chrome Web Store.

<p align="center"><img src="docs/images/extension-floating.png" alt="The floating window" width="760"></p>

## Make it yours

Open **Change the look** to pick a style, the highlight color, the text size and the background transparency, and to hide the next verse.

<p align="center"><img src="docs/images/themes.png" alt="Four built-in styles" width="100%"></p>

In the Windows app the background can be see-through:

<p align="center"><img src="docs/images/desktop-subtitles-transparent.png" alt="A see-through background" width="760"></p>

## How it works

```mermaid
flowchart LR
  A["Recitation playing<br/>on your computer"] -->|"the sound"| B["Quran Subtitles<br/>(listens in 0.1 s pieces)"]
  B --> C["Recognition model<br/>running on your CPU"]
  C -->|"surah · verse · word"| D["Subtitle window<br/>highlights the word"]
```

1. **Capture the sound.** The Windows app asks Windows for the sound your computer is playing. The extension asks Chrome for the sound of one tab.
2. **Recognize the words.** The sound is cut into short pieces and passed to a speech model made for Quran recitation ([Tilawa](https://github.com/yazinsai/tilawa)). It runs inside the app with ONNX Runtime and compares what it hears with the text of the Quran. It reports the surah, the verse and the word it believes you are on.
3. **Draw the subtitles.** The words of that verse come from the Quran text bundled with the app, in Hafs, with the Amiri Quran font. The app marks the finished words, the current word and the rest.

If the model is unsure, the subtitles stay where they were and say "Finding your place". They do not guess.

```mermaid
flowchart TB
  subgraph Extension
    P[popup] -->|"start"| BG[background]
    BG --> OFF["hidden page:<br/>tab sound + model"]
    OFF -->|"position"| ST[(shared storage)]
    ST --> CS["every web page:<br/>subtitles"]
  end
  subgraph Desktop["Windows app"]
    CT[control window] -->|"start"| MAIN[main process]
    MAIN --> ENG["hidden window:<br/>system sound + model"]
    ENG -->|"position"| MAIN
    MAIN --> OV["subtitle window"]
    MAIN --> CT
  end
```

## Privacy

- The sound is processed **on your computer**. It is never recorded or uploaded.
- The apps make **no network requests** while running. Everything they need is inside the download.
- The recognition engine can report anonymous usage counts to its authors. **That is turned off** in these apps.
- The apps store only your look settings, on your computer.

The extension asks for permission to run on all websites (to draw the subtitles anywhere) and to capture the audio of the tab you start it on (to listen).

## Limits

- **Hafs recitation only.** Other readings (qira'at) are not supported.
- Fast recitation (hadr) and children's voices are not supported well yet, according to the model's authors.
- Very noisy audio, or recitation over music or other speech, makes it lose its place.
- The words can trail the voice by a fraction of a second, and finding the first words can take a few seconds.
- The model runs on your processor. If you see "This computer is falling behind", close other heavy programs.
- This tool is a reading aid. It can make mistakes; check against a mushaf and learn recitation with a qualified teacher.
- Listening to the whole computer works on **Windows** only. macOS and Linux have the extension.
- Firefox and Safari are not supported.

## Build it yourself

You need [Node.js](https://nodejs.org) 20 or newer and Git.

```bash
git clone https://github.com/firassbenali/quran-subtitles.git
cd quran-subtitles
npm install
npm run prepare:assets      # gets the engine files and builds the listening pages

# Windows app
cd desktop
npm install
npm start                   # run it
npm run dist                # build the installer (run this on Windows)

# Extension: load the "extension" folder with Load unpacked
```

`npm run prepare:assets` must be run once after cloning, and again after changing `extension/src` or `desktop/src`.

To test without a speaker, run the app on a recording: `npm run selftest -- --test-audio=path/to/recitation.wav`.

### Project layout

| Folder | What is inside |
|---|---|
| `desktop/` | The Electron app: `main.js`, the control and subtitle windows in `ui/`, the listening page in `src/` |
| `extension/` | The Chrome extension: `manifest.json`, popup, background, the subtitle card in `content.js`, the listening page in `src/` |
| `shared/` | Code both use, and the recognition model |
| `scripts/` | `prepare.mjs` (build setup), `set-version.mjs` (release) |
| `.github/workflows/` | The automatic release build |

### Safety check
Scanned with VirusTotal:
- [Quran-Subtitles-Portable.exe](https://www.virustotal.com/gui/file/c57d64d0e3b470f5bdf993be2783163c1e6619cd0adad55d205921177c18692f/detection)


### Making a release

Push a version tag. GitHub builds everything and attaches it to a new release:

```bash
git tag v1.0.0
git push origin v1.0.0
```

## Credits and licenses

This project is released under the [MIT License](LICENSE).

It stands on other people's work, under their own licenses:

- **Recognition model and engine:** [Tilawa](https://github.com/yazinsai/tilawa). The model is licensed **CC BY 4.0** and is used unchanged.
- **Quran text:** [Tanzil](https://tanzil.net), Hafs, Uthmani.
- **Font:** Amiri Quran, SIL Open Font License.
- **Surah names:** [quran-json](https://github.com/risan/quran-json), CC BY 4.0.
- **Desktop shell:** [Electron](https://www.electronjs.org/). **Inference:** ONNX Runtime.

Details and license texts: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

# MGEN5340-Study-App
Personal app for studying for MGEN 5340. It was made with heavy use of Claude.

## Use it
- **Get the zip:** open [Releases](../../releases), download `MGEN5340_Study_App_vX.Y.Z.zip`, extract it, and double-click **START HERE - Open Study App.html**.
- **From a clone:** double-click `START HERE - Open Study App.html` in the repository folder.

Runs offline in Chrome, Edge or Firefox. Nothing is installed and nothing is sent anywhere.

## Layout
| Path | What it is |
|---|---|
| `START HERE - Open Study App.html` | Start page. Opens `app/index.html`; if opened from inside a zip, explains how to extract it. |
| `app/` | The app (vanilla JS, works from `file://`). Version in `app/content.js`, notes in `app/CHANGELOG.txt`. |
| `app/voronezh.css` | The Voronezh design tokens: fonts, colours (night and paper), spacing, shadows. See "How the styling works". |
| `app/style.css` | Every layout and component rule. Uses the tokens, never raw colours. |
| `build-scripts/` | Python scripts that build `app/data.js` and `app/ai.js` from the course files (kept outside the repo). |
| `build-scripts/ai/` | AI-written answers (`answers_*.py`) and the AI-reworded student work (`general_*.py`). |
| `build-scripts/dist_root/` | Files placed next to `app/` in the release zip. |
| `.github/workflows/release.yml` | Builds the release zip. |

## How the styling works
Since 1.3.0 the app uses **Voronezh**, Boris's design scheme. Three pieces, loaded in this order by `app/index.html`:

1. **`app/voronezh.css`** holds the tokens only: `@font-face` rules and CSS variables such as `--bg-ground`, `--ink`, `--rust`, `--shadow-hard`. Night values sit on `:root`; paper values override them when `<html>` has the class `paper`. It is generated from the design system's `tokens.json`, so to change a colour, change it there and regenerate (or edit this one file). Nothing else in the app has a hex colour.
2. **The bridge** at the top of `app/style.css` points the short names the rest of that file uses (`--bg`, `--panel`, `--accent`, `--n-cyan` ...) at Voronezh tokens. Rules use `--accent` for rust fills and `--link` for rust text, because plain rust is too dark to read as text on night grounds.
3. **The theme switch** is `app/theme.js`, loaded in `<head>` of `index.html` and `calc.html` so the right palette is there before the page draws. It reads `mgen5340.theme` (`auto`, `night` or `paper`) and toggles the `paper` class; the header button calls `cycleTheme()`. Izuch uses the same file.

Rules worth knowing before editing: the pixel face (`--f-display`) is only used at 16, 32 or 48px and never for long text; text colours are `--ink`, `--muted` or a `-text` token; objects you can press or that are selected carry a hard offset shadow (`--shadow-hard-xs/sm`, `--shadow-hard`, `--shadow-float`).

## Make a release
1. Set the version in `app/content.js` (`window.APP_VERSION`) and add an entry at the top of `app/CHANGELOG.txt`.
2. Commit, then tag and push: `git tag v1.2.1 && git push origin v1.2.1`.
3. GitHub Actions builds the zip and publishes it under Releases (versions with `-beta` are marked pre-release).

## Build pipeline
After `extract.py`, `imgocr.py`, `ocr.py` and `pdfs.py`: `mathfix/mathfix.py` → `headings.py` → `build_ai.py` → `build_data.py` (applies `generalize.py`) → `shrink_images.py`.
Needs the source material folder and the original-work dump (`build-scripts/ai/student_src.json`), which are kept out of this repository on purpose.

## Labels inside the app
- Maroon **AI** tag: answers written by AI (Claude), not by the instructor.
- **Generalized (AI)** tag: the student's graded work and grader feedback, lightly reworded and anonymized by AI.

## Credits
- **Inspired by [Nogon](https://github.com/asciimoo/nogon)** (formerly Hister) by asciimoo, "your own search engine". The look, the results-with-preview layout and the search query language of this app are modelled on Nogon. They were reimplemented from scratch for this offline app, and no Nogon code is used. Nogon is AGPL-3.0 licensed; go check it out.
- Bundled libraries: [KaTeX](https://katex.org) (MIT), [pdf.js](https://mozilla.github.io/pdf.js/) (Apache-2.0).
- Fonts: **PxPlus IBM VGA 8x14** by VileR, from [The Ultimate Oldschool PC Font Pack](https://int10h.org/oldschool-pc-fonts/), licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); the app ships a subset (`app/fonts/PxPlusIBMVGA8x14.woff2`), which is an adaptation and stays under CC BY-SA 4.0. **Iosevka, Iosevka Etoile and Iosevka Slab** by Belleve Invis, [SIL OFL 1.1](https://github.com/be5invis/Iosevka). Licence texts are in `app/fonts/`. The font licences do not change the licence of the app's code.
- Look: Voronezh, Boris's own design scheme.
- Search by meaning uses a word table built offline with [model2vec](https://github.com/MinishLab/model2vec) (MIT) and [wordfreq](https://github.com/rspeer/wordfreq) (CC BY-SA 4.0).
- Built with heavy use of Claude (Anthropic).

Private repository: it contains course material (instructor PDFs, reporting codes). Share the release zip, not the repository.

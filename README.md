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
| `build-scripts/` | Python scripts that build `app/data.js` and `app/ai.js` from the course files (kept outside the repo). |
| `build-scripts/ai/` | AI-written answers (`answers_*.py`) and the AI-reworded student work (`general_*.py`). |
| `build-scripts/dist_root/` | Files placed next to `app/` in the release zip. |
| `.github/workflows/release.yml` | Builds the release zip. |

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
- Bundled libraries: [KaTeX](https://katex.org) (MIT), [pdf.js](https://mozilla.github.io/pdf.js/) (Apache-2.0), fonts Outfit, Inter and Fira Code (SIL OFL).
- Search by meaning uses a word table built offline with [model2vec](https://github.com/MinishLab/model2vec) (MIT) and [wordfreq](https://github.com/rspeer/wordfreq) (CC BY-SA 4.0).
- Built with heavy use of Claude (Anthropic).

Private repository: it contains course material (instructor PDFs, reporting codes). Share the release zip, not the repository.

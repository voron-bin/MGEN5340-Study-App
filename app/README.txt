MGEN 5340 Mineral Evaluation - Study Database
==============================================
Version 1.3.1. See CHANGELOG.txt.

How to open
1. Unzip the whole folder (do not open anything from inside the zip).
2. Double-click "START HERE - Open Study App.html" (one folder up from this file).
   Opening app\index.html directly also works.
3. Everything runs offline in Chrome, Edge or Firefox. No internet, no installation.

What is inside
- Search: every past exam / quiz / lab question with the student's answer, the answer
  key and grader feedback, all module notes, lab instructions, readings, discussion posts,
  the formula sheet and calculators. Press "/" to jump to the search box.
- Search syntax (same idea as the nogon search engine):
    kriging variance          all words, any form (krige, kriged, kriging)
    "conditional bias"        exact phrase
    nugget -lab               exclude a word
    reserve OR resource       either word (also |), (PEA | PFS) groups
    variogra*                 wildcard (* any letters, ? one letter)
    title:lognormal           only titles (text: only body)
    type:question is:missed   type: question/page/formula/calc/bank/post/summary
    source:exam2  source:jorc topic:12  has:feedback  has:ocr  is:mine  is:ai
  Match menu: "words" (default, exact control), "words + meaning" or "meaning"
  (finds pages that use different words for the same idea; best with a few
  content words, e.g. "mistakes in the drill hole database").
  Results list on the left, preview on the right. Arrow keys or j/k move, Enter
  opens, Esc closes the preview. Abbreviations (OK, SK, SE, CI, PFS, QP...) expand.
- Saved: click the star on a question, formula, calculator, page or summary to
  bookmark it. Select text on those and pick a colour to highlight it (click a
  highlight to add a note or remove it). The Saved page lists everything.
- My files: add your own PDFs, Word, PowerPoint, text or HTML files. They are
  read in the browser, stored only in that browser on that computer, and searched
  with everything else (search source:mine to see only them). Export/Import moves
  the text to another browser or a classmate. Use Chrome or Edge.
- Reporting codes: JORC Code 2012, CIM Definition Standards 2014 and the SME Guide
  (2017, May 2021 update) are indexed page by page.
- Browse: by assignment, by module/topic, or by PDF (page-by-page text plus a link
  that opens the original PDF at that page).
- Missed & feedback: every question where points were lost or the grader commented.
- Formulas: restated formula sheet with worked examples and a t-table.
- Calculators: composite, tonnage, block model, ore revenue, metal equivalent,
  stats/CI, regression, IDW, grade-tonnage (normal and lognormal), variogram,
  ordinary/simple kriging solver, distance, unit conversion.
- Kriging playground (Tools): drag samples on a map and watch kriging weights,
  the estimate and the kriging variance change; presets show the screen effect,
  declustering, nugget, anisotropy and estimating beyond the range.
- Calculator button (or Alt+C): a floating calculator that stays open on top of any
  page. Drag it by its title bar, resize from the corner, dock it to the right side
  (the page reflows beside it), or pop it out into its own window (second monitor).
  Tabs: Calc (scientific + statistics, Phi, t-values, variograms, variables, tape),
  Course tools (all calculators above), Units (grade, mass, length, area, volume,
  density/tonnage factor, price), Notes (scratch pad saved in the browser).
  calc.html opens the calculator by itself.
- Topic pages: each starts with a summary card (big idea, fast answers, key numbers,
  and the mistakes from graded work to avoid).
- OCR: the scanned Rickard reading and the text inside figures/screenshots are
  searchable (marked as OCR; may contain small errors).
- Quiz: past exam/quiz/lab questions, a practice bank of new concept questions,
  and randomized calculation problems. Practice history stays in your browser.
  Spaced review: questions you miss come back after 10 minutes, ones you get
  right come back later and later (1, 2, 4, 8 days). "Review due only" drills them.

Files
- files/pdf  original course PDFs
- files/img  figures from quizzes, exams and labs
- files/notebook  your Python notebook (also viewable as text in Browse)
- lib/katex       KaTeX 0.16 (MIT), typesets the equations
- lib/pdfjs       pdf.js 3.11.174 (Apache 2.0), reads text from added PDFs
- fonts           Iosevka, Iosevka Etoile, Iosevka Slab (SIL Open Font License)
                  and PxPlus IBM VGA 8x14 (CC BY-SA 4.0); licence texts inside

Look and query language inspired by nogon (github.com/asciimoo/nogon). No nogon
code is included; the search engine (engine.js) was written for this app.

AI content (labels in the app)
- Maroon "AI" tag: answers written by AI (Claude) to example and reflection
  questions in the notes, labs and activities. Not from the instructor; may be wrong.
- "Generalized (AI)" tag: the student's graded work and grader feedback, lightly
  reworded and anonymized by AI for sharing. Scores are unchanged.
- Document pages now show section headings and a Contents list.

Credits
- Inspired by Nogon (formerly Hister) by asciimoo: https://github.com/asciimoo/nogon
  The look, the results-with-preview layout and the search query language are
  modelled on Nogon, reimplemented for this offline app (no Nogon code used).
- Look: Voronezh, Boris's design scheme. Fonts: PxPlus IBM VGA 8x14 by VileR
  (int10h.org, CC BY-SA 4.0, subset); Iosevka, Iosevka Etoile and Iosevka Slab
  by Belleve Invis (SIL OFL 1.1).
- KaTeX (MIT), pdf.js (Apache-2.0),
  model2vec (MIT) and wordfreq (CC BY-SA 4.0) for the search-by-meaning word table.

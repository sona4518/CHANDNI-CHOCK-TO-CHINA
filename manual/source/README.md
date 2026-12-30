# Rebuilding the CCTC illustrated guide

The distributable in this repository is [manual/CCTC-Guide.pdf](../CCTC-Guide.pdf). The web app uses the latest release download. The release job and both packaging scripts take that exact file and name it CCTC-Illustrated-Guide.pdf. Publish a single guide asset per release and keep historical app archives immutable. Do not attach a second PDF by hand.

## Rebuild on Windows

Start at the repository root. Use Node, Python with ReportLab, Pillow and pypdf, and the installed Segoe UI and Georgia fonts. For fresh screenshots install the project dependencies, Edge and Playwright Firefox and WebKit. The scripts use temporary guest profiles. Check each captured screen for personal information before publishing.

1. Run `npm ci` and `npm run research`. Create folders `qa`, `output/pdf` and `tmp/pdfs`. Use `node manual/source/capture.mjs` plus `node crossing.test.mjs`, `node compass.test.mjs` and `node manual/source/film.cjs` to recreate the illustrations inside qa. Use `node manual/source/film.cjs --art` for the three 8K compositions under manual/art. Stop on capture errors. Preview layouts do not certify physical devices.
2. Review the edition, date, URLs, outline order, page total, figure captions, names and package filenames in edition.py and the count in verify.py. Capture the same release candidate used in the guide. Run `python manual/source/edition.py` then `python manual/source/verify.py`.
3. Install the QR test reader using `npm install --prefix qa/qacheck jsqr pngjs`. Render with `pdftoppm -scale-to 1800 -png output/pdf/CCTC-Illustrated-Guide.pdf tmp/pdfs/page`. Run `node manual/source/decode.cjs` and review all pages. The script compares decoded URLs with PDF annotations. Check the destinations separately, including access restrictions for owners.
4. Run `python manual/source/student_review.py` to rebuild the worksheet. Install PyMuPDF (with widget-aware insert_pdf), Pillow, ReportLab and zxing-cpp. Generate current screenshots via tests/continuity.mjs and tests/visual-gate.mjs. Run `python manual/source/current_guides.py` to prepare all three guides under qa/manual160. The three introductory pages use Roman numbers so printed references continue to match the body. Verify page previews, links and form filling. Add the `publish` argument to copy the checked PDFs to manual/ and docs/guides/. Keep historical, dated reports separate.
5. Check version identifiers, update RELEASE.md and rebuild the site before committing. Keep scratch files, browser profiles and credentials private.

# Rebuilding the CCTC illustrated guide

The distributable in this repository is [manual/CCTC-Guide.pdf](../CCTC-Guide.pdf). The web app uses the latest release download. The release job and both packaging scripts take that exact file and name it CCTC-Illustrated-Guide.pdf. Publish a single guide asset per release and keep historical app archives immutable. Do not attach a second PDF by hand.

## Rebuild on Windows

Start at the repository root. Use Node, Python with ReportLab, Pillow and pypdf, and the installed Segoe UI and Georgia fonts. For fresh screenshots install the project dependencies, Edge and Playwright Firefox and WebKit. The scripts use temporary guest profiles. Check each captured screen for personal information before publishing.

1. Run `npm ci` and `npm run research`. Create folders `qa`, `output/pdf` and `tmp/pdfs`. Use `node manual/source/capture.mjs` plus `node crossing.test.mjs`, `node compass.test.mjs` and `node manual/source/film.cjs` to recreate the illustrations inside qa. Use `node manual/source/film.cjs --art` for the three 8K compositions under manual/art. Stop on capture errors. Preview layouts do not certify physical devices.
2. Review the edition, date, URLs, outline order, page total, figure captions, names and package filenames in edition.py and the count in verify.py. Capture the same release candidate used in the guide. Run `python manual/source/edition.py` then `python manual/source/verify.py`.
3. Install the QR test reader using `npm install --prefix qa/qacheck jsqr pngjs`. Render with `pdftoppm -scale-to 1800 -png output/pdf/CCTC-Illustrated-Guide.pdf tmp/pdfs/page`. Run `node manual/source/decode.cjs` and review all pages. The script compares decoded URLs with PDF annotations. Check the destinations separately, including access restrictions for owners.
4. Copy the approved PDF to manual/CCTC-Guide.pdf, check its SHA-256 and include it in the same commit as install.js and the regenerated docs. Update the Android version code, both native versions, the worker cache identifier, INSTALL.txt and RELEASE.md. Never publish the scratch files, app profiles or credentials.
5. After tagging, check the four package jobs, the web deployment and release manifest. Compare the SHA-256 of the downloadable PDF and the installed copies. Keep a copy of the tested guide and the tagged source in the handover folder.

The generator uses the approved portrait and landscapes already in the repository. Its colour and ink illustrations are vector paths. Preserve the white area around each QR code and the blue underlined text for navigation.

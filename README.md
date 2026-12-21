# CHANDNI-CHOCK-TO-CHINA

[Opening film](https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/?intro=1) · [Current illustrated PDF](https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA/releases/latest/download/CCTC-Illustrated-Guide.pdf) · [Guide production and checks](manual/source/README.md)

## Version 1.9.9

Opening films are on by default, including in browsers. Use Enable sound when prompted. In Settings, disable the opening with Continue and Yes, turn off. Skip only affects one showing.

Use Make Minimalist for three embroidered banners. The temple opens funding, the book and brush open Research Monitor, and the Great Wall opens Theme Explorer. To restore the full menu, choose Settings → Show Minimalist Control and switch it off in the menu.

Open Settings → App updates. Web installations check for a refreshed site. Save work and reload when ready. For Windows and Mac packages before 1.9.9, download the matching package once. Starting with 1.9.9, the desktop app checks the latest published GitHub release on launch and hourly. It verifies the web ZIP against the digest from GitHub and stages compatible interfaces for the next full launch. An offline start uses the last verified copy or the bundled interface. Native runtime changes, bundled offline guides and APKs require a new package. Keep an export of local work before changing packages.


Explore opens with Scholarship Opportunities, Research Monitor and Theme Explorer. Search across both destinations and the public research catalogue. Choose Make Minimalist in the menu to hide the exchange chart and secondary tools. To restore them, open Settings, choose Show Minimalist Control and switch it off in the menu. Personal files and notes stay outside global search.

The Open tab checks published deadlines. Check Source notices and Programme guides for undated calls and Closed for previous deadlines. Publication age alone never establishes closure.


See the [retention audit](manual/NOTICE-AUDIT.md) and [operator guide](manual/RECOVERY.md). Finder no longer has an age gate. Repeat scans retain distinct editions. Go to Details for evidence, institution follows and corrections. Use Manage this folder in My Activities for encryption, backups and local recovery.

[Open CCTC](https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/) · [Student review and worksheet](https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA/releases/latest/download/CCTC-Student-Review.pdf) · [Quick Start](https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA/releases/latest/download/CCTC-Quick-Start.pdf)

Use My Activities below Announcements after sign-in. Save reading history and shortlists in a private folder on this device. Removing a post hides only that version from your own view. Existing account applications remain separate. The proposed feed policy is on hold until community review and approval. TOP waits for twelve separate downward gestures and sufficient distance.

## Release history

### Version 1.4.0

The opening rotates among three original scenes. Each moves through Chinese, Japanese and Hinglish. If the browser pauses the music, tap the scene once. On Explore, three animated bars lead to Research Monitor, Theme Explorer and Deadline studio.

Student tools include scholarship screening, private document checks, supervisor profiles, language practice, an evidence notebook, alumni experiences and source checks. [China notices](https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/#tools/notices), [Book watch](https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/#tools/books) and [Chinese journals](https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/#tools/cnki) open directly. Search by the original title, save references and export them. Verify dates and requirements with the institution.

The 125-page illustrated guide includes all three opening sequences, student workflows, installation and handover. The web app uses the latest reference copy. A downloaded package contains the guide from its own release.

[Open Chandni Chowk to China (CCTC)](https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/) · [Download the complete source](https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA/archive/refs/heads/main.zip) · [Owner setup](SETUP.md) · [Illustrated field guide and handover PDF](manual/CCTC-Guide.pdf) · [Download apps](https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA/releases/latest)

Chandni Chowk to China (CCTC) helps students browse programmes, follow dated university announcements and track applications. Dashboard collects active deadlines, a device checklist and category suggestions. Guest notes stay in this browser. Signed-in notes sync to Supabase. Use Help to submit feedback and check its status. Editors can mark feedback resolved. Settings changes the theme, reading layout, motion, notifications and core navigation language. Keep the page open for local timers. For scheduled background notifications, sign in through the web app and register each device in Alerts & install. Export a calendar file from Details for a separate reminder.

## The campus update

Explore includes daily currency history and a two-way calculator. Frankfurter publishes reference rates. The app checks for updates every 30 minutes while visible and shows the date of the cached snapshot if offline. Updates and My applications have independent URLs. Use Settings → Tour for a five-step interactive introduction. Learn includes vocabulary practice, playback, recording, character tracing and timed vocabulary quizzes. Sanctuary provides a focus timer and interactive scenes. Open optional activities once online to cache their assets. See credits.txt for data provenance and licensing.

Apply rooms.sql after journey.sql on a fresh backend. On the existing Chandni project both have been applied. The editor checks alumni status independently before marking an individual post. The community board shows up to 150 recent contributions per destination. Saved headlines, study progress, checklist items and custom source bookmarks are local to the browser. Additional sources need manual checking. Browser support for voice, microphone and WebGL varies.

Run node build.mjs to mirror the public site. Run node test.mjs, node studio.test.mjs, node journey.test.mjs and node campus.test.mjs in sequence with Microsoft Edge available. The campus tests expect access to the daily rate service.

## Local use

Use Node 24 or newer. Run npm ci then npm start or double-click Start Radar.cmd on Windows. Open http://127.0.0.1:4187/ and leave the terminal open. The app uses Chandni's Supabase email login by default. Existing SQLite accounts remain separate. To use them locally, set radarPublishableKey to an empty string in your working copy and restart. Keep radar.sqlite private. Never expose the local server to the internet.

Run node test.mjs with Microsoft Edge installed and port 4187 free. Tests use a separate in-memory database.

## Hosted version

On a fresh, dedicated Supabase project run schema.sql, editor.sql and journal.sql once in that order. Set the project URL and browser publishable key in config.js. The existing Chandni project already has these tables. Use npm run bundle after changing cloud.js. Run node build.mjs and publish only docs over HTTPS. Test with node test.mjs and node studio.test.mjs sequentially. The second test checks access to the public feed and uses guest notes. Confirm email delivery and verified sign-in before inviting students.

## Editorial workflow

The Explore catalogue is maintained in app.js. Dated entries use the Beijing calendar and should be checked against the linked announcements. Two categories currently have no listings. Updates are separate. npm run refresh reads public notices from Peking University, Yenching Academy and Schwarzman Scholars, deduplicates links and headlines, retains at most one year and preserves the prior snapshot on total failure. Partial failures leave the affected source's last check unchanged. The server runs this on startup and every 12 hours. GitHub Actions schedules the same refresh at 02:17 and 14:17 UTC and commits updates.json when permissions allow. Browsers reload the snapshot every 15 minutes. A scheduled run depends on Actions being enabled. Source format changes may require selector updates. No paid AI or API key is used for discovery.

## Pages and editorial access

Run node build.mjs after changing frontend files and commit docs with the source. Pages serves docs on main. The hosted client reads updates.json from the public main branch to avoid waiting for a Pages rebuild after bot commits. The bundled copy is a fallback.

The Chandni database has editor.sql applied. Editor access requires a confirmed login with an address listed in radar_private.editors by the database owner. Keep the allowlist out of Git. Admin can prepare a listing from a notice, save a private draft, publish, edit or unpublish. The original built-in directory remains in app.js. Alerts appear inside the app. Signed-in read state is synced to Supabase, guest state stays on device. Active shortlists get reminders within 14 calendar days.

## Install and share CCTC

[Install on your device](https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/#install) · [Latest release](https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA/releases/latest) · [Setup instructions](INSTALL.txt)

Run `node platform.test.mjs` with Edge, Chrome and Playwright Firefox and WebKit installed. After running `node build.mjs`, commit the synced docs directory. Push a version tag such as `v1.0.0` to publish the web archive, shortcuts and QR through GitHub Actions. Update RELEASE.md for each version.

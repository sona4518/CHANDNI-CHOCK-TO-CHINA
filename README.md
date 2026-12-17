# CHANDNI-CHOCK-TO-CHINA

China Radar helps students browse programmes, follow dated university announcements and track applications.

## Local use

Use Node 24 or newer. Run npm ci then npm start or double-click Start Radar.cmd on Windows. Open http://127.0.0.1:4187/ and leave the terminal open. The app uses Chandni's Supabase email login by default. Existing SQLite accounts remain separate. To use them locally, set radarPublishableKey to an empty string in your working copy and restart. Keep radar.sqlite private. Never expose the local server to the internet.

Run node test.mjs with Microsoft Edge installed and port 4187 free. Tests use a separate in-memory database.

## Hosted version

Use a separate Supabase project for this app. Run schema.sql, configure the site and email redirect URLs for the deployed address, and set window.radarConfig in config.js to an object with url and key (publishable key only). Rebuild cloud.bundle.js with npm run bundle after changing cloud.js. Deploy only index.html, style.css, app.js, landscape.svg, cloud.bundle.js, config.js and updates.json. Use HTTPS. Test two confirmed accounts and cross-user isolation before inviting students. Configure production email delivery before opening registration at scale.

## Editorial workflow

The Explore catalogue is maintained in app.js. Dated entries use the Beijing calendar and should be checked against the linked announcements. Two categories currently have no listings. Updates are separate. npm run refresh reads public notices from Peking University and Schwarzman Scholars, deduplicates links and headlines, retains at most one year and preserves the prior snapshot on total failure. Partial failures leave the affected source's last check unchanged. The server runs this on startup and every 12 hours. GitHub Actions schedules the same refresh at 02:17 and 14:17 UTC and commits updates.json when permissions allow. Browsers reload the snapshot every 15 minutes. A scheduled run depends on Actions being enabled. Source format changes may require selector updates. No paid AI or API key is used for discovery.

## Pages and editorial access

Run node build.mjs after changing frontend files and commit docs with the source. Pages serves docs on main. The hosted client reads updates.json from the public main branch to avoid waiting for a Pages rebuild after bot commits. The bundled copy is a fallback.

The Chandni database has editor.sql applied. Editor access requires a confirmed login with an address listed in radar_private.editors by the database owner. Keep the allowlist out of Git. Admin can prepare a listing from a notice, save a private draft, publish, edit or unpublish. The original built-in directory remains in app.js. Alerts appear inside the app. Signed-in read state is synced to Supabase, guest state stays on device. Active shortlists get reminders within 14 calendar days.

# CHANDNI-CHOCK-TO-CHINA

China Radar helps students browse programmes, follow dated university announcements and track applications.

## Local use

Use Node 24 or newer. Run npm ci then npm start or double-click Start Radar.cmd on Windows. Open http://127.0.0.1:4187/ and leave the terminal open. This server only accepts loopback connections. Local accounts use email as an unverified identifier, scrypt password hashes and 24-hour sessions in radar.sqlite. Keep that file private, including when syncing a folder. Local accounts are independent from Supabase. Never expose the local server to the internet.

Run node test.mjs with Microsoft Edge installed and port 4187 free. Tests use a separate in-memory database.

## Hosted version

Use a separate Supabase project for this app. Run schema.sql, configure the site and email redirect URLs for the deployed address, and set window.radarConfig in config.js to an object with url and key (publishable key only). Rebuild cloud.bundle.js with npm run bundle after changing cloud.js. Deploy only index.html, style.css, app.js, landscape.svg, cloud.bundle.js, config.js and updates.json. Use HTTPS. Test two confirmed accounts and cross-user isolation before inviting students. Configure production email delivery before opening registration at scale.

## Editorial workflow

The Explore catalogue is maintained in app.js. Dated entries use the Beijing calendar and should be checked against the linked announcements. Two categories currently have no listings. Updates are separate. npm run refresh reads public notices from Peking University and Schwarzman Scholars, deduplicates links and headlines, retains at most one year and preserves the prior snapshot on total failure. Partial failures leave the affected source's last check unchanged. The server runs this on startup and every 12 hours. GitHub Actions schedules the same refresh at 02:17 and 14:17 UTC and commits updates.json when permissions allow. Browsers reload the snapshot every 15 minutes. A scheduled run depends on Actions being enabled. Source format changes may require selector updates. No paid AI or API key is used for discovery.

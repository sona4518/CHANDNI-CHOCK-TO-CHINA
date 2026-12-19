# CCTC 1.6.0  ·  Project handover

Use Git main and the latest release tag as the record of shipped changes. Preserve local work. Fetch origin, inspect git status, then fast-forward before a new release. Check this file and the release workflow after changing accounts. Keep credentials in the service that uses them. Payments remain off.

## Collection and editorial review

* The Research monitor workflow updates discoveries. Public scholarly archive runs a rotating 120-day search with a historical dispatch option. The last public run could not use an OpenAlex secret and stopped at HTTP 429. The owner has deferred this. Set OPENALEX_API_KEY as a repository Actions secret only when available. Run collection.yml manually and inspect authenticatedRequest, successful pages beyond page one and failures in catalogue.json.
* Campus and publication checks runs daily. See the status of each institution in Universities. The ROR sample was seeded with ror.mjs. Readable institutions, links, notices, outlets, ORCID leads and verified supervisors count different things. Keep every denominator separate. An observed publication month is a reminder cue only.
* The archive search and citation updates are samples. Check every award amount, application route, date, OCR match and change against an original notice. Human review is essential for Chinese tables, revoked notices, duplicate translations and author identity. Never represent unaudited matches as verified. Public WeChat links are taken from institutional announcements.
* CNKI, Wanfang and CQVIP licences have not been confirmed. Keep allowed personal exports on the user's device. No credentials or licence-restricted records belong in this repository. Obtain written permission and API documentation before any public ingest.
* Daily JSON is committed to the root and docs. A bot commit may not rebuild Pages immediately. Research desk → Workspace → Refresh public index fetches the raw files with a local fallback. Bundled downloads are release snapshots.

## Research alerts

The existing general notification service remains separate. Calendar reminders work without a backend. Research delivery is opt-in. This release includes the server source and client controls. Deployment and device delivery require independent checks.

1. Confirm delivery.sql and journey.sql are already installed. In a staging Supabase project review briefing.sql, change the function hostname if needed, and run the migration once. Keep service role and pulse token private.
2. Deploy briefing.ts as the entry point index.ts for the cctc-briefing Edge Function. Set verify_jwt to false only for this function. The internal scheduler uses the private pulse header validated before work. Do not expose that token to clients.
3. For email, configure RESEND_API_KEY and CCTC_FROM with a verified sender in Edge Function secrets. Supabase Auth SMTP alone does not send research digests. No external delivery credentials are bundled. For push, verify the existing delivery service and subscribed device first.
4. After a scheduled heartbeat, test Read preferences with an authorized account. Follow one topic and explicitly save the selected channels. Use a second account to confirm row isolation. Confirm a match from the previous UTC day, a single receipt per channel or device, and no repeats on retry. Disable both and check no further delivery. Monitor scheduler errors, rate limits and expiry. Test scale before expansion. Snapshot matching uses bibliographic title, author, DOI, organisation and publisher text. It reports counts only.
5. If rolling back, unschedule cctc-research-briefing and disable the function. Preserve account data. Restore the previous web tag and change the worker cache version.

## Build and validation

Run npm ci, npm run bundle, npm run research and node --test scholar.test.mjs discovery.test.mjs studio.test.mjs. Bundle library-source.js with esbuild as an IIFE named LocalRefs, then run node build.mjs. Use the release workflow for the signed Android APK and unsigned desktop packages. The guide source is manual/source/edition.py. It uses the local Windows font collection and captured UI art in qa. The complete printed guide is manual/CCTC-Guide.pdf. Do not publish a second guide in the same release.

The v1.6 development snapshot showed 655 ROR university entries, 89 notice leads, 479 books, 1,807 ORCID profiles, 12 publication changes and 12 circulars. These values evolve. Name collisions and subject false positives need review. Historical coverage, licensed feeds, direct publisher partnerships, official WeChat feeds, 25,000 articles, 2,000 books with 500 Chinese titles and 1,000 verified supervisors are still open. No claim of complete coverage. Test real-device OAuth, push and email separately.

Portrait movement uses a single textured WebGL mesh per portrait with pinned areas and spring forces. The original artworks remain illustrations. The 8K export refers to the still compositions. Animation depends on the device. Respect reduced motion and sound permission.

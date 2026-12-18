# CCTC research desk

Open #research/monitor or #research/themes. The host provides a native dialog, a lazy bundle and an account getter through launch.js. Both views share the same isolated shadow tree, filters, notes and journal index. Guests save on this device only. Signed-in users use private Supabase tables. The original language is preserved. OpenCC normalizes the search index only.

## Data

Run npm ci with Node 24, then node collect.mjs and node normalize.mjs. Run npm run research to type-check and bundle, node --test scholar.test.mjs for unit tests and node research.test.mjs for Edge, WebKit and Firefox with Playwright installed. Never publish research.tmp. The initial public snapshot was collected from Crossref and OpenAlex. The curated example is from [CJJC volume 47 issue 1](https://cjjc.ruc.edu.cn/CN/Y2025/V47/I1). Crossref can supply publisher abstracts whose rights remain with their owners. A missing day or month defaults to the first day of the period. Check the official record before citing.

The daily GitHub job runs at 01:20 UTC. International queries use China and a rolling 45-day publication window, up to 100 results per ISSN. The Chinese-language route requests the latest 50 OpenAlex entries per ISSN. A zero result does not imply the journal has no new publications. The journal list is curated, with an ISSN and title check before Crossref import. Neither inclusion nor a DOI certifies peer review. Indexing and peer review require independent checks. Administrators should verify publisher, ISSN, editorial board, peer review and corrections before moving a suggestion from review into journals.json. Never automatically follow a submitted URL.

For additional approved sources add a journal ID and provider to connectors.json. Use url for a trusted HTTPS RSS, Atom or OAI-PMH ListRecords page with DC metadata. For licensed CNKI, CQVIP, CSSCI and Wanfang exports use file pointing to an authorized normalized JSON array like curated.json. Include an external identifier or cnkiId and unique https URL per item. Only metadata cleared for redistribution may be committed. No credentials for private databases are bundled. Unsupported, missing or malformed records can be omitted. This feed is a discovery aid and is not a systematic review.

The classifier uses bilingual patterns and TF-IDF cosine similarity to high-confidence topic centroids. Scores are heuristics, not calibrated probabilities. Editors can replace labels. Full text search covers supplied titles, abstracts, author names, DOI and journal metadata. Review export drafts against the source and check names and punctuation.

## Supabase

research.sql is the applied migration. For a new environment rotate the SHA-256 verifier and set CCTC_RESEARCH_SYNC in GitHub Actions. This is a scoped import credential, never a service role key. POST /rest/v1/rpc/rs_catalog with a public apikey and JSON fields q, take (1–100), before_date and before_id. Pass the last row's published and id for the next descending page. The compact research.json powers offline browsing and cross-filter counts. rs_bookmarks and rs_alerts enforce ownership. rs_queue stores suggestions, rs_overrides accepts editor changes only. sync-db.mjs writes batches of 50 via rs_import. The digest is calculated on opening and covers the preceding 24 hours. No email or OS push is sent for research alerts.

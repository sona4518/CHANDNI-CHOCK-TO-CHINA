# Public notice retention review

Snapshot before the v1.9.7 collector change. Current totals are distinct editions within each file. A change in wording, evidence or metadata can account for a difference. The same notice can occur in several files.

Source | File versions checked | Current editions | Prior editions absent from this file | Absent across all four
---|---:|---:|---:|---:
discovery.json | 5 | 155 | 2 | 2
field.json | 2 | 156 | 6 | 6
portals.json | 15 | 601 | 0 | 0
updates.json | 15 | 50 | 8 | 8

## Review procedure

Run node notice-audit.mjs --history in a full clone. The local recovery list in qa/missing197.json includes the source file, original commit and public row. It stays out of the website. Compare the official document, intake and route. Check whether the revised record already covers the same event. Restore only reviewed entries from the named commit, using editions.merge, then run node notice-audit.mjs --check.

Previously, Finder used 185 days, some collectors 120 days, other ingestion paths 365 or 370 days and current-year limits. News also had a 180 item cap and a per-source cap. Missing historical rows cannot be attributed to a particular rule from counts alone. New runs compare all four local snapshots with HEAD before publication. This guard does not assess factual eligibility, missed source pages or content behind logins.

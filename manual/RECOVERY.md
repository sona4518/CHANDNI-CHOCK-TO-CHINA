# CCTC release and recovery notes

## A student's private folder

Sign in and open My Activities. Choose an empty folder on a private drive outside any sync service. Save a public notice and mark it read. Close the browser, reopen the same profile and reconnect if prompted. Inspect History. Try Mark read & remove and restore the same entry from Removed. Another round on the same link stays available.

Existing local JSON stays readable until the owner selects Manage this folder → Enable encryption. Use a long unique passphrase. A tab remembers the unlocked key until it closes, locks, switches profile or disconnects. Keep other tabs closed while changing protection. A lost passphrase cannot be reset. Earlier copies and downloaded backups retain their original protection. They may be readable by anyone with file access.

Download a backup before restoring, updating or clearing browser data. To recover from a broken file, leave it untouched. Choose a new empty folder, then Manage this folder → Restore backup. Use the profile that created it. Select the file and enter its passphrase if requested. Check the record and action counts before confirming replacement. An encrypted destination stays encrypted. Disconnecting a folder keeps the file. Do not share activity files with support.

## Data changes and old applications

Version 1 files are read without a rewrite on open. A save re-reads the latest file under a browser lock where supported. The writer checks the profile, structure and unique entry IDs. It will reject unreadable files. The optional envelope uses AES-GCM, random 96-bit nonces, a per-key random salt and 600,000 PBKDF2-SHA256 iterations. Test lock, wrong passphrase and recovery with a disposable folder before rollout. Sign-in does not back up the file.

Older URL-based applications can appear as Earlier application under My applications. Check the original route before creating a new stage. Old local activity entries remain in History. Previously removed items with ambiguous identities can appear again. Never transfer a removal to a newer intake by URL alone.

## Public updates

Every public notice collector should run `node notice-audit.mjs --check` before publishing. Any lost edition stops the job. Review the [historical comparison](NOTICE-AUDIT.md) before restoring a row. In Research desk open Universities, Sources and Changes for collection gaps, partial reads and correction signals. A retry does not guarantee access. Do not count failed pages as successful or editorially verified.

For a new announcement, add an item in bulletins.json with a new stable id, title and body. Reuse the ID for spelling fixes. Update the release field only for a new app version. Run node build.mjs to publish the same list in docs. First click records the IDs locally. Signed-in profiles also synchronise the ID list to account metadata when reachable. The app retries on return to the tab. It does not sync reading history. An offline copy can lag behind another device.

## Review responses

Keep consenting students' completed PDF worksheets in a private folder outside the project. Install pypdf locally. Run `python manual/source/feedback.py PRIVATE_INPUT_FOLDER NEW_OUTPUT.csv`. The tool reads four fields, skips blank or byte-identical files, reports incomplete forms and refuses to overwrite an existing CSV. It leaves all source files intact. Only exact A, B, C and D responses enter their respective counts. Review free text and missing forms with people. Never commit the responses. No tally activates a filter.

## Returning to a stable release

1. Pause the affected collector and keep the last valid public snapshot. Record its commit and the failed workflow. Keep credentials and local files out of Git.
2. Back up activity files and test recovery separately. A pre-encryption app cannot read encrypted files. Keep access to a compatible build. Do not turn off file protection or clear site data to recover an older interface.
3. For a broken web deployment, prepare a corrective commit from the last tested sources. Retain current compatible readers, activity format and all public data. Increment the worker cache key, rebuild docs and run the notice audit. Recheck login, offline reopen and source editions. Review the diff before pushing. Avoid force pushes and database resets.
4. For a desktop failure, use a compatible [previous release](https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA/releases) and verify its hash against its published checksum list. Windows builds are unsigned. A checksum does not authenticate a publisher.
5. Confirm the corrected asset and worker version on Pages. Re-enable the collector after a successful manual run. Keep the failed version and recovery findings in the release log.

# CCTC student workspace

Open the live site and choose Explore Japan or Explore China. Hide removes the Japan shortcut. Settings restores it. Dashboard checklists, word progress, destination and estimated costs are device data. Profile, application stages, notebook and Planner use the signed-in Supabase account. Shared browser sessions should always be signed out. Use My profile to change a name or illustration. Public discovery, privacy and support remain accessible without a profile.

## Release checks

Run npm ci, npm run bundle and node build.mjs. Run node test.mjs, node studio.test.mjs and node journey.test.mjs sequentially with Edge available. The journey test exercises onboarding with a stub, not a production user. Supply the deployed site URL as the first argument to the latter two scripts to exercise public flows. Increment the service worker cache version when changing the offline shell. Keep the first visit online. Only public static files are cached.

## Operations

The existing Chandni project has already applied journey.sql and delivery.sql after the base schema, editor and journal migrations. These are one-time migrations. The cctc-delivery Edge Function uses delivery.ts. GET returns only a public VAPID key. POST validates the scheduled job token held in a service-only table. Never export that table or publish service credentials. Check heartbeat and scheduled responses before debugging delivery. Each five-minute cycle handles up to 150 device subscriptions, oldest first. The current checks include new feed notices for one chosen destination and due Planner events across both. Calendar export remains available. A pending notification is not a guaranteed alarm.

For physical device testing, enable alerts in the installed app, test local display, add a task ten minutes ahead, close the app, and verify delivery after the next scheduled run. Disable alerts on the same device to unsubscribe. Check a second user cannot see private entries. Use Review to moderate community content and Help to handle reports. Approval is not identity verification.

The feed job polls ten official sources twice daily. Check Sources for stale checks. Keep guides distinct from dated applications. Matches use subject and degree text plus a funding preference, not formal eligibility. Atlas pins are schematic. Use the optional street map for a closer view. Living costs are entered by the user. Weather and maps depend on external services. Confirm provider terms and capacity before commercial scale-up.

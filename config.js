// Chandni chock to C supa only. Keep local accounts available until configured.
const radarProjectUrl = "https://xwjtxcltbmdbciqdhdcv.supabase.co";
const radarPublishableKey = "";
window.radarConfig = radarPublishableKey.startsWith("sb_publishable_")
  ? { url: radarProjectUrl, key: radarPublishableKey }
  : null;

// Only the browser-safe publishable key belongs here.
const radarProjectUrl = "https://xwjtxcltbmdbciqdhdcv.supabase.co";
const radarPublishableKey = "sb_publishable_pXhPItyWqVYEPlzny9Xc5A_JcKwfHMi";
window.radarConfig = radarPublishableKey.startsWith("sb_publishable_")
  ? { url: radarProjectUrl, key: radarPublishableKey }
  : null;

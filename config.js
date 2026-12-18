// Only the browser-safe publishable key belongs here.
const radarProjectUrl = "https://xwjtxcltbmdbciqdhdcv.supabase.co";
const radarPublishableKey = "sb_publishable_pXhPItyWqVYEPlzny9Xc5A_JcKwfHMi";
window.radarConfig = radarPublishableKey.startsWith("sb_publishable_")
  ? { url: radarProjectUrl, key: radarPublishableKey }
  : null;

window.cctcNative = ["appassets.androidplatform.net", "cctc.invalid"].includes(
  location.hostname,
);
window.cctcHome = "https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/";

// Android WebView does not handle <a download> for object URLs.
// The local shell presents the system picker. No storage permission is requested.
window.cctcSave = function (anchor) {
  if (location.hostname !== "appassets.androidplatform.net") {
    anchor.click();
    return;
  }
  const save = (payload) =>
    window.prompt(
      "cctc.document",
      JSON.stringify({ filename: anchor.download, data: payload }),
    );
  fetch(anchor.href)
    .then((res) => res.blob())
    .then((blob) => {
      if (blob.size > 4194304) throw Error("File too large");
      const reader = new FileReader();
      reader.onload = () => save(String(reader.result).split(",")[1]);
      reader.onerror = () => alert("Unable to read the prepared file.");
      reader.readAsDataURL(blob);
    })
    .catch(() =>
      alert(
        "This export is unavailable. Use a smaller selection or the web app.",
      ),
    );
};

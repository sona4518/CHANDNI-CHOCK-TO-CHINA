// Crossref public filters permit one in flight. Keep the slot through body reads.
// https://www.crossref.org/documentation/retrieve-metadata/rest-api/access-and-authentication/
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

function retryDelay(value, now, attempt) {
  const fallback = 2500 * (2 ** attempt);
  if (!value) return fallback;
  const ms = /^\d+$/.test(value) ? Number(value) * 1000 : Date.parse(value) - now;
  return Number.isFinite(ms) ? Math.max(fallback, ms) : fallback;
}

export function createJournalClient({ request = fetch, sleep = pause, now = Date.now } = {}) {
  let tail = Promise.resolve();
  let next = 0;
  async function query(url, xml) {
    for (let attempt = 0; ; attempt++) {
      const wait = next - now();
      // Defer the remaining queries to a later run for a long server hold.
      if (wait > 90000) throw Error("Source requested a longer pause");
      if (wait > 0) await sleep(wait);
      next = now() + 1100;
      let retry = true;
      try {
        const response = await request(url, {
          signal: AbortSignal.timeout(22000),
          headers: { "User-Agent": "CCTC/1.12 (+https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA)" },
        });
        if (response.ok) return await (xml ? response.text() : response.json());
        retry = [408, 429, 500, 502, 503, 504].includes(response.status);
        if (retry) next = Math.max(next, now() + retryDelay(response.headers.get("retry-after"), now(), attempt));
        await response.body?.cancel();
        if (response.status === 404) return null;
        throw Error(String(response.status));
      } catch (err) {
        if (!retry || attempt === 2) throw err;
        next = Math.max(next, now() + 2500 * (2 ** attempt));
      }
    }
  }

  return (url, xml = false) => {
    const result = tail.then(() => query(url, xml));
    tail = result.catch(() => {});
    return result;
  };
}

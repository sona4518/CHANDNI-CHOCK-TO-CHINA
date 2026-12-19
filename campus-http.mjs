import robots from "robots-parser";
const allow = (url, domain) =>
  url.protocol === "https:" &&
  !url.username &&
  !url.password &&
  !url.port &&
  (url.hostname === domain || url.hostname.endsWith("." + domain));
const bot = "CCTCResearch",
  rules = new Map();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export async function request(url, domain, policy = false) {
  for (let i = 0; i < 4; i++) {
    if (!allow(url, domain)) throw Error("Review redirect");
    if (!policy) {
      if (!rules.has(url.origin)) {
        let body = await request(new URL("/robots.txt", url), domain, true);
        rules.set(url.origin, robots(url.origin + "/robots.txt", body));
      }
      const r = rules.get(url.origin);
      if (r.isAllowed(url.href, bot) === false || r.getCrawlDelay(bot) > 5)
        throw Error("Site policy");
      await wait(Math.max(700, (r.getCrawlDelay(bot) || 0) * 1000));
    }
    const res = await fetch(url, {
      redirect: "manual",
      headers: {
        "user-agent":
          bot + "/1.6 (+https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA)",
      },
      signal: AbortSignal.timeout(8200),
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      await res.body?.cancel();
      url = new URL(res.headers.get("location"), url);
      continue;
    }
    if (policy && res.status === 404) return "";
    if (!res.ok) throw Error("HTTP " + res.status);
    if (Number(res.headers.get("content-length")) > 4e6)
      throw Error("Large page");
    let buf = [],
      size = 0;
    for await (const chunk of res.body) {
      size += chunk.length;
      if (size > 4e6) throw Error("Large page");
      buf.push(chunk);
    }
    const bytes = Buffer.concat(buf),
      text = new TextDecoder(
        /gbk|gb2312|gb18030/i.test(
          bytes.subarray(0, 2048).toString() + res.headers.get("content-type"),
        )
          ? "gb18030"
          : "utf8",
      ).decode(bytes);
    return policy ? text : { url, text, bytes };
  }
  throw Error("Multiple redirects");
}

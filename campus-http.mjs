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
export async function request(url, domain, policy = false, guide = false) {
  for (let pass = 0; ; pass++) {
    try {
      return await once(url, domain, policy, pass, guide);
    } catch (e) {
      if (
        pass ||
        !/Timeout|ECONNRESET|ETIMEDOUT|UND_ERR_CONNECT_TIMEOUT|HTTP 50[0234]/i.test(
          [e.name, e.message, e.cause?.code].join(" "),
        )
      )
        throw e;
      await wait(1650 + Math.random() * 600);
    }
  }
}
async function once(url, domain, policy, pass, guide = false) {
  // Allow larger official PDF guides only on the reviewed attachment path.
  const limit=guide && !policy && /\.pdf$/i.test(url.pathname) ? 12e6 : 4e6;
  for (let i = 0; i < 4; i++) {
    if (!allow(url, domain)) throw Error("Review redirect");
    if (!policy) {
      if (!rules.has(url.origin)) {
        let body = await once(new URL("/robots.txt", url), domain, true, pass);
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
          bot + "/1.7 (+https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA)",
      },
      signal: AbortSignal.timeout(limit>4e6 ? (pass ? 70000 : 40000) : (pass ? 24000 : 13500)),
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      await res.body?.cancel();
      url = new URL(res.headers.get("location"), url);
      continue;
    }
    if (policy && [404, 410].includes(res.status)) {
      await res.body?.cancel();
      return "";
    }
    if (!res.ok) throw Error("HTTP " + res.status);
    if (Number(res.headers.get("content-length")) > limit)
      throw Error("Large page");
    let buf = [],
      size = 0;
    for await (const chunk of res.body) {
      size += chunk.length;
      if (size > limit) throw Error("Large page");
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

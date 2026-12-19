import fs from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
export function write(file, obj) {
  const tmp = file + ".next";
  fs.writeFileSync(tmp, JSON.stringify(obj));
  fs.renameSync(tmp, file);
}
export function read(file, fallback = {}) {
  return fs.existsSync(file)
    ? JSON.parse(fs.readFileSync(file, "utf8"))
    : fallback;
}
export function doi(url = "") {
  let id = String(url)
    .trim()
    .replace(/^(?:https?:\/\/(?:dx\.)?doi.org\/|doi:\s*)/i, "")
    .toLowerCase();
  return /^10\.\d{4,9}\/[^\s<>"]+$/.test(id) ? id : "";
}
export const normalize = (s) =>
  String(s ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
export function unique(rows) {
  const ids = new Set(),
    texts = new Set(),
    out = [];
  for (let x of rows) {
    const t = normalize(x.title),
      id = doi(x.doi) || doi(x.url) || x.url;
    if (!t || !id) continue;
    const key = [t, x.date?.slice(0, 4), normalize(x.authors?.[0])].join("|");
    if (ids.has(id) || (texts.has(key) && t.length > 15)) continue;
    out.push(x);
    ids.add(id);
    texts.add(key);
  }
  return out;
}
export function safeMessage(e) {
  return /^(HTTP \d{3}|Malformed response|Rate limit|Free allowance reserved|Missing cursor|Invalid metadata)$/.test(
    e.message,
  )
    ? e.message
    : e.name === "TimeoutError"
      ? "Timeout"
      : "Request failed";
}
export async function get(
  url,
  {
    headers = {},
    timeout = 20000,
    attempts = 3,
    fetcher = fetch,
    onAttempt = () => {},
    wait = sleep,
  } = {},
) {
  for (let i = 0; i < attempts; i++) {
    onAttempt();
    let res;
    try {
      res = await fetcher(url, {
        headers,
        redirect: "error",
        signal: AbortSignal.timeout(timeout),
      });
    } catch (e) {
      if (i === attempts - 1) throw e;
    }
    if (res?.ok) return res;
    const code = res?.status,
      retry = res?.headers?.get("retry-after");
    const delay = retry
      ? /^\d+$/.test(retry)
        ? Number(retry) * 1000
        : Date.parse(retry) - Date.now()
      : 0;
    if (res) await res.body?.cancel();
    if (
      code &&
      (![408, 425, 429, 500, 502, 503, 504].includes(code) ||
        i === attempts - 1 ||
        delay > 30000)
    )
      throw Error("HTTP " + code);
    await wait(
      Math.max(
        delay || 0,
        (code === 429 ? 4000 : 800) * 2 ** i + Math.random() * 300,
      ),
    );
  }
}
export function budget(limit) {
  const daily = Number(limit?.daily_remaining_usd),
    cap = Number(limit?.daily_budget_usd);
  if (
    !Number.isFinite(daily) ||
    !Number.isFinite(cap) ||
    cap <= 0 ||
    daily < 0.025
  )
    return 0;
  return Math.max(0, Math.min(1, cap, daily) - 0.02);
}

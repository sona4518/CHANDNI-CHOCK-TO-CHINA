import { createClient } from "npm:@supabase/supabase-js@2.120.1";
import push from "npm:web-push@3.6.7";
const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST,GET,OPTIONS",
};
const reply = (data: unknown, status = 200) =>
  Response.json(data, { headers, status });
const safeEndpoint = (s: string) =>
  /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[\w-]+(?:\.[\w-]+)*\.notify\.windows\.com|web\.push\.apple\.com)\//.test(
    s,
  );
const tests = new Map<string, number>();
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return reply({});
  const table = db.from("cctc_delivery");
  const { data: cfg } = await table.select("*").eq("id", 1).single();
  if (!cfg) return reply({}, 503);
  if (req.method === "GET") return reply({ key: cfg.vapid?.publicKey });
  if (req.method !== "POST") return reply({}, 405);
  if (req.headers.get("x-pulse") !== cfg.token) {
    const token = req.headers
      .get("authorization")
      ?.match(/^Bearer (.+)$/i)?.[1];
    if (!token) return reply({}, 401);
    const {
      data: { user },
      error,
    } = await db.auth.getUser(token);
    if (error || !user) return reply({}, 401);
    const endpoint = (await req.json().catch(() => null))?.test;
    if (
      typeof endpoint !== "string" ||
      endpoint.length > 1700 ||
      !safeEndpoint(endpoint)
    )
      return reply({}, 400);
    const { data: d } = await db
      .from("cctc_devices")
      .select("keys")
      .eq("owner", user.id)
      .eq("endpoint", endpoint)
      .maybeSingle();
    if (!d) return reply({}, 403);
    const now = Date.now();
    for (const [id, until] of tests) if (until <= now) tests.delete(id);
    if (tests.has(user.id)) return reply({}, 429);
    tests.set(user.id, now + 60000);
    try {
      await push.sendNotification(
        { endpoint, keys: d.keys },
        JSON.stringify({
          body: "Your CCTC device is connected. Study alerts are ready.",
        }),
        {
          TTL: 300,
          timeout: 7000,
          vapidDetails: { subject: "mailto:xipetwell@gmail.com", ...cfg.vapid },
        },
      );
      return reply({ sent: 1 });
    } catch {
      return reply({ sent: 0 }, 502);
    }
  }
  const vapid = cfg.vapid || push.generateVAPIDKeys();
  const now = new Date().toISOString();
  const { error } = await table.update({ vapid, heartbeat: now }).eq("id", 1);
  if (error) return reply({}, 500);
  const { data: devices } = await db
    .from("cctc_devices")
    .select("*")
    .order("since")
    .limit(150);
  if (!devices) return reply({}, 503);
  if (!devices.length) return reply({ count: 0 });
  const feed = devices.some((d) => d.news)
    ? await fetch(
        "https://raw.githubusercontent.com/sona4518/CHANDNI-CHOCK-TO-CHINA/main/updates.json",
        { signal: AbortSignal.timeout(9000) },
      )
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null)
    : null;
  push.setVapidDetails(
    "mailto:xipetwell@gmail.com",
    vapid.publicKey,
    vapid.privateKey,
  );
  let sent = 0;
  for (let i = 0; i < devices.length; i += 10)
    await Promise.all(
      devices.slice(i, i + 10).map(async (d) => {
        const device = db.from("cctc_devices");
        try {
          if (!safeEndpoint(d.endpoint)) return;
          const { count, error } = d.tasks
            ? await db
                .from("cctc_plan")
                .select("id", { head: true, count: "exact" })
                .eq("owner", d.owner)
                .eq("done", false)
                .gt("due", d.since)
                .lte("due", now)
            : { count: 0, error: null };
          if (error) return;
          const fresh =
            d.news &&
            feed?.items?.filter(
              (x) =>
                (x.country || "CN") === d.country &&
                Date.parse(x.discovered) > Date.parse(d.since) &&
                Date.parse(x.discovered) <= Date.parse(now),
            ).length;
          if (count || fresh) {
            const body = [
              count && "Study reminders due · " + count,
              fresh && d.country + " updates · " + fresh,
            ]
              .filter(Boolean)
              .join(" | ");
            await push.sendNotification(
              { endpoint: d.endpoint, keys: d.keys },
              JSON.stringify({ body }),
              { TTL: 43200, timeout: 6000 },
            );
            sent++;
          }
          await device
            .update({ since: now })
            .eq("endpoint", d.endpoint)
            .eq("owner", d.owner);
        } catch (e) {
          if ([404, 410].includes(e.statusCode))
            await device.delete().eq("endpoint", d.endpoint);
        }
      }),
    );
  return reply({ sent, count: devices.length });
});

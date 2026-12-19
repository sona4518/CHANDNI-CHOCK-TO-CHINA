import { createClient } from "npm:@supabase/supabase-js@2.120.1";
import push from "npm:web-push@3.6.7";
const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);
const home = "https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/#field";
const base =
  "https://raw.githubusercontent.com/sona4518/CHANDNI-CHOCK-TO-CHINA/main/";
const safe = (url: string) =>
  /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[\w-]+(?:\.[\w-]+)*\.notify\.windows\.com|web\.push\.apple\.com)\//.test(
    url,
  );
Deno.serve(async (req) => {
  const pulse = req.headers.get("x-pulse");
  if (req.method !== "POST" || !pulse)
    return new Response(null, { status: 403 });
  const { data: cfg } = await db
    .from("cctc_delivery")
    .select("token,vapid")
    .eq("id", 1)
    .single();
  if (!cfg || pulse !== cfg.token) return new Response(null, { status: 403 });
  const key = Deno.env.get("RESEND_API_KEY"),
    from = Deno.env.get("CCTC_FROM"),
    now = new Date(),
    day = now.toISOString().slice(0, 10);
  const { count, error: checkError } = await db
    .from("desk_preferences")
    .select("owner", { count: "exact", head: true });
  if (checkError || count === null) return new Response(null, { status: 503 });
  async function finish(delivered: number, failed: number) {
    const { error } = await db.from("desk_status").upsert({
      id: 1,
      last_run: now.toISOString(),
      push_ready: !!cfg.vapid?.privateKey,
      email_ready: !!(key && from),
    });
    return Response.json(
      { delivered, failed },
      { status: error || failed ? 503 : 200 },
    );
  }
  if (!count) return finish(0, 0);
  const yesterday = new Date(+now - 86400000).toISOString().slice(0, 10);
  const records = new Map<string, string>();
  for (const file of [
    "research",
    "discovery",
    "field",
    "catalogue",
    "shelf",
    "portals",
    "updates16",
    "supplement",
  ]) {
    const response = await fetch(base + file + ".json", {
      signal: AbortSignal.timeout(12000),
    });
    if (file === "supplement" && response.status === 404) continue;
    if (!response.ok) return new Response(null, { status: 503 });
    const v = await response.json();
    for (const x of Array.isArray(v)
      ? v.flatMap((a) => a.notices || [])
      : [
          v.notices,
          v.notes,
          v.books,
          v.papers,
          v.articles,
          v.records,
          v.toc,
          v.changes,
          v.corrections,
        ].flatMap((a) => a || [])) {
      if ((x.seen || x.added || x.date)?.slice(0, 10) !== yesterday || !x.url)
        continue;
      records.set(
        x.url,
        [x.title, x.org, x.publisher, x.doi, x.authors?.join(" ")]
          .join(" ")
          .toLowerCase(),
      );
    }
  }
  await db
    .from("desk_dispatch")
    .delete()
    .lt(
      "delivery_day",
      new Date(+now - 14 * 86400000).toISOString().slice(0, 10),
    );
  let delivered = 0,
    failed = 0;
  for (let offset = 0; offset < 100000; offset += 100) {
    const { data: users, error } = await db
      .from("desk_preferences")
      .select("*")
      .order("owner")
      .range(offset, offset + 99);
    if (error) return new Response(null, { status: 503 });
    for (const user of users) {
      const terms = user.terms
        .filter((t: unknown) => typeof t === "string")
        .map((t: string) => t.trim().toLowerCase())
        .filter(Boolean);
      const count = [...records.values()].filter((s) =>
        terms.some((t: string) => s.includes(t)),
      ).length;
      if (!count) continue;
      const body =
        "CCTC · " +
        count +
        " matching records found on " +
        yesterday +
        ". Review the original sources in Research desk.";
      const owner = user.owner;
      async function once(channel: string, send: () => Promise<void>) {
        const claim = { owner, delivery_day: day, channel };
        const { error } = await db.from("desk_dispatch").insert(claim);
        if (error) {
          if (error.code !== "23505") failed++;
          return;
        }
        try {
          await send();
          delivered++;
        } catch {
          failed++;
          await db.from("desk_dispatch").delete().match(claim);
        }
      }
      if (user.email && key && from)
        await once("email", async () => {
          const {
            data: { user: u },
          } = await db.auth.admin.getUserById(owner);
          if (!u?.email_confirmed_at || !u.email) throw Error();
          const r = await fetch("https://api.resend.com/emails", {
            method: "POST",
            signal: AbortSignal.timeout(7000),
            headers: {
              Authorization: "Bearer " + key,
              "Content-Type": "application/json",
              "Idempotency-Key": "desk-" + owner + "-" + day,
            },
            body: JSON.stringify({
              from,
              to: [u.email],
              subject: "CCTC daily reading brief",
              text:
                body +
                "\n" +
                home +
                "\n\nTo stop, open Workspace in Research desk, clear Email and save your preferences.",
            }),
          });
          if (!r.ok) throw Error();
        });
      if (user.push && cfg.vapid?.privateKey) {
        const { data: devices, error } = await db
          .from("cctc_devices")
          .select("endpoint,keys")
          .eq("owner", owner)
          .eq("news", true);
        if (error) {
          failed++;
          continue;
        }
        for (const dev of devices)
          if (safe(dev.endpoint)) {
            const fingerprint = Array.from(
              new Uint8Array(
                await crypto.subtle.digest(
                  "SHA-256",
                  new TextEncoder().encode(dev.endpoint),
                ),
              ),
            ).join("-");
            await once("push-" + fingerprint, async () => {
              await push.sendNotification(
                dev,
                JSON.stringify({ body, desk: true }),
                {
                  TTL: 21600,
                  timeout: 7000,
                  vapidDetails: {
                    subject: "mailto:xipetwell@gmail.com",
                    ...cfg.vapid,
                  },
                },
              );
            });
          }
      }
    }
    if (users.length < 100) break;
  }
  return finish(delivered, failed);
});

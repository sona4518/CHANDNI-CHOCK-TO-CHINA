import { createClient } from "@supabase/supabase-js";
if (window.radarConfig) {
  const { url, key } = window.radarConfig,
    client = createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true },
    });
  window.cctcDB = client;
  function check(result) {
    if (result.error) throw result.error;
    return result.data;
  }
  window.radarStore = {
    async notes() {
      return check(
        await client
          .from("radar_notes")
          .select("id,title,body,updated_at")
          .order("updated_at", { ascending: false })
          .abortSignal(AbortSignal.timeout(18000)),
      );
    },
    async writeNote(note) {
      return check(
        await client
          .from("radar_notes")
          .upsert({ ...note, updated_at: new Date().toISOString() })
          .select()
          .single(),
      );
    },
    async eraseNote(id) {
      check(await client.from("radar_notes").delete().eq("id", id));
    },
    async sendFeedback(message) {
      check(await client.from("radar_feedback").insert({ message }));
    },
    async feedback() {
      return check(
        await client
          .from("radar_feedback")
          .select("id,message,created_at,resolved")
          .order("created_at", { ascending: false })
          .limit(100),
      );
    },
    async resolve(id, resolved) {
      check(
        await client.from("radar_feedback").update({ resolved }).eq("id", id),
      );
    },
    async providers() {
      const r = await fetch(url + "/auth/v1/settings", {
        signal: AbortSignal.timeout(8000),
        headers: { apikey: key },
      });
      if (!r.ok) throw Error("Authentication settings unavailable");
      return (await r.json()).external;
    },
    async google() {
      check(
        await client.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: window.cctcNative
              ? window.cctcHome
              : location.origin + location.pathname,
          },
        }),
      );
    },
    async forgot(email) {
      check(
        await client.auth.resetPasswordForEmail(email, {
          redirectTo: window.cctcNative
            ? window.cctcHome
            : location.origin + location.pathname,
        }),
      );
    },
    async change(password) {
      check(await client.auth.updateUser({ password }));
    },
    async posts() {
      return check(
        await client
          .from("radar_posts")
          .select("*")
          .order("updated_at", { ascending: false }),
      );
    },
    async publish(record) {
      return check(
        await client
          .from("radar_posts")
          .upsert({ ...record, updated_at: new Date().toISOString() })
          .select()
          .single(),
      );
    },
    async read(seen) {
      check(await client.from("radar_reads").upsert({ seen }));
    },
  };
  window.cloudAccount = async ({ action, email, password, id, stage }) => {
    if (action === "logout") {
      check(await client.auth.signOut());
      return {};
    }
    if (action === "signup") {
      const data = check(
        await client.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.cctcNative
              ? window.cctcHome
              : location.origin + location.pathname,
          },
        }),
      );
      if (!data.session)
        throw Object.assign(
          Error(
            "Open the confirmation email, then sign in here. Check spam if it takes a few minutes.",
          ),
          { code: "confirm_email" },
        );
    }
    if (action === "login")
      check(await client.auth.signInWithPassword({ email, password }));
    const user = check(await client.auth.getSession()).session?.user;
    if (!user) {
      if (action === "me") return {};
      throw Error("Sign in again.");
    }
    const table = client.from("applications");
    if (action === "save")
      check(
        await (stage
          ? table.upsert({ user_id: user.id, opportunity: id, stage })
          : table.delete().eq("opportunity", id).eq("user_id", user.id)),
      );
    const rows = check(
      await table.select("opportunity,stage").eq("user_id", user.id),
    );
    const [role, receipt] = await Promise.all([
      client.rpc("radar_editor"),
      client.from("radar_reads").select("seen").maybeSingle(),
    ]);
    return {
      editor: check(role) === true,
      seen: check(receipt)?.seen || [],
      uid: user.id,
      googleLinked: user.identities?.some((identity) => identity.provider === "google"),
      display: user.user_metadata?.full_name,
      name: user.email,
      records: Object.fromEntries(rows.map((x) => [x.opportunity, x.stage])),
    };
  };
  client.auth.onAuthStateChange((event) => {
    if (event === "PASSWORD_RECOVERY") window.radarRecovery = true;
    if (event === "SIGNED_OUT") window.dispatchEvent(new Event("radar-out"));
  });
}

import { createClient } from "@supabase/supabase-js";
if (window.radarConfig) {
  const { url, key } = window.radarConfig,
    client = createClient(url, key);
  function check(result) {
    if (result.error) throw result.error;
    return result.data;
  }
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
          options: { emailRedirectTo: location.origin + location.pathname },
        }),
      );
      if (!data.session)
        throw Error("Check your email to confirm your account, then sign in.");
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
    return {
      name: user.email,
      records: Object.fromEntries(rows.map((x) => [x.opportunity, x.stage])),
    };
  };
}

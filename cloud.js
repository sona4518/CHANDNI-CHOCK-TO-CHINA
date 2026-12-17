import { createClient } from "@supabase/supabase-js";
if (window.radarConfig) {
  const { url, key } = window.radarConfig,
    client = createClient(url, key);
  function check(result) {
    if (result.error) throw result.error;
    return result.data;
  }
  window.radarStore = {
    async posts(){
      return check(await client.from("radar_posts").select("*").order("updated_at",{ascending:false}))
    },
    async publish(record){
      return check(await client.from("radar_posts").upsert({...record, updated_at:new Date().toISOString()}).select().single())
    },
    async read(seen){
      check(await client.from("radar_reads").upsert({seen}))
    }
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
    const [role, receipt]=await Promise.all([client.rpc("radar_editor"),client.from("radar_reads").select("seen").maybeSingle()])
    return {
      editor:check(role)===true, seen:check(receipt)?.seen||[],
      name: user.email,
      records: Object.fromEntries(rows.map((x) => [x.opportunity, x.stage])),
    };
  };
}

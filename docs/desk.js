// Application countdown. No guessed closing hour, no transmission of personal plans.
(() => {
  const launch = document.createElement("button");
  launch.type = "button";
  launch.id = "deadlineOpen";
  launch.innerHTML =
    "<span>Deadline studio</span><span>Plan backwards · Export calendar　↗</span>";
  document.querySelector("#researchLaunch").after(launch);
  const dialog = document.createElement("dialog");
  dialog.id = "deadlineStudio";
  dialog.setAttribute("aria-labelledby", "deskTitle");
  document.body.append(dialog);
  const stages = [
    [30, "Check eligibility & request references"],
    [14, "Collect transcripts and translations"],
    [7, "Review statement and funding"],
    [2, "Submit early and keep the receipt"],
    [0, "Official cut-off"],
  ];

  const stamp = (date) =>
    date.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const line = (value) => {
    // RFC 5545 folds long UTF-8 lines at an octet boundary.
    const encoder = new TextEncoder();
    let out = "",
      length = 0;
    for (const char of value) {
      const bytes = encoder.encode(char).length;
      if (length + bytes > 75) {
        out += "\r\n ";
        length = 1;
      }
      out += char;
      length += bytes;
    }
    return out;
  };
  const escapeText = (s) =>
    s.replace(/([\\;,])/g, "\\$1").replace(/\r?\n/g, "\\n");
  const fmt = (zone, ms) =>
    new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(ms);
  const byId = (id) => dialog.querySelector("#" + id);
  function open() {
    const japan = place === "JP",
      zone = japan ? "Asia/Tokyo" : "Asia/Shanghai",
      city = japan ? "Tokyo" : "Beijing";
    const owner = trip.who(),
      region = place;
    const choices = guides()
      .filter((x) => x.date && x.date >= today())
      .sort((a, b) => a.date.localeCompare(b.date));
    const key = "deadline-studio-" + region;
    const plans = trip.pref(key, {});
    dialog.innerHTML = `
      <div class="deskArt ${japan ? "east" : ""}"><button id="deskClose" aria-label="Close deadline studio">×</button><small>APPLICATIONS　/　${city.toUpperCase()}</small><h2 id="deskTitle">Deadline studio</h2>Build a schedule from your official closing time.</div>
      <div class="deskBody">
      <label>Programme<select id="deskCourse"></select></label>
      <div id="deskInfo"></div>
      <div class="deskColumns"><label>Closing date<input id="deskDate" type="date" min="2000-01-01" max="2100-12-31" required></label><label>Closing time in ${city}<input id="deskTime" type="time" required></label></div>
      <p>Use the hour in the notice, converted to ${city} time. Check the campus, funding round and time zone first.</p>
      <div id="deskClock" role="status"></div>
      <label>My submission target<select id="deskLead"><option value="1">1 day early</option><option value="2">2 days early</option><option value="3">3 days early</option><option value="5">5 days early</option></select></label>
      <div class="studyCue" id="deskCue" role="status"></div><div id="deskPlan"></div>
      <button type="button" class="solid" id="deskFile" disabled>Export future dates (.ics) ↓</button>
      <button type="button" id="deskReset">Reset this plan</button>
      <p>Saved in this browser. Import the file into your calendar. If the deadline changes, replace old events manually.</p></div>`;
    const course = byId("deskCourse"),
      date = byId("deskDate"),
      time = byId("deskTime"),
      clock = byId("deskClock"),
      plan = byId("deskPlan"),
      file = byId("deskFile");
    course.add(new Option("Custom deadline", ""));
    choices.forEach((x, i) =>
      course.add(new Option(x.title + " · " + x.org, String(i))),
    );
    let selected, record, id;
    const lead = byId("deskLead"),
      cue = byId("deskCue");
    const timeline = () =>
      stages.map(([d, label]) => [d === 2 ? Number(lead.value) : d, label, d]);
    lead.onchange = () => {
      record.lead = lead.value;
      save();
      draw();
    };
    function advise(at) {
      const open = timeline()
        .slice(0, -1)
        .filter(([, , id]) => !record.done.includes(id));
      const behind = open.filter(
        ([n]) => at - n * 86400000 <= Date.now(),
      ).length;
      const meter = document.createElement("progress");
      meter.max = 4;
      meter.value = 4 - open.length;
      meter.ariaLabel = "Preparation progress";
      cue.replaceChildren(
        meter,
        document.createTextNode(
          " " +
            meter.value +
            "/4 prepared · " +
            (at <= Date.now()
              ? "Closed. Check the next intake."
              : !open.length
                ? "Keep your receipt and check the portal for updates."
                : (behind ? behind + " due now · " : "Next · ") +
                  open[0][1] +
                  " · Personal target in " +
                  city +
                  " · " +
                  fmt(zone, at - Number(lead.value) * 86400000)),
        ),
      );
    }
    function save() {
      if (owner !== trip.who() || region !== place) {
        dialog.close();
        return;
      }
      plans[id] = record;
      trip.savePref(key, plans);
    }
    function select() {
      selected = course.value === "" ? null : choices[Number(course.value)];
      id = "item:" + String(selected?.id ?? "manual");
      record = plans[id] || { date: selected?.date || "", time: "", done: [] };
      lead.value = record.lead || "2";
      date.value = record.date;
      time.value = record.time;
      const info = byId("deskInfo");
      info.replaceChildren();
      if (selected && /^https:\/\//i.test(selected.url)) {
        const link = document.createElement("a");
        link.textContent = "Verify the official notice ↗";
        link.href = selected.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        info.append(link);
      }
      draw();
    }
    function cutoff() {
      if (!date.checkValidity() || !time.checkValidity()) return NaN;
      return Date.parse(
        date.value + "T" + time.value + (japan ? "+09:00" : "+08:00"),
      );
    }
    function draw() {
      const at = cutoff();
      plan.replaceChildren();
      cue.replaceChildren();
      file.disabled = !(at > Date.now());
      if (!Number.isFinite(at)) {
        clock.textContent = "Enter a date and time to see all three clocks.";
        return;
      }
      const local = Intl.DateTimeFormat().resolvedOptions().timeZone;
      clock.textContent =
        city +
        " · " +
        fmt(zone, at) +
        "\nNew Delhi · " +
        fmt("Asia/Kolkata", at) +
        "\n" +
        (local || "This device") +
        " · " +
        fmt(local, at);
      if (file.disabled) clock.textContent += "\nThis deadline has passed.";
      advise(at);
      timeline().forEach(([offset, label, days]) => {
        const atStage = at - offset * 86400000;
        const item = document.createElement("label"),
          check = document.createElement("input"),
          info = document.createElement("span"),
          description = document.createElement("small");
        check.type = "checkbox";
        check.checked = record.done.includes(days);
        check.onchange = () => {
          record.done = check.checked
            ? [...record.done, days]
            : record.done.filter((x) => x !== days);
          save();
          advise(at);
        };
        description.textContent =
          (atStage <= Date.now() ? "Past · " : "") +
          city +
          " · " +
          fmt(zone, atStage);
        info.append(label, description);
        item.append(check, info);
        plan.append(item);
      });
    }
    file.onclick = () => {
      const at = cutoff(),
        now = Date.now();
      if (!(at > now)) return draw();
      const lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//CCTC//Deadline studio//EN",
        "CALSCALE:GREGORIAN",
      ];
      for (const [days, label] of timeline()) {
        const when = at - days * 86400000;
        if (when <= now) continue;
        const uid =
          encodeURIComponent(id) + "-" + region + "-" + days + "-" + at;
        lines.push(
          "BEGIN:VEVENT",
          "UID:" + uid + "@cctc",
          "DTSTAMP:" + stamp(new Date(now)),
          "DTSTART:" + stamp(new Date(when)),
          "SUMMARY:" +
            escapeText(
              label + " • " + (selected?.title || city + " application"),
            ),
          "DESCRIPTION:" +
            escapeText(
              selected?.url || "Check the original notice for changes.",
            ),
          "END:VEVENT",
        );
      }
      lines.push("END:VCALENDAR", "");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([lines.map(line).join("\r\n")], {
          type: "text/calendar;charset=utf-8",
        }),
      );
      a.download = "CCTC-" + region + "-" + date.value + ".ics";
      window.cctcSave(a);
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    };
    course.onchange = select;
    byId("deskReset").onclick = () => {
      if (owner !== trip.who() || region !== place) {
        dialog.close();
        return;
      }
      delete plans[id];
      trip.savePref(key, plans);
      select();
    };
    time.onchange = date.onchange = () => {
      record = {
        date: date.value,
        time: time.value,
        lead: lead.value,
        done: record.done,
      };
      save();
      draw();
    };
    byId("deskClose").onclick = () => dialog.close();
    select();
    dialog.showModal();
  }
  launch.onclick = open;
  window.addEventListener("radar-out", () => {
    dialog.close();
    dialog.replaceChildren();
  });
})();

import { chromium, webkit, firefox } from "playwright";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const server = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, PORT: 4288, RADAR_DB: ":memory:" },
});
await new Promise((r) => server.stdout.once("data", r));
try {
  for (let [e, w] of [
    [chromium, 1280],
    [webkit, 390],
    [firefox, 820],
  ]) {
    const b = await e.launch(e === chromium ? { channel: "msedge" } : {});
    try {
      let p = await b.newPage({
        viewport: { width: w, height: 850 },
        serviceWorkers: "block",
      });
      p.setDefaultTimeout(30000);
      p.on("pageerror", console.error);
      p.on("console", (m) => {
        if (m.type() === "error") console.log(m.text().slice(0, 140));
      });
      await p.goto((process.argv[2] || "http://127.0.0.1:4288/") + "#field", {
        waitUntil: "domcontentloaded",
      });
      await p.waitForSelector("#fdTabs button");
      for (const tab of [
        "Briefing",
        "Dossiers","WeChat","Universities","Access","Supervisors","Repository",
        "Outlets",
        "Profiles",
        "Changes",
        "Circulars",
        "Private",
        "Notices",
        "Cycles",
        "Books",
        "Upcoming",
        "Deadlines",
        "Issues",
        "Authors",
        "Topics",
        "Sources",
        "Library",
        "Matrix",
      ]) {
        await p.locator("#fdTabs").getByText(tab, { exact: true }).click();
        console.log(e.name(), tab, await p.locator("#fdCount").textContent());
        if (e === chromium && process.env.CCTC_CAPTURE)
          await p.screenshot({ path: "qa/guide-fd" + tab + ".png" });
        if (tab === "Private") {
          await p.click("#localFile summary");
          for (let [ext, src] of [
            ["txt","RT Journal Article\nT1 Sample private paper\nYR 2025"],
            ["ris", "TY  - JOUR\nTI  - Sample private paper\nER  -"],
            ["bib", "@article{A,title={Sample private paper},author={Smith}}"],
            ["csv", "题名,作者\nSample private paper,李"],
          ]) {
            console.log(ext);
            await p.setInputFiles("#localFile input", {
              name: "test." + ext,
              mimeType: "text/plain",
              buffer: Buffer.from(src),
            });
            await p.getByText("Read file", { exact: true }).click();
            await p
              .locator("#fdRows")
              .getByText("Sample private paper")
              .first()
              .waitFor({ timeout: 4000 });
            assert(
              !(await p.evaluate(() => JSON.stringify(localStorage))).includes(
                "Sample private paper",
              ),
            );
            await p.getByText("Clear private records", { exact: true }).click();
            assert.equal(
              await p
                .locator("#fdRows")
                .getByText("Sample private paper")
                .count(),
              0,
            );
          }
          await p.click("#localFile summary");
        }
        if (tab === "Library") {
          await p.fill("#fdSearch", "2025年中国的传播学研究");
          await p.locator("#fdRows").getByRole("button",{name:"Save to matrix",exact:true}).first().click();
        }
        if (tab === "Matrix") {
          await p.locator("#fdRows textarea").first().fill("Test");
          await p.locator("#fdFormat").selectOption("CSV");
          let dl = p.waitForEvent("download");
          await p.click("#fdExport");
          assert((await dl).suggestedFilename().endsWith(".csv"));
        }
        assert(
          await p
            .locator("#fieldDesk")
            .evaluate((d) => d.scrollWidth <= d.clientWidth + 2),
        );
      }
    } finally {
      await b.close();
    }
  }
} finally {
  server.kill();
}

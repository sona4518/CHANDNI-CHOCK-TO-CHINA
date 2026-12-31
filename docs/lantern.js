// Two independent, device-local puzzle trails. No answers go to the server.
(() => {
  const sets = {
    login: [
      [
        "The crowded coop",
        "A Chinese heads-and-feet puzzle. 35 chickens and rabbits have 94 feet altogether. How many rabbits?",
        12,
        "35 pairs use 70 feet. Each rabbit adds two more.",
      ],
      [
        "Sun Zi’s soldiers",
        "The smallest positive number leaves 2 when divided by 3, 3 when divided by 5 and 2 when divided by 7. What is it?",
        23,
        "Try 2, 9, 16 and 23. Only 23 meets all three tests.",
      ],
      [
        "The empty fort",
        "A general opens the gates to look fearless. The enemy retreats. What can you conclude?",
        [
          "The fort had troops",
          "The bluff may have worked",
          "The fort was empty",
        ],
        "The retreat tells us about the enemy’s decision, not what lay inside.",
        1,
      ],
      [
        "Tangram table",
        "In a classic seven-piece Chinese tangram, how many pieces are triangles?",
        5,
        "Two large, one medium and two small. The other two are a square and a parallelogram.",
      ],
      [
        "Han Fei’s shop",
        "A spear pierces every shield. A shield stops every spear. Both claims are universal. What if they meet?",
        ["Spear wins", "Shield wins", "Both claims cannot hold"],
        "A single encounter cannot both pierce and fail to pierce.",
        2,
      ],
      [
        "The Lo Shu square",
        "Each row totals 15. Fill the centre of the middle row. 4 9 2  /  3 ? 7  /  8 1 6",
        5,
        "15 minus 3 minus 7 leaves 5.",
      ],
      [
        "Lo Shu lanterns",
        "A festival lantern lights up at the Lo Shu row total of 15. Select every pair that will light it.",
        ["4 + 11", "6 + 8", "7 + 8", "9 + 7", "3 + 12"],
        "The magic row total is 15. Four plus eleven, seven plus eight and three plus twelve all work.",
        [0, 2, 4],
      ],
      [
        "Cao Chong’s elephant",
        "An elephant stands in a boat. You mark the waterline. What next to weigh it without a giant scale?",
        [
          "Measure its trunk",
          "Replace it with stones to the mark, then weigh them",
          "Count ripples",
        ],
        "The same boat at the same waterline displaces the same weight of water.",
        1,
      ],
      [
        "One stroke",
        "In a character riddle, put one horizontal stroke through the middle of 日 (sun). Which character appears?",
        ["目", "田", "口"],
        "The extra line makes 目, meaning eye.",
        0,
      ],
      [
        "The last stone",
        "Take 1, 2 or 3 Go stones per turn. Last stone wins. From 13 stones, how many should you take first for a guaranteed win?",
        1,
        "Leave 12 and then make each pair of moves total four.",
      ],
    ],
    install: [
      [
        "Monkeys at breakfast",
        "Three chestnuts in the morning and four at night become four in the morning and three at night. How many extra per day?",
        0,
        "Zhuangzi’s monkeys cheer for a change in timing. The snack budget survives.",
      ],
      [
        "Tian Ji’s race",
        "Your horses score 8, 6, 4. Your rival races 9, 7, 5 in that order. Pick your order to win twice.",
        ["8, 6, 4", "4, 8, 6", "6, 4, 8"],
        "Sacrifice the first race. Then 8 beats 7 and 6 beats 5.",
        1,
      ],
      [
        "The vanished coin",
        "Three travellers at a Hangzhou tea inn pay 30 yuan. The inn keeps 25, the porter keeps 2 and returns 3. What did the guests pay in total after refunds?",
        27,
        "The porter’s two are already inside the 27.",
      ],
      [
        "The butterfly dream",
        "Zhuangzi dreams he is a butterfly. Could the butterfly be dreaming it is Zhuangzi? Which question does the story raise?",
        [
          "How long butterflies sleep",
          "Who invented silk",
          "How can we distinguish dreaming from waking?",
        ],
        "A vivid experience alone may not settle which world is real.",
        2,
      ],
      [
        "The lantern bridge",
        "At the Suzhou Lantern Festival, at most two people cross a narrow bridge at once at the slower walker’s pace. They take 1, 2, 5 and 10 minutes. One lantern travels with them. Minimum minutes for all four?",
        17,
        "1 and 2 cross, 1 returns, 5 and 10 cross, 2 returns, 1 and 2 cross.",
      ],
      [
        "Mooncake boxes",
        "All three labels are wrong. One box is lotus only, one bean only and one mixed. Where should you draw a single cake to identify all boxes?",
        ["Lotus", "Mixed", "Bean"],
        "The mixed label must hide a pure box. The other wrong labels settle the rest.",
        1,
      ],
      [
        "The teahouse",
        "Five Yixing teapots fill five cups in five seconds. With the same flow per pot, how many seconds for 100 pots to fill 100 cups?",
        5,
        "Every pot still fills just one cup.",
      ],
      [
        "Go board",
        "Which of these squares can be drawn along the lines of a standard 19 by 19 intersection Go board? Count lengths in gaps.",
        ["1 × 1", "9 × 9", "18 × 18", "19 × 19", "20 × 20"],
        "Nineteen intersections span only eighteen gaps.",
        [0, 1, 2],
      ],
      [
        "Hui Shi’s disappearing rod",
        "A rod is one metre long. Each day half of what remains is removed. After three days how many millimetres remain?",
        125,
        "Start with 1000 mm. The successive lengths are 500, 250 and 125.",
      ],
      [
        "The white horse",
        "A gate admits horses. An owner argues that ‘white horse’ and ‘horse’ mean different things. Does this prove the animal is no horse?",
        [
          "No, a narrower category can still belong to a wider one",
          "Yes, colour changes the species",
          "Only on market days",
        ],
        "A word puzzle inspired by Gongsun Long. Different descriptions can apply to one animal.",
        0,
      ],
    ],
  };
  const modal = document.createElement("dialog");
  modal.id = "lantern";
  modal.setAttribute("aria-labelledby", "lanternTitle");
  document.body.append(modal);
  const key = (k) => "cctc.lantern.v1." + k;
  const memory = {};
  function scores(k) {
    try {
      return (
        JSON.parse(localStorage.getItem(key(k)) || "null") || memory[k] || {}
      );
    } catch {
      return memory[k] || {};
    }
  }
  function count(k) {
    return sets[k].filter((_, i) => scores(k)[i]?.score >= 80).length;
  }
  const native = () => !!(window.cctcNative || window.cctcIOS);
  const signed = () => !!(account.uid || account.name) && (!window.cloudAccount || account.googleLinked === true);
  const kind = () => (signed() ? (native() ? "" : "install") : "login");
  let current = "",
    due = 0;
  function reset() {
    current = kind();
    due = Date.now() + (current === "login" ? 120000 : 300000);
  }
  const add = (tag, text, parent = modal) => {
    const n = document.createElement(tag);
    n.textContent = text;
    parent.append(n);
    return n;
  };
  function action(text, fn, parent = modal) {
    const b = add("button", text, parent);
    b.type = "button";
    b.onclick = fn;
    return b;
  }
  function heading(title, k) {
    modal.replaceChildren();
    const h = add("header", "");
    action("×", () => modal.close(), h).setAttribute(
      "aria-label",
      "Close for now",
    );
    add(
      "small",
      k === "login" ? "灯谜   /   Lantern garden" : "月光   /   Moon gate",
      h,
    );
    const t = add("h2", title, h);
    t.id = "lanternTitle";
    t.tabIndex = -1;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
    t.focus();
  }
  function offer(k) {
    const login = k === "login";
    heading(login ? "Keep your progress" : "Take CCTC with you", k);
    add(
      "p",
      login
        ? "Continue with Google to complete your profile and personalise CCTC. This reminder repeats every two minutes until your Google account is connected."
        : "Download a dedicated app for Windows, Mac or Android, or see the iPhone and iPad options.",
    );
    action(login ? "Continue with Google" : "Choose your device", () => {
      modal.close();
      if (login) {
        if(window.googleAvailable && !account.name) {showAuth();document.getElementById("google").click();}
        else {
          showAuth();
          if(account.name) document.getElementById("info").textContent+=" · Save your work, sign out and choose Continue with Google using the same email.";
        }
      }
      else window.showInstall();
    }).className = "solid";
    if (!login) add(
      "p",
      "Prefer to stay here? Solve 7 of 10 puzzles in any order to stop this reminder in this browser or app. You can retry missed puzzles.",
    );
    action((login ? "Play for fun · " : "Play the puzzles · ") + count(k) + (login ? "/10" : "/7"), () =>
      play(k, 0),
    ).className = "lanternPlay";
    action("Later · " + (login ? "2" : "5") + " min", () => modal.close());
  }
  function play(k, i) {
    const [name, prompt, answers, why, correct] = sets[k][i];
    const saved = scores(k)[i],
      won = count(k);
    heading(name, k);
    add(
      "p",
      k==="login" ? won+"/10 solved · Connect Google to stop sign-in reminders." : won >= 7
        ? "✓ Reminder off here · " + won + "/10 solved"
        : "Solve 7 to silence this reminder · " + won + "/7",
    );
    const nav = add("nav", "");
    nav.setAttribute("aria-label", "Choose a puzzle");
    sets[k].forEach((x, j) => {
      const b = action(
        (scores(k)[j] ? "✓ " : "") + (j + 1),
        () => play(k, j),
        nav,
      );
      b.setAttribute("aria-pressed", String(j === i));
      b.title = x[0];
    });
    const form = add("form", ""),
      q = add("fieldset", "", form);
    add("legend", prompt, q);
    const multi = Array.isArray(correct),
      numeric = typeof answers === "number";
    const inputs = [];
    if (numeric) {
      const n = add("input", "", q);
      n.type = "number";
      n.step = "1";
      n.required = true;
      n.setAttribute("aria-label", "Your answer");
      n.value = saved?.answer ?? "";
      inputs.push(n);
    } else {
      if (multi)
        add(
          "small",
          "Select all that apply. Get at least 4 of 5 choices right.",
          q,
        );
      answers.forEach((a, j) => {
        const l = add("label", "", q),
          n = add("input", "", l);
        n.type = multi ? "checkbox" : "radio";
        n.name = "choice";
        n.checked = !!saved?.answer.includes(j);
        inputs.push(n);
        l.append(a);
      });
    }
    q.disabled = !!saved;
    const feedback = add("p", "", form);
    feedback.setAttribute("role", "status");
    if (saved) {
      feedback.textContent = "✓ Locked · " + saved.score + "%. " + why;
      action("Next puzzle →", () => play(k, (i + 1) % 10), form);
    } else add("button", "Check answer", form).className = "solid";
    form.onsubmit = (e) => {
      e.preventDefault();
      if (saved) return;
      if (scores(k)[i]) return play(k, i);
      const answer = numeric
        ? inputs[0].valueAsNumber
        : inputs.flatMap((n, j) => (n.checked ? [j] : []));
      if (!numeric && !answer.length) {
        feedback.textContent = "Choose an answer first.";
        return;
      }
      const score = multi
        ? inputs.reduce(
            (s, n, j) => s + (n.checked === correct.includes(j) ? 20 : 0),
            0,
          )
        : (numeric ? answer === answers : answer[0] === correct)
          ? 100
          : 0;
      if (score < 80) {
        feedback.textContent =
          (multi ? score + "% · " : "") +
          "Not quite. The lantern is still warm. Try again.";
        return;
      }
      const record = { ...scores(k), [i]: { answer, score } };
      memory[k] = record;
      let temporary = false;
      try {
        localStorage.setItem(key(k), JSON.stringify(record));
      } catch {
        temporary = true;
      }
      play(k, i);
      if (temporary)
        add("p", "Storage unavailable. Progress lasts only in this tab.");
    };
    action("Back to CCTC", () => modal.close());
  }
  // Anchor the next interval to dismissal, even if a second dialog immediately opens.
  new MutationObserver(() => {
    if (!modal.open) reset();
  }).observe(modal, {attributes: true, attributeFilter: ["open"]});
  reset();
  addEventListener("cctc-user-changed", () => {
    if(current===kind())return;
    if (modal.open) modal.close();
    reset();
  });
  // Keep a due reminder pending during a keyboard sequence. In particular,
  // it must not take focus between Tab and Shift+Tab on a slow device.
  let navigatingUntil=0;
  function navigating(){navigatingUntil=Date.now()+5000}
  addEventListener("keydown",navigating,true);
  addEventListener("focusin",navigating,true);
  setInterval(() => {
    if (current !== kind()) {
      reset();
      return;
    }
    if (!current || document.hidden || modal.open || Date.now() < Math.max(due,navigatingUntil)) return;
    if (current === "install" && count(current) >= 7) {
      reset();
      return;
    }
    // Keep reminders due until the user returns. Never steal another dialog's
    // focus or interrupt an edit, selection or an active system picker.
    if(document.activeElement?.matches("input,textarea,select,[contenteditable=true]")||window.getSelection()?.isCollapsed===false)return;
    if (document.querySelector("dialog[open],.film") || (current==="install" && window.study?.quiet())) return;
    offer(current);
    if (
      current === "install" &&
      window.Notification?.permission === "granted" &&
      navigator.serviceWorker
    )
      navigator.serviceWorker
        .getRegistration()
        .then((reg) =>
          reg?.showNotification("CCTC", {
            body: "Choose a device to install CCTC.",
            tag: "cctc-install",
            icon: "cctc-192.png",
            silent: true,
          }),
        )
        .catch(() => {});
  }, 1000);
})();

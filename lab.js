(() => {
  const { pref, savePref, row, field, input, choose } = trip;
  const { speak } = campus;
  const scripts = new Map();
  campus.script = (file) => {
    if (!scripts.has(file))
      scripts.set(
        file,
        new Promise((resolve, reject) => {
          let s = el("script");
          s.src = file;
          s.onload = resolve;
          s.onerror = () => {
            scripts.delete(file);
            reject(Error("Connect to load this activity."));
          };
          document.head.append(s);
        }),
      );
    return scripts.get(file);
  };
  campus.space = (name, cls) => {
    const modal = el("dialog", "", "experience " + cls),
      exit = btn("×", () => modal.close(), "close"),
      content = el("div", "", "inner");
    exit.ariaLabel = "Close";
    modal.ariaLabel = name;
    modal.append(exit, content);
    document.body.append(modal);
    modal.showModal();
    const stop = () => modal.close();
    window.addEventListener("radar-out", stop);
    modal.addEventListener("close", () => {
      window.removeEventListener("radar-out", stop);
      window.speechSynthesis?.cancel();
      modal.remove();
    });
    return { modal, content };
  };
  const rand = (a) => a[Math.floor(Math.random() * a.length)];
  function shuffle(a) {
    let s = a.slice();
    for (let i = s.length - 1; i > 0; i--) {
      let j = Math.floor(Math.random() * (i + 1));
      [s[i], s[j]] = [s[j], s[i]];
    }
    return s;
  }
  const kana = Array.from(
    "あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん",
  ).map((c, i) => [
    c,
    String.fromCharCode(c.charCodeAt(0) + 96),
    "a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya yu yo ra ri ru re ro wa wo n".split(
      " ",
    )[i],
  ]);
  const day = () => {
    let d = new Date();
    return Math.floor(
      Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000,
    );
  };
  window.openLab = async () => {
    const { modal, content } = campus.space("Language lab", "lab");
    const jp = place === "JP",
      lang = jp ? "ja-JP" : "zh-CN",
      key = "lab2" + place;
    const record = pref(key, {
      cards: {},
      xp: 0,
      streak: 0,
      exam: [],
      level: jp ? "5" : "1",
    });
    let dict,
      level = record.level,
      deck,
      view = "Review",
      clear = () => {},
      generation = 0;
    const top = el("div", "", "labTop"),
      stats = el("div"),
      actions = row(),
      page = el("div", "", "lesson");
    top.append(
      el("small", jp ? "日本語   /   JAPANESE" : "普通话   /   MANDARIN"),
      el("h1", jp ? "JLPT studio" : "HSK studio"),
      stats,
    );
    const expand = btn("⛶ Full screen", () => {
      const wide = modal.classList.toggle("labWide");
      expand.textContent = wide ? "↙ Minimize" : "⛶ Full screen";
      expand.setAttribute("aria-pressed", String(wide));
    });
    expand.classList.add("labSize");
    const toolbar = el("div", "", "labToolbar");
    toolbar.append(expand, modal.querySelector(".close"));
    content.append(toolbar, top, actions, page);
    modal.addEventListener("close", () => clear());
    page.textContent = "Opening your word library…";
    try {
      dict = await fetch(jp ? "jp.json" : "cn.json").then((r) => r.json());
    } catch {
      page.textContent = "Connect once to download the vocabulary deck.";
      return;
    }
    if (!modal.open) return;
    function levelName(v) {
      return jp ? "N" + v : "HSK " + (v === "7" ? "7–9" : v);
    }
    function save() {
      savePref(key, record);
      update();
    }
    function update() {
      const due = deck.filter((x) => record.cards[x[0]]?.due <= day()).length;
      stats.textContent =
        record.xp +
        " XP    /    " +
        (record.last < day() - 1 ? 0 : record.streak) +
        " day streak    /    " +
        due +
        " due    /    " +
        deck.length +
        " words";
    }
    function grade(w, good) {
      if (record.last !== day()) {
        record.streak = record.last === day() - 1 ? record.streak + 1 : 1;
        record.last = day();
      }
      const id = w[0],
        times = good ? (record.cards[id]?.times || 0) + 1 : 0;
      record.cards[id] = {
        times,
        due: day() + [0, 1, 3, 7, 15, 30, 60][Math.min(6, times)],
      };
      if (good) {
        record.xp += 10;
        if (record.xp % 100 === 0) campus.celebrate?.(modal);
      }
      save();
    }
    function show(next) {
      clear();
      clear = () => {};
      generation++;
      view = next;
      deck = dict.filter((x) => x[3] === level);
      update();
      const levels = jp
        ? ["5", "4", "3", "2", "1"]
        : ["1", "2", "3", "4", "5", "6", "7"];
      let picker = choose(levels.map(levelName), levelName(level));
      picker.ariaLabel = "Study level";
      picker.onchange = () => {
        level = record.level = levels[picker.selectedIndex];
        save();
        show(view);
      };
      actions.replaceChildren(
        picker,
        ...[
          "Review",
          ...(!jp
            ? ["Study path", "Campus stories", "Tea house", "Sentence tiles"]
            : []),
          "Dictionary",
          "Battle",
          ...(jp ? ["Kana"] : []),
          "Mock exam",
          "Ink",
          "Progress",
        ].map((k) => btn(k, () => show(k), view === k ? "solid" : "")),
      );
      page.replaceChildren();
      if (view === "Study path" || view === "Campus stories") {
        window.studyPath({
          page,
          record,
          deck,
          level,
          save,
          grade,
          listen: (word) => speak(word, lang),
          stories: view === "Campus stories",
        });
      } else if (view === "Tea house" || view === "Sentence tiles")
        arcade(view === "Sentence tiles");
      else if (view === "Review") review();
      else if (view === "Dictionary") dictionary();
      else if (view === "Progress") progress();
      else if (view === "Ink")
        ink(generation).catch((e) => {
          if (view === "Ink") page.append(el("p", e.message));
        });
      else quiz();
    }
    function arcade(tiles) {
      const phrases = [
        ["我 想 喝 茶", "I want to drink tea.", "Wǒ xiǎng hē chá."],
        ["你 在 哪儿 学习", "Where do you study?", "Nǐ zài nǎr xuéxí?"],
        [
          "今天 天气 很 好",
          "The weather is nice today.",
          "Jīntiān tiānqì hěn hǎo.",
        ],
        ["我 没有 时间", "I have no time.", "Wǒ méiyǒu shíjiān."],
        [
          "请 给 我 一杯 水",
          "Please give me a glass of water.",
          "Qǐng gěi wǒ yì bēi shuǐ.",
        ],
        ["他 比 我 高", "He is taller than me.", "Tā bǐ wǒ gāo."],
        [
          "我 已经 吃过 饭 了",
          "I have already eaten.",
          "Wǒ yǐjīng chīguo fàn le.",
        ],
        ["她 正在 看 书", "She is reading a book.", "Tā zhèngzài kàn shū."],
        ["这 是 谁 的 书", "Whose book is this?", "Zhè shì shéi de shū?"],
        [
          "我们 明天 一起 去 吧",
          "Let's go together tomorrow.",
          "Wǒmen míngtiān yìqǐ qù ba.",
        ],
      ];
      const items = shuffle(tiles ? phrases : deck.filter((x) => x[2])).slice(
        0,
        5,
      );
      let index = 0,
        score = 0;
      const missed = [];
      function round() {
        page.replaceChildren();
        const card = el("div", "", "studyCue");
        page.append(card);
        if (index === items.length) {
          card.append(
            el(
              "h2",
              score +
                " / " +
                items.length +
                (missed.length ? " · A refill?" : " · Tea master!"),
            ),
            ...missed.map((t) => el("p", t)),
            btn("New round", () => arcade(tiles)),
          );
          if (!missed.length) campus.celebrate?.(modal);
          return;
        }
        const w = items[index],
          answer = w[0].replaceAll(" ", "");
        const feedback = el("p"),
          choices = row(),
          line = el("h2");
        feedback.setAttribute("role", "status");
        card.append(
          el(
            "small",
            (tiles ? "Everyday Mandarin" : "Tea house · " + levelName(level)) +
              " · " +
              (index + 1) +
              " / 5",
          ),
          el("h2", tiles ? w[1] : w[2]),
          line,
          choices,
          feedback,
        );
        const listen = btn("Listen", () => speak(answer, lang));
        const finish = (ok) => {
          if (!tiles) grade(w, ok);
          const text = answer + " · " + w[tiles ? 2 : 1];
          if (ok) score++;
          else missed.push(w[tiles ? 1 : 2] + " — " + text);
          choices.replaceChildren();
          feedback.textContent =
            (ok ? "Correct! " : "Another cup of practice · ") + text;
          const next = btn(
            index === 4 ? "See results" : "Next →",
            () => {
              index++;
              round();
            },
            "solid",
          );
          choices.append(listen, next);
          next.focus();
        };
        if (!tiles) {
          const other = shuffle(
            deck.filter((x) => x[0] !== answer && x[2] !== w[2]),
          ).slice(0, 3);
          for (const x of shuffle([w, ...other]))
            choices.append(btn(x[0], () => finish(x === w)));
        } else {
          const picked = [];
          const check = btn(
            "Check sentence",
            () => finish(line.textContent === answer),
            "solid",
          );
          const updateLine = () => {
            line.textContent = picked.map((b) => b.textContent).join("");
            check.disabled = picked.length !== parts.length;
          };
          const parts = shuffle(w[0].split(" "));
          for (const part of parts) {
            const tile = btn(part, () => {
              picked.push(tile);
              tile.disabled = true;
              updateLine();
            });
            choices.append(tile);
          }
          choices.append(
            btn("Undo", () => {
              if (picked.length) picked.pop().disabled = false;
              updateLine();
            }),
            listen,
            check,
          );
          updateLine();
        }
      }
      round();
    }
    function review() {
      let due = deck.filter((x) => record.cards[x[0]]?.due <= day()),
        unseen = deck.filter((x) => !record.cards[x[0]]);
      let queue = [...shuffle(due), ...shuffle(unseen)].slice(0, 12),
        total = queue.length;
      function next() {
        clear();
        page.replaceChildren();
        if (!queue.length) {
          page.append(
            el("h2", "All caught up"),
            el(
              "p",
              "Review intervals grow from one day to two months. Missed words come back first.",
            ),
            btn("New round", () => {
              if (!total) {
                queue = shuffle(deck).slice(0, 12);
                total = queue.length;
                next();
              } else show("Review");
            }),
          );
          return;
        }
        let word = queue.shift(),
          answer = el("div"),
          mic = row(),
          status = el("small"),
          audio = el("audio");
        let rec,
          url,
          stream,
          alive = true,
          timer;
        clear = () => {
          alive = false;
          clearTimeout(timer);
          if (rec?.state === "recording") rec.stop();
          stream?.getTracks().forEach((t) => t.stop());
          audio.pause();
          if (url) URL.revokeObjectURL(url);
        };
        const recordBtn = btn("Record 8s", async () => {
          if (rec?.state === "recording") {
            rec.stop();
            return;
          }
          recordBtn.disabled = true;
          try {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (!alive) {
              stream.getTracks().forEach((t) => t.stop());
              return;
            }
            rec = new MediaRecorder(stream);
            let parts = [];
            rec.ondataavailable = (e) => parts.push(e.data);
            rec.onstop = () => {
              clearTimeout(timer);
              stream.getTracks().forEach((t) => t.stop());
              if (!alive) return;
              if (url) URL.revokeObjectURL(url);
              url = URL.createObjectURL(
                new Blob(parts, { type: rec.mimeType }),
              );
              audio.src = url;
              audio.controls = true;
              recordBtn.textContent = "Record again";
              status.textContent = "Play yours, then listen to the reference.";
            };
            rec.start();
            recordBtn.textContent = "Stop recording";
            status.textContent = "Recording locally…";
            timer = setTimeout(() => {
              if (rec.state === "recording") rec.stop();
            }, 8000);
          } catch {
            stream?.getTracks().forEach((t) => t.stop());
            status.textContent =
              "Microphone unavailable. Check browser permissions.";
          } finally {
            recordBtn.disabled = false;
          }
        });
        mic.append(
          btn("Listen", () => speak(word[0], lang)),
          recordBtn,
          audio,
        );
        audio.style.maxWidth = "100%";
        answer.append(
          btn(
            "Show meaning",
            () =>
              answer.replaceChildren(
                el("p", word[2]),
                row(
                  btn("Again", () => {
                    grade(word, false);
                    next();
                  }),
                  btn(
                    "I knew it  +10",
                    () => {
                      grade(word, true);
                      next();
                    },
                    "solid",
                  ),
                ),
              ),
            "solid",
          ),
        );
        page.append(
          el("small", "CARD " + (total - queue.length) + " / " + total),
          el("div", word[0], "glyph"),
          el("h3", word[1]),
          mic,
          status,
          answer,
        );
      }
      next();
    }
    function dictionary() {
      let search = input("search"),
        results = el("div"),
        offset = 0;
      search.placeholder = "Search words, readings and definitions";
      search.ariaLabel = search.placeholder;
      function find() {
        let hits = deck.filter((x) =>
          x
            .slice(0, 3)
            .join(" ")
            .toLowerCase()
            .includes(search.value.toLowerCase()),
        );
        results.replaceChildren(el("small", hits.length + " results"));
        for (const w of hits.slice(offset, offset + 20)) {
          let line = el("div", "", "entry");
          line.append(
            btn(w[0] + "  ·  " + w[1], () => speak(w[0], lang)),
            el("span", w[2]),
            btn("Review", () => {
              record.cards[w[0]] = { due: day(), times: 0 };
              save();
              show("Review");
            }),
          );
          results.append(line);
        }
        if (offset)
          results.append(
            btn("Previous", () => {
              offset -= 20;
              find();
            }),
          );
        if (offset + 20 < hits.length)
          results.append(
            btn("Next 20", () => {
              offset += 20;
              find();
            }),
          );
      }
      search.oninput = () => {
        offset = 0;
        find();
      };
      page.append(search, results);
      find();
    }
    function quiz() {
      const exam = view === "Mock exam",
        game = view === "Kana",
        pool = game ? kana : deck,
        count = exam ? 25 : 10,
        questions = shuffle(pool).slice(0, count);
      let turn = 0,
        score = 0,
        errors = [],
        clock = el("small"),
        remaining = exam ? 300 : 60,
        end = Date.now() + remaining * 1000,
        done = false,
        idx = 0;
      let timer = setInterval(() => {
        remaining = Math.max(0, Math.ceil((end - Date.now()) / 1000));
        clock.textContent = remaining + "s left";
        if (!remaining) finish();
      }, 250);
      clear = () => clearInterval(timer);
      function finish() {
        if (done) return;
        done = true;
        clear();
        record.exam.unshift({
          score,
          count,
          level,
          view,
          date: new Date().toLocaleDateString(),
        });
        record.exam.length = Math.min(record.exam.length, 30);
        save();
        page.replaceChildren(
          el("h2", score + " / " + count),
          el("p", "Answered " + turn + " · " + (count - turn) + " unanswered"),
          btn("Try again", () => show(view)),
          btn("Progress", () => show("Progress")),
        );
        if (score >= count * 0.8) campus.celebrate?.(modal);
        for (const w of errors) page.append(el("p", w.join(" · ")));
      }
      function ask() {
        if (turn === count) return finish();
        const w = questions[turn],
          answers = new Set([w[2]]);
        idx = game ? turn % 2 : 0;
        for (let i = 0; i < 60 && answers.size < 4; i++)
          answers.add(rand(pool)[2]);
        const group = el("div", "", "answers");
        let resolved = false;
        for (const a of shuffle([...answers]))
          group.append(
            btn(a, () => {
              if (done || resolved) return;
              resolved = true;
              let good = a === w[2];
              turn++;
              if (good) score++;
              else errors.push(w.slice(0, 3));
              if (!game) grade(w, good);
              else if (good) {
                record.xp += 5;
                save();
              }
              if (exam) return ask();
              group.replaceChildren(
                el("p", (good ? "Correct · " : "Answer · ") + w[2]),
                btn("Continue", ask, "solid"),
              );
            }),
          );
        page.replaceChildren(
          el(
            "small",
            view +
              "   " +
              (turn + 1) +
              " / " +
              count +
              (exam
                ? "  ·  Vocabulary practice, unofficial"
                : "  ·  Beat the clock"),
          ),
          clock,
          el("div", w[idx], "glyph"),
          group,
          btn("Finish round", finish),
        );
      }
      ask();
    }
    async function ink(token) {
      const pad = el("div", "", "inkPad"),
        board = el("canvas"),
        words = await fetch("strokes.json").then((r) => r.json());
      await campus.script("writer.min.js");
      if (token !== generation || !modal.open) return;
      const pick = choose(Object.keys(words), "山");
      pick.ariaLabel = "Character";
      const writer = HanziWriter.create(pad, pick.value, {
        width: 216,
        height: 216,
        padding: 14,
        strokeColor: "#163d42",
        highlightColor: "#bd4129",
        charDataLoader: (char, ok) => ok(words[char]),
      });
      pick.onchange = () => writer.setCharacter(pick.value);
      clear = () => writer.cancelQuiz();
      board.width = board.height = 432;
      const ctx = board.getContext("2d");
      ctx.lineCap = "round";
      ctx.strokeStyle = "#102e36";
      function point(e) {
        let rect = board.getBoundingClientRect();
        return [
          ((e.clientX - rect.left) * 432) / rect.width,
          ((e.clientY - rect.top) * 432) / rect.height,
        ];
      }
      board.onpointerdown = (e) => {
        board.setPointerCapture(e.pointerId);
        ctx.beginPath();
        ctx.moveTo(...point(e));
      };
      board.onpointermove = (e) => {
        if (board.hasPointerCapture(e.pointerId)) {
          ctx.lineWidth = 5 + 15 * e.pressure;
          ctx.lineTo(...point(e));
          ctx.stroke();
        }
      };
      const saveArt = () => {
        const a = el("a");
        a.download = "ink.png";
        a.href = board.toDataURL();
        a.click();
      };
      page.append(
        row(
          pick,
          btn("Animate strokes", () => writer.animateCharacter(), "solid"),
          btn("Trace", () => writer.quiz()),
          btn("Reset paper", () => ctx.clearRect(0, 0, 432, 432)),
          btn("Save ink", saveArt),
        ),
        row(pad, board),
        el(
          "small",
          "Chinese stroke models · Trace on the first square or draw freely on the second. Japanese stroke order can differ.",
        ),
      );
    }
    function progress() {
      let known = Object.values(record.cards).filter((x) => x.times).length;
      page.append(
        el("h2", known + " words recalled"),
        el("p", "On this device · " + record.xp + " XP"),
        row(
          ...[
            [known >= 1, "First step"],
            [record.streak >= 3, "Three sunrises"],
            [known >= 50, "Collector"],
            [record.exam.some((x) => x.score === x.count), "Perfect round"],
          ].map(([ok, name]) => el("b", (ok ? "✓ " : "○ ") + name, "tag")),
        ),
      );
      for (const r of record.exam) {
        const bar = el("progress");
        bar.max = r.count;
        bar.value = r.score;
        page.append(
          el(
            "p",
            r.date +
              " · " +
              levelName(r.level) +
              " · " +
              r.view +
              " · " +
              r.score +
              "/" +
              r.count,
          ),
          bar,
        );
      }
      page.append(
        el(
          "small",
          "Practice levels are approximate. These activities are independent vocabulary drills, not exam certificates.",
        ),
        link("Word and stroke credits", "./credits.txt"),
      );
    }
    show("Review");
  };
})();

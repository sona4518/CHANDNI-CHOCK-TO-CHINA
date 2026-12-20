// Guided practice uses the installed deck. These lessons are not official exam papers.
window.studyPath = function ({
  page,
  record,
  deck,
  level,
  save,
  grade,
  listen,
  stories,
}) {
  const lessonSize = 8,
    total = Math.ceil(deck.length / lessonSize);
  record.paths ??= {};
  const path = (record.paths[level] ??= {
    unit: 0,
    done: {},
    review: [],
    checks: {},
  });
  path.rounds ??= {};
  // Carry unfinished 1.9.0 work into the per-unit history, including a separate retry.
  if (path.round) {
    path.rounds[path.round.retry ? "retry" : path.round.unit] = path.round;
    delete path.round;
  }
  path.focus ??= "Mixed";
  const lessons = [
    [
      "Tea before class",
      "上课以前，我想先喝一杯茶。",
      "Shàngkè yǐqián, wǒ xiǎng xiān hē yì bēi chá.",
      "When is tea on the menu?",
      ["During class", "Before class", "After class"],
      1,
      "以前 follows the time or event. 先 tells you what happens first.",
    ],
    [
      "The library cat",
      "图书馆门口有一只猫。它不看书，只睡觉。",
      "Túshūguǎn ménkǒu yǒu yì zhī māo. Tā bú kàn shū, zhǐ shuìjiào.",
      "What does the cat do?",
      ["Sleeps", "Reads", "Borrows a book"],
      0,
      "只 before a verb means only. This cat majors in naps.",
    ],
    [
      "Wrong floor",
      "我住在三楼，他住在五楼。",
      "Wǒ zhù zài sān lóu, tā zhù zài wǔ lóu.",
      "Which floor does the speaker live on?",
      ["Fifth", "Second", "Third"],
      2,
      "楼 follows the floor number. Listen for who comes before 住.",
    ],
    [
      "Dinner plans",
      "我们先去食堂吃饭，再去操场跑步。",
      "Wǒmen xiān qù shítáng chīfàn, zài qù cāochǎng pǎobù.",
      "What comes second?",
      ["Eating", "Running", "Sleeping"],
      1,
      "先 … 再 … orders two actions. Maybe give those dumplings a moment.",
    ],
    [
      "Rain check",
      "虽然下雨了，但是比赛没有取消。",
      "Suīrán xiàyǔ le, dànshì bǐsài méiyǒu qǔxiāo.",
      "What happened to the match?",
      ["It moved indoors", "It was cancelled", "It was not cancelled"],
      2,
      "虽然 … 但是 … sets up a contrast. 没有 negates 取消.",
    ],
    [
      "A deadline",
      "请在星期五下午三点以前提交申请。",
      "Qǐng zài xīngqīwǔ xiàwǔ sān diǎn yǐqián tíjiāo shēnqǐng.",
      "Which time is safely before the deadline?",
      ["Friday at two in the afternoon", "Friday at four", "Saturday morning"],
      0,
      "在 … 以前 marks a time limit. 提交申请 means submit an application.",
    ],
    [
      "A quiet carriage",
      "为了不打扰别人，她把手机调成了静音模式。",
      "Wèile bù dǎrǎo biérén, tā bǎ shǒujī tiáochéng le jìngyīn móshì.",
      "Why did she silence the phone?",
      ["Low battery", "To avoid disturbing people", "To save data"],
      1,
      "为了 introduces a purpose. The 把 construction puts the affected object first.",
    ],
    [
      "Office hours",
      "如果你明天上午有空，就来办公室讨论一下论文吧。",
      "Rúguǒ nǐ míngtiān shàngwǔ yǒu kòng, jiù lái bàngōngshì tǎolùn yíxià lùnwén ba.",
      "What is the invitation for?",
      [
        "A defence this afternoon",
        "A group dinner",
        "A paper discussion tomorrow morning",
      ],
      2,
      "如果 … 就 … expresses a condition. 一下 softens the invitation.",
    ],
    [
      "Survey trap",
      "参加调查的人大多是大学生，因此结果未必能代表所有居民。",
      "Cānjiā diàochá de rén dàduō shì dàxuéshēng, yīncǐ jiéguǒ wèibì néng dàibiǎo suǒyǒu jūmín.",
      "What limits this survey?",
      ["Its sample", "Its title", "The weather"],
      0,
      "未必 means not necessarily. A large sample can still leave groups out.",
    ],
    [
      "Before you share",
      "与其转发未经证实的消息，不如先核实来源。",
      "Yǔqí zhuǎnfā wèijīng zhèngshí de xiāoxi, bùrú xiān héshí láiyuán.",
      "What does the speaker recommend?",
      ["Forward immediately", "Check the source first", "Delete all messages"],
      1,
      "与其 … 不如 … introduces the preferred action in the second clause.",
    ],
    [
      "Reading between lines",
      "即使两项研究的结论相似，也不能忽略研究方法上的差异。",
      "Jíshǐ liǎng xiàng yánjiū de jiélùn xiāngsì, yě bù néng hūlüè yánjiū fāngfǎ shàng de chāyì.",
      "What needs close attention?",
      ["Only the conclusions", "Only the titles", "Differences in methods"],
      2,
      "即使 … 也 … keeps a claim valid even under the stated condition.",
    ],
    [
      "Missing context",
      "这段引语一旦脱离原来的语境，就容易引起误解。",
      "Zhè duàn yǐnyǔ yídàn tuōlí yuánlái de yǔjìng, jiù róngyì yǐnqǐ wùjiě.",
      "What creates a risk of misunderstanding?",
      [
        "Taking a quote out of context",
        "Quoting a long article",
        "Translating the title",
      ],
      0,
      "一旦 … 就 … shows how one change triggers a consequence.",
    ],
    [
      "Cause or coincidence",
      "数据表明两者存在相关性，却不足以证明因果关系。",
      "Shùjù biǎomíng liǎngzhě cúnzài xiāngguānxìng, què bùzúyǐ zhèngmíng yīnguǒ guānxì.",
      "What do the data establish?",
      ["A causal mechanism", "A correlation", "Neither variable exists"],
      1,
      "不足以 means insufficient to. 却 signals the limit of the evidence.",
    ],
    [
      "One more revision",
      "之所以建议重写摘要，是因为核心发现被过多的背景介绍掩盖了。",
      "Zhī suǒyǐ jiànyì chóngxiě zhāiyào, shì yīnwèi héxīn fāxiàn bèi guòduō de bèijǐng jièshào yǎngài le.",
      "Why rewrite the abstract?",
      [
        "The title is too short",
        "It needs more background",
        "The result is buried",
      ],
      2,
      "之所以 … 是因为 … explains the reason. Put the finding where readers can see it.",
    ],
  ];
  function add(tag, text, parent = page, cls = "") {
    const x = document.createElement(tag);
    x.className = cls;
    x.textContent = text;
    parent.append(x);
    return x;
  }
  function action(text, fn, parent = page, cls = "") {
    const b = add("button", text, parent, cls);
    b.type = "button";
    b.onclick = fn;
    return b;
  }
  function start(title, subtitle) {
    page.replaceChildren();
    const h = add("div", "", page, "studyScene");
    add(
      "small",
      level === "7" ? "HSK 7–9 · Practice" : "HSK " + level + " · Practice",
      h,
    );
    add("h2", title, h);
    add("div", subtitle, h);
  }
  function meter(n, max) {
    const bar = add("progress", "");
    bar.max = max;
    bar.value = n;
    bar.ariaLabel = "Progress";
  }
  // Phrase boundaries are authored for the Mandarin recording. Keep punctuation in the transcript.
  const phrases = [
    "上课|以前|我|想|先喝|一杯茶",
    "图书馆门口|有|一只猫|它|不看书|只睡觉",
    "我|住在|三楼|他|住在|五楼",
    "我们|先去|食堂|吃饭|再去|操场|跑步",
    "虽然|下雨了|但是|比赛|没有|取消",
    "请|在|星期五|下午三点|以前|提交|申请",
    "为了|不打扰|别人|她|把手机|调成了|静音模式",
    "如果|你|明天上午|有空|就来|办公室|讨论一下|论文吧",
    "参加调查的人|大多是|大学生|因此|结果|未必|能代表|所有居民",
    "与其|转发|未经证实的|消息|不如|先核实|来源",
    "即使|两项研究的|结论|相似|也不能|忽略|研究方法上的|差异",
    "这段引语|一旦|脱离|原来的语境|就容易|引起|误解",
    "数据|表明|两者|存在|相关性|却|不足以|证明|因果关系",
    "之所以|建议|重写摘要|是因为|核心发现|被|过多的|背景介绍|掩盖了",
  ];
  function assemble(index) {
    const [name, zh, py, , , , tip] = lessons[index];
    start(
      "Rebuild the sentence",
      name + " · Match the exact wording you hear.",
    );
    const controls = add("div", "", page, "tripRow");
    action("Listen again", () => listen(zh), controls, "solid");
    const hint = add("details", "");
    add("summary", "Show pinyin", hint);
    add("p", py, hint);
    const phrase = phrases[index].split("|");
    const slots = phrase.slice();
    for (let i = slots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }
    if (slots.join("") === phrase.join("")) slots.push(slots.shift());
    const used = [];
    const tray = add("div", "", page, "sentenceTray tripRow");
    tray.lang = "zh-CN";
    const bank = add("div", "", page, "phraseBank tripRow");
    bank.lang = "zh-CN";
    const msg = add("p", "");
    msg.role = "status";
    const footer = add("div", "", page, "tripRow");
    const undo = action(
      "Undo",
      () => {
        used.pop();
        update();
      },
      footer,
    );
    const reset = action(
      "Clear",
      () => {
        used.length = 0;
        update();
      },
      footer,
    );
    const check = action(
      "Check sentence",
      () => {
        const answer = used.map((i) => slots[i]);
        const at = answer.findIndex((x, i) => x !== phrase[i]);
        if (at >= 0) {
          msg.textContent =
            "Listen from part " +
            (at + 1) +
            ". Tap a piece above to return it to the tray.";
          return;
        }
        path.built ??= {};
        path.built[index] = true;
        save();
        tray.replaceChildren();
        bank.remove();
        add("strong", zh, tray);
        msg.textContent = "✓ Sentence complete · " + tip;
        footer.replaceChildren();
        action("Back to story", () => story(index), footer, "solid").focus();
      },
      footer,
      "solid",
    );
    action("Back to story", () => story(index), footer);
    const tiles = slots.map((word, i) =>
      action(
        word,
        () => {
          if (used.includes(i)) return;
          used.push(i);
          update();
          (tiles.find((x) => !x.disabled) || check).focus({
            preventScroll: true,
          });
        },
        bank,
      ),
    );
    function update() {
      undo.disabled = reset.disabled = !used.length;
      check.disabled = used.length !== phrase.length;
      tray.replaceChildren();
      if (!used.length)
        add("span", "Tap the pieces in spoken order.", tray).lang = "en";
      used.forEach((i, pos) =>
        action(
          slots[i],
          () => {
            used.splice(pos, 1);
            update();
            tiles[i].focus({ preventScroll: true });
          },
          tray,
        ).setAttribute("aria-label", "Remove " + slots[i]),
      );
      tiles.forEach((x, i) => (x.disabled = used.includes(i)));
      msg.textContent = used.length + " of " + phrase.length + " pieces placed";
    }
    update();
    listen(zh);
  }

  function story(index) {
    const first = 2 * (Number(level) - 1),
      [name, zh, py, question, answers, right, tip] = lessons[index];
    start(name, "Campus stories · " + (index - first + 1) + " of 2");
    const chooser = add("div", "", page, "tripRow storyTabs");
    for (let i = first; i < first + 2; i++)
      action(
        (path.checks[i] ? "✓ " : "") + lessons[i][0],
        () => story(i),
        chooser,
        i === index ? "solid" : "",
      );
    action(
      (path.built?.[index] ? "✓ " : "") + "Rebuild sentence",
      () => assemble(index),
      page,
      "rebuildAction",
    );
    const line = add("h2", zh);
    line.lang = "zh-CN";
    action("Listen", () => listen(zh));
    const hint = add("details", "");
    add("summary", "Pinyin", hint);
    add("p", py, hint);
    add("h3", question);
    const choices = add("div", "", page, "tripRow"),
      response = add("p", "");
    response.role = "status";
    answers.forEach((a, i) =>
      action(
        a,
        () => {
          if (i !== right) {
            response.textContent =
              "Listen again. Look for “" + zh.slice(0, 3) + "…”";
            return;
          }
          path.checks[index] = true;
          save();
          choices.replaceChildren();
          response.textContent = "✓ " + a + " · " + tip;
          action(
            index === first ? "Next story →" : "Read again",
            () => story(index === first ? first + 1 : first),
            choices,
            "solid",
          ).focus();
        },
        choices,
      ),
    );
  }
  if (stories) return story(2 * (Number(level) - 1));
  const plain = (s) =>
    s
      .toLowerCase()
      .replace(/u:/g, "v")
      .normalize("NFD")
      .replace(/u\u0308/g, "v")
      .replace(/[\u0300-\u036f\s'’·-]/g, "");
  function home() {
    const n = Object.keys(path.done).length;
    start(
      "Your study path",
      n + " of " + total + " units complete · " + deck.length + " words",
    );
    meter(n, total);
    const controls = add("div", "", page, "tripRow");
    const pick = add("select", "", controls);
    pick.ariaLabel = "Choose unit";
    for (let i = 0; i < total; i++)
      pick.add(
        new Option(
          (path.done[i] ? "✓ " : "") +
            "Unit " +
            (i + 1) +
            " · " +
            deck[i * lessonSize][0],
          String(i),
        ),
      );
    pick.value = String(path.unit);
    pick.onchange = () => {
      path.unit = Number(pick.value);
      save();
      home();
    };
    const set = deck.slice(
      path.unit * lessonSize,
      (path.unit + 1) * lessonSize,
    );
    const keys = new Set(set.map((w) => w[0]));
    const active = path.rounds[path.unit];
    if (
      active?.unit === path.unit &&
      (active.retry || active.words.every((x) => keys.has(x)))
    )
      action(
        "Resume · " + active.index + " answered",
        () => play(active),
        controls,
        "solid",
      );
    if (!active || !active.words.every((x) => keys.has(x)))
      action("Start practice", () => begin(set, false), controls, "solid");
    if (path.rounds.retry)
      action("Resume missed", () => play(path.rounds.retry), controls);
    const missed = deck.filter((w) => path.review.includes(w[0]));
    if (missed.length && !path.rounds.retry)
      action(
        "Retry missed · " + missed.length,
        () => begin(missed.slice(0, 8), true),
        controls,
      );
    const group = add("div", "", page, "tripRow pathChoices");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", "Practice format for new rounds");
    add("span", "New rounds", group);
    for (const label of ["Mixed", "Meaning", "Listening", "Pinyin", "Tones"]) {
      const btn = action(
        label,
        () => {
          path.focus = label;
          save();
          for (const b of group.querySelectorAll("button")) {
            b.setAttribute("aria-pressed", String(b === btn));
            b.classList.toggle("solid", b === btn);
          }
        },
        group,
        label === path.focus ? "solid" : "",
      );
      btn.setAttribute("aria-pressed", String(label === path.focus));
    }
    add(
      "p",
      active
        ? "Resume your saved round · " +
            (active.focus || "Mixed") +
            ". You can switch units without losing your place."
        : "Tap a word to hear it. Answer every word correctly in one round to complete this unit.",
    );
    const list = add("div", "", page, "studyCards");
    for (const w of set) {
      const card = action("", () => listen(w[0]), list);
      add("strong", w[0] + "  ♪", card).lang = "zh-CN";
      add("span", w[1], card);
      add("small", w[2], card);
    }
  }
  function begin(words, retry) {
    const round = {
      unit: path.unit,
      retry,
      words: words.map((x) => x[0]),
      index: 0,
      miss: [],
      focus: path.focus,
    };
    path.rounds[retry ? "retry" : path.unit] = round;
    save();
    play(round);
  }
  function play(r) {
    const words = r.words.map((id) => deck.find((x) => x[0] === id));
    if (words.some((x) => !x)) {
      delete path.rounds[r.retry ? "retry" : r.unit];
      save();
      home();
      return;
    }
    if (r.index >= words.length) {
      delete path.rounds[r.retry ? "retry" : r.unit];
      if (!r.retry && !r.miss.length) {
        path.done[r.unit] = true;
        path.unit = Math.min(total - 1, r.unit + 1);
      }
      save();
      start(
        r.miss.length ? "Another pass" : "All correct",
        words.length -
          r.miss.length +
          " / " +
          words.length +
          " · Unit " +
          (r.unit + 1),
      );
      for (const w of words.filter((x) => r.miss.includes(x[0])))
        add("p", w[0] + " · " + w[1] + " · " + w[2]);
      action("Return to study path", home, page, "solid").focus();
      return;
    }
    const w = words[r.index],
      syllables = w[1]
        .trim()
        .split(/\s+/)
        .map((x) => x.replace(/u:/gi, "ü")),
      marked = syllables.flatMap((s, i) => {
        const marks =
          s.normalize("NFD").match(/[\u0304\u0301\u030c\u0300]/g) || [];
        if (marks.length !== 1 || /[0-9]/.test(s)) return [];
        return [{ i, digit: 1 + "\u0304\u0301\u030c\u0300".indexOf(marks[0]) }];
      }),
      tone = marked.length ? marked[(r.index + r.unit) % marked.length] : null,
      mode =
        { Meaning: 0, Listening: 1, Pinyin: 2, Tones: tone ? 3 : 0 }[r.focus] ??
        (r.unit + r.index) % 3;
    start(
      [
        "Choose the meaning",
        "Listen and find the word",
        "Type the pinyin",
        "Find the written tone",
      ][mode],
      "Unit " + (r.unit + 1) + " · " + (r.index + 1) + " of " + words.length,
    );
    meter(r.index, words.length);
    if (mode !== 1) add("h2", w[0]).lang = "zh-CN";
    if (mode === 1) {
      action("Play Mandarin", () => listen(w[0]), page, "solid");
      const hint = add("details", "");
      add("summary", "No sound? Show pinyin", hint);
      add("p", w[1], hint);
    }
    const controls = add("div", "", page, "tripRow"),
      result = add("p", "");
    result.role = "status";
    function answer(ok) {
      if (!ok) {
        r.miss.push(w[0]);
        if (!path.review.includes(w[0])) path.review.push(w[0]);
      } else path.review = path.review.filter((x) => x !== w[0]);
      r.index++;
      grade(w, ok);
      controls.replaceChildren();
      result.textContent =
        (ok ? "✓ Correct · " : "Review · ") + w.slice(0, 3).join(" · ");
      action("Hear it", () => listen(w[0]), controls);
      action("Continue →", () => play(r), controls, "solid").focus();
    }
    if (mode === 3) {
      const prompt = add("p", "", controls);
      prompt.style.width = "100%";
      prompt.textContent =
        "Syllable " +
        (tone.i + 1) +
        " · " +
        plain(syllables[tone.i]).replace(/v/g, "ü") +
        " · Choose the dictionary tone.";
      action("Hear the word", () => listen(w[0]), controls);
      const contours = [
        "1  ─  High",
        "2  ↗  Rising",
        "3  ∨  Dipping",
        "4  ↘  Falling",
      ];
      contours.forEach((label, i) =>
        action(
          label,
          () => {
            answer(i + 1 === tone.digit);
            result.textContent +=
              " · " + syllables[tone.i] + " · " + contours[tone.digit - 1];
          },
          controls,
        ),
      );
      add(
        "small",
        "Listen for the syllable in the whole word. Spoken tones can change in context. Unmarked words use a meaning question.",
        page,
      );
    } else if (mode === 2) {
      const form = add("form", "", controls),
        input = add("input", "", form);
      input.placeholder = "Pinyin · tones optional · ü = v";
      input.ariaLabel = input.placeholder;
      input.required = true;
      input.autocomplete = "off";
      add("button", "Check", form).type = "submit";
      form.onsubmit = (e) => {
        e.preventDefault();
        if (plain(input.value)) answer(plain(input.value) === plain(w[1]));
      };
      input.focus();
    } else {
      const idx = mode === 1 ? 0 : 2,
        values = new Set([w[idx]]);
      const offset = Math.floor(Math.random() * deck.length);
      for (let i = 0; i < deck.length && values.size < 4; i++)
        values.add(deck[(i + offset) % deck.length][idx]);
      const options = Array.from(values);
      for (let i = options.length - 1; i > 0; i--) {
        let j = Math.floor(Math.random() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
      }
      for (const x of options) action(x, () => answer(x === w[idx]), controls);
    }
    action("Save & return", () => {
      save();
      home();
    });
  }
  home();
};

window.CCTCLens = (() => {
  const lex = [
    "journalism|新闻学|新聞學|पत्रकारिता",
    "scholarship|奖学金|獎學金|छात्रवृत्ति",
    "journalist|记者|記者|पत्रकार",
    "new media|新媒体|新媒體",
    "social media|社交媒体|社交媒體|सोशल मीडिया",
    "media|媒体|媒體|传媒|मीडिया",
    "communication|传播|傳播|संचार",
    "weibo|微博",
    "wechat|微信",
    "public opinion|舆论|輿論|जनमत",
    "douyin|抖音",
    "china|中国|中國|चीन",
    "beijing|北京|बीजिंग",
    "doctoral|博士|phd",
    "master's|硕士|碩士",
    "artificial intelligence|人工智能|कृत्रिम बुद्धिमत्ता",
    "censorship|审查|審查",
    "propaganda|宣传|宣傳",
    "television|电视|電視",
  ].map((s) => s.split("|"));
  function create(input, draw) {
    const bar = document.createElement("div");
    bar.id = "fdLens";
    bar.innerHTML =
      '<select aria-label="Search scope"><option value="">Exact phrase</option><option value="related">Related terms · 中 / हिन्दी / EN</option></select><select aria-label="Record filter"><option value="">All records</option><option value="cn">Chinese text</option><option value="doi">With DOI</option><option value="review">Publisher update</option><option value="isbn">With ISBN</option></select><input aria-label="Publication year" type="number" min="1500" max="2100" placeholder="Year" style="width:6em"><button type="button">Reset filters</button><small style="display:block" role="status"></small>';
    input.before(bar);
    const [scope, filter, year, clear, label] = bar.children;
    function reset() {
      filter.value = year.value = scope.value = label.textContent = "";
    }
    clear.onclick = () => {
      reset();
      input.value = "";
      draw();
      input.focus();
    };
    bar.onchange = draw;
    const cache = new WeakMap();
    function query(needle) {
      const words =
        scope.value && needle
          ? lex.find((a) => a.includes(needle)) || [needle]
          : [needle];
      label.textContent =
        words.length > 1
          ? "Also searching " + words.filter((x) => x !== needle).join(" • ")
          : "";
      return (x) => {
        if (year.value && String(x.date || "").slice(0, 4) !== year.value)
          return false;
        switch (filter.value) {
          case "cn":
            if (x.lang !== "zh" && !/[\u3400-\u9fff]/.test(x.title))
              return false;
            break;
          case "doi":
            if (!x.doi && !x.url?.startsWith("https://doi.org/")) return false;
            break;
          case "review":
            if (!x.target && !x.flagged) return false;
            break;
          case "isbn":
            if (!x.isbn?.length) return false;
            break;
        }
        if (!needle) return true;
        if (!cache.has(x))
          cache.set(
            x,
            [
              x.title,
              x.org,
              x.publisher,
              x.info,
              x.doi,
              x.target,
              x.issn,
              x.isbn,
              x.authors,
              x.editors,
              x.url,
              x.source,
              ...Object.values(x.evidence?.values || {}),
            ]
              .flat()
              .join(" ")
              .toLowerCase(),
          );
        return words.some((w) => cache.get(x).includes(w));
      };
    }
    return { query, reset };
  }
  const faculty = [
    ["陈昌凤", "Chen Changfeng", "Media literacy and journalism history", 2037],
    ["赵月枝", "Zhao Yuezhi", "Communication and society", 2048],
    ["金兼斌", "Jin Jianbin", "Communication research", 2059],
    ["陆洪磊", "Lu Honglei", "Journalism education", 2031],
    [
      "邹文雪",
      "Zou Wenxue",
      "Intelligent communication, gender and health",
      2783,
    ],
    ["蒋俏蕾", "Jiang Qiaolei", "Digital inclusion and media psychology", 2061],
    ["陆绍阳", "Lu Shaoyang", "Film and television culture"],
    ["许静", "Xu Jing", "Health communication and governance"],
    ["陈开和", "Chen Kaihe", "Global communication"],
    ["王维佳", "Wang Weijia", "International and development communication"],
    ["王洪喆", "Wang Hongzhe", "Media history and new media"],
    ["张慧瑜", "Zhang Huiyu", "Screen culture and grassroots communication"],
    ["王天夫", "Wang Tianfu", "AI and communication"],
  ].map(([name, en, topic, id]) => ({
    title: name + " · " + en,
    org:
      (id ? "Tsinghua" : "Peking") + " University · Journalism & Communication",
    info:
      topic +
      " · " +
      (id
        ? "Doctoral supervisor on faculty profile"
        : "Doctoral directory, 2026 cycle") +
      " · Confirm the current intake with the department.",
    url: id
      ? "https://www.tsjc.tsinghua.edu.cn/info/1032/" + id + ".htm"
      : "https://sjc.pku.edu.cn/info/1045/8659.htm",
    date: "2026-12-19",
  }));
  return { create, faculty };
})();

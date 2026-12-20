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
  // School of Journalism directories at xinwenxueyuan.cuc.edu.cn/7495/ and /7649/
  faculty.push(...[
  {
    "title": "艾红红 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7648a182557/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Doctoral supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "曹培鑫 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0607/c7648a182525/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Doctoral supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "陈作平 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7648a182563/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Doctoral supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "方毅华 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7648a182570/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Doctoral supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "韩运荣 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0607/c7648a182527/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Doctoral supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "金梦玉 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7648a182618/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Doctoral supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "刘昶 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7648a182595/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Doctoral supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "李煜 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7648a182559/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Doctoral supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "郎劲松 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7648a182561/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Doctoral supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "陆佳怡 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7648a182560/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Doctoral supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "牛慧清 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7648a182567/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Doctoral supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "沈浩 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7648a182645/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Doctoral supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "隋岩 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0607/c7648a182518/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Doctoral supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "吴水平（吴风）教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7648a182587/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Doctoral supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "王灿发 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7648a182617/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Doctoral supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "王锡苓 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7648a182648/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Doctoral supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "张丽 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7648a182585/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Doctoral supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "张彩 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7648a182584/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Doctoral supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "张晓红 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7648a182581/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Doctoral supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "仇筠茜 副教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0610/c7649a182802/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "崔蕴芳 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7649a182651/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "成文胜 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7649a182583/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "曾兴 副教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0607/c7649a182523/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "陈锐 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0607/c7649a182532/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "丰纯高 副教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7649a182568/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "刘坚 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7649a182634/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "刘年辉 副教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7649a182591/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "刘自雄 副教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7649a182556/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "刘萍 讲师",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0610/c7649a182801/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "李建刚 副教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7649a182593/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "柳帆 副教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7649a182597/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "罗琳 副教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7649a182647/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "倪桓 副教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0607/c7649a182531/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "涂晓华 副教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7649a182642/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "王军 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0607/c7649a182528/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "王建华 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7649a182644/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "肖明 副教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7649a182646/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "于忠广 副教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7649a182616/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "闫永栋 副研究员",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7649a182619/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "张志华 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0607/c7649a182524/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "张晓辉 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0607/c7649a182526/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "詹骞 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7649a182643/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "邹欣 教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0608/c7649a182635/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  },
  {
    "title": "​罗哲宇  副教授",
    "url": "https://xinwenxueyuan.cuc.edu.cn/2021/0610/c7649a182803/page.htm",
    "org": "Communication University of China · School of Journalism",
    "info": "Master’s supervisor directory · Confirm current role and intake with the school.",
    "date": "2026-12-20"
  }
]);
  return { create, faculty };
})();

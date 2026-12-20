window.CCTCLens = (() => {
  const lex = [
    "journalism|xin wen|xinwen|新闻|新聞|新闻学|新聞學|पत्रकारिता",
    "scholarship|奖学金|獎學金|छात्रवृत्ति",
    "journalist|记者|記者|पत्रकार",
    "new media|新媒体|新媒體",
    "social media|社交媒体|社交媒體|सोशल मीडिया",
    "media|mei ti|meiti|chuan mei|chuanmei|媒体|媒體|传媒|मीडिया",
    "communication|chuan bo|chuanbo|传播|傳播|संचार",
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
    "television|dian shi|电视|電視",
    "newspaper|bao zhi|报纸|報紙|समाचार पत्र",
    "broadcasting|guang bo|广播|廣播|प्रसारण",
    "press freedom|新闻自由|新聞自由|प्रेस की स्वतंत्रता",
    "digital platforms|数字平台|數字平台",
    "short video|short videos|短视频|短視頻|लघु वीडियो",
    "xiaohongshu|rednote|小红书|小紅書",
    "bilibili|哔哩哔哩|嗶哩嗶哩",
    "kuaishou|快手",
    "media literacy|媒介素养|媒體素養|媒体素养|媒介素養|मीडिया साक्षरता",
    "misinformation|虚假信息|錯誤資訊|错误信息|गलत सूचना",
    "digital journalism|数字新闻|數字新聞|डिजिटल पत्रकारिता",
    "algorithm|algorithms|算法|演算法|एल्गोरिदम",
    "public diplomacy|公共外交|लोक कूटनीति",
    "international communication|国际传播|國際傳播",
  ].map((s) => s.split("|"));
  // Bibliographic check digits validate transcription only. Confirm the edition with the publisher.
  function validISBN(code){
    const digits=String(code).toUpperCase().replace(/[-\s]/g,"")
    if(/^[0-9]{9}[0-9X]$/.test(digits))
      return [...digits].reduce((sum,x,i)=>sum+(x==="X"?10:Number(x))*(10-i),0)%11===0
    return /^97[89][0-9]{10}$/.test(digits)&&[...digits].reduce((sum,x,i)=>sum+Number(x)*(i%2?3:1),0)%10===0
  }
  function create(input, draw) {
    const bar = document.createElement("div");
    bar.id = "fdLens";
    bar.innerHTML =
      '<select aria-label="Search scope"><option value="">Exact phrase</option><option value="all">All topics · separate with +</option><option value="related">Related terms · 中 / हिन्दी / EN</option></select><select aria-label="Record filter"><option value="">All records</option><option value="cn">Chinese text</option><option value="doi">With DOI</option><option value="review">Publisher update</option><option value="isbn">With ISBN</option><option value="checkisbn">ISBN to check</option><option value="both">China + media in title</option><option value="zh">Chinese language tag</option></select><input aria-label="Publication year" type="number" min="1500" max="2100" placeholder="Year" style="width:6em"><button type="button">Reset filters</button><small style="display:block" role="status"></small>';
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
      const terms = scope.value === "all" ? needle.split("+").map(x=>x.trim()).filter(Boolean) : [needle];
      const groups = [...new Set(terms)].map(term=>scope.value ? lex.find(a=>a.includes(term)) || [term] : [term]);
      label.textContent = scope.value === "all" ?
        (groups.length ? "Match every group · " + groups.map(g=>g.join(" / ")).join(" + ") : "Try media + china or 新闻 + 微信") :
        groups[0]?.length > 1 ? "Also searching " + groups[0].filter(x=>x!==needle).join(" • ") : "";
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
          case "checkisbn":
            if(!x.isbn?.some(code=>!validISBN(code)))return false
            break
          case "zh":
            if(!/^(zh(?:[-_].*)?|zho|chi)$/i.test(x.lang||""))return false
            break
          case "both":
            if(!/\b(china|chinese|beijing|shanghai|wechat|weibo|douyin|xiaohongshu|hong kong|zhong guo)\b|中国|中國|微信|微博|抖音|北京|香港/i.test(x.title)||
               !/\b(media|journalis[mts]*|news|press|newspapers?|communication|television|broadcasting|censorship|propaganda|public opinion|digital platforms?|xin wen|chuan bo|mei ti|chuan mei)\b|新闻|新聞|媒体|媒體|传媒|傳媒|传播|傳播|电视|電視|舆论|輿論/i.test(x.title))return false
            break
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
        return groups.length>0 && groups.every(group => group.some(w => cache.get(x).includes(w)));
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
  // https://journal.whu.edu.cn/intro/faculty/page/1
  faculty.push(...[
  {
    "title": "单波 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/shanb",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "博导、硕导 · 新闻学、跨文化传播学 · 中西新闻比较、 跨文化传播理论研究 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "强月新 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/qiangyx",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "博导、硕导 · 新闻学 · 新闻传播实务 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "程明 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/chengm",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "博导、硕导 · 广告与媒介经济、传播学 · 广告与媒介经济理论、 广告与媒介经营管理研究 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "姚曦 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/yaox",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "博导、硕导 · 广告与媒介经济、传播学 · 广告与媒介经济理论研究、 广告与媒介产业发展研究 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "张卓 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/zhangz",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "博导、硕导 · 传播学 · 视听传播研究、媒介发展研究 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "周茂君 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/zhoumj",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "博导、硕导 · 广告与媒介经济、传播学 · 广告与媒介经营研究、 广告与媒介产业发展研究 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "纪莉 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/jil",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "博导、硕导 · 传播学、跨文化传播研究 · 传播理论、国际传播 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "傅才武 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/fucw",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "博导、硕导 · 传播学、数字传媒 · 媒介文化、数字传媒理论 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "陈波 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/chenb",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "博导、硕导 · 传播学、数字传媒 · 媒介文化、数字传媒理论 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "谢湖伟 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/xiehw",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 传播学 · 网络传播 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "刘娜 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/liuna",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "博导、硕导 · 传播学 · 视听传播研究、媒介发展 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "刘金波 编审",
    "url": "https://journal.whu.edu.cn/intro/faculty/liujinb",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 传播学 · 传播理论、广告传播 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "洪杰文 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/hongjw",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "博导、硕导 · 数字传媒、传播学 · 数字媒介技术及其应用、网络传播 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "肖珺 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/xiaoj",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "博导、硕导 · 跨文化传播学、传播学 · 跨文化传播理论、网络传播 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "廖秉宜 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/liaoby",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "博导、硕导 · 广告与媒介经济、传播学 · 广告与媒介经济理论研究、 广告与媒介产业发展研究 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "杨嫚 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/yangm",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "博导、硕导 · 传播学 · 网络传播 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "吴世文 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/wusw",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "博导、硕导 · 传播学 · 传播理论 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "王琼 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/wangq",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 传播学 · 视听传播 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "王敏 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/wangm",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "博导、硕导 · 新闻学 · 传播伦理与法规、马克思主义新闻观、 国际传播 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "董庆兴 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/dongqx",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "博导、硕导 · 传播学 · 智能与计算传播、健康传播、国际传播 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "彭雷霆 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/penglt",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "博导、硕导 · 传播学 · 传播理论 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "陈庚 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/chengeng",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "博导、硕导 · 传播学 · 传播理论 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "蔡武进 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/caiwj",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "博导、硕导 · 传播学 · 传播理论 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "肖波 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/xiaob",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "博导、硕导 · 传播学 · 传播理论 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "钟晟 副教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/zhongs",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 传播学 · 文化产业、文化旅游、中国文化史 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "韩晗 教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/hanh",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 传播学 · 遗产传播 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "李小曼 副教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/lixm",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 传播学 · 广告传播 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "司景新 副教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/sijx",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 新闻学 · 新闻业务 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "王松茂 副教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/wangsm",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 传播学 · 媒介经营管理 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "周丽玲 副教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/zhoull",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 传播学 · 广告传播 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "林婕 副教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/linj",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 新闻学 · 新闻史论 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "徐同谦 副教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/xutq",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 传播学 · 媒介经营管理 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "王朝阳 副教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/wangcy",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 传播学、数字传媒 · 网络传播、数字媒介技术及其应用 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "周呈思 副教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/zhousc",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 新闻学 · 政治传播、新闻生产 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "张雪霖 副教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/zhangxl",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 传播学 · 网络传播 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "关天如 副教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/guantr",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 传播学 · 传播理论 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "曹皓 副教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/caoh",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 新闻学 · 中西新闻比较 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "欧阳敏 副教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/ouym",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 传播学 · 传播理论 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "谢天 副教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/xiet",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 传播学 · 跨文化传播、新媒体传播 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "慕文龙 副教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/muwl",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 传播学 · 跨文化营销传播、媒介心理 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "周琪 副教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/zhouq",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "博导、硕导 · 传播学 · 数字人文、人工智媒、信息说服 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "郝永华 副教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/haoyh",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 新闻学 · 新闻传播基础理论 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "罗晨 副教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/luoc",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 新闻学 · 数字新闻行为、健康传播 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "肖劲草 副编审",
    "url": "https://journal.whu.edu.cn/intro/faculty/xiaojc",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 传播学 · 传播理论 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "陈凯宁 副教授",
    "url": "https://journal.whu.edu.cn/intro/faculty/chenkn",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 传播学 · 视听传播理论与实务、媒介技术与社会 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "刘子琨 特聘副研究员",
    "url": "https://journal.whu.edu.cn/intro/faculty/liuzk",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 新闻学 · 健康传播、智能传播、文化社会学 · Confirm intake.",
    "date": "2026-12-20"
  },
  {
    "title": "柯小俊 特聘副研究员",
    "url": "https://journal.whu.edu.cn/intro/faculty/kexj",
    "org": "Wuhan University · School of Journalism and Communication",
    "info": "硕导 · 传播学 · 文化研究、技术政治与传播 · Confirm intake.",
    "date": "2026-12-20"
  }
]);
  return { create, faculty, validISBN };
})();

const japanBase = "https://www.studyinjapan.go.jp/en/";
categories.push("Career", "Student life");
const routes = [
  [
    "mext",
    0,
    "MEXT Scholarships",
    "Study in Japan",
    "Compare embassy and university recommendation routes for undergraduate and research students.",
    "planning/scholarships/mext-scholarships/",
  ],
  [
    "jasso",
    0,
    "JASSO scholarships",
    "Study in Japan",
    "Explore support for privately financed students and exchange participants.",
    "planning/scholarships/jasso-scholarships/",
  ],
  [
    "local",
    0,
    "Local foundations & tuition reductions",
    "Study in Japan",
    "Find smaller scholarship providers by region and school. Check residency restrictions.",
    "search-for-scholarships/tuition-reduction_search.php",
  ],
  [
    "eju",
    1,
    "EJU admissions exam",
    "JASSO",
    "Check subjects and registration dates for undergraduate admissions.",
    "https://www.jasso.go.jp/en/ryugaku/eju/index.html",
  ],
  [
    "jlpt",
    4,
    "Japanese Language Proficiency Test",
    "JLPT",
    "Explore Japanese levels, test sites and sample questions.",
    "https://www.jlpt.jp/e/",
  ],
  [
    "work",
    8,
    "Job hunting guide for international students",
    "JASSO",
    "Build your career timetable and prepare for interviews in Japan.",
    "https://www.jasso.go.jp/en/ryugaku/after_study_j/job/guide.html",
  ],
  [
    "career",
    8,
    "Employment in Japan",
    "Study in Japan",
    "Plan the steps from graduation to employment.",
    "work-in-japan/employment/",
  ],
  [
    "budget",
    9,
    "Monthly living costs",
    "Study in Japan",
    "Compare rent, food and transport before you accept an offer.",
    "life/cost-of-living/",
  ],
  [
    "research",
    5,
    "Research fellowships",
    "JSPS",
    "Explore opportunities for international researchers and host labs.",
    "https://www.jsps.go.jp/english/",
  ],
  [
    "cn-zju",
    1,
    "Zhejiang international admissions",
    "Zhejiang University",
    "Check undergraduate and graduate timelines and scholarship notices.",
    "https://iczu.zju.edu.cn/admissionsen/",
  ],
  [
    "cn-fdu",
    1,
    "Fudan international students",
    "Fudan University",
    "Check study options in Shanghai and read admissions notices.",
    "https://iso.fudan.edu.cn/isoenglish/",
  ],
  [
    "cn-csc",
    0,
    "Chinese Government Scholarship",
    "China Scholarship Council",
    "Check current routes and participating universities.",
    "https://www.campuschina.org/",
  ],
  [
    "cn-ts",
    1,
    "Tsinghua University",
    "Tsinghua University",
    "Explore academic departments and graduate research in Beijing.",
    "https://www.tsinghua.edu.cn/en/",
  ],
];
for (const [id, c, title, org, desc, url] of routes)
  listings.push({
    country: id.startsWith("cn-") ? "CN" : "JP",
    id,
    cat: categories[c],
    title,
    org,
    date: "",
    desc,
    url: new URL(url, japanBase).href,
    more: "Check the provider’s current intake, fees and eligibility. This guide is not a dated call.",
  });
const desks = {
  CN: {
    cities: [
      ["Beijing", "Peking University", 39.99, 116.31, p],
      [
        "Shanghai",
        "Fudan",
        31.3,
        121.5,
        "https://iso.fudan.edu.cn/isoenglish/",
      ],
      [
        "Hangzhou",
        "Zhejiang University",
        30.31,
        120.09,
        "https://iczu.zju.edu.cn/admissionsen/",
      ],
      ["Hefei", "USTC", 31.84, 117.27, "https://en.ustc.edu.cn/"],
    ],
    words:
      "你好|nǐ hǎo|hello;谢谢|xiè xie|thank you;学习|xué xí|to study;老师|lǎo shī|teacher;学生|xué sheng|student;学校|xué xiào|school;今天|jīn tiān|today;明天|míng tiān|tomorrow;时间|shí jiān|time;多少钱|duō shao qián|how much;请问|qǐng wèn|may I ask;图书馆|tú shū guǎn|library;大学|dà xué|university;申请|shēn qǐng|apply;奖学金|jiǎng xué jīn|scholarship;研究|yán jiū|research;考试|kǎo shì|exam;宿舍|sù shè|dormitory;护照|hù zhào|passport;再见|zài jiàn|goodbye",
  },
  JP: {
    cities: [
      [
        "Tokyo",
        "University of Tokyo",
        35.71,
        139.76,
        "https://www.u-tokyo.ac.jp/en/",
      ],
      [
        "Kyoto",
        "Kyoto University",
        35.03,
        135.78,
        "https://www.kyoto-u.ac.jp/en",
      ],
      [
        "Osaka",
        "University of Osaka",
        34.82,
        135.52,
        "https://www.osaka-u.ac.jp/en",
      ],
      [
        "Sendai",
        "Tohoku University",
        38.25,
        140.87,
        "https://www.tohoku.ac.jp/en/",
      ],
    ],
    words:
      "こんにちは|konnichiwa|hello;ありがとう|arigatō|thank you;勉強|benkyō|study;先生|sensei|teacher;学生|gakusei|student;学校|gakkō|school;今日|kyō|today;明日|ashita|tomorrow;時間|jikan|time;いくら|ikura|how much;すみません|sumimasen|excuse me;図書館|toshokan|library;大学|daigaku|university;申し込む|mōshikomu|apply;奨学金|shōgakukin|scholarship;研究|kenkyū|research;試験|shiken|exam;寮|ryō|dormitory;旅券|ryoken|passport;またね|mata ne|see you",
  },
};
const japanSources = [
  "Study in Japan",
  "University of Tokyo",
  "Kyoto University",
  "Waseda University",
];
window.filterCountry = () => {
  const items = rawFeed.items.filter(
    (x) =>
      inPlace(x) &&
      /^https:\/\/(?:www\.isd\.pku\.edu\.cn|www\.schwarzmanscholars\.org|yenchingacademy\.pku\.edu\.cn|(?:iczu|www)\.zju\.edu\.cn|iso\.fudan\.edu\.cn|www\.(?:studyinjapan\.go\.jp|u-tokyo\.ac\.jp|kyoto-u\.ac\.jp|waseda\.jp))\//.test(
        x.url,
      ),
  );
  feed = {
    items,
    checks: Object.fromEntries(
      Object.entries(rawFeed.checks).filter(
        ([org]) => japanSources.includes(org) === (place === "JP"),
      ),
    ),
  };
};
filterCountry();
render();

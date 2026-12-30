import { Converter } from "opencc-js/t2cn";
const simplify = Converter({ from: "t", to: "cn" });
export const topics = [
  "Media theory & philosophy",
  "Journalism & editorial practice",
  "Social media & online culture",
  "Political communication & propaganda",
  "Policy, law & governance",
  "International communication & soft power",
  "AI, algorithms & emerging tech",
  "Audiences & media effects",
  "Visual media & cultural studies",
  "Strategic communication & advertising",
  "Health, science & environment",
  "Crisis, risk & disaster",
  "Media economy & industry",
  "Citizen & investigative journalism",
  "Press & communication history",
  "Region, identity & gender",
  "Misinformation & verification",
  "Interdisciplinary & comparative studies",
];
const rules = [
  /phatic communication|communication practice|interaction ritual|communication research|概念|学派|思想|伦理|传播学|theor|epistem|philosoph|normative|理论|理論|哲学|范式/,
  /journalis|newsroom|newspaper|news |editorial|reporting|新闻|新聞|记者|記者|报纸|報紙|报道|编辑/,
  /douban|rednote|web3|digital media|sociotechnic|新媒体|wechat|weibo|douyin|xiaohongshu|bilibili|social media|platform|tiktok|online|digital cultur|internet|微博|社交|微信|抖音|平台|网络|網絡|小红书|互联网/,
  /politic|government|propaganda|state media|public diplomacy|party.state|election|authoritarian|政治|政务|政府|宣传|宣傳|党媒/,
  /digital sovereignty|censor|regulat|moderation|privacy|law\b|governance|copyright|policy|审查|治理|监管|法律|规制|隐私|政策/,
  /overseas students|networked migrants|chinese international students|soft power|global china|international communication|transnational|diplomacy|belt and road|diaspora|国际传播|國際傳播|对外|外交|全球|跨国/,
  /smartwatch|robotaxi|anthropomorphic|赛博格|智媒|\bai\b|algorithm|artificial intelligence|generative|chatgpt|data journalism|computational|short.video|virtual reality|deepfake|人工智能|智能|算法|短视频|数据新闻|虚拟现实/,
  /user loyalty|media use|audience|opinion|effects?|perception|engagement|framing|publics|agenda.setting|受众|舆论|輿論|舆情|用户|效果|影响|認知/,
  /multimodal|fan practices|hybridity|visual|cinema|television|film|documentar|games?|gaming|fandom|fans\b|celebrity|popular culture|drama|video|电影|影视|电视|視覺|视觉|粉丝|游戏|文化/,
  /corporate discourse|漂绿|branding|advertis|marketing|public relations|influencer|commerce|consumer|livestream|品牌|广告|营销|公关|消费|直播/,
  /patient|immunity|漂绿|health|vaccin|climate|science communication|environment|covid|pandemic|健康|疫情|气候|环境|科学传播|卫生/,
  /crisis|risk|emergency|disaster|pandemic|covid|危机|风险|灾害|突发|疫情/,
  /intangible capital|industr|moneti|capitalis|media economy|ownership|digital labo|creator|convergence|gig work|产业|经济|劳动|资本|创作|融合/,
  /grassroots|citizen journal|investigative|participatory|alternative media|independent media|公民新闻|草根|调查报道|参与式/,
  /histor|republican era|mao.era|\bqing\b|press in the|19[0-8]\d|历史|歷史|报刊史|清末|民国|记忆|記憶/,
  /digital inequal|rural|ethnic|gender|minority|femin|women|cross.strait|hong kong|macau|taiwan|lgbt|性别|女性|乡村|少数民族|香港|台湾|台灣|农村/,
  /misinformation|disinformation|fake news|fact.check|rumou?r|media literacy|deepfake|谣言|虚假|假新闻|事实核查|錯誤信息|媒介素养/,
  /compar|cross.national|interdisciplin|cross.cultur|sociolog|比较|比較|跨文化|跨学科|社会学/,
];
export interface Article {
  id: string;
  journal: string;
  title: string;
  authors: string[];
  abstract: string;
  date: string;
  lang: string;
  doi: string;
  url: string;
  pdf: string;
  oa: boolean;
  tags: number[];
  scores: number[];
  source: string;
  added: string;
  archiveImport?: boolean;
  indexNote?: string;
  pages: string;
  volume: string;
  issue: string;
  inferred?: number[];
  relevance: number;
}
export interface Journal {
  id: string;
  name: string;
  scope: string;
  broad: boolean;
  home?: string;
  index?: string;
  issns?: string[];
  status?: string;
  additionalCheck?: {provider:string;checkedAt:string;records:number};
  fallback?: {primary:string;problem:string;attemptedAt:string;alternative:string;url?:string;issue?:string};
}
export interface Report {
  time: string;
  added: number;
  checked: number;
  errors: number;
  supplemental?: number;
  empty?: number;
  deferred?: number;
}
export interface Data {
  articles: Article[];
  journals: Journal[];
  logs: Report[];
}
export const norm = (s: string) =>
  simplify(s)
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
export const doi = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/^(?:https?:\/\/(?:dx\.)?doi.org\/|doi:\s*)/, "");
export function classify(title: string, abstract: string) {
  const t = simplify(title).toLowerCase(),
    a = simplify(abstract).toLowerCase();
  const scores = rules.map((r) =>
    r.test(t) ? (r.test(a) ? 95 : 85) : r.test(a) ? 58 : 0,
  );
  const tags = scores.flatMap((x, i) => (x ? [i] : []));
  const geo =
    /\b(china|chinese|prc|beijing|shanghai|guangzhou|shenzhen|hong kong|xinhua|wechat|weibo|douyin|xiaohongshu|bilibili|renmin|tsinghua|peking university)\b|中国|中國|北京|上海|新华社|微信|微博|抖音|小红书|香港/;
  const relevance = geo.test(t) ? 95 : geo.test(a) ? 70 : 0;
  return { scores, tags, relevance };
}
export function duplicate(a: Article) {
  return [
    a.id,
    a.doi && doi(a.doi),
    norm(a.title) +
      "|" +
      a.date.slice(0, 4) +
      "|" +
      norm(a.authors[0] || "").slice(0, 12),
    a.url.includes("/CN/Y") ? "" : a.url,
  ].filter(Boolean);
}
export function cite(a: Article, j: string, style: string) {
  const year = a.date.slice(0, 4),
    url = a.doi ? "https://doi.org/" + a.doi : a.url;
  const names = a.authors.map((n) => {
    if (/[\u3400-\u9fff]/.test(n) || n.includes(",")) return n;
    let parts = n.split(" ");
    if (parts.length === 1) return n;
    const last = parts.pop();
    return (
      last +
      ", " +
      (style === "APA 7" || style === "Harvard"
        ? parts.map((p) => p[0] + ".").join(" ")
        : parts.join(" "))
    );
  });
  const by = names.length
      ? names.join(style === "APA 7" ? " & " : " and ")
      : "Anonymous",
    vol = a.volume + (a.issue ? "(" + a.issue + ")" : ""),
    pages = a.pages ? ", " + a.pages : "";
  if (style === "MLA 9")
    return (
      (names.length > 2 ? names[0] + ", et al" : by) +
      ". “" +
      a.title +
      ".” " +
      [
        j,
        a.volume && "vol. " + a.volume,
        a.issue && "no. " + a.issue,
        year,
        a.pages && "pp. " + a.pages,
        url,
      ]
        .filter(Boolean)
        .join(", ") +
      "."
    );
  if (style === "Chicago")
    return (
      by +
      ". “" +
      a.title +
      ".” " +
      j +
      " " +
      vol +
      " (" +
      year +
      ")" +
      (a.pages ? ": " + a.pages : "") +
      ". " +
      url
    );
  if (style === "Harvard")
    return (
      by +
      " (" +
      year +
      ") ‘" +
      a.title +
      "’, " +
      j +
      ", " +
      vol +
      pages +
      ". " +
      url
    );
  return (
    by +
    " (" +
    year +
    "). " +
    a.title +
    ". " +
    j +
    (vol ? ", " + vol : "") +
    pages +
    ". " +
    url
  );
}
export function exportRefs(
  rows: Article[],
  journal: (x: Article) => string,
  fmt: string,
) {
  const clean = (s: string) => s.replace(/[\r\n]+/g, " ");
  const quote = (s: string) =>
    '"' +
    clean(s)
      .replace(/^[=+@\-\t]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  return (
    (fmt === "csv" ? "\uFEFFTitle,Authors,Journal,Date,DOI,URL\n" : "") +
    rows
      .map((a, i) => {
        const j = journal(a),
          y = a.date.slice(0, 4);
        if (fmt === "csv")
          return [a.title, a.authors.join("; "), j, a.date, a.doi, a.url]
            .map(quote)
            .join(",");
        if (fmt === "ris")
          return (
            [
              "TY  - JOUR",
              "TI  - " + a.title,
              ...a.authors.map((x) => "AU  - " + x),
              "JO  - " + j,
              "PY  - " + y,
              a.volume && "VL  - " + a.volume,
              a.issue && "IS  - " + a.issue,
              a.pages && "SP  - " + a.pages,
              a.doi && "DO  - " + a.doi,
              "UR  - " + a.url,
              "ER  - ",
            ]
              .filter(Boolean)
              .map(clean)
              .join("\n") + "\n"
          );
        return (
          "@article{cctc" +
          y +
          "_" +
          i +
          ",\n" +
          Object.entries({
            title: a.title,
            author: a.authors.join(" and "),
            journal: j,
            year: y,
            volume: a.volume,
            number: a.issue,
            pages: a.pages,
            doi: a.doi,
            url: a.url,
          })
            .filter(([, v]) => v)
            .map(
              ([k, v]) =>
                "  " +
                k +
                " = {" +
                clean(v)
                  .replace(/[{}\\]/g, "")
                  .replace(/[&%#_]/g, "\\$&") +
                "}",
            )
            .join(",\n") +
          "\n}"
        );
      })
      .join("\n")
  );
}

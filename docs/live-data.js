// Public snapshots only. Source observation, publication and client refresh are distinct.
const LiveData=(()=>{
// An editorial note belongs to one edition. A replacement page must be read again.
  const reviews=[
    ["https://sie-cn.tcu.edu.cn/info/1072/2761.htm","天津城建大学召开来华留学生高等教育质量再认证工作协调会","Tianjin Chengjian University","Accreditation coordination meeting","Campus news","The meeting concerns quality assurance for international education. No student application is requested."],
    ["https://sie-cn.tcu.edu.cn/info/1072/2769.htm","凝心聚力迎认证","Tianjin Chengjian University","Teaching preparation meeting","Campus news","Staff reviewed course preparation for accreditation. The meeting date is unrelated to admissions."],
    ["https://sie-cn.tcu.edu.cn/info/1072/2799.htm","高等学校来华留学生高等教育质量认证","Tianjin Chengjian University","On-site quality review","Campus news","A report on an accreditation visit. The dates describe a campus inspection."],
    ["https://www.ynufe.edu.cn/sooe/info/1211/6471.htm","2025年云南财经大学国际学生招生简章","Yunnan University of Finance and Economics","International admissions guide · 2025","Past cycle","Use this edition for background only. Check the current intake guide before applying."],
    ["https://www.ynufe.edu.cn/sooe/info/1211/6501.htm","2025年云南财经大学云南省政府奖学金","Yunnan University of Finance and Economics","Provincial scholarship · 2025 · Chinese edition","Past cycle","The guide concerns the 2025 intake. A current closing date cannot be inferred."],
    ["https://www.ynufe.edu.cn/sooe/info/1211/6511.htm","2025 Enrollment Guide","Yunnan University of Finance and Economics","Provincial scholarship · 2025 · English edition","Past cycle","This English guide covers the 2025 programme. Check the new call for eligibility."],
    ["https://laihua.jxnu.edu.cn/2023/1102/c5944a253058/page.htm","2024/2025学年江西师范大学","Jiangxi Normal University","Chinese Government Scholarship · 2024/25","Past cycle","The linked instructions belong to the graduate programme for this edition."],
    ["https://laihua.jxnu.edu.cn/2024/1127/c5944a266763/page.htm","2025-2026学年江西师范大学","Jiangxi Normal University","Chinese Government Scholarship · 2025/26","Past cycle","A previous academic year. Do not reuse the dates for another cohort."]
  ].map(([url,match,org,title,status,info])=>({url,match,org,title,status,info:info+" · Reviewed 27 Dec 2026"}));
  reviews.push(...[
  {
  "url": "https://cic.qust.edu.cn/info/1124/1492.htm",
  "match": "青岛科技大学2026年国际学生招生简章",
  "org": "Qingdao University of Science and Technology",
  "title": "International admissions · 2026",
  "status": "Past cycle",
  "info": "Page 7 lists 30 April 2026 for the Shandong provincial and corporate scholarships. Page 8 asks long-term Chinese students to apply before 30 November of the preceding year for spring, or before 31 May for autumn. Autumn degree applications are also before 31 May. Separate rules apply to other programmes. Do not reuse for 2027. · Reviewed 29 Dec 2026",
  "proof": "https://ciss-org-cn.oss-cn-beijing.aliyuncs.com/video/%E9%9D%92%E5%B2%9B%E7%A7%91%E6%8A%80%E5%A4%A7%E5%AD%A6/%E9%9D%92%E5%B2%9B%E7%A7%91%E6%8A%80%E5%A4%A7%E5%AD%A6%E6%8B%9B%E7%94%9F%E7%AE%80%E7%AB%A0.pdf"
},
  {
    "url": "https://www.ynufe.edu.cn/sooe/info/1211/8471.htm",
    "match": "云南财经大学2026年中国政府奖学金“高",
    "org": "Yunnan University of Finance and Economics",
    "title": "Graduate scholarship · 2026",
    "status": "Past cycle",
    "info": "Deadline 27 February 2026 at 24:00 Beijing time. Both university postings refer to the same graduate round. · Reviewed 28 Dec 2026",
    "proof": "https://www.ynufe.edu.cn/__local/0/D0/18/103E03D4287080377F3A6480FD0_E70CA1CA_4F247.pdf"
  },
  {
    "url": "https://www.ynufe.edu.cn/sooe/info/1211/8481.htm",
    "match": "云南财经大学2026年云南省政府奖学金国",
    "org": "Yunnan University of Finance and Economics",
    "title": "Provincial scholarship · 2026",
    "status": "Conflicting dates",
    "info": "The specific guide says before 17:00 Beijing time on 4 January. The general guide says 16 January. The February date was for additional scores. Do not reuse these dates. · Reviewed 28 Dec 2026",
    "proof": "https://www.ynufe.edu.cn/__local/6/FA/6C/2747349DFA3C9063CED3C702063_6E66E574_3769E.pdf",
    "alternate": "https://www.ynufe.edu.cn/__local/9/B5/A2/F861B8365C1DCBD8213FAA7B655_51CE098A_486E8.pdf"
  },
  {
    "url": "https://www.ynufe.edu.cn/sooe/info/1211/8601.htm",
    "match": "2026年云南财经大学国际学生招生简章",
    "org": "Yunnan University of Finance and Economics",
    "title": "International admissions · 2026",
    "status": "Past cycle",
    "info": "Self-funded students had until 15 June 2026. The national graduate scheme lists 27 February. The provincial award conflicts with its separate guide. · Reviewed 28 Dec 2026",
    "proof": "https://www.ynufe.edu.cn/__local/9/B5/A2/F861B8365C1DCBD8213FAA7B655_51CE098A_486E8.pdf"
  },
  {
    "url": "https://www.ynufe.edu.cn/sooe/info/1241/8401.htm",
    "match": "云南财经大学2026年中国政府奖学金“高",
    "org": "Yunnan University of Finance and Economics",
    "title": "Graduate scholarship · 2026",
    "status": "Past cycle",
    "info": "Deadline 27 February 2026 at 24:00 Beijing time. Both university postings refer to the same graduate round. · Reviewed 28 Dec 2026",
    "proof": "https://www.ynufe.edu.cn/__local/0/D0/18/103E03D4287080377F3A6480FD0_E70CA1CA_4F247.pdf"
  },
  {
    "url": "https://icuc.cuc.edu.cn/2026/1125/c7291a276752/page.htm",
    "match": "中国传媒大学国际学生奖学金项目一览表",
    "org": "Communication University of China",
    "title": "Scholarship comparison",
    "status": "Programme guide",
    "info": "The two language tables describe several routes. Dispatch authorities set bilateral deadlines. Teacher scholarship periods differ between the tables. Use an intake-specific notice. · Reviewed 28 Dec 2026",
    "proof": "https://icuc.cuc.edu.cn/_upload/article/files/5f/44/358456584554b5971abfc2b5138b/691ab91f-bdb7-4482-8045-9afd7c5b94b9.pdf"
  },
  {
    "url": "https://www.ynufe.edu.cn/sooe/info/1251/8381.htm",
    "match": "云南财经大学2026年云南省政府奖学金国",
    "org": "Yunnan University of Finance and Economics",
    "title": "Provincial scholarship · 2026",
    "status": "Conflicting dates",
    "info": "The specific guide says before 17:00 Beijing time on 4 January. The general guide says 16 January. The February date was for additional scores. Do not reuse these dates. · Reviewed 28 Dec 2026",
    "proof": "https://www.ynufe.edu.cn/__local/6/FA/6C/2747349DFA3C9063CED3C702063_6E66E574_3769E.pdf",
    "alternate": "https://www.ynufe.edu.cn/__local/9/B5/A2/F861B8365C1DCBD8213FAA7B655_51CE098A_486E8.pdf"
  },
  {
    "url": "https://iec.zzuli.edu.cn/2026/0315/c18425a346846/page.htm",
    "match": "2026年郑州轻工业大学来华留学生招生简",
    "org": "Zhengzhou University of Light Industry",
    "title": "International admissions · 2026",
    "status": "Past cycle",
    "info": "The university guide gives an application window from 31 March through 3 July 2026. It does not give a closing hour. · Reviewed 28 Dec 2026",
    "proof": "https://iec.zzuli.edu.cn/_upload/article/files/1b/f4/5640fd0f46dd8840efccfc5b01a2/59dca57c-ec0f-45c7-9c16-cad6c88762e5.pdf#page=2"
  }
]);
  reviews.push(...[
  {
    "url": "https://sie.cueb.edu.cn/Eng/scholarships/beijinggovernmentscholarship/index.htm",
    "match": "Beijing Government Scholarship",
    "org": "Capital University of Economics and Business",
    "title": "Beijing Government Scholarship",
    "status": "Date unconfirmed",
    "info": "CUEB describes three funding levels. Ask the school for the dated application call before planning a submission. · Reviewed 29 Dec 2026",
    "proof": "https://sie.cueb.edu.cn/zslq/jxj/6eb53894b52d46f9a07d05362127d730.htm"
  },
  {
    "url": "https://sie.cueb.edu.cn/Eng/scholarships/chinesegovernmentscholarship/index.htm",
    "match": "Chinese Government Scholarship",
    "org": "Capital University of Economics and Business",
    "title": "Chinese Government Scholarship",
    "status": "Date unconfirmed",
    "info": "The general November–March guidance varies by route. Confirm your embassy or university deadline in the current call. · Reviewed 29 Dec 2026",
    "proof": "https://sie.cueb.edu.cn/zslq/jxj/95584730bbd944a0b2ea7cc1034d387d.htm"
  },
  {
    "url": "https://sie.cueb.edu.cn/Eng/scholarships/confuciusinstitutescholarship/index.htm",
    "match": "Confucius Institute Scholarship",
    "org": "Capital University of Economics and Business",
    "title": "Chinese language teacher scholarships",
    "status": "Date unconfirmed",
    "info": "Application dates depend on the programme. Look for the annual host notice for the specific intake. · Reviewed 29 Dec 2026",
    "proof": "https://sie.cueb.edu.cn/zslq/jxj/index.htm"
  },
  {
    "url": "https://sie.cueb.edu.cn/Eng/scholarships/cuebscholarship/index.htm",
    "match": "CUEB Scholarship",
    "org": "Capital University of Economics and Business",
    "title": "CUEB Scholarship",
    "status": "Date unconfirmed",
    "info": "The linked university scholarship page has no current call. Contact the school to confirm whether this award is available. · Reviewed 29 Dec 2026",
    "proof": "https://sie.cueb.edu.cn/zslq/jxj/282227adb33d48a19e9d3cfc0cead947.htm"
  },
  {
    "url": "https://sie.cueb.edu.cn/zslq/jxj/6eb53894b52d46f9a07d05362127d730.htm",
    "match": "北京来华留学生政府奖学金",
    "org": "Capital University of Economics and Business",
    "title": "Beijing Government Scholarship · Chinese edition",
    "status": "Date unconfirmed",
    "info": "The funding categories describe coverage. There is no closing date for a specific intake here. · Reviewed 29 Dec 2026",
    "proof": "https://sie.cueb.edu.cn/zslq/jxj/6eb53894b52d46f9a07d05362127d730.htm"
  }
]);
  reviews.push(...[
  {
    "url": "https://gjc.nwupl.edu.cn/lhlh/jhj/115915.htm",
    "match": "西安市外国留学生奖学金介绍",
    "org": "Northwest University of Political Science and Law",
    "title": "Xi’an scholarship overview",
    "status": "Date unconfirmed",
    "info": "The page describes funding and student levels. The neighbouring results notice is for a different award. · Reviewed 30 Dec 2026",
    "proof": "https://gjc.nwupl.edu.cn/lhlh/jhj/115915.htm"
  },
  {
    "url": "https://sie.scut.edu.cn/20889/list.htm",
    "match": "Youth of Excellence Scheme of Chi",
    "org": "South China University of Technology",
    "title": "Youth of Excellence",
    "status": "Date unconfirmed",
    "info": "The programme menu identifies the scheme. Ask for the degree-specific notice and application period. · Reviewed 30 Dec 2026",
    "proof": "https://sie.scut.edu.cn/20889/list.htm"
  },
  {
    "url": "https://sie.scut.edu.cn/29048/list.htm",
    "match": "International Chinese Language Te",
    "org": "South China University of Technology",
    "title": "Language teachers scholarship",
    "status": "Date unconfirmed",
    "info": "The 2027 guide lists September 2027 and March 2028 starts. The FAQ gives 15 May for autumn and 31 October for spring as recurring guidance. Confirm this cycle with the host and recommending institution. · Reviewed 31 Dec 2026",
    "alternate": "https://sie.scut.edu.cn/fqa/main.psp",
    "proof": "https://sie.scut.edu.cn/_upload/article/files/93/2d/2279a6b648d3880e55ce14cc18bf/cef98e23-dea5-4a97-8e09-3c9931cbc5d2.pdf#page=2"
  },
  {
    "url": "https://sie.scut.edu.cn/29050/list.htm",
    "match": "International Chinese Language Te",
    "org": "South China University of Technology",
    "title": "Online Chinese programme",
    "status": "Date unconfirmed",
    "info": "A separate online route is listed. Its application deadline needs a dated call for that route. · Reviewed 30 Dec 2026",
    "proof": "https://sie.scut.edu.cn/29050/list.htm"
  },
  {
    "url": "https://gjjiaoyu.sdutcm.edu.cn/info/1193/1568.htm",
    "match": "山东中医药大学校长奖学金-国际教育学院（港澳台教育中心）",
    "org": "Shandong University of Traditional Chinese Medicine",
    "title": "President’s scholarship",
    "status": "Date unconfirmed",
    "info": "The 2021 posting date does not establish the closing day for a new intake. · Reviewed 30 Dec 2026",
    "proof": "https://gjjiaoyu.sdutcm.edu.cn/info/1193/1568.htm"
  },
  {
    "url": "https://ghc.sicau.edu.cn/info/1102/3933.htm",
    "match": "四川省外国留学生政府奖学金（SGS）申请指南",
    "org": "Sichuan Agricultural University",
    "title": "Provincial scholarship",
    "status": "Date unconfirmed",
    "info": "The original page returned HTTP 404. Check the university for a replacement call. · Reviewed 30 Dec 2026",
    "proof": "https://ghc.sicau.edu.cn/info/1102/3933.htm"
  },
  {
    "url": "https://ghc.sicau.edu.cn/info/1102/3936.htm",
    "match": "成都市政府友好城市奖学金申请指南",
    "org": "Sichuan Agricultural University",
    "title": "Chengdu sister cities",
    "status": "Date unconfirmed",
    "info": "The original page returned HTTP 404. Ask the partner city and host about nomination timing. · Reviewed 30 Dec 2026",
    "proof": "https://ghc.sicau.edu.cn/info/1102/3936.htm"
  },
  {
    "url": "https://gjjy.gduf.edu.cn/info/1052/1990.htm",
    "match": "2026年度广东金融学院来华留学生招生简章  Admission ",
    "org": "Guangdong University of Finance",
    "title": "International admissions 2026",
    "status": "Date unconfirmed",
    "info": "The 2026 brochure lists documents on page 9 and the application process on page 10. Neither page gives a deadline. Ask the admissions office about your intake. · Reviewed 30 Dec 2026",
    "proof": "https://gjjy.gduf.edu.cn/__local/3/D5/B1/30D9DFE09DC2D53E64D1D03F852_8341A7C5_1D53EAE.pdf#page=10"
  },
  {
    "url": "https://ghc.sicau.edu.cn/info/1102/3937.htm",
    "match": "成都市“一带一路”留学生政府奖学金申请指南",
    "org": "Sichuan Agricultural University",
    "title": "Chengdu Belt and Road award",
    "status": "Date unconfirmed",
    "info": "The original page returned HTTP 404. A new dated call is needed. · Reviewed 30 Dec 2026",
    "proof": "https://ghc.sicau.edu.cn/info/1102/3937.htm"
  },
  {
    "url": "https://gjy.nuist.edu.cn/2022/0303/c2842a190541/page.htm",
    "match": "南京信息工程大学龙山奖学金（B类）",
    "org": "Nanjing University of Information Science and Technology",
    "title": "Longshan scholarship B",
    "status": "Date unconfirmed",
    "info": "May and June refer to the review period for Type B. The separate 30 April 2027 date applies to Type A. Ask the international office for the Type B submission date. · Reviewed 31 Dec 2026",
    "alternate": "https://gjy.nuist.edu.cn/2021/0414/c2841a174825/page.htm",
    "proof": "https://gjy.nuist.edu.cn/2022/0303/c2842a190541/page.htm"
  },
  {
    "url": "https://iec.zzuli.edu.cn/18424/list.htm",
    "match": "奖学金 Scholarship",
    "org": "Zhengzhou University of Light Industry",
    "title": "Scholarship directory",
    "status": "Date unconfirmed",
    "info": "The regulations describe scholarship administration. For a closing date, request the annual notice naming your award and intake. · Reviewed 30 Dec 2026",
    "proof": "https://iec.zzuli.edu.cn/18424/list.htm"
  },
  {
    "url": "https://sice.qfnu.edu.cn/info/1226/2017.htm",
    "match": "2027年春季曲阜师范大学国际中文教师奖学金（一学期）",
    "org": "Qufu Normal University",
    "title": "Spring language scholarship",
    "status": "Conflicting dates",
    "info": "For March 2027 the Chinese table says 31 October 2026. The English line says before 31 October 2027. Confirm the correct year with admissions in writing. · Reviewed 30 Dec 2026",
    "proof": "https://sice.qfnu.edu.cn/__local/E/04/C4/8BE33E812378CB9118D42FC262B_1563241C_934492.pdf#page=1"
  },
  {
    "url": "https://www2.nynu.edu.cn/yuanxi/gjjy/jxj/nysfxygjxsjxj.htm",
    "match": "南阳师范学院国际学生奖学金-南阳师范国际教育学院中文",
    "org": "Nanyang Normal University",
    "title": "International student scholarship",
    "status": "Date unconfirmed",
    "info": "The overview describes eligibility and past performance. The submission date still needs a term-specific notice. · Reviewed 30 Dec 2026",
    "proof": "https://www2.nynu.edu.cn/yuanxi/gjjy/jxj/nysfxygjxsjxj.htm"
  },
  {
    "url": "https://gjjyxy.hrbcu.edu.cn/info/1208/3404.htm",
    "match": "2026年哈尔滨商业大学欧亚国家留学生奖学金项目",
    "org": "Harbin University of Commerce",
    "title": "Eurasian award 2026",
    "status": "Past cycle",
    "info": "The September 2026 start has passed. The February posting date is not an application deadline. · Reviewed 30 Dec 2026",
    "proof": "https://gjjyxy.hrbcu.edu.cn/info/1208/3404.htm"
  },
  {
    "url": "https://iec.dlmu.edu.cn/jxj/lnszfzxjxj.htm",
    "match": "辽宁省政府专项奖学金-大连海事大学留学生教育中心",
    "org": "Dalian Maritime University",
    "title": "Liaoning provincial award",
    "status": "Date unconfirmed",
    "info": "An application form is linked. Ask for the closing time on the corresponding provincial call. · Reviewed 30 Dec 2026",
    "proof": "https://iec.dlmu.edu.cn/jxj/lnszfzxjxj.htm"
  },
  {
    "url": "https://isao.ujn.edu.cn/jxjxm1/jnsgjycjxj.htm",
    "match": "济南市国际友城奖学金-济南大学留学生招生网",
    "org": "University of Jinan",
    "title": "Partner city scholarship",
    "status": "Date unconfirmed",
    "info": "The instructions and document list do not identify a current nomination deadline. Confirm the partner city's schedule. · Reviewed 30 Dec 2026",
    "proof": "https://isao.ujn.edu.cn/jxjxm1/jnsgjycjxj.htm"
  },
  {
    "url": "https://studyinlyu.lyu.edu.cn/2025/0701/c13401a246237/page.htm",
    "match": "临沂大学国际学生奖学金",
    "org": "Linyi University",
    "title": "International student awards",
    "status": "Date unconfirmed",
    "info": "Eligibility concerns enrolled students and academic performance. Confirm the departmental submission period. · Reviewed 30 Dec 2026",
    "proof": "https://studyinlyu.lyu.edu.cn/2025/0701/c13401a246237/page.htm"
  }
]);
  reviews.push(...[
  {
    "org": "Hainan Normal University",
    "title": "2025–26 summer school",
    "info": "The original notice was posted on 10 March 2025. The latest attempt timed out. Confirm a new call with the university. · Reviewed 30 Dec 2026",
    "status": "Date unconfirmed",
    "proof": "https://gjwh.hainnu.edu.cn/2025/0310/c1348a152523/page.htm",
    "url": "https://gjwh.hainnu.edu.cn/2025/0310/c1348a152523/page.htm",
    "match": "2025-03-102025-2026中国政府奖学金国际暑期学校项目招生简章"
  },
  {
    "org": "Huangshan University",
    "title": "Scholarship application form",
    "info": "The form itself names Huangshan University. Its file name refers to Anhui. Confirm the applicable award, year and submission window. · Reviewed 30 Dec 2026",
    "status": "Date unconfirmed",
    "proof": "https://www.hsu.edu.cn/_upload/article/files/20/61/46e985234df48c36042d2a7e6853/361cc1ff-845a-4027-9888-e4f41393b131.doc",
    "url": "https://www.hsu.edu.cn/_upload/article/files/20/61/46e985234df48c36042d2a7e6853/361cc1ff-845a-4027-9888-e4f41393b131.doc",
    "match": "Application form for Anhui Scholarship.doc"
  },
  {
    "org": "Beijing Wuzi University",
    "title": "International scholarship form",
    "info": "This document is a scholarship form. A dated university notice is needed for an application deadline. · Reviewed 30 Dec 2026",
    "status": "Date unconfirmed",
    "proof": "https://is.bwu.edu.cn/1.doc",
    "url": "https://is.bwu.edu.cn/1.doc",
    "match": "北京物资学院外国留学生奖学金申请表"
  }
]);
  const review=x=>reviews.find(r=>r.url===x.url&&x.title?.replace(/\s/g,"").includes(r.match.replace(/\s/g,"")));
  const day=86400000;
  const when=value=>Number.isFinite(Date.parse(value))?Date.parse(value):0;
  const latest=times=>Math.max(0,...times.map(when));
  const calendar=value=>typeof value==="string"&&/^\d{4}-\d\d-\d\d$/.test(value)&&when(value)>0&&new Date(value).toISOString().slice(0,10)===value;
  function trusted(url){
    try{const u=new URL(url);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&/\.(edu|ac)\.cn$/.test(u.hostname)}
    catch{return false}
  }
  const windowTime=s=>when(s.attemptedAt)||when(s.checked);
  function windows(rows,now=Date.now()){
    if(!Array.isArray(rows)||!rows.length)return false;
    const ids=new Set();
    for(const s of rows){
      if(!s||!trusted(s.url)||!calendar(s.checked)||when(s.checked)>now+day||
        (s.confirmedAt&&(!when(s.confirmedAt)||when(s.confirmedAt)>now+300000))||
        !s.org||!Array.isArray(s.calls)||!s.calls.length||
        (s.attemptedAt&&(!when(s.attemptedAt)||when(s.attemptedAt)>now+300000)))return false;
      for(const c of s.calls){
        if(!c?.id||typeof c.id!=="string"||ids.has(c.id)||!calendar(c.date)||c.start&&(!calendar(c.start)||c.start>c.date))return false;
        ids.add(c.id);
      }
    }
    return ["anso","ucas","grad"].every(id=>ids.has(id));
  }
  function updates(data,now=Date.now()){
    return !!(data&&(!data.attemptedAt||when(data.attemptedAt)>0&&when(data.attemptedAt)<=now+300000)&&Array.isArray(data.items)&&data.items.length&&data.items.every(x=>
      typeof x?.title==="string"&&x.title.trim()&&/^https:\/\/[^/]+\//i.test(x.url))&&
      data.checks&&Object.keys(data.checks).length&&Object.values(data.checks).every(t=>when(t)>0&&when(t)<=now+300000));
  }
  function time(key,body){
    if(key==="windows")return Math.max(0,...body.map(windowTime));
    if(key==="updates")return latest(Object.values(body.checks));
    if(key==="research")return when(body.logs?.[0]?.time);
    if(key==="portals")return latest(body.map(x=>x.date));
    return when(body.updated||body.day);
  }
  function older(key,body,prior){
    if(!prior)return false;
    if(time(key,body)<time(key,prior))return true;
    if(key==="windows"){
      const byURL=new Map(prior.map(x=>[x.url,windowTime(x)]));
      return body.some(s=>byURL.get(s.url)>windowTime(s));
    }
    if(key==="updates")return when(body.attemptedAt)<when(prior.attemptedAt)||Object.entries(prior.checks).some(([org,t])=>when(body.checks[org])<when(t));
    return false;
  }
  function explain(x,today){
    if(x.conflict)return "Conflicting deadline evidence · confirm with admissions";
    if(x.changed)return "Source changed · review the revised notice";
    if(x.unavailable)return "Recheck failed"+(x.issue?" ("+x.issue+")":"")+" · last known dates";
    if(!calendar(x.checked)||x.checked>today||when(today)-when(x.checked)>7*day)return "Verification overdue";
    return x.deadlineAt?"Closing time specified":"Closing hour not specified";
  }
  function citation(x){
    return [x.org,x.title,x.posted&&"Published "+x.posted,x.start&&"Opens "+x.start,
      x.date&&"Listed deadline "+(x.deadlineAt||x.date+" ("+(x.country==="JP"?"Tokyo":"Beijing")+" date)"),
      x.checked&&"Last successful comparison "+(x.confirmedAt||x.checked),
      x.changed?"Source changed, verify dates":x.unavailable?"Latest check failed, verify dates":"",
      x.url].filter(Boolean).join(" · ");
  }
  // Only small, public snapshots. Local storage can be unavailable in private browsing.
  const valid={updates,windows};
  function saved(key){
    try{
      const body=JSON.parse(localStorage.getItem("cctc:public:v1:"+key));
      if(valid[key](body))return body;
    }catch{}
    return null;
  }
  function choose(key,incoming){
    const prior=saved(key);
    if(incoming===null&&prior)return prior;
    if(!valid[key](incoming)||older(key,incoming,prior))throw Error("Invalid or older "+key+" snapshot");
    return incoming;
  }
  function store(key,body){
    try{
      if(valid[key](body)&&!older(key,body,saved(key)))localStorage.setItem("cctc:public:v1:"+key,JSON.stringify(body));
    }catch{}
  }
  // Fetch only revision numbers on the timer. The large public archive is read
  // when a reader opens a related tool. Private files never pass this boundary.
  const raw="https://raw.githubusercontent.com/sona4518/CHANDNI-CHOCK-TO-CHINA/main/";
  const published=()=>typeof location!=="undefined"&&
    (["sona4518.github.io","cctc.invalid","appassets.androidplatform.net"].includes(location.hostname)||!!globalThis.cctcIOS);
  const collections={monitor:["research","field","discovery"],campus:["portals","shelf","updates16"],
    archive:["catalogue"],directory:["faculty-checks","supplement"]};
  const latestVersions=new Map(),pending=new Map();
  async function revisions(groups=Object.keys(collections),force=false){
    if(!published())return {};
    const out={};
    await Promise.all(groups.map(async group=>{
      const names=collections[group];
      if(!names)return;
      const last=latestVersions.get(group);
      if(!force&&last&&Date.now()-last.read<240000){Object.assign(out,last.entries);return}
      if(!pending.has(group))pending.set(group,(async()=>{
        const r=await fetch(raw+"revision-"+group+".json",{cache:"no-cache",signal:AbortSignal.timeout(4500)});
        if(!r.ok)throw Error("Revision unavailable");
        const entries=await r.json();
        for(const name of names){
          const v=entries[name],old=last?.entries[name];
          if(!/^[a-f0-9]{64}$/.test(v?.hash)||!when(v.stamp)||when(v.stamp)>Date.now()+300000||
            old&&when(old.stamp)>when(v.stamp))throw Error("Invalid revision");
        }
        const record={read:Date.now(),entries:Object.fromEntries(names.map(n=>[n,entries[n]]))};
        latestVersions.set(group,record);
        return record;
      })().finally(()=>pending.delete(group)));
      try{Object.assign(out,(await pending.get(group)).entries)}catch{}
    }));
    return out;
  }
  async function publicCopy(name,version,validate){
    if(!Object.values(collections).flat().includes(name))throw Error("Unknown public file");
    const file=name+".json";
    const live=published();
    const key=raw+file;
    let cache,prior;
    if(live){
      try{
        cache=await caches.open("cctc-public-index-1");
        prior=await cache.match(key);
      }catch{}
    }
    const oldHash=prior?.headers.get("X-Revision")||"";
    const read=async(r,remote)=>{
      if(!r?.ok)throw Error("Missing public file");
      const bytes=await r.arrayBuffer();
      const parsed=JSON.parse(new TextDecoder().decode(bytes));
      if(!validate(parsed))throw Error("Incomplete public file");
      const at=name==="faculty-checks"?latest(parsed.map(x=>x.date)):time(name,parsed);
      if(!at||at>Date.now()+300000)throw Error("Invalid public date");
      let hash="";
      if(live&&globalThis.crypto?.subtle){
        const digest=await crypto.subtle.digest("SHA-256",bytes);
        hash=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,"0")).join("");
      }
      if(remote&&version&&hash&&hash!==version.hash)throw Error("Publication in progress");
      if(remote&&at<Number(prior?.headers.get("X-Observed")))throw Error("Older publication");
      if(remote&&cache&&hash)try{
        await cache.put(key,new Response(bytes,{headers:{"X-Revision":hash,"X-Observed":String(at),"Content-Type":"application/json"}}));
      }catch{}
      return {data:parsed,hash,at,saved:live?!remote&&(!version||!hash||version.hash!==hash):!!r.headers.get("X-CCTC-Cache")};
    };
    if(live&&version&&oldHash===version.hash){
      try{return await read(prior.clone(),false)}catch{}
    }
    if(live){
      try{return await read(await fetch(key,{cache:"no-cache",signal:AbortSignal.timeout(name==="catalogue"?22000:9000)}),true)}catch{}
      if(prior)try{return await read(prior,false)}catch{}
    }
    return read(await fetch(file,{cache:"no-cache",signal:AbortSignal.timeout(18000)}),false);
  }
  // These exact identifiers have been reconciled against their registration
  // records. Keep old IDs available to the owner's library and private notes.
  const oldPapers=new Map([
    ["10.61173/sede0a49","10.61173/88cyg462"],
    ["10.61173/fegwxn13","10.61173/ndezvn53"],
    ["10.5281/zenodo.21503700","dissertation"]
  ]);
  function paperReview(a){
    const key=String(a?.doi||a?.url||"").trim().toLowerCase().replace(/^https?:\/\/(?:dx\.)?doi\.org\//,"");
    return oldPapers.get(key)||"";
  }
  return {paperReview,reviews,review,windows,updates,time,older,explain,citation,when,choose,store,revisions,publicCopy,published};

})();
if(typeof module!=="undefined")module.exports=LiveData;
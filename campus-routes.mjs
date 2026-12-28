// Direct public routes observed on the universities' own home pages.
// A directory is an input to the scanner, never proof of an open intake.
const routes={
  "https://www.asnc.edu.cn/": ["https://gjjl.asnc.edu.cn/lxas/zsxx/index.htm"],
  "https://english.bucea.edu.cn/": ["https://english.bucea.edu.cn/Admission/Undergraduate/index.htm"],
  "https://sie.cuz.edu.cn/rxsq/sqzn/bks.htm": ["https://sie.cuz.edu.cn/info/1096/5461.htm"],
  "https://gjxy.dgut.edu.cn/index.htm": ["https://gjxy.dgut.edu.cn/info/1252/3822.htm"],
  "https://www.bnbu.edu.cn/en/": [
    "https://admission.bnbu.edu.cn/ido/programmes_courses.htm",
    "https://admission.bnbu.edu.cn/ido/scholarship.htm"
  ],
  "https://www.gtiit.edu.cn/": [
    "https://www.gtiit.edu.cn/student-international.aspx"
  ],
  "https://www.jmu.edu.cn/": [
    "https://zsb.jmu.edu.cn/"
  ],
  "https://www.sxdtdx.edu.cn/": [
    "https://www.sxdtdx.edu.cn/news-list-zhaoshengjiuye1.html"
  ],
  "https://www.sxnu.edu.cn/": [
    "https://gjjyxy.sxnu.edu.cn/lxsd/zsjz.htm"
  ],
  "https://www.nottingham.edu.cn/": [
    "https://www.nottingham.edu.cn/en/study-with-us/fees-and-scholarships.aspx"
  ],
  "https://www.yeu.edu.cn/": [
    "https://zhaosheng.yeu.edu.cn/"
  ],
  "https://www.yvtc.edu.cn/": [
    "https://zsjy.yvtc.edu.cn/"
  ],
  "https://www.zjut.edu.cn/": [
    "https://www.zjut.edu.cn/4492/list.htm"
  ]
};
export function directPages(home){
  const domain=new URL(home).hostname.replace(/^www\./,"");
  return (routes[home]||[]).map(x=>new URL(x)).filter(u=>u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&(u.hostname===domain||u.hostname.endsWith("."+domain)));
}

// Each miniature is drawn on the same viewBox so the ink lines and margins match.
const motifs=[
  ["理论","M4 8q6-2 12 2 6-4 12-2v17q-6-2-12 2-6-4-12-2zM16 10v17M7 13q3-1 6 1m-6 4q3-1 6 1m6-5 6-2m-6 7 6-2"],
  ["新闻","M6 5h21v20q0 3-3 3H6q-3 0-3-3V11h3zM6 9v15M10 10h6v6h-6zM20 10h4m-4 5h4M10 20h14m-14 4h9"],
  ["社交","M4 5h18v14H12l-6 5v-5H4zM22 12h6v13h-2v4l-6-4h-6v-6M9 10h8m-8 4h5"],
  ["政治","M4 10h6l14-6v20l-14-6H4zM8 18l3 9h5l-3-8M10 10v8m17-7 2-2m-2 8 2 2"],
  ["法规","M16 4v23m-8 0h16M4 10l12-3 12 3M7 10l-5 9h10zm18 0-5 9h10zM2 19q5 7 10 0m8 0q5 7 10 0"],
  ["国际","M29 16a13 13 0 1 1-26 0 13 13 0 1 1 26 0M3 16h26M6 8q10 6 20 0M6 24q10-6 20 0M16 3q-12 13 0 26 12-13 0-26"],
  ["智能","M7 7h18v18H7zM11 11h10v10H11zM12 3v4m8-4v4M12 25v4m8-4v4M3 12h4m-4 8h4m18-8h4m-4 8h4M14 16h4"],
  ["受众","M2 16Q16-4 30 16 16 36 2 16Zm20 0a6 6 0 1 1-12 0 6 6 0 1 1 12 0m-6 0h.01"],
  ["视觉","M3 6h26v20H3zM3 23l8-9 6 6 4-4 8 9M24 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0"],
  ["广告","M28 16a12 12 0 1 1-12-12M23 16a7 7 0 1 1-7-7m0 7L28 4m-5 5V4m0 5h5"],
  ["健康","M3 16h6l4-8 5 16 4-8h7M7 12V5h18v7M7 20v7h7m7 0h4v-7"],
  ["风险","M16 3 29 26H3zM16 11v7m0 4v.2"],
  ["产业","M4 5v22h24M9 22v-5m6 5V12m6 10v-7m6 7V8M8 12l7-6 6 3 6-6"],
  ["调查","M23 13a10 10 0 1 1-20 0 10 10 0 1 1 20 0M20 20l9 9M8 10h10M8 14h8M8 18h5"],
  ["历史","M8 26V7a3 3 0 0 0-6 0v3h6M5 4h18q3 0 3 3v15M11 29h16q3 0 3-4v-3H13v4q0 3-3 3t-2-3M12 10h10m-10 5h7"],
  ["地域","M26 13q0 7-10 16Q6 20 6 13a10 10 0 1 1 20 0m-6 0a4 4 0 1 0-8 0 4 4 0 1 0 8 0"],
  ["核实","M16 3Q10 7 5 7v9q0 8 11 13 11-5 11-13V7q-5 0-11-4M10 15l4 4 8-8"],
  ["跨界","M19 16a8 8 0 1 1-16 0 8 8 0 1 1 16 0M29 16a8 8 0 1 1-16 0 8 8 0 1 1 16 0"]
];
export function miniature(i:number) {
  const [text,path]=motifs[i];
  return `<span class="stamp" aria-hidden="true" lang="zh">${text}</span><svg class="medal" aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="currentColor"><circle cx="32" cy="32" r="30" stroke-dasharray="1 2.4"/><circle cx="32" cy="32" r="27"/><path d="M3 32H9M55 32H61M32 3V9M32 55V61"/><path transform="translate(16 16)" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65" d="${path}"/></svg>`;
}
export function profileBars(weeks:number[]){
  const max=Math.max(1,...weeks);
  return `<span class="weekBars" role="img" aria-label="Last eight weeks, oldest first. ${weeks.join(", ")} papers" title="Weekly publications · ${weeks.join(" / ")}">${weeks.map(n=>'<i style="height:'+Math.max(2,18*n/max)+'px"></i>').join("")}</span>`;
}
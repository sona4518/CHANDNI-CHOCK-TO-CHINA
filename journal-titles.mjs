// Exact registry names reviewed against the publisher or ISSN centre on 2026-12-23.
// An alias is evidence for one ISSN and one catalogue name only.
const aliases = new Map([
  // Verified on 28 December against the full serial name, publisher and number.
  ["1007-8770", ["现代传播 · Modern Communication", "现代传播：中国传媒大学学报",
    "https://www.cqvip.com/journal/84461A/detail"]],
  ["2373-9037", ["Media Industries Journal", "Media Industries",
    "https://portal.issn.org/resource/ISSN/2373-9037"]],
  ["2324-2035", ["Pacific Journalism Review", "Pacific Journalism Review – Te Koakoa",
    "https://publishers.issn.org/resource/ISSN/2324-2035"]],
  ["1864-1105", ["Journal of Media Psychology", "Journal of Media Psychology Theories Methods and Applications",
    "https://portal.issn.org/resource/ISSN/1864-1105"]],
  ["2372-479X", ["INTERNATIONAL JOURNAL OF LINGUISTICS & COMMUNICATION", "International Journal of Linguistics and Communication",
    "https://portal.issn.org/resource/ISSN/2372-479X"]],
  ["1424-1277", ["International Journal on Media Management", "The International Journal on Media Management",
    "https://www.tandfonline.com/journals/hijm20/about-this-journal"]],
]);

export function reviewedTitle(journal, meta) {
  const match = aliases.get(journal.id);
  if (!match || journal.name !== match[0] || meta?.title !== match[1] ||
      !Array.isArray(meta.issns) || !meta.issns.includes(journal.id)) return null;
  return { registryName: match[1], source: match[2] };
}

// Clean typographic escapes in publication metadata, never parse it as a document.
// Keep unknown entities, mathematical comparisons and meaningful bracketed titles.
const punctuation = new Map(Object.entries({
  amp: "&", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—",
  rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", hellip: "…", middot: "·"
}));

export function publicationTitle(value) {
  let text = String(value ?? "");
  if (text.includes("&") || text.includes("<")) {
    for (let pass = 0; pass < 2; pass++) {
      const before = text;
      text = text.replace(/&(#x[\da-f]{1,6}|#\d{1,7}|[a-z]{2,12});/gi, (raw, entity) => {
        if (entity[0] !== "#") return punctuation.get(entity) ?? raw;
        const point = entity[1].toLowerCase() === "x" ?
          parseInt(entity.slice(2), 16) : Number(entity.slice(1));
        if (point < 32 || point === 60 || point === 62 || point > 0x10ffff ||
            (point >= 0xd800 && point <= 0xdfff)) return raw;
        const char = String.fromCodePoint(point);
        return /[\p{Cc}\p{Cf}]/u.test(char) ? raw : char;
      });
      if (before === text) break;
    }
    text = text.replace(/(?:<|&lt;)\/?(b|strong|em|i|br)\s*\/?(?:>|&gt;)/gi,
      (match, tag, at, input) => tag.toLowerCase() === "br" && input[at + match.length] !== "—" ? " " : "");
  }
  return text.replace(/\s+/g, " ").trim();
}

// A shorter incoming byline can drop a co-author from a reviewed citation.
// Preserve the checked list only when every incoming name agrees, in order.
// New titles, reordered names or additional authors require fresh evidence.
export function retainByline(previous, incoming) {
  if (!previous?.metadataReview?.scope?.includes("byline") ||
      !incoming.url || previous.url !== incoming.url ||
      previous.title !== incoming.title || !Array.isArray(previous.authors) ||
      !Array.isArray(incoming.authors) || previous.authors.length < incoming.authors.length)
    return incoming;
  let last = -1;
  for (const name of incoming.authors) {
    last = previous.authors.indexOf(name, last + 1);
    if (last === -1) return incoming;
  }
  return { ...incoming, authors: [...previous.authors], metadataReview: previous.metadataReview };
}

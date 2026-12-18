// TF-IDF domain centroids from title matches. Abstain on sparse evidence.
export function refine(rows) {
  const df = new Map();
  const documents = rows.map((a) => {
    const s = (a.title + " " + a.abstract).toLowerCase();
    const terms = new Set(s.match(/[a-z]{4,}/g) || []);
    for (const part of s.match(/\p{Script=Han}+/gu) || [])
      for (let i = 1; i < part.length; i++) terms.add(part.slice(i - 1, i + 1));
    for (const t of terms) df.set(t, (df.get(t) || 0) + 1);
    return terms;
  });
  const centroids = Array.from({ length: 18 }, () => new Map());
  const length = (v) =>
    Math.sqrt(Array.from(v.values()).reduce((s, x) => s + x * x, 0)) || 1;
  const vectors = documents.map((d, i) => {
    const v = new Map();
    for (const term of d) {
      const n = df.get(term);
      if (n >= 3 && n < rows.length * 0.25)
        v.set(term, Math.log(rows.length / n));
    }
    const size = length(v);
    for (const [t, w] of v) {
      v.set(t, w / size);
      for (const c of rows[i].tags)
        if (rows[i].scores[c] >= 85)
          centroids[c].set(t, (centroids[c].get(t) || 0) + w / size);
    }
    return v;
  });
  const lengths = centroids.map(length);
  vectors.forEach((v, i) => {
    if (v.size < 4) return;
    const a = rows[i];
    centroids.forEach((m, c) => {
      if (a.tags.includes(c)) return;
      let dot = 0,
        shared = 0;
      for (const [k, w] of v)
        if (m.has(k)) {
          dot += m.get(k) * w;
          shared++;
        }
      const score = dot / lengths[c];
      if (shared >= 4 && score >= 0.34) {
        a.tags.push(c);
        a.scores[c] = Math.round(score * 100);
        (a.inferred ??= []).push(c);
      }
    });
  });
}

import editions from "./editions.js";
// Combine attempts on the same UTC day without promoting an old page to a new read.
export function combineAttempts(previous, current) {
  const old =
    previous && previous.ror === current.ror && previous.date === current.date
      ? previous
      : {};
  const union = (a = [], b = []) => [...new Set([...a, ...b])];
  const item = { ...current };
  item.readPages = union(current.readPages, old.readPages);
  item.failedPages = union(current.failedPages, old.failedPages).filter(
    (url) => !item.readPages.includes(url),
  );
  // Older snapshots lack page identities. Only the largest proven count is safe.
  item.read = Math.max(current.read || 0, old.read || 0, item.readPages.length);
  item.unknownFailures = [old, current].some(
    (x) =>
      x.unknownFailures ||
      (x.read && x.state === "Partial" && !x.failedPages?.length),
  );
  if (!item.unknownFailures) delete item.unknownFailures;
  item.notices = editions.merge(old.notices,current.notices);
  const cause =
    current.sectionFailure ||
    (current.state &&
    !["Partial", "No match", "Matched"].includes(current.state)
      ? current.state
      : "") ||
    old.sectionFailure;
  if (!item.read) {
    item.state = String(cause || "No public index").slice(0, 65);
    delete item.sectionFailure;
  } else if (item.failedPages.length || item.unknownFailures) {
    item.state = "Partial";
    item.sectionFailure = cause || "Some sections unavailable";
  } else {
    delete item.sectionFailure;
    item.state = item.notices.some((x) => x.last === current.date)
      ? "Matched"
      : "No match";
  }
  if (item.read) item.last = item.date;
  item.history = [
    ...(item.history || []).filter((x) => x.date !== item.date).slice(-29),
    { date: item.date, state: item.state },
  ];
  return item;
}

// A new retry skips only today's complete reads. An explicit resume also
// preserves failed attempts in this pass, so slow sites cannot starve later ones.
export function completedSites(schools, previous, day, { retry = false, checkpoint = [] } = {}) {
  const saved = new Set(checkpoint);
  return new Set(schools.filter(({ror, url}) => {
    const row = previous.get(ror);
    if (!row || row.date !== day || row.url !== url) return false;
    return saved.has(ror) || (retry && row.read > 0 &&
      (row.state === "Matched" || row.state === "No match"));
  }).map(school => school.ror));
}

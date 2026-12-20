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
  const notices = new Map();
  for (const row of [...(old.notices || []), ...(current.notices || [])]) {
    const prior = notices.get(row.url);
    const newer = prior && prior.last > row.last ? prior : row;
    const seen = [row.seen, prior?.seen].filter(Boolean).sort()[0];
    notices.set(row.url, { ...newer, ...(seen && { seen }) });
  }
  item.notices = [...notices.values()];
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

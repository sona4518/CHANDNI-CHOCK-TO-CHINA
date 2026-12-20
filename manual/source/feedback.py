"""Summarise voluntarily provided CCTC review worksheets in a private folder."""
import argparse
from collections import Counter
import csv
import hashlib
from pathlib import Path
from pypdf import PdfReader

FIELDS = ("preference", "example", "decision", "concern")

def safe(value):
    text = str(value or "").replace("\x00", "").strip()
    # Treat spreadsheet input as literal text.
    return "'" + text if text.startswith(("=", "+", "-", "@", "＝", "＋", "－", "＠")) else text

def combine(folder, output):
    found = set()
    stats = Counter()
    rows = []
    for file in sorted(folder.glob("*.pdf")):
        try:
            if file.stat().st_size > 25000000:
                raise ValueError("oversize")
            digest = hashlib.sha256(file.read_bytes()).hexdigest()
            if digest in found:
                stats["identical copies"] += 1
                continue
            found.add(digest)
            fields = PdfReader(file).get_fields() or {}
            values = [safe(fields[name].get("/V", "")) for name in FIELDS]
            if not any(values):
                stats["blank"] += 1
                continue
            pref = values[0].upper()
            stats[pref if pref in ("A", "B", "C", "D") else "manual review"] += 1
            rows.append([digest[:16], *values])
        except Exception:
            stats["unreadable or unexpected form"] += 1
    # Never replace an earlier review.
    with output.open("x", encoding="utf-8-sig", newline="") as target:
        writer = csv.writer(target)
        writer.writerow(["response", *FIELDS])
        writer.writerows(rows)
    print(f"{len(rows)} responses. {dict(stats)}")
    return stats

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if not args.folder.is_dir():
        parser.error("Choose a folder of local PDF responses.")
    combine(args.folder, args.output)

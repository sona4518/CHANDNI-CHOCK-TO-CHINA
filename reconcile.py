"""Reconcile CCTC identifiers with the public Crossref Retraction Watch CSV.
Only matches and aggregate diagnostics are persisted. Raw downloads stay off Git.
"""
import csv, datetime, json, re, sys
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import quote
from tempfile import TemporaryDirectory
from shutil import copyfileobj

SOURCE = "https://gitlab.com/crossref/retraction-watch-data/-/raw/main/retraction_watch.csv?ref_type=heads"

def doi(value):
    text = re.sub(r"^https?://(?:dx\.)?doi\.org/", "", str(value).strip().lower())
    return text if re.fullmatch(r"10\.\d{4,9}/[^\s]+", text) else ""

def link(identifier):
    return "https://doi.org/" + quote(identifier, safe="/:;()-._")

def run(path):
    index = {}
    for name in ("research","catalogue","supplement","shelf","field","discovery"):
        data=json.loads(Path(name+".json").read_text(encoding="utf8"))
        for key in ("articles","books","papers","records","additional","toc"):
            for r in data.get(key,[]):
                target=doi(r.get("doi")) or doi(r.get("url"))
                if target:index[target]=r["title"]
    matches={}
    with open(path,encoding="utf-8-sig",newline="") as src:
        reader=csv.DictReader(src)
        if not {"OriginalPaperDOI","RetractionDOI","RetractionNature"} <= set(reader.fieldnames):
            raise ValueError("Unexpected Crossref columns")
        total=0
        for r in reader:
            total+=1
            target=doi(r["OriginalPaperDOI"])
            if target not in index:continue
            notice=doi(r["RetractionDOI"])
            nature=r["RetractionNature"] or "Record update"
            try: issued=datetime.datetime.strptime(r["RetractionDate"].split()[0],"%m/%d/%Y").date().isoformat()
            except (ValueError,IndexError): issued=""
            url=link(notice) if notice else link(target)
            matches[(target,url,nature)]=dict(target=target,title=index[target],org="Retraction Watch · "+nature,date=issued,url=url,info="Crossref / Retraction Watch record "+r["Record ID"]+". Check the publisher before citing.",links=[dict(label="Original record",url=link(target))])
    if total<50000 or not index:raise ValueError("Incomplete input")
    file=Path("updates16.json")
    previous=json.loads(file.read_text(encoding="utf8"))
    other=[r for r in previous["corrections"] if not r["org"].startswith("Retraction Watch ·")]
    previous["corrections"]=other+list(matches.values())
    previous["watch"]=dict(rows=total,identifiers=len(index),matched=len(matches),source=SOURCE,checked=datetime.datetime.now(datetime.timezone.utc).date().isoformat())
    print(previous["watch"])
    tmp=file.with_suffix(".partial")
    tmp.write_text(json.dumps(previous,ensure_ascii=False,separators=(",",":")),encoding="utf8")
    tmp.replace(file)

if __name__=="__main__":
    if len(sys.argv)>1:run(sys.argv[1])
    else:
        with TemporaryDirectory() as folder:
            path=Path(folder)/"watch.csv"
            with urlopen(SOURCE, timeout=120) as response, path.open("wb") as out:copyfileobj(response,out)
            run(path)

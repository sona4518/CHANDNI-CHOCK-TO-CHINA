from pathlib import Path
import sys
root = Path("out/CCTC-win32-" + sys.argv[1])
assert (root / "CCTC.exe").is_file()
rows = []
for p in sorted(root.rglob("*"),key=lambda p:-len(p.parts)):
    name=str(p.relative_to(root)).replace("/", "\\")
    assert not set('$"\n\r*?').intersection(name)
    rows.append(('RMDir' if p.is_dir() else 'Delete')+' "$INSTDIR\\'+name+'"')
Path("native/remove-files.nsh").write_text("\n".join(rows)+"\n",encoding="utf8")

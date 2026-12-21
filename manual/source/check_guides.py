import pymupdf as fitz,sys,json,re
from PIL import Image
from pathlib import Path
sys.path.insert(0,'qa/decoder172')
import zxingcpp
urls=set()
for title,count in [('Quick-Start',16),('Illustrated-Guide',125)]:
 doc=fitz.open('output/pdf/CCTC-'+title+'.pdf')
 assert len(doc)==len(doc.get_toc())==count
 codes=0
 for i,p in enumerate(doc):
  if i%16==0:sheet=Image.new('RGB',(800,1136),'white')
  pix=p.get_pixmap(matrix=fitz.Matrix(.33,.33))
  sheet.paste(Image.frombytes('RGB',(pix.width,pix.height),pix.samples),(200*(i%4),284*((i%16)//4)))
  if i%16==15 or i==count-1:sheet.save(f'qa/{title}{i//16}.png')
  for l in p.get_links():
   r=l['from']
   assert p.rect.contains(r)
   if 'uri' not in l:
    assert 0<=l['page']<count
    continue
   url=l['uri']
   urls.add(url)
   if abs(r.width-r.height)>.5:continue
   pix=p.get_pixmap(matrix=fitz.Matrix(4,4),clip=r+(-2,-2,2,2))
   q=zxingcpp.read_barcode(Image.frombytes('RGB',(pix.width,pix.height),pix.samples))
   assert q and q.text==url,(i+1,url)
   codes+=1
  for m in re.findall(r'.{0,14}1\.9\.[012].{0,14}',p.get_text()):print('check',i+1,m)
 print(title,count,codes,len(urls))
 assert codes== (32 if count==16 else 284)
Path('qa/urls.json').write_text(json.dumps(sorted(urls)))

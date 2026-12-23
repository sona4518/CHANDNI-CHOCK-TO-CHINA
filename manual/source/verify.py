from pypdf import PdfReader
import json,os,re
pdf=PdfReader('output/pdf/CCTC-Illustrated-Guide.pdf')
qr=[];links=set();counts=[0,0];dest=[]
assert len(pdf.pages)==len(pdf.outline)==125
for cover in (pdf.pages[0],pdf.pages[-1]):
 assert '1.12.1' in re.sub(r'\s+', '', cover.extract_text())
# Check destinations as well as whether each link resolves inside the PDF.
last = pdf.pages[-1]
assert any(a.get_object().get('/Dest') and a.get_object()['/Dest'][0].idnum==pdf.pages[-2].indirect_reference.idnum for a in last['/Annots'])

for i,p in enumerate(pdf.pages,1):
 ids=[]
 for an in p.get('/Annots',[]):
  a=an.get_object()
  x,y,b,h=map(float,a['/Rect'])
  assert 0<=x<b<=600 and 0<=y<h<=850,(i,x,y,b,h)
  if '/Dest' in a:
   assert a['/Dest'][0].idnum in [pg.indirect_reference.idnum for pg in pdf.pages]
   counts[0]+=1
   continue
  u=a['/A']['/URI']
  assert u.startswith('https://')
  links.add(u);counts[1]+=1
  if abs(b-x-h+y)<.5:ids.append([x,y,b-x,u])
 qr.append(ids)
print(counts,len(links),sum(map(len,qr)))
json.dump(qr,open('qa/illustrated-links.json','w'));json.dump(sorted(links),open('qa/urls.json','w'))

# QR validation does not catch missing Chinese glyphs.
review_doc = PdfReader('output/pdf/CCTC-Illustrated-Guide.pdf')
policy_page = review_doc.pages[117].extract_text()
assert '发布时间' in policy_page and '申请截止时间' in policy_page
assert all(not any(bad in page.extract_text() for bad in ('\x00', '\ufffd')) for page in review_doc.pages)

from pypdf import PdfReader
import json,os
pdf=PdfReader('output/pdf/CCTC-Illustrated-Guide.pdf')
qr=[];links=set();counts=[0,0];dest=[]
assert len(pdf.pages)==len(pdf.outline)==100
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

from pathlib import Path
import pymupdf as pdf, shutil, io, sys, collections, re
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from reportlab.lib.utils import simpleSplit
import PIL.Image as Image
from PIL import ImageDraw
base='https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/'
path=Path("qa/manual160")
path.mkdir(exist_ok=True)
art=Path("qa/water")
for face,filename in [('serif','georgia'),('sans','segoeui'),('bold','segoeuib')]:
 fm.registerFont(TTFont(face,"C:/Windows/Fonts/"+filename+".ttf"))
ink="#082F38";teal="#075F5B";umber="#92444F";muted="#45616A";sand="#FAF8F1"
W,H=600,850
spec=[
 ("Quick-Start","Quick start","Your study desk","Search, read and get back to your work.", "Open the guide"),
 ("Guide","Illustrated field guide","The research desk","Find the right call, check the evidence and record your next step.", "Open the field guide"),
 ("Student-Review","Student review","A student’s review","Follow a shortlist from the first search to an admissions reply.","Review the cases")
]
def label(c,x,y,s,size=12,colour=ink,font="sans",right=False):
 c.setFillColor(HexColor(colour));c.setFont(font,size)
 width=fm.stringWidth(s,font,size)
 assert x+(0 if right else width)<W-3 and (not right or x-width>=3) and y<841,(x,y,s,size)
 (c.drawRightString if right else c.drawString)(x,H-y,s)
def line(c,y):
 c.setStrokeColor(HexColor('#C9DAD7'));c.setLineWidth(.8);c.line(36,H-y,W-36,H-y)
def box(c,x,y,w,h,r,color):
 c.setFillColor(HexColor(color));c.roundRect(x,H-y-h,w,h,r,stroke=0,fill=1)
def snapshot(c,file,x,y,w):
 im=ImageReader(str(art/file));a,b=im.getSize();h=b*w/a
 box(c,x-4,y-4,w+8,h+8,12,"#C7DAD6")
 c.saveState();p=c.beginPath();p.roundRect(x,H-y-h,w,h,10);c.clipPath(p,stroke=0)
 c.drawImage(im,x,H-y-h,w,h);c.restoreState()
def text(c,x,y,body,w,size=13,leading=18):
 for chunk in simpleSplit(body,'sans',size,w):
  label(c,x,y,chunk,size,muted);y+=leading
 return y
def front(short,title,headline,sub,action):
 out=io.BytesIO();c=canvas.Canvas(out,pagesize=(W,H))
 def top(num,heading,description):
  box(c,0,0,W,H,0,sand)
  label(c,36,42,"CCTC     /     "+title.upper(),10,teal,"bold")
  label(c,564,42,"30 DEC 2026     /     1.16.0",10,teal,"bold",True)
  line(c,58)
  label(c,35,110,heading,34,ink,"serif");label(c,36,139,description,13,muted)
 def foot(n,dest,caption):
  line(c,770);label(c,36,807,"%02d    /    03"%n,11,teal,"bold")
  label(c,133,807,"Open CCTC",12,teal,"bold")
  label(c,564,807,caption+"   >",12,teal,"bold",True)
  c.showPage()
 top(1,headline,sub);snapshot(c,"chromium1440-middle.png",36,165,528)
 y=541
 for name,body in [
  ("01    Make Minimalist","The menu keeps your saved work. The currency panel folds away and the search landscape fills the row."),
  ("02    Minimalist 2x","Keep every menu tool. 2x shortens card captions, hides repeat shortcuts and pauses scenery. In Settings, choose Customise Minimalist 2x to keep any group."),
  ("03    Restore the full menu","Open Settings and select Show both Minimalist controls. Turn off Minimalist 2x in the menu, then turn off Make Minimalist.")
 ]:
  label(c,36,y,name,14,ink,'bold');y=text(c,36,y+20,body,518,12.6,17.4)+20
 assert y<791,y
 foot(1,1,"Check a deadline")
 top(2,"A date worth checking","My workspace   /   Decisions")
 snapshot(c,"webkit-routes.png",38,182,201)
 label(c,38,650,"Example screen from this edition",10,muted)
 y=193
 for name,body in [
  ("Start with the right list","Open requires a source match within 48 hours. Select Why open? for the local time of the latest check. Look under Check dates for uncertain calls."),
  ("Compare routes","Expand Compare routes in this notice. Match the award, degree and round. Check your local time when a precise cutoff is given. Ask admissions if the notice gives only a date."),
  ("Set a next step","Use Check this deadline to record your progress and a date to check again. Save progress keeps this on the device. A change to the deadline calls for another check."),
  ("Watch for changes","Select Watch deadline. Revisit Deadline alerts after a source refresh. A personal note or a reminder never verifies a public date.")
 ]:
  label(c,266,y,name,15,ink,'bold');y=text(c,266,y+23,body,293,12.7,17.6)+24
 assert y<765,y
 box(c,36,675,204,68,10,"#E0EFE9");label(c,47,700,"Verify before applying",12,teal,"bold")
 label(c,47,722,"Open the current app   >",11,teal,"bold")
 foot(2,2,"Review the evidence")
 top(3,"Evidence before citation","My workspace   /   Paper alerts")
 snapshot(c,"webkit-paper-alerts.png",363,178,198)
 y=191
 for name,body in [
  ("Check a saved paper","In Paper alerts, check the publisher’s correction or retraction. Follow the notice before using Mark reviewed. Check the article even if no alert appears."),
  ("Check supervision","Filter by institution, topic and degree. Check both sources for the role, then ask the department to confirm current places."),
  ("Search without Wi-Fi","Open Offline search and save the index. Search books, articles and funding on this device. Reconnect for official notices."),
  ("Check both dates","In Deadline conflicts, compare both texts, intake, route and local time. Copy the question to ask admissions for clarification.")
 ]:
  label(c,36,y,name,15,ink,'bold');y=text(c,36,y+22,body,301,12.55,17.3)+17
 assert y<656,y # keep clear of the QR
 label(c,364,627,"Source checks change over time.",10,muted)
 box(c,36,659,526,98,12,"#DCEDE9")
 c.drawImage("install-qr.png",45,H-748,80,80)
 label(c,139,687,"Scan to open the latest listings",14,ink,"bold")
 text(c,139,708,"These examples show one point in time. Check the source in the app for the latest dates and decisions.",399,12.4,17)
 foot(3,3,action)
 c.save();return pdf.open(stream=out.getvalue(),filetype="pdf")

def make(spec):
 short,title,*rest=spec
 name="CCTC-"+short+".pdf"
 src=Path("manual")/name
 bodyName='CCTC-Illustrated-Guide.pdf' if short=='Guide' else name
 source=pdf.open(Path("output/pdf")/bodyName)
 assert len(source)=={"Guide":125,"Quick-Start":16,"Student-Review":5}[short]
 out=pdf.open()
 out.insert_pdf(front(*spec))
 out.insert_pdf(source,widgets=True)
 n=len(out)
 for i in range(3):
  p=out[i]
  def link(rect,to):
   z={'from':pdf.Rect(rect)}
   if isinstance(to,str): z.update(kind=pdf.LINK_URI,uri=to)
   else:z.update(kind=pdf.LINK_GOTO,page=to,to=pdf.Point(0,0))
   p.insert_link(z)
  link((126,784,229,820),base)
  link((355,782,566,822),i+1)
  link([(35,160,565,503),(36,675,240,743),(36,659,563,755)][i],base)
 toc=[[1,title+'  /  1.16.0',1],[2,'Check a deadline',2],[2,'Evidence before citation',3]]
 toc += [[level,t,num+3] for level,t,num in source.get_toc()]
 out.set_toc(toc)
 # Keep references to the printed page numbers accurate in PDF viewers.
 out.set_page_labels([dict(startpage=0,style="r",firstpagenum=1),dict(startpage=3,style="D",firstpagenum=1)])
 out.set_metadata({'title':title+'  |  CCTC 1.16.0','author':'Chandni Chowk to China','subject':'Student tools and source verification'})
 dest=path/name
 out.save(dest,garbage=3,deflate=True)
 doc=pdf.open(dest)
 assert len(doc)==n and len(doc.get_toc())==len(toc)
 assert dest.stat().st_size<99000000
 def targets(page,offset=0):
  return collections.Counter(r['uri'] if r['kind']==2 else r['page']+offset for r in page.get_links())
 total=0
 for i,page in enumerate(doc):
  if i>=3:
   assert targets(source[i-3],3)==targets(page),(i,targets(source[i-3],3)-targets(page))
   assert re.sub(r'\s+','',source[i-3].get_text())==re.sub(r'\s+','',page.get_text()),i
  for L in page.get_links():
   assert page.rect.contains(L['from']) and (L['kind']==2 or 0<=L['page']<n),(i,L)
   total+=1
  px=page.get_pixmap(matrix=pdf.Matrix(.35,.35))
  assert min(px.samples)<150
  if i in (0,1,2,3,4,10,n-1):
   page.get_pixmap(matrix=pdf.Matrix(.88,.88)).save(path/(short+'-'+str(i)+'.png'))
 if short=='Student-Review':
  last=doc[-1]
  assert len(list(last.widgets()))==4
  for field in last.widgets():
   field.field_value='Sample entry'
   field.update()
  reopened=pdf.open(stream=doc.tobytes(),filetype='pdf')
  assert reopened[-1].get_text().count('Sample entry')==4
 doc.close()
 print(short,n,total,dest.stat().st_size,flush=True)
 return dest,src,Path("docs/guides")/bodyName

files=[make(s) for s in spec]
if 'publish' in sys.argv:
 for dest,src,public in files:
  shutil.copyfile(dest,src)
  shutil.copyfile(dest,public)

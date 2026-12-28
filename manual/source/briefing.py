"""Create the 1.14.2 reading supplement from the two live browser checks.
Run tests/daily-briefing.mjs with the published URL first, then run this from project root.
Build edition.py and student_review.py first. Only newly typeset pages are included.
"""
from pathlib import Path
from io import BytesIO
import pymupdf as pdf
from reportlab.pdfgen.canvas import Canvas
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.graphics import renderPDF
from reportlab.lib.utils import simpleSplit

out=Path('output/pdf')
out.mkdir(exist_ok=True,parents=True)
app='https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/'
release='https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA/releases/tag/v1.14.2'
buf=BytesIO()
c=Canvas(buf,pagesize=(600,850))
c.setTitle("CCTC | A reader's guide to Daily briefing")
ink='#0A303A'
green='#006858'
paper='#FFFEFA'
rust='#9B4527'
def rect(x,y,w,h,colour):
    c.setFillColor(colour)
    c.rect(x,y,w,h,fill=1,stroke=0)
def label(x,y,s,size=12,font='Helvetica',col=ink):
    c.setFont(font,size)
    c.setFillColor(col)
    c.drawString(x,y,s)
    assert x+c.stringWidth(s,font,size)<=598,(s,x,y)
def para(x,y,s,width=500,size=13,spacing=18):
    for line in simpleSplit(s,'Helvetica',size,width):
        label(x,y,line,size)
        y-=spacing
    return y
def start(n,title,subtitle):
    rect(0,0,600,850,paper)
    rect(0,721,600,129,ink)
    rect(0,717,600,4,'#D9A25F')
    for i in range(3):
        rect(478+i*29,772,22,4,'#FFD58D' if i<n else '#54737A')
    label(36,813,"C C T C     /     READER'S GUIDE                                   28 DEC 2026     /     1.14.2",11,'Helvetica-Bold','#FFD58D')
    label(35,769,title,33,'Times-Bold',paper)
    label(37,740,subtitle,12,'Helvetica',paper)
    rect(37,49,526,1,'#D2CABC')
    rect(37,49,526*n/3,2,rust)
    label(37,28,'CHANDNI CHOWK TO CHINA     /     DAILY BRIEFING',10,'Helvetica-Bold',green)
    label(505,28,'0'+str(n)+'  /  03',11,'Helvetica-Bold')
def link(x,y,title,url):
    label(x,y,title,13,'Helvetica-Bold',green)
    c.linkURL(url,(x,y-4,x+c.stringWidth(title,'Helvetica-Bold',13),y+15))
def qr(x,y,url):
    obj=QrCodeWidget(url,barWidth=92,barHeight=92)
    d=Drawing(92,92)
    d.add(obj)
    renderPDF.draw(d,c,x,y)
    c.linkURL(url,(x,y,x+92,y+92))
def shot(name,x,y,w,h):
    c.drawImage('qa/brief'+name+'.png',x,y,w,h,preserveAspectRatio=True,anchor='c')
def tip(x,y,num,title,body,w):
    label(x,y,num,11,'Helvetica-Bold',rust)
    label(x+27,y-1,title,17,'Times-Bold')
    return para(x+27,y-23,body,w-27,12.5,17)
start(1,'Your research workspace','Explore a supervisor profile, save a search and compare new information.')
c.drawImage('qa/room-chromiumSupervisors.png',36,364,528,338,preserveAspectRatio=True,anchor='c')
tip(37,337,'01','Find a supervisor','In My workspace, search Supervisors by topic, name or university. Filter for additional institutional evidence. Confirm the next intake with the department.',525)
tip(37,254,'02','Return to your results','Choose Save this search in Filter opportunities, Updates or the research window. Open Searches to run it again. Continue restores your place on this device.',525)
rect(36,66,528,106,'#E4F1EC')
qr(43,73,app)
link(148,141,'Open CCTC online',app)
para(148,117,'Use browser Back and Forward to revisit a filtered list in this tab. Ctrl + K or Command + K from Explore finds a tool.',397,12,16)
c.showPage()
start(2,'Before you apply','Review the application window and the evidence behind it.')
c.drawImage('qa/room-webkitProof.png',36,148,222,526,preserveAspectRatio=True,anchor='c')
tip(280,669,'01','Compare your evidence','Open Details, then Source evidence & eligibility. Check each requirement against the official notice. Your self-check clears on leaving.',280)
tip(280,503,'02','Watch a deadline','Choose Watch deadline on a reviewed call. Check Deadline alerts in My workspace after the next data refresh. Keep your own reminders.',280)
tip(280,341,'03','Look for revisions','History combines changes detected on this device with source comparisons. Recheck the intake before relying on a new date.',280)
rect(36,68,528,63,'#F6E9D4')
para(49,106,'A failed connection is a reason to recheck. A changed page needs review. Neither alone proves an application closed.',497,12.5,17)
c.showPage()
start(3,'Before you cite','A short verification routine for students, teachers and newsrooms.')
c.drawImage('qa/room-webkitSupervisors.png',350,205,211,498,preserveAspectRatio=True,anchor='c')
tip(36,667,'01','Find a topic','Open My digest for papers indexed in the last day or week. Search a topic or clear it to use profile interests when personalisation is on.',296)
tip(36,514,'02','Keep a short reading list','In the paper reader, enter a topic and use Add to queue. Change the order in Reading queue. Searches and queued papers stay on this browser.',296)
tip(36,354,'03','Check what changed','Search Since your last visit by title or institution. Check the publisher for revisions and retractions before citing an article.',296)
rect(36,68,528,112,'#E4F1EC')
link(49,148,'Read the release notes',release)
para(49,123,'The active app checks for fresh snapshots every five minutes. Source checks run on separate schedules. A check can find no new publications. Check the source date.',392,12,16)
qr(460,77,release)
c.showPage()
c.save()
front=pdf.open(stream=buf.getvalue(),filetype='pdf')
front.save(out/'Daily-Briefing.pdf')
for i,page in enumerate(front):
    assert len(page.get_text())>360
    page.get_pixmap().save(f'qa/brief-page-{i+1}.png')
    if i!=1:page.get_pixmap(matrix=pdf.Matrix(3,3)).save(f'qa/brief-qr-{i+1}.png')
for base in ("CCTC-Illustrated-Guide","CCTC-Quick-Start","CCTC-Student-Review"):
    file=out/(base+".pdf")
    doc=pdf.open(file)
    toc=doc.get_toc()
    n=len(doc)
    doc.insert_pdf(front,start_at=0)
    doc.set_toc([[1,"Daily briefing | 1.14.2",1],[2,"Application dates",2],[2,"Research and sources",3]]+[[a,b,p+3 if p>0 else p] for a,b,p in toc])
    doc.set_page_labels([{'startpage':0,'prefix':'Brief ','style':'D','firstpagenum':1},{'startpage':3,'style':'D','firstpagenum':1}])
    new=out/(file.stem+'-1.14.2.pdf')
    doc.save(new,garbage=3,deflate=True)
    with pdf.open(new) as check:
        assert len(check)==3+n
        assert {item['uri'] for i in range(3) for item in check[i].get_links() if 'uri' in item}=={app,release}
        assert check[3].get_text()==pdf.open(file)[0].get_text()
        if "Student" in base:assert len(list(check[-1].widgets()))==4
        for page in check:
            assert page.get_text().strip(), (base,page.number)
            for ref in page.get_links():
                if ref.get("kind")==pdf.LINK_GOTO:assert 0<=ref["page"]<len(check)
        print(new.name,len(check))
import pymupdf as pdf
from pathlib import Path
src=pdf.open('output/pdf/CCTC-Illustrated-Guide.pdf')
out=pdf.open()
out.insert_pdf(src,from_page=116,to_page=119,links=False)
navy=(.04,.19,.23)
rust=(.62,.23,.1)
bg=(1,.996,.98)
teal=(.015,.32,.31)
gold=(.94,.68,.35)
target='https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA/releases/latest/download/CCTC-Illustrated-Guide.pdf'
p=out.new_page(width=600,height=850)
p.draw_rect(p.rect,fill=bg,color=None)
p.show_pdf_page(pdf.Rect(0,0,600,87),src,116,clip=pdf.Rect(0,0,600,87))
def txt(x,y,t,size,c=navy,f="helv"):
 p.insert_text((x,y),t,fontsize=size,fontname=f,color=c)
p.draw_rect(pdf.Rect(38,98,101,101),fill=rust,color=None)
txt(38,134,"05   Aapki rai",30,teal,"tiro")
txt(38,158,"Apna example dekar batayein ki kis rule se ek useful notice chhup sakta hai.",12)
p.draw_rect(pdf.Rect(38,177,562,209),fill=navy,color=None)
txt(50,197,"PRIVATE WORKSHEET     /     Fill in locally or print. This page sends nothing.",10,(1,1,1),"hebo")
def field(y,title,detail,h,name):
 txt(38,y,title,14,rust,"hebo")
 txt(38,y+19,detail,11)
 w=pdf.Widget()
 w.field_name=name
 w.field_label=title
 w.field_type=pdf.PDF_WIDGET_TYPE_TEXT
 w.field_flags=pdf.PDF_TX_FIELD_IS_MULTILINE
 w.text_fontsize=11
 w.text_color=navy
 w.fill_color=(1,1,1)
 w.border_color=(.64,.74,.77)
 w.border_width=1
 w.rect=pdf.Rect(38,y+30,562,y+30+h)
 p.add_widget(w)
field(243,"Kaunsa option aapke liye sahi hai?","A  Labels first     /     B  Optional filter     /     C  Reviewed archive     /     D  Koi aur tareeka",46,"preference")
field(352,"Kaunsi purani post ab bhi kaam ki hai?","Public source link, intake, application route aur deadline agar maloom ho toh likhein.",69,"example")
field(482,"Is post ko kaise dikhana chahiye, aur kyun?","Kya proof chahiye? Agar do dates alag hon, toh aap kya dekhna chahenge?",77,"decision")
field(623,"Naye profile aur Day view par aapki rai?","26 interests mein kya missing hai? Sun ki roshni, greeting aur petals kaise lage?",69,"concern")
txt(38,757,"Settings > Show Minimalist Control restores the switch. Turn it off for all tools.",11,teal,"hebo")
txt(38,777,"Save a copy locally. Omit names, contact details, private links and application numbers.",10.5)
titles=["Priorities and options","Deadline evidence","Difficult cases","Testing and approval","Aapki rai"]
for i in range(5):
 p=out[i]
 if i<4:
  p.add_redact_annot(pdf.Rect(0,810,600,850),fill=bg)
  p.apply_redactions()
  for a in src[116+i].get_links():
   if a.get("uri"):
    p.insert_link(dict(kind=pdf.LINK_URI,uri=a["uri"],**{"from":a["from"]}))
 p.draw_line((38,810),(562,810),width=.6,color=gold)
 txt(38,832,"C C T C    /    STUDENT REVIEW     1.14.2",9,navy,"hebo")
 for x,cap,d in [(251,"Full guide",target),(335,"Previous",i-1),(410,"Next",i+1),(462,"Your notes",4)]:
  if isinstance(d,int) and (d<0 or d>4 or d==i):continue
  txt(x,832,cap,10,teal,"hebo")
  p.insert_link({"kind":pdf.LINK_URI if isinstance(d,str) else pdf.LINK_GOTO,"from":pdf.Rect(x-4,817,x+56,840),**({"uri":d} if isinstance(d,str) else {"page":d,"to":pdf.Point(0,0)})})
 txt(543,832,str(i+1)+" / 5",10,rust,"hebo")
out.set_toc([[1,t,i+1] for i,t in enumerate(titles)])
out.set_metadata({"title":"CCTC | Feed review and student worksheet","subject":"Hinglish discussion draft | 27 December 2026","author":"CCTC"})
dest=Path('output/pdf/CCTC-Student-Review.pdf')
out.save(dest,garbage=4,deflate=True)
f=pdf.open(dest)
assert len(f)==5 and len(list(f[4].widgets()))==4
for i in range(5):
 p=f[i]
 assert all(0<=a["page"]<5 for a in p.get_links() if 'page' in a)
 if i<4:assert p.get_text()[:260]==src[116+i].get_text()[:260]
 p.get_pixmap().save(f"qa/worksheet{i}.png")
p=f[4]
for w in p.widgets():
 w.field_value="Local save test"
 w.update()
assert pdf.open(stream=f.tobytes(),filetype='pdf')[4].get_text().count("Local save test")==4
assert '申请截止时间' in f[1].get_text() and '发布时间' in f[1].get_text()
import sys
sys.path.append('qa/decoder172')
import zxingcpp
from PIL import Image
codes=0
for page in f:
 for link in page.get_links():
  r=link["from"]
  if 'uri' in link and abs(r.width-r.height)<.5:
   pix=page.get_pixmap(matrix=pdf.Matrix(4,4),clip=r+(-2,-2,2,2))
   q=zxingcpp.read_barcode(Image.frombytes('RGB',(pix.width,pix.height),pix.samples))
   assert q and q.text==link["uri"]
   codes+=1
assert codes==8
print("Student feedback PDF",dest.stat().st_size,codes,"QR, 4 editable fields")

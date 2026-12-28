from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics as pm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.graphics import renderPDF
from xml.sax.saxutils import escape
from PIL import Image
from pypdf import PdfReader
from pathlib import Path
for f,t in zip('SBIHG',['segoeui','segoeuib','georgiai','georgiab','georgia']):
 pm.registerFont(TTFont(f,'C:/Windows/Fonts/'+t+'.ttf'))
pm.registerFont(TTFont('Chinese','C:/Windows/Fonts/msyh.ttc',subfontIndex=0))
W,H=600,850
file='output/pdf/CCTC-Illustrated-Guide.pdf'
c=Canvas(file,pagesize=(W,H),pageCompression=1)
c.setTitle('Chandni Chowk to China   /   Field guide & handover   •   1.14.2')
c.setAuthor('CCTC   /   Product and design')
paper='#F9F8F3';ink='#102D40';red='#994024';gold='#FFC584';teal='#006860';white='#FFFFFF';pale='#DFEFEA'
def box(x,y,w,h,col,r=0):
 c.setFillColor(HexColor(col));c.roundRect(x,y,w,h,r,fill=1,stroke=0)
def txt(x,y,t,f='S',s=12,col=ink):
 c.setFillColor(HexColor(col));c.setFont(f,s);c.drawString(x,y,t)
 assert x+pm.stringWidth(t,f,s)<599,(t,s)
def photo(fn,x,y,w,h,cover=False,r=0):
 with Image.open(fn) as im:a,b=im.size
 k=(max if cover else min)(w/a,h/b);c.saveState();p=c.beginPath();p.roundRect(x,y,w,h,r);c.clipPath(p,stroke=0);c.drawImage(fn,x+(w-a*k)/2,y+(h-b*k)/2,a*k,b*k,mask='auto');c.restoreState()
def para(t,x,y,w,s=12.5,f='S',color=ink):
 content=re.sub(r'[\u3400-\u9fff]+',lambda m: '<font name="Chinese">'+m.group(0)+'</font>',escape(t))
 p=Paragraph(content.replace(home, '<link href="'+home+'"><u><font color="#004DBB" backColor="#E0F0FF">'+home+'</font></u></link>'),ParagraphStyle('P',fontName=f,fontSize=s,leading=s*1.39,textColor=HexColor(color)))
 h=p.wrap(w,900)[1];p.drawOn(c,x,y-h);return y-h
home='https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/'
repo='https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA'
release=repo+'/releases/latest'
dl=repo+'/releases/latest/download/'
urls={'Opening film':home+'?intro=1','Open CCTC':home,'Install & share':home+'#install','Latest release':repo+'/releases/latest','Releases':release,'Source code':repo,'Windows x64':dl+'CCTC-Setup-x64.exe','Apple silicon':dl+'CCTC-Mac-arm64.zip','Intel Mac':dl+'CCTC-Mac-x64.zip','Android APK':dl+'CCTC-Android.apk','Web bundle':dl+'CCTC-web.zip','Checksums':dl+'SHA256SUMS.txt','Sign in':home+'#login','Privacy':home+'privacy.html','Terms':home+'terms.html','Japan':home+'?dest=JP','Updates':home+'#Updates','Applications':home+'#My%20applications','Monitor':home+'#research/monitor','Themes':home+'#research/themes','Apple guide':'https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios','Safari on Mac':'https://support.apple.com/en-us/104996','Android guide':'https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=en','Web Push':'https://webkit.org/blog/13878/','Auth limits':'https://supabase.com/docs/guides/auth/rate-limits','Transfer project':'https://supabase.com/docs/guides/platform/project-transfer','Transfer repo':'https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository','Google IAM':'https://docs.cloud.google.com/iam/docs/granting-changing-revoking-access','Codex':'https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan','Workflows':repo+'/actions','Research guide':repo+'/blob/main/RESEARCH.md','Build guide':repo+'/blob/main/RELEASE.md','SQL files':repo+'/tree/main','Google login':'https://supabase.com/docs/guides/auth/social-sign-in/auth-google','SMTP guide':'https://supabase.com/docs/guides/auth/auth-smtp','GitHub Pages':repo+'/settings/pages','Google console':'https://console.cloud.google.com/auth/overview?project=chandni-chowk-to-china-g-cloud','CCTC console':'https://supabase.com/dashboard/project/xwjtxcltbmdbciqdhdcv','Domain guide':'https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site'}
def mark(t):
 n=c.getPageNumber();c.bookmarkPage('p'+str(n));c.addOutlineEntry(t,'p'+str(n));return n

from math import sin,cos,pi,radians
import json,re
blue='#004DBB';tint='#E0F0FF';brass='#CD9A48';lotus='#C64A44';jade='#237B70'
palettes=[
 ('#113C40','#95C9AD','#E4B267','#E6694F','#F9CDA5','#FFF9EB','Plum blossom'),
 ('#243452','#87B9CD','#F3CD84','#CE6B55','#E9AC96','#F6F8FC','Indigo waves'),
 ('#692B39','#F8C071','#E8AB63','#D45A46','#FFD6BF','#FFF7F0','Silk fans'),
 ('#174745','#AED0A2','#E0AE58','#F68F70','#F8D2AF','#F4FAF4','Jade bamboo'),
 ('#413455','#C5A4D4','#EDC480','#BC5C7A','#FEC8CA','#FCF7FB','Lotus petals')]
def paint(col): c.setFillColor(HexColor(col))
def pen(col,w=.7):c.setStrokeColor(HexColor(col));c.setLineWidth(w);c.setLineCap(1)
def line(x,y,X,Y,col,w=.7):pen(col,w);c.line(x,y,X,Y)
def dot(x,y,r,col):paint(col);c.circle(x,y,r,fill=1,stroke=0)
def ring(x,y,r,col,w=.7):pen(col,w);c.circle(x,y,r,fill=0,stroke=1)
def poly(pts,col):
 p=c.beginPath();p.moveTo(*pts[0])
 for pt in pts[1:]:p.lineTo(*pt)
 p.close();paint(col);c.drawPath(p,fill=1,stroke=0)
def local(x,y,angle=0,k=1):
 c.saveState();c.translate(x,y);c.rotate(angle);c.scale(k,k)
def leaf(x,y,a,l,w,col,vein=None):
 local(x,y,a);p=c.beginPath();p.moveTo(0,0);p.curveTo(l*.35,w,l*.8,w*.46,l,0);p.curveTo(l*.63,-w*.15,l*.34,-w,0,0);paint(col);c.drawPath(p,fill=1,stroke=0)
 if vein:line(0,0,l*.78,.3,vein,.42)
 c.restoreState()
def bloom(x,y,r,C):
 local(x,y,0,r/10)
 for i in range(5):
  c.rotate(72);p=c.beginPath();p.moveTo(0,0);p.curveTo(-9,7,-3,12,0,9);p.curveTo(3,12,9,7,0,0);paint(C[4] if i%2 else C[3]);c.drawPath(p,fill=1,stroke=0)
  line(0,1,0,6,C[0],.55);dot(0,5,1,C[2])
 dot(0,0,2.2,C[2]);c.restoreState()
def fan(x,y,r,C,ang=0):
 local(x,y,ang,r/18)
 for i in range(12):
  a=radians(18+i*12);b=a+pi/15
  poly([(0,0),(cos(a)*18,sin(a)*18),(cos(b)*18,sin(b)*18)],[C[3],C[4],C[2],C[1]][i%4])
  line(0,0,cos(a)*18,sin(a)*18,C[0],.4)
 for k in (7,15,18):
  pen(C[2] if k!=15 else C[0],.6);c.arc(-k,-k,k,k,18,144)
 dot(0,0,2,C[2]);c.restoreState()
def wave(x,y,r,C):
 local(x,y,0,r/11)
 for k in [11,8.2,5.4,2.6]:
  pen(C[1] if k!=11 else C[2],1);c.arc(-k,-k,k,k,0,180)
 c.restoreState()
def lotusflower(x,y,r,C):
 local(x,y,0,r/20)
 for i in range(-3,4):
  leaf(0,0,90+24*i,21-abs(i)*2,6,C[3] if i%2 else C[4],C[2])
 dot(0,0,2.6,C[2]);c.restoreState()
def crane(x,y,s,C,theta=0):
 local(x,y,theta,s)
 poly([(-30,3),(0,-4),(23,10),(28,7),(22,8),(6,-9)],C[2])
 poly([(-9,-5),(-24,19),(6,-6),(-4,-15)],C[4])
 poly([(-9,-5),(8,23),(4,-7),(-4,-15)],C[3])
 poly([(-9,-5),(8,23),(-3,-7)],C[2])
 line(-4,-14,-3,-7,C[5],.6)
 c.restoreState()
def spray(x,y,a,k,C):
 local(x,y,a,k)
 # Wax and ink, two fine stems in opposite corners, with a trail of pollen.
 pen(C[2],.72);c.bezier(-2,0,31,13,85,-7,145,6)
 pen(C[1],.48);c.bezier(18,5,24,4,47,18,72,10)
 for u,v,d,l in [(5,2,61,17),(14,3,39,24),(19,3,-12,21),(36,9,29,14),(46,11,-17,20),(68,4,-9,16),(76,2,21,17),(110,2,-6,13)]:
  leaf(u,v,d,l,3.7,C[1] if u%2 else C[2])
 for u,v,r in [(32,7,4.3),(65,11,6),(97,4,3.2)]:bloom(u,v,r,C)
 for i in range(7):dot(148+i*6,6+sin(i*.9)*2,1.1-i*.12,C[2])
 c.restoreState()
def frame(k):
 C=palettes[k]
 for x,y,a in [(12,11,0),(588,839,180)]:
  local(x,y,a)
  spray(0,0,0,.95,C)
  c.saveState();c.scale(-1,1);spray(0,0,90,.72,C);c.restoreState()
  c.restoreState()
 for x,y,a in [(12,839,-90),(588,11,90)]:
  local(x,y,a)
  spray(0,0,0,.86,C)
  dot(1,4,6.5,C[2]);dot(1,4,4.2,C[3])
  c.restoreState()
 for x,y,a in [(4,500,-90),(596,350,90)]:
  local(x,y,a)
  pen(C[2],.42);c.bezier(-74,1,-6,5,28,0,142,8)
  for t in range(6):leaf(t*20,3,25 if t%2 else 6,16,2,C[1])
  c.restoreState()
 crane(299,13,.44,C,8)
def getk(n):
 return ([0,2,0,2,1,3,2,0,4,1,3,2,0,3,4,3,0,2,1,4,1,3,0,2,1,4,3,2,0,1,4,2,1,3,0,2,1,3,4,1,2,0,3,1,0,1][(n-1)%46])
def rich(n):return n in [1,2,3,4,10,12,16,21,27,32,33,34,35,39,40,41,42,45,46,47,48,52,56,59,60,63,67,70,72,75,78,80]
def corner(x,y,a,C):
 local(x,y,a)
 pen(C[2],1);c.bezier(0,0,9,13,15,0,32,9);c.bezier(0,0,13,9,0,15,9,32)
 for x1,y1,ang in [(6,8,70),(9,6,20),(9,23,63),(23,9,17)]:leaf(x1,y1,ang,10,3.8,C[1])
 bloom(6,6,8,C);c.restoreState()
def linklabel(x,y,t,dest,f='B',s=11,internal=False,pad=5):
 w=pm.stringWidth(t,f,s);area=(x-pad,y-5,x+w+pad,y+s+4)
 box(x-pad,y-5,w+pad*2,s+9,tint,4);txt(x,y,t,f,s,blue);line(x,y-1.6,x+w,y-1.6,blue,.75)
 if internal:c.linkRect('',dest,area,thickness=0)
 else:c.linkURL(dest,area)
def qr(u,x,y,s):
 C=palettes[getk(c.getPageNumber())]
 # Leave the sides open. The folded bird and brush tail never enter the white field.
 if s>100:
  dot(x+s-3,y+s-4,15,C[2])
  crane(x+s-4,y+s-1,.72,C,5)
  local(x-3,y-2)
  pen(C[2],.75)
  for i in range(3):c.bezier(-5,8+i*4,12,-16+i*5,39,-4+i,65,-5)
  leaf(11,-4,167,29,5,C[1]);bloom(6,1,8,C);dot(40,-9,1.6,C[3])
  c.restoreState()
 else:
  local(x-3,y-2)
  pen(C[2],.72);c.bezier(0,29,-2,2,6,1,27,-1)
  leaf(0,3,94,22,3.5,C[1]);leaf(3,0,-5,17,2.7,C[2]);bloom(1,1,4,C)
  c.restoreState()
  crane(x+s+1,y+s,.25,C,6)
 box(x,y,s,s,white)
 q=QrCodeWidget(u,barLevel='M',barBorder=5)
 a=q.getBounds()[2];d=Drawing(s,s,transform=[s/a,0,0,s/a,0,0]);d.add(q);renderPDF.draw(d,c,x,y);c.linkURL(u,(x,y,x+s,y+s),relative=0)
def footer(n):
 y=32
 box(36,49,528,2,'#D9DEDC')
 box(36,49,max(4,528*n/125),2,red)
 dot(36+528*n/125,50,2.6,red)
 txt(38,y,'C C T C     /     ILLUSTRATED EDITION     •     1.14.2','B',9,ink)
 linklabel(350,y,'Contents','p2',s=10,internal=True)
 if n>2:linklabel(421,y,'Previous','p'+str(n-1),s=10,internal=True)
 if n<125:linklabel(488,y,'Next','p'+str(n+1),s=10,internal=True)
 txt(538,y,'%02d'%n,'H',12,red);c.drawImage('cctc-192.png',W-58,H-65,31,31,mask='auto');c.showPage()
def links(names):
 a=names.split('|');step=528/len(a);C=palettes[getk(c.getPageNumber())]
 for i,t in enumerate(a):
  x=36+i*step;u=urls[t];w=step-5
  box(x,55,w,76,'#FFFFFF',9);box(x,68,2,50,C[1])
  qr(u,x+8,59,68)
  size=min(11,(w-94)/pm.stringWidth(t,'B',1))
  linklabel(x+90,98,t,u,s=size,pad=3)
  linklabel(x+90,75,'Visit website  >',u,s=9,pad=3)
  if len(a)==2:crane(x+w-31,78,.67,C,11)
def top(cat,title):
 n=mark(title);k=getk(n);C=palettes[k]
 global red,ink,teal,pale
 ink=C[0];red=['#9B3A2D','#8A3D25','#8F283D','#7A421E','#803055'][k];teal=ink;pale=['#E2F0E9','#E0ECF4','#F4E2DC','#E1EFDE','#EBE4F1'][k]
 box(0,0,W,H,'#FFFEFA')
 # Wide cut of the campus painting with a dark title panel and gold rule.
 box(0,764,600,86,C[0])
 photo(['moon-bridge','jade','fuji','seasons','moon-bridge'][k]+'.png',302,764,298,86,True)
 box(298,764,4,86,C[2])
 box(0,761,600,3,C[2])
 txt(38,815,'C C T C      /      FIELD NOTES','B',9,C[2])
 txt(38,784,cat.upper(),'B',min(12,245/pm.stringWidth(cat.upper(),'B',1)),white)
 s=min(31,518/pm.stringWidth(title,'G',1))
 txt(37,713,title,'G',s,ink)
 line(38,695,562,695,'#C1CFCE',.8);line(38,695,96,695,red,2)
 for i in range(5):dot(526+8*i,695,2.4 if i==k else 1.45,red if i==k else C[1])
 return n
def framedpic(fn,x,y,w,h):
 C=palettes[getk(c.getPageNumber())]
 box(x,y,w,h,'#E2EBE9',10)
 box(x+1,y+1,w-2,h-2,'#FFFFFF',9)
 photo(fn,x+5,y+5,w-10,h-10)
def page(title,body,keys='Open CCTC|Install & share',pic='',caption='',cat=None):
 n=top(cat or chapter,title);y=680
 if cat and cat.startswith("Review only"):
  box(38,648,524,29,ink,7)
  txt(49,658,"STUDENT REVIEW   /   27 DEC 2026        •        REVIEW THE DATE RULES","B",10,white)
  y=634
 if pic=='announcements':
  framedpic('qa/guide-announcements.png',38,y-263,288,263)
  for i,(tag,label) in enumerate([('new','Before the first click'),('seen','After one click')]):
   yy=y-i*121
   txt(348,yy-29,label,'B',13,ink)
   box(347,yy-97,213,55,'#F5FBFB',9)
   photo('qa/button-'+tag+'196.png',355,yy-93,197,47)
  y-=280
  txt(39,y,caption,'I',10,teal)
  y-=25
 elif pic:
  pics=pic.split('|');w=524/len(pics);h=280 if len(pics)==1 else 328
  for i,a in enumerate(pics):
   x=38+i*w;framedpic('qa/guide-'+a+'.png',x,y-h,w-3,h)
  y-=h+18;txt(39,y,caption,'I',10,teal);y-=25
 rows=[v.split('~',1) for v in body.strip().split('\n')]
 def fill(s,draw):
  b=y
  for k,t in rows:
   if draw:
    C=palettes[getk(n)];bloom(45,b-8,6,C);txt(59,b-13,k,'B',s+1,red)
   b-=22
   if draw:b=para(t,38,b,524,s)
   else:b-=Paragraph(escape(t),ParagraphStyle('T',fontName='S',fontSize=s,leading=s*1.39)).wrap(524,900)[1]
   b-=15
  return b
 s=13.5
 while fill(s,False)<141 and s>10:s-=.25
 if s<11:print('tight',n,title,s)
 assert fill(s,True)>138,title
 links(keys);footer(n)

def gate(fn,x,y,r,C):
 dot(x,y,r+11,C[2]);dot(x,y,r+9,C[0]);ring(x,y,r+4,C[2],.85)
 c.saveState();p=c.beginPath();p.circle(x,y,r);c.clipPath(p,stroke=0)
 with Image.open(fn) as im:a,b=im.size
 photo(fn,x-r-(a/b-1)*2*r*.79,y-r,2*r*a/b,2*r,True);c.restoreState()
 for i in range(48):
  t=pi*i/24;dot(x+cos(t)*(r+7),y+sin(t)*(r+7),1.25,C[4])
def branch(x,y,a,k,C):
 local(x,y,a,k)
 pen(C[2],2.3);c.bezier(0,0,65,43,115,2,189,64)
 for u,v,theta in [(17,9,57),(42,16,-25),(87,24,69),(122,31,35),(147,40,-10)]:
  local(u,v,theta);pen(C[2],1.3);c.bezier(0,0,8,5,22,-5,45,10)
  leaf(9,2,42,24,8,C[1],C[0]);leaf(20,2,-26,20,7,C[1],C[0])
  bloom(33,4,9,C);bloom(45,11,13,C);dot(22,12,3,C[3]);c.restoreState()
 c.restoreState()
def plate(end=False):
 C=palettes[1 if end else 0];box(0,0,W,H,C[0]);frame(1 if end else 0)
 for i in range(3):
  for j in range(12):wave(44+44*j+22*(i%2),272-i*13,21,C)
 box(22,23,556,225,C[0])
 photo('fuji.png' if end else 'moon-bridge.png',34,352,532,410,True,22)
 line(46,337,554,337,C[2],1.4)
 branch(26,308,11,1.25,C);branch(578,802,188,1.14,C)
 branch(577,324,129,.89,C)
 for x in [66,534]:
  line(x,827,x,698,C[2]);dot(x,692,8,C[2]);dot(x,692,5,C[3])
  for i in range(5):line(x-4+i*2,683,x-5+i*2,655+abs(i-2)*3,C[2],1)
 def center(y,t,f,s,col):txt((600-pm.stringWidth(t,f,s))/2,y,t,f,s,col)
 center(790,'C  C  T  C      /      1 . 14 . 2','B',12,C[2])
 center(305,'J A P A N     /     T H E   N E X T   C H A P T E R' if end else 'I N D I A       •       C H I N A       •       J A P A N','B',11,white)
 if not end:
  txt(48,218,'STUDENT FIELD GUIDE    /    OPERATIONS & HANDOVER','B',11,C[2])
  txt(46,167,'Chandni Chowk','G',43,white);txt(46,118,'to China','I',43,white)
  txt(48,89,'Illustrated edition     •     28 December 2026','S',12,C[4])
  linklabel(54,53,'Open CCTC',home,s=13);linklabel(181,53,'Browse contents','p2',s=13,internal=True)
  qr(home,402,57,155)
 else:
  txt(47,210,'A NOTE FOR YOUR NEXT VISIT','B',11,C[2]);txt(46,164,'Keep the source.','G',37,white)
  txt(46,121,'Pass it on.','I',37,white);qr(home,410,86,133)
  txt(48,91,'Share the public app. Keep personal login links private.','S',12,white)
  linklabel(53,53,'Open CCTC',home,s=12);linklabel(167,53,'Contents','p2',s=12,internal=True);linklabel(276,53,'Latest release',urls['Latest release'],s=12);linklabel(429,53,'Previous','p124',s=12,internal=True);txt(541,54,'125','H',11,white)
 c.drawImage('cctc-192.png',W-58,H-65,31,31,mask='auto');c.showPage()
mark('Chandni Chowk to China');plate()
n=top('00    /    Navigation','Choose your route')
toc=[(3,'A letter from Shubham Kumar'),(4,'Start here and share the app'),(5,'Windows, Mac, Android, iPhone and iPad'),(10,'Sign in, alerts and account recovery'),(12,'Explore, updates and applications'),(15,'Study tools and accessible reading'),(16,'Research Monitor and Theme Explorer'),(21,'Software, services and build process'),(24,'Publishing and operating CCTC'),(27,'Access, ownership and migration'),(32,'Two memoranda and acceptance record'),(35,'Quick start, diagnostics and field notes'),(39,'Downloads for each device'),(43,'Calendar and reading set'),(45,'The three opening films'),(48,'Student tools and new sources')]
toc.append((60,'Research desk and field exercises'))
toc.append((72,'Finding evidence and protecting your work'))
toc.append((80,'Research tools and action centre'))
toc.append((92,'Student tools, puzzles and device choices'))
toc.extend([(103,'Announcements and student requests'),(106,'Operations, migration and investment'),(117,'Feed review in Hinglish · Have your say')])
toc.append((121,'Minimalist, funding filters, search and feed checks'))
for i,(a,b) in enumerate(toc):
 y=655-20*i;txt(40,y,'%02d'%a,'H',12,red);linklabel(82,y,b,'p'+str(a),'B',14,True);bloom(543,y+5,7,palettes[2])
para('Blue underlined labels open a page or website. You can also tap a QR code or scan it with your phone. Screenshots are illustrations. Console links require owner access.',38,146,520,12)
photo('seasons.png',22,53,556,33,True);footer(n)
n=top('01    /    From the creator','A desk for the next student')
box(34,491,135,180,brass,11);photo('creator.jpeg',38,495,127,172,True,10);txt(188,631,'27 December 2026','B',12,teal);txt(188,592,'Dear students and future custodians,','I',17);para('A scholarship can turn on a single line in a notice. A deadline changes, a document needs a translation, or an office publishes an update in another language.',188,567,368,13)
y=469
for t in ['My hope for Chandni Chowk to China is that a student opening it after a long day can answer three questions. What changed today? Which source can I trust? What should I do tomorrow?','Start with one city and one opportunity. Follow the original notice, record the date and leave a note for your future self. Keep a manual watch on the offices that matter most. Even a careful feed has blind spots.','In the next editions I would like to see more regional journals, clearer translations alongside original texts and reminders that respect quiet hours. The first measure of progress should be whether a student catches an important change in time.','To the next maintainer, please keep the sources visible, make corrections easy to find and test every release on a modest phone. Leave the desk ready for the next person.']:
 y=para(t,38,y,524,13);y-=14
fan(273,81,44,palettes[0]);txt(38,135,'Best wishes,','I',15);txt(38,104,'Shubham Kumar','G',19);txt(38,80,'Creator and maintainer   /   CCTC','S',11,teal);txt(332,102,'Signature _________________________','S',11);txt(332,79,'Date _____________________________','S',11);footer(n)
chapter='02    /    Install & share'
page('One link for everyone',"""Start in a browser~Open the first code below. You can browse opportunities and the research catalogue as a guest. To try a complete study session, save one paper, open its publisher page and make a note of the next action. Check where the note is stored before changing devices.
Share a clean address~Open Install & share. Choose Copy link, Share or Save QR code. Test the shared address in a private window. A friend should see the public home page with no personal session attached. Never forward an email sign-in link.
Choose the edition~In Settings, check App updates. On the web, save your work and reload when prompted. Windows and Mac 1.9.9 or later download compatible interfaces from GitHub releases. Quit and reopen to apply. Earlier packages, desktop program upgrades and Android APKs need the appropriate download.
Find the files~On GitHub use Releases, open the version and expand Assets. The source archive is for developers. The web ZIP is a deployable website. Select the APK or the archive for your computer to install a packaged build.
Permanent web address~https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/""",'Open CCTC|Install & share|Latest release')
page('Windows   /   x64',"""Install an icon~In Edge, open CCTC and use the install icon in the address bar or the Apps option in the browser menu. Open it again from Start. Use the same browser profile for alerts.
Install Windows Setup~Download CCTC-Setup-x64.exe. Close CCTC, verify the checksum and run the wizard. Open CCTC from Start. The publisher is unverified. If blocked, use the web app. Use Edge for Google login and notifications.""",'Windows x64|Install & share|Checksums','Windows','Microsoft Edge   /   Desktop browser capture, 1380 × 856')
page('Mac   /   choose your chip',"""Identify your Mac~Open the Apple menu and choose About This Mac. A chip named Apple M uses the Apple silicon ZIP. A processor named Intel uses the Intel Mac ZIP. Extract the archive and move the app to Applications.
Use Safari if blocked~The local build has no Apple notarization. Keep Gatekeeper enabled. On supported macOS versions, open CCTC in Safari and choose File, Add to Dock. Sign in again if the new window asks.""",'Apple silicon|Intel Mac|Safari on Mac','Mac','WebKit   /   Mac layout preview, 1300 × 815. Native hardware testing remains open.')
page('Android   /   phone',"""From Chrome~Open the install link. Use the browser menu, Add to Home screen, then Install if offered. Launch the icon and enable alerts on this device.
From the release~On Android 8 or later, open the signed APK from the trusted release. Follow device policy. If installation is blocked, use Chrome. Keep System WebView current. Update over the existing install with the same signing identity.""",'Android APK|Install & share|Android guide','Android|Android-install','Chromium mobile preview   /   Explore and the installation panel')
page('iPhone   /   Home Screen',"""Add the icon~Open CCTC in Safari. Tap Share, then Add to Home Screen. If hidden, edit the available actions. Turn on Open as Web App where shown. Tap Add and launch the new icon.
Check the result~The app should open in its own window. Sign in there before enabling notifications. This edition uses the installed website. No App Store package or IPA is supplied.""",'Install & share|Apple guide|Web Push','iPhone|iPhone-install','WebKit phone preview   /   The Safari system menus are outside this picture.')
page('iPad   /   study with two windows',"""Set up~Open the public link in Safari, tap Share and Add to Home Screen. Launch CCTC from the icon. On supported iPads keep the publisher page beside the app while reading.
Test the narrow layout~Rotate the iPad or reduce the window width. Open a paper, return to results and check that the search remains usable. On iPadOS 16.4 or later, request push access from the Home Screen app.""",'Open CCTC|Install & share|Web Push','iPad|iPad-install','WebKit tablet preview   /   834 × 1100 layout, portrait orientation')
chapter='03    /    Student desk'
page('Your account and your inbox',"""First sign-in~Choose Sign in. Use an email address you control. Open the newest confirmation in the browser you intend to use. Account shows Google connected when linked. A password session alone does not prove Google login.
Recovery~Use the password reset option if you use a password. Check Spam before retrying. A rate warning means wait. Google sign-in opens a browser and may use a different session from the downloaded app. Never share the callback address, code or password.""",'Sign in|Privacy|Terms','signin','Account panel   /   Session and message delivery depend on the configured provider.')
page('Will a reminder arrive?',"""1   Connect this device~Open CCTC in a supported browser or installed web app. Sign in and open Alerts & install. Allow notifications when asked, choose the categories you need and save device alerts. Repeat on every device you expect to receive a message.
2   Request a server test~Check for Device saved on server and use Send server test. Then set a Planner reminder a few minutes ahead. Close the tab, keep the browser running and allow one five-minute check after the due time. Confirm the alert in the OS notification centre.
3   If nothing arrives~Confirm the browser and site permissions, the account, internet connection and OS focus settings. Check power restrictions. On iPhone and iPad launch the Home Screen icon. On desktop allow background browser processes where your policy permits.
4   Know what is separate~The APK and desktop packages use the web session for background push. The research topic digest appears when you open the research desk. For high-stakes deadlines, set a second calendar reminder.
5   On a shared device~Disable the device subscription before signing out. Protect local notes and exported files. Closing a window can leave an account signed in.""",'Install & share|Web Push|Sign in')
page('Explore across two countries',"""Choose the destination~Find Explore Japan below Find a tool at the bottom of the menu. The switch changes opportunities, artwork, time and currency. Choose Hide to tuck it away and Show Japan to restore it.
Read the clocks and rates~In full mode compare both clocks. On a phone, expand Exchange rate. Select 7, 30 or 90 days, enter an amount and check the currency direction. The chart uses dated reference rates. Confirm the final amount with your bank.""",'Open CCTC|Japan','japan','Japan   /   A separate view for the destination you are researching')
page('Read a notice critically',"""Find the original~Open Updates and switch between recent news and study calls. Refresh once. Follow a relevant item to the university and confirm its academic year, programme, funding, applicant nationality and deadline.
If a source goes quiet~Check Sources and open the university website directly. Save a manual reminder. A quiet feed can mean a moved page, a blocked fetch or a delay. Khud bhi official notice check karte rahna.""",'Updates|Open CCTC','updates','Campus dispatch   /   Use the source publication date when comparing notices.')
page('From shortlist to submission',"""Step 1    Narrow the list~Search by university, field or programme. Use the category and availability filters. Programme guides can help you prepare even if a call has closed. Open Details and record the original URL.
Step 2    Compare like with like~Use Compare for your top choices. Record tuition, funding duration, accommodation, language score, referee requirements and travel separately. Treat missing costs as unknown. Budget for the gap between arrival and the first payment.
Step 3    Build a checklist~Sign in, connect a folder in My Activities, shortlist a programme and open My applications. Use Planner for tasks and Notebook for questions. Give each item a date, owner and proof of completion. Check whether references must arrive before you submit.
Step 4    Submit at the institution~Open the official portal and complete its submission. Save the acknowledgement and application number securely. Updating CCTC progress records your own work. The institution must issue the receipt.
Step 5    Follow up~Set a reminder ahead of the decision date. Recheck your email and the portal. After a status change, update the next task so your dashboard reflects the work still needed.""",'Applications|Open CCTC|Updates')
page('A quieter study session',"""Make a twenty-minute plan~On Dashboard review active tasks. Use Matches and Atlas to find one candidate city. Open the language tool for a short vocabulary review, then start Focus. Try five minutes of reading, ten of writing and five to record the next action.
Make reading comfortable~Turn off Auto theme to keep a palette and surface. See pages 121–124 for Minimalist. Check Day view, enlarge text and reduce motion if useful. Start Music only if you want sound. Some browsers require a tap before audio can play. Reopen Help to revisit guidance.
If Edge changes the colours~Compare the same page in InPrivate and in a regular window, signed out in both. Check site-specific colour extensions and browser appearance settings. Keep accessibility preferences that you rely on. Record the browser version, zoom and screenshot if it persists.
If a click feels slow~Keep unsaved notes safe. Reload once with a network connection and compare the same action in a fresh tab. Report the exact button, elapsed time and screen size. Avoid clearing site storage until you have protected guest work.
Community etiquette~Ask one precise question with a public source. Remove personal details from images. Report suspicious links and confirm advice with the institution.""",'Open CCTC|Privacy|Terms')
chapter='04    /    Research desk'
page('Two doors into the literature',"""Research Monitor~Choose the illustrated bar to browse articles. Try an English keyword and its Chinese equivalent separately. Inspect author, journal, publication date and DOI. Keep the original title in your notes.
Theme Explorer~Start from a domain to see patterns across journals. Both desks share a catalogue. On 27 December, it held 1,179 papers across 212 tracked journals. A search with no results differs from a failed request. Check the last sync before citing.""",'Monitor|Themes|Research guide','portrait','Theme Explorer    /    Choose a topic below the opening film portrait.')
page('Find a paper you can cite',"""Search in stages~Start broad, then filter by date, journal or language. Search checks the supplied metadata. Chinese character normalization helps match simplified and traditional variants. Translated concepts can still need separate searches.
Read before saving~Open a result. Check the abstract against the research question and follow the DOI or publisher link. Look for errata or retractions. Confirm access through your institution. CCTC does not provide restricted full texts.""",'Monitor|Research guide','paper','An article record   /   Follow its source before relying on an abstract.')
page('Make a reading list',"""Record your reasoning~Save a paper. Give your list a useful name such as Thesis chapter two. Add a tag for method and a note describing the claim, the evidence and one weakness. Reopen the entry to check it saved.
Take your work with you~Guests use browser storage. Signed-in research notes use private account records. Copy important guest work before switching. Export a citation draft, RIS, BibTeX or CSV as appropriate. Verify authors, page numbers, punctuation and DOI before submission.""",'Monitor|Sign in|Privacy','note','Reading desk   /   Export only material you are entitled to share.')
page('Read a theme map',"""Build a question~Select two of the 18 domains. ANY includes either theme. ALL keeps the overlap. Compare how many papers remain under each rule and read examples before drawing a conclusion.
Interpret with care~The timeline uses publication dates. Matrix cells show overlapping classifications. A paper can appear in multiple domains. Text patterns and TF-IDF scores help with discovery. They do not establish a finding or a calibrated probability.""",'Themes|Monitor','graph','Theme Explorer   /   Changes in source coverage can change the shape of a trend.')
page('What the index can miss',"""Check journal coverage~Open the directory and find the journal by title or ISSN. Seven tracked journals had no matching records at launch. Check the publisher directly. Inclusion in this directory cannot establish peer review or indexing.
Follow up tomorrow~Under Journals use Show gaps only to find failed or empty sources. Digest lists recent matches. Suggest a missing journal with its official URL and ISSN. Licensed sources need approved metadata. Keep a separate search record for systematic reviews.""",'Monitor|Research guide','directory','Journal directory   /   Keep a separate record of databases consulted and search dates.')
chapter='05    /    Technical handover'
page('How the pieces fit together',"""People and intent~Shubham Kumar is credited here as creator and maintainer. Shivam is the application architect and front-end designer. The design starts with a practical constraint. A student should be able to move from a notice to evidence and then to a dated task without losing the source.
Authoring tools~The project brief names ChatGPT Business as the planning workspace and Codex for code changes, tests and delivery. The owner also uses the labels Astra 6.3 and ChatGPT Dot. Their exact model, provider or automation roles are unverified. Record any account-specific workflows with their owner before retiring access.
Hosting and automation~GitHub stores source history, runs Actions, hosts the public Pages site and distributes tagged release assets. The browser loads the static site from docs. Native packages ship a copy of that interface.
Identity and data~Supabase Auth handles accounts. Postgres and row-level policies protect personal records. Google Cloud supplies the OAuth client for Google sign-in. An SMTP service handles authentication mail. Push delivery has a separate worker and schedule.
Operating boundary~A student needs a browser or package and a network for current data. A ChatGPT subscription is unnecessary for normal app use. Maintain a list of service owners, recovery routes, quotas and billing contacts separately.""",'Source code|Codex|Workflows')
page('Build a clean local copy',"""01   Pin a known revision~Use a clean folder, Git and Node 24. Clone the repository using the Source code link. Check out tag v1.14.2 for this edition. For a change, branch from current main. Keep an untouched working version for comparison.
02   Build from source~In the repository run npm ci followed by npm run bundle and npm run research. The latter checks TypeScript, bundles the research desk and runs build.mjs. Compare generated docs with the expected files. Avoid editing only the generated copy.
03   Preview~Run npm start and open http://localhost:4187/ on the same computer. Check Explore, change destination and open both painted research cards. Stop the server with Ctrl+C. A local web server can still point at production services. Use separate test configuration for writes.
04   Run checks~Run node --test scholar.test.mjs. Install the Playwright browser engines used by the tests before running node research.test.mjs, node explore.test.mjs and node platform.test.mjs. Review the scripts for server and platform prerequisites.
05   Keep evidence~Save the commit, OS, browser version, test output and screenshots. Inspect git status before committing. Exclude credentials, browser profiles, local database exports and signing material.""",'Source code|Build guide|Research guide')
page('Follow a record into the app',"""Campus notices~The radar workflow runs at 02:17 and 14:17 UTC. Review sources.mjs and refresh.mjs. Check whether a missing item is absent from the official page, skipped during extraction or hidden by a date or category filter. Preserve the last known good dataset on errors.
Research import~At 01:20 UTC the research workflow collects provider metadata. Crossref and OpenAlex coverage differs by journal. collect.mjs and normalize.mjs prepare the catalogue. scholar.ts supplies classification. Compare identifiers, date, language and titles before approving bulk changes.
Two paths to readers~research.json supports local browsing. sync-db.mjs sends batches of 50 to rs_import. The public rs_catalog function supports paged lookup. Compare a Chinese keyword, an English keyword and a DOI across both stores after a change.
Add an approved source~Review ISSN, title, publisher and licensing. Use journals.json and connectors.json. Test one trusted HTTPS RSS, Atom or OAI-PMH endpoint first. For CNKI, CQVIP, Wanfang or CSSCI use authorized exports only. Never ingest a submitted URL automatically.
Keep the audit trail~Record source URL, import time, counts, failures and the reason for exclusions. Review a sample manually. Archive false matches and retain a correction path.""",'Research guide|Workflows|Monitor')
page('Publish a release safely',"""Prepare the change~Review a focused branch. Run tests against the built site and inspect the diff for credentials. Update native/package.json, native/AndroidManifest.xml, install.js, RELEASE.md and INSTALL.txt together. Increment the Android version code. Confirm the signing identity before building.
Publish the web edition~Merge reviewed source and generated docs into main. Check Pages deployment and the public URL in a clean browser. Confirm the release version after reload and an offline reopen. Check that the service worker refreshes stale assets.
Publish binaries~On the intended main commit create a new semantic tag, using the next available version, and push that tag. release.yml builds Android, Windows and both Mac variants. Inspect all runners, the publish step and the files under Assets. Preserve every published version.
Verify the bytes~Download SHA256SUMS.txt and the chosen file. On Windows run Get-FileHash followed by the filename. On Mac use shasum -a 256 followed by the filename. Compare the whole digest. A match checks the bytes against the manifest. Publisher identity requires separate verification.
Rollback~If a build fails, pause promotion and identify the last good tag. Revert the defective change in a reviewed commit and publish a higher patch version. Keep data migrations compatible with older clients.""",'Workflows|Releases|Checksums')
page('Operate sign-in and mail',"""Separate the paths~Test an external email account and Google login independently in fresh sessions. For email, check acceptance, inbox arrival, the clicked return and confirmed identity. A 200 response alone records acceptance. If the link fails, compare the return address with the allow-list.
SMTP checks~In the CCTC Supabase dashboard inspect Authentication, Emails and SMTP settings. Confirm sender verification, server, port, credentials and provider logs. Record the actual plan limits. Check Authentication rate limits too. On 429 wait for recovery and retry only the failed address once.
Google checks~In project chandni-chowk-to-china-g-cloud review Branding, Audience and Clients. Use the Web application client, the website origin without its path and the callback shown in Supabase. Store the secret in the provider settings. Keep nonce validation enabled and require an email.
Before public promotion~Review Google publishing status, test-user restrictions and any verification request. Confirm the privacy and terms pages are reachable. Test a permitted external account through the entire redirect and verify its CCTC profile. A provider switch marked Enabled proves only configuration.
Recovery drill~Request one reset on a controlled account. Check expiry handling and sign in again. Never copy reset URLs, tokens or passwords into tickets.""",'SMTP guide|Auth limits|Google login')
page('Run the daily checks',"""Each morning~Open the latest radar and research jobs. Check the last successful time and compare counts with yesterday. Open a China notice, a Japan notice and two paper sources. If a provider is down, identify the affected dates and keep the previous snapshot available.
Delivery worker~Review delivery.sql and delivery.ts. The cctc-reminders job calls radar_private.pulse every five minutes. Check the cctc_delivery heartbeat, the cctc-delivery function log and failed subscriptions. Use a dedicated test device. Keep the token and VAPID material private.
Each week~Review source suggestions and community reports. Confirm deadline corrections with publishers. Check the release downloads, storage and mail quotas. Close a test reminder on a phone and verify it opens the intended screen. Log failures by browser and OS.
Each month~Review access grants, dependencies and recovery contacts. Export permitted data to encrypted storage and restore a sample in isolation. Verify account ownership rules across two test identities. Keep dated evidence of a successful restore.
During an incident~Record the first failure time and affected paths. Stop only the failing job, retain sanitized logs and identify a known good version. Verify recovery on a clean device before restarting scheduled work.""",'Workflows|CCTC console|Install & share')
chapter='06    /    Change of ownership'
page('Give the right person access',"""Inventory first~Name the outgoing and incoming owner, an alternate, the effective date and a rollback contact. Record the repository, hosting origin, Supabase project, Google client, SMTP service, signing keys, domain and backups. Use separate accounts with multi-factor authentication.
App editor~Have the successor verify their CCTC email. An authorized database operator checks editor.sql and adds the normalized lowercase address to radar_private.editors. The radar_editor function also checks the authenticated and confirmed user. Never grant editor access through editable profile text.
Prove the boundary~The successor signs in again, opens Admin and saves an unpublished draft. A second ordinary user should be unable to read that draft or change any other user’s notes. Check the database policy as well as the visible controls. Record the result.
Platform operator~Grant only the required role on each service. Editing a notice, releasing code, changing Google credentials and owning the database are distinct responsibilities. Give the successor a recovery path without transferring a personal password.
Close the handoff~After acceptance, remove obsolete editor rows and former service grants. Rotate shared credentials, terminate old sessions where appropriate and retest the live site. Keep one tested recovery administrator.""",'CCTC console|Google IAM|Source code')
page('Move the repository and website',"""Before the move~Confirm the destination owner, visibility, Pages support and Actions permissions. Make a mirror backup including tags. Save release assets and checksums separately. Record current URLs, branch rules, workflow secrets by name, DNS settings and existing QR codes.
Prefer a staged rehearsal~Publish docs or the web bundle on the proposed HTTPS host. Preserve path case and trailing slash. Test the manifest, service-worker scope, icons, privacy links and deep links. Search the code for sona4518.github.io and the repository name. Regenerate QR artwork and package shortcuts.
Cut over~Use the repository transfer control in Settings if ownership changes. Accept from the destination account. Update Git remotes and verify Pages source, workflows, tags, release assets and secret access. Allow both authorized origins during the transition where possible.
After the move~Test old printed QR codes. Repository redirects alone cannot guarantee a working Pages address. Keep an old-host notice or redirect where you control it. Update Google origins and Supabase redirects. Have users save local notes before reinstalling on a new origin.
Fallback~Keep the former hosting path available until sign-in, data freshness and package downloads pass. If a critical route fails, restore the previous hosting configuration and document the failure.""",'Transfer repo|Domain guide|Web bundle')
page('Transfer or replace Supabase',"""Stay on the same project when feasible~Review organization eligibility and billing with the transfer guide. Invite the successor and test access. Scope every operation to xwjtxcltbmdbciqdhdcv. Record enabled extensions, policies, Auth URLs, providers, edge functions and cron schedules.
If a new project is necessary~Take an encrypted backup and rehearse restoration in an isolated target. Include Auth identities through a supported migration, storage objects, private schemas and permissions. Compare user IDs with note owners. Avoid reapplying initial SQL blindly to a populated database.
Recreate services~Review schema.sql, editor.sql, journal.sql, journey.sql, rooms.sql, research.sql, research-archive.sql and delivery.sql. Check embedded project URLs. Deploy the delivery function and recreate secrets. Leave target schedules paused until the final sync.
Switch carefully~Schedule a write freeze. Reconcile final changes and sampled rows. Update config.js, Google callback, email redirects and import destination. Rebuild web and native clients. Verify two accounts stay isolated, then switch schedules exactly once.
Recovery~Keep the old project intact and restrict writes until validation. If the target fails, pause it, reconcile new writes and restore the old configuration. Require a fresh sign-in or push subscription if identity or keys changed.""",'Transfer project|SQL files|CCTC console')
page('Move Google sign-in without lockout',"""Keep email recovery available~First confirm the successor can use a separate verified recovery route. Grant Google project access through IAM and have the successor check Branding, Audience, Clients and support contacts. Avoid sharing a personal Google login.
If replacing the client~Create a Web application OAuth client in the target project. Enter the authorized web origin https://sona4518.github.io for the present site. Use the exact callback copied from the destination Supabase Google provider. The current callback is shown below.
Current callback~https://xwjtxcltbmdbciqdhdcv.supabase.co/auth/v1/callback
Return to CCTC~Set Site URL and the permitted app return address to https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/ for the present deployment. Replace these values together for a new host. Save client ID and secret only in the correct Supabase provider configuration.
Test before retiring anything~Check a returning user and a new external user through consent, callback and profile. Compare the original account ID and saved work. If switching identity providers entirely, design and test account linking first. Restore the prior provider if a user loses access.""",'Google IAM|Google console|Google login')
page('Hand over keys and recovery',"""Android continuity~The release workflow reads CCTC_KEYSTORE and CCTC_KEYPASS. A Windows DPAPI backup can depend on the original Windows user and machine. Before losing access, the current custodian should transfer recoverable signing material using an approved encrypted vault. Test a signed update on a spare device.
Research imports~Rotate CCTC_RESEARCH_SYNC and its corresponding SHA-256 verifier together. Test one authorized import and rejection of an invalid credential. Keep service-role credentials out of browser code, repository files and support screenshots.
Web Push and email~Record the worker, schedule, sending domain and credential owners. Replacing VAPID keys or moving the web origin can require users to subscribe again. Check sender records and authentication mail after a DNS move.
Package trust~Budget for a verified Windows publisher and Apple Developer signing and notarization if distributing broadly. Native iOS distribution would require a separate build, signing and review process. Document these as planned work.
Acceptance evidence~Store the recovery procedure, vault references, fingerprints, release tag, backup date and restore evidence with the new owner. Keep raw secrets outside this guide. Revoke the outgoing owner only after the recovery test passes.""",'Workflows|Build guide|Releases')
def memo(subject,person,role,to,items):
 n=top('07    /    Memorandum   •   %02d'%(c.getPageNumber()-31),subject)
 box(38,537,524,140,pale,10)
 for i,(k,v) in enumerate([('TO',to),('FROM',person+'   /   '+role),('DATE','21 December 2026'),('SUBJECT',subject)]):
  txt(55,648-30*i,k,'B',10,teal);txt(135,648-30*i,v,'S',12)
 y=504
 for k,t in items:
  txt(38,y,k,'B',14,red);y=para(t,38,y-10,522,13)-29
 assert y>112,y
 branch(366,132,4,.71,palettes[getk(n)]);txt(38,115,person,'I',18);txt(38,90,role,'S',11,teal);txt(305,96,'Approval __________________________','S',11)
 footer(n)
memo('Source integrity and student trust','Shubham Kumar','Creator and maintainer','Editorial team and incoming administrators',[
('Confirm the original notice','Before featuring an opportunity, record the institution, public source, applicable intake, deadline with time zone and last review date. Leave uncertain dates unconfirmed. Never suggest that an automated search guarantees complete coverage.'),
('Correct the record openly','When a date changes, link the revised notice and add a dated correction. Check related reminders. Escalate misleading offers and keep a record of the decision without collecting private student documents.'),
('Review the gaps every Friday','Assign one editor to sample smaller university offices and one to inspect missing journals. Record failed sources, next check and owner. Bring unresolved gaps to the weekly review. Measure success by the quality of corrections and the clarity of the next action.')])
memo('Release quality and inclusive design','Shivam','Application architect and front-end designer','Engineering, design and release maintainers',[
('Protect the reading experience','Preserve the artwork, two clocks and readable search field. Test at narrow phone, tablet and desktop widths. Check keyboard focus, large text, touch targets, light and dark palettes and reduced motion. Every hover action must also work by tap.'),
('Measure before release','Compare navigation, list filtering and opening a paper on a modest device against the prior build. Record slow actions and network conditions. Verify that a failed request leaves the student with a recovery option and preserves unsaved work.'),
('Define a release stop','Stop promotion if an account can see another student’s private data, a login route fails or a package hash differs. Record the affected build and owner. Repeat the failed scenario and archive evidence of recovery before resuming distribution.')])
n=top('08    /    Acceptance record','Before the keys change hands')
y=para('Use one copy for each transfer. Mark a row only after the incoming owner has seen the result. Attach a private evidence reference where needed.',38,673,520,13)-25
for t in ['New editor can save a draft. Ordinary users cannot see it.','External email confirmation and recovery both return to CCTC.','Google login preserves the returning user’s research notes.','A background notification arrives on a real enrolled device.','A fresh browser and an installed copy both open the latest site.','China and Japan notices link to credible original pages.','Both research tools open and personal lists remain private.','Android updates in place. Desktop packages match their hashes.','Backup restoration and the rollback procedure have been rehearsed.','Billing, recovery, scheduled jobs and signing custody are assigned.']:
 c.rect(39,y-1,11,11);txt(63,y,t,'S',12);y-=31
txt(38,277,'Open items and evidence ______________________________________________','S',12)
txt(38,239,'Outgoing owner _____________________     Incoming owner __________________','S',12)
txt(38,201,'Date ______________________________     Next review _____________________','S',12)
links('Open CCTC|Source code|Latest release');footer(n)

chapter='09    /    Field notes'
page('Pehla din   /   Quick start',"""01    Sabse pehle apni destination chuniye~Explore par China se shuru karein. Japan ke liye Explore Japan dabayein. City aur New Delhi ki date dekhein. Deadline ki local time zone official notice se confirm karein.
02    Ek mauka chuniye~Apne subject se search karein. Details mein university ki original website kholein. Course, eligibility, funding aur last date apni Notebook mein likhein. Koi information missing ho toh usse confirm karna baaki hai.
03    Kaam ko din aur samay dein~Shortlist karne ke baad My applications dekhein. Planner mein pehla kaam likhein, jaise referee se letter maangna. Ek alag calendar reminder bhi rakhein. Application university ke portal par submit hogi.
04    Research ki pehli list~Research Monitor mein ek keyword se paper dhoondhein. DOI kholkar title, author aur year milayein. Paper save karke ek line likhein ki yeh aapke kaam ka kyun hai.
05    Doosre phone par kholne se pehle~Guest notes isi browser mein reh sakte hain. Zaroori text ki copy rakhein. Personal account mein sign in karke apne saved items dobara dekhein.""",'Open CCTC|Applications|Monitor')
page('A login you can verify',"""The screen still says Sign in~Open the public site in a regular browser. Choose Continue with Google above the email fields. At Google, select the intended account and follow the consent prompt. Return to the same CCTC site and open Account.
The label says Google not linked~Check the displayed email. A saved password can reopen an existing email session. Sign out, select Continue with Google again and keep the CCTC password form empty. Signing out may remove push on that device. Register it again after returning.
The label says Google connected~The account has a Google identity. To verify this particular sign-in, the operator should match the new session time and OAuth authentication method to the same user. Check that the user still has the expected saved work.
Google blocks access~Record the displayed error and time. The operator should check the OAuth audience, allowed users, app publishing status and exact callback on page 30. If you need help, share only a cropped error message. Never share the browser address after login.
Before handing off~Repeat with a permitted non-editor account. Confirm that the student can read their own list and cannot publish a notice. Record only the test result and date.""",'Sign in|Google login|Privacy')
page('Trace a missing notification',"""Browser permission is blocked~Open site permissions for the CCTC address and review Notifications. If allowed by device policy, grant site access. Return to Alerts & install and save again. Check the operating system’s separate notification settings.
Device not registered yet~Keep Planner reminders on. Press Save device alerts and accept the browser prompt. Reopen the panel. Confirm both Allowed and Device saved on server. A successful local test checks only the display path.
Server accepted the test~Check the notification centre on this device. A successful push request and a visible alert are two separate observations. Wait at least one minute between server tests. Remove obsolete subscriptions after checking the current device.
Test with the tab closed~Create a one-time task five minutes ahead. Record the local due time. Close all CCTC tabs, leave the browser running and wait through the next five-minute check. Record the arrival time and tap the message. Remove the test task afterward.
What to report~Send the OS, browser, time zone, test time, panel status and whether the alert arrived. Hide the email address, account identifiers and any subscription or callback URL.""",'Install & share|Web Push|Open CCTC')
page('A handover rehearsal',"""Student   /   10 minutes~Choose one funded programme and trace its deadline to a university page. Save the source and write the next task. Open Japan, return to China and check that each destination shows its own currency and notices.
Researcher   /   10 minutes~Search one author in Research Monitor. Open an original record and add a private note. Export one citation and compare it with the publisher. Use Theme Explorer to compare ANY and ALL on two topics. Record what changed.
Editor   /   10 minutes~Use an authorized test account to save an unpublished draft. Check that an ordinary account cannot see it. Review a source that returned no results. Record its last successful check and a manual fallback.
Maintainer   /   before approval~Confirm the deployed commit, newest release and latest successful jobs. Rehearse recovery in an isolated environment. Check alerts with the app tab closed. Record untested devices separately. Keep release evidence private.
Decision~On page 34, mark only what you observed. Give each unresolved issue a named owner, a next check date and a way to reverse the change.""",'Research guide|Workflows|Releases')
def pair(title,cap,items,note):
 n=top('10    /    Download atlas',title);C=palettes[getk(n)]
 para(cap,38,675,514,13)
 for i,(key,label,detail) in enumerate(items):
  y=440-i*220
  x,tx=(58,255) if i==0 else (390,40)
  qr(urls[key],x,y,150)
  txt(tx,y+133,'0'+str(i+1)+'    /    '+label.upper(),'B',10.5,red)
  linklabel(tx+5,y+98,key,urls[key],s=16)
  para(detail,tx,y+77,291,12.5)
  if i==0:
   for j in range(3):
    pen(C[2],.45)
    c.bezier(47,407+j*3,215,383+j*3,390,428-j*2,553,402+j*2)
   crane(293,403,.56,C,8)
 box(38,69,524,101,pale,15)
 txt(56,145,'BEFORE YOU CONTINUE','B',10.5,red)
 para(note,56,133,486,12.2)
 footer(n)
pair('Start here on a phone','Scan the code from a second screen. On the phone itself, tap the blue name or the code to open it directly.',[
 ('Install & share','iPhone, iPad and web','Open the install page in Safari. Use Share and Add to Home Screen. Android users can also install from Chrome. The browser edition receives site updates.'),
 ('Android APK','Packaged Android app','Download the signed APK for Android 8 or newer. Use the file from this release and check its checksum. If your device blocks installation, use the web option above.')],
 'The package keeps study material on the device. Use the browser edition for Google sign-in and scheduled push alerts. On iPhone and iPad, launch the installed web app before enabling alerts.')
pair('Windows and the web','The Windows application and the public website work side by side. Their sign-in sessions are separate.',[
 ('Windows x64','Windows Setup','Close CCTC, check the file and run Setup. Launch from Start. Remove via Settings, Apps, Installed apps. Use the browser if Windows blocks the unsigned publisher.'),
 ('Open CCTC','Any supported browser','Follow the public address for the current web edition. Choose Install & share for an icon. Check your account before relying on saved work.')],
 'Use Settings to check your version. Desktop 1.14.2 stages compatible interface updates after a release check. Quit and reopen to apply. Use Setup for program upgrades.')
pair('Choose a Mac download','Open Apple menu and choose About This Mac. Look for Chip or Processor. Use the description below to pick a ZIP.',[
 ('Apple silicon','M-series chip','Choose the arm64 build for an Apple M-series Mac. Extract the app from the ZIP and move it to Applications.'),
 ('Intel Mac','Intel processor','Choose the x64 Mac ZIP for an Intel Mac. Extract the app and keep your previous copy until your work has been checked.')],
 'These desktop builds have no verified publisher certificate or Apple notarization. If a device blocks a package, keep its protections enabled and open CCTC in your browser.')
pair('Verify and deploy','Compare the downloaded file with its checksum. The links follow the latest published release. Save the matching checksums with your package.',[
 ('Checksums','Integrity manifest','Compute SHA-256 for the downloaded file. Compare the full result to its filename in this list. On a mismatch, stop and obtain a fresh copy.'),
 ('Web bundle','Hosting operators','This ZIP contains the static web app. Stage the extracted files on an HTTPS origin. Check the public paths, sign-in redirects and service worker scope before switching traffic.')],
 'Archive the release tag and digest with your handover record. Keep service credentials outside the web bundle. Check the latest release before a new deployment.')
chapter='11    /    Field practice'
page('From a cut-off to a calendar',"""01   Find the official hour~In full mode, choose Deadline studio below the three main cards. Pick a dated programme or Custom deadline. Verify the closing hour on the institution’s page and enter it in Beijing or Tokyo time.
02   Check the day as well as the hour~A Beijing deadline of 01:30 on 1 January falls at 23:00 in Delhi on 31 December. The device clock can show a third date or time. Review all three before you commit.
03   Work backwards~Request references, collect records, review and submit early. Check off the steps locally. Export future dates into a calendar that accepts ICS, then set its reminders. Replace old events if a date changes.""",'Open CCTC|Japan','schedule1360','Deadline studio    /    Example dates for practice. Confirm the hour with the institution.')
page('Three papers, one question',"""01   Build a small set~In Research Monitor choose Compare paper on up to three results. Move to Theme Explorer to add another paper from a domain. Use Remove to free a slot. The set is temporary.
02   Check the overlap~Review the journal, author list, date and available abstracts. A shared topic describes catalogue tags. Read the originals to compare methods, findings and limitations.
03   Leave with evidence~Download a reading brief with source links and prompts, or export the selected BibTeX entries. In Theme Explorer, select a date below the timeline to investigate that period. Clear filters to widen the search again.""",'Monitor|Themes','paper','Paper details    /    Compare metadata, then follow the source before citing it.')
# Frames are captured from the same code the reader launches.
def filmstrip(plate_no,title,asset,lines):
 n=top('12   /   Opening films     '+plate_no,title)
 C=palettes[getk(n)]
 for i,(suffix,label) in enumerate([('zh14','Chinese'),('ja14','Japanese'),('hi14','English')]):
  x=38 if i!=1 else 279
  y=514-179*i
  framedpic('qa/guide-'+asset+suffix+'.png',x,y,282,166)
  a=339 if i!=1 else 39
  txt(a,y+135,'0'+str(i+1)+'    /    '+label.upper(),'B',10,red)
  line(a,y+123,a+38,y+123,C[3],2)
  assert para(lines[i],a,y+110,218,12,'S',ink)>y
 links('Opening film|Open CCTC');footer(n)
filmstrip('I','Sunrise over the lake','',[
 'A low note opens the 17-second film. In landscape mode the app can play a 1080p render. The live camera also fits narrow screens.',
 'The second title passes through a veil of mist. The name stays the same as the language changes. Look for the reflection below the mountains.',
 'The last line rests for about three seconds before the scene dissolves. The glass Skip button or Escape takes you straight to the next screen.'])
filmstrip('II','The wind in the silk','silk',[
 'A scarlet robe and a gold headdress stand against a quiet mountain landscape. On supported devices the wind moves the original portrait surface.',
 'Listen for a short plucked phrase as the Japanese title settles. The changing folds and drifting petals have separate rhythms.',
 'Films start on web and app by default. With local storage, each set of three plays in random order. Settings offers Replay opening.'])
filmstrip('III','The sentinel','sentinel',[
 'A low drum and a flare of amber light introduce the general. The backlight outlines his shoulders and the fine hair against the sun.',
 'A single textured mesh moves the original beard and moustache. Reduced motion keeps the portrait still. The title sits low enough to leave the eyes visible.',
 'Tap Enable sound if music is paused. For future visits, turn off Opening film in Settings. Choose Continue, then Yes, turn off.'])
chapter='13    /    Student tools'
routes=[('Scholarships','funding'),('Draft check','draft'),('Supervisors','faculty'),('Appearance','appearance'),('Language','academy'),('Workspace','papers'),('Experiences','stories'),('Reliability','health'),('Book watch','books'),('China notices','notices'),('CN journals','cnki')]
urls.update({label:home+'#tools/'+route for label,route in routes})
urls['Appearance']=home
urls.update({'Crossref':'https://www.crossref.org/documentation/retrieve-metadata/rest-api','CUCP':'https://www.cucp.com.cn/Book/Details/2401','CNKI':'https://www.cnki.net/','Journal portal':'https://journal.whu.edu.cn/research/journal/review/index','Data checks':repo+'/blob/main/discovery.mjs'})
n=top(chapter,'Choose a task')
framedpic('qa/new1440.png',38,368,524,309)
txt(38,349,'Explore    /    Research Monitor, Theme Explorer and Deadline studio, in reading order.','I',10,teal)
para('Use the wide scenes to enter a research desk or build a calendar. Open Tools beside Sanctuary to reach ten workspaces. Choose a page here to see a worked example.',39,335,518,12)
for i,(label,route) in enumerate(routes):
 x=47+(i//6)*265;y=263-(i%6)*26
 txt(x,y,str(49+i),'B',10,red);linklabel(x+34,y,label,'p'+str(49+i),s=12,internal=True,pad=3)
links('Open CCTC|Monitor|Themes');footer(n)
page('Which awards fit my plans?',"""01   Start with your degree~Choose a level, subject and funding need. A match means the notice mentions that term. It does not establish eligibility.
02   Check the gaps~Open the official call. Confirm citizenship, language, age and supervisor requirements. A university posting date can differ from the closing date.
03   Keep the shortlist~Save the search and export the awards you want to check. Enter a verified closing time in Deadline studio.""",'Scholarships|China notices','finder','Scholarship finder    /    The result separates matching words from conditions that still need checking.')
page('Review a draft privately',"""01   Set the brief~Pick your document type. Paste a draft and enter the word limit and required phrases from the call.
02   Read the flags~Check sentence length, missing evidence and placeholders. A requirement may be met in different words. Confirm any flagged item yourself.
03   Keep a working copy~Export what you need before leaving. The text check runs on your device. The draft field clears when you leave the tool.""",'Draft check|Privacy','draft','Document review    /    A short statement names media ethics and leaves the methodology to revise.')
page('Find a potential supervisor',"""01   Choose a topic~Start with a question or a subject. The starting directory covers selected profiles at Tsinghua and the University of Tokyo.
02   Check identity~Compare names, affiliation and research interests with the official profile before relying on a publication match.
03   Plan an approach~Save the profile and read a recent paper. Ask the department about intake and supervision before sending any private documents.""",'Supervisors|Crossref','faculty','Supervisor finder    /    A media search leads to department profiles and related literature.')
page('Set a reading environment',"""01   Watch the colours change~Auto theme starts on. Every two minutes the colour and surface advance together. Use the switch at the top of the side menu to pause.
02   Preview and keep~Choose a name or its tick. The menu closes immediately. Reopen Colour & surface to change the other setting. Turn the switch on again to resume.
03   Find a tool~Open Tools beside Sanctuary. Each card describes its task. Choose a card or press Escape to return.""",'Open CCTC|Install & share','tools1440','Tools    /    Ten study workspaces in the navigation bar.')
page('A ten-card practice session',"""01   Pick a direction~Start with meanings, work backwards from an English cue or choose listening. The current destination sets the language.
02   Work through misses~Answer before revealing the next card. Missed terms return for practice. Correct answers move into a spaced review queue.
03   If you hear silence~Check the device volume and whether a suitable Mandarin or Japanese voice is installed. Text practice works independently.""",'Language|Japan','academy','Language academy    /    Choose an answer and revisit uncertain words in later rounds.')
page('Build an evidence notebook',"""01   Start a collection~Search the local index or select papers in Research Monitor and choose Annotate set.
02   Keep context~Group papers by question. Record page numbers, the method and limits. Keep direct quotations distinct from your interpretation.
03   Export your notes~Compare findings and save a CSV before clearing browser storage or switching devices. Verify every reference against the paper.""",'Workspace|Monitor','workspace','Research workspace    /    A note links a reading question to a paper and a research theme.')
page('Ask someone who has been there',"""01   Sign in first~The experience feed uses the community account. Choose the country of study. Empty results are possible in a small community.
02   Understand the badge~A verified alumni profile identifies a contributor. Verify dates, costs and admissions rules independently.
03   Share carefully~Ask one specific question. Omit identity documents, private email, payment details and application numbers. Report suspicious requests.""",'Experiences|Sign in','experiences','Student experiences    /    The signed-out screen shows where to start without exposing private posts.')
page('Tell a quiet source from a failure',"""01   Look for gaps~Start with Check first. Compare the last successful check with the most recent publication in the local list.
02   Check by hand~Read the institution or journal page. Record a personal review separately from an automated check.
03   Follow up~Export the log. If an official page changes layout, review its parsing rule. Check the publisher and notice directories for their own collection status.""",'Reliability|Workflows','sources','Source reliability    /    Check first groups sources with missing or uncertain coverage.')
page('Follow books from press to shelf',"""01   Pick a time window~Forthcoming uses a future publication date. Recent covers the past 90 days. New to index means an older title first found in the past 30 days.
02   Verify the edition~Search titles, author, editor, press or ISBN. A year or month alone may leave the release date uncertain. Open the publisher record to check.
03   Save a bibliography~Save titles, then export the collection. Check rights and library availability separately.""",'Book watch|CUCP|Crossref','books','Book watch    /    Publication date and first discovery are recorded separately for each edition.')
page('Read the original Chinese call',"""01   Search in Chinese~Choose Chinese, then Funding or Admissions. Search a university name or a year. Open the original notice before acting.
02   Confirm the window~Check dates for your application route, time zone and embassy. A guide can remain online after a cycle ends.
03   Inspect coverage~Expand the source list. The daily job checks public indexes and selected linked sections. Follow inaccessible pages manually.""",'China notices|Scholarships|Data checks','notices','China notices    /    Original titles preserve programme names and dates as written by the university.')
page('A second route into Chinese journals',"""01   Compare the feeds~Start in Research Monitor. Chinese journals also lists selected public references and links to journal portals hosted by CNKI.
02   Use your library~Copy the original title into CNKI. Check the journal, authors, volume and date. Use your institution for licensed access.
03   For maintainers~Inspect the daily Research monitor log. Missing metadata and empty indexes are coverage gaps. The app never asks for a library password.""",'CN journals|CNKI|Journal portal','cnki','Chinese journals    /    Curated references remain available when a live journal index cannot be read.')
chapter='14    /    Research desk'
urls['Research desk']=home+'#field'
urls['Collector logs']=repo+'/actions/workflows/research.yml'
urls['Case paper']='https://doi.org/10.54254/3029-0740/2026.39710'

def field(title,screen,caption,body,links):
 page(title,body,links,'fd'+screen,caption)
field('A seven-day briefing','Briefing','Briefing    /    Found this week can include older material.',"""01   Open the desk~Choose Research desk below the two research scenes. Briefing groups items the catalogue first saw in the last seven days.
02   Follow a subject~Try WeChat, then choose Follow search. Follow another term to include either topic. Select the cross beside a term to remove it.
03   Share with care~Follows and matrix entries are stored per account in this browser. Use a separate browser profile on shared computers.""",'Research desk|Monitor')
field('Check the application route','Notices','Notices    /    The underlined title opens the source announcement.',"""01   Find a call~Search for a programme, university or funding keyword. An admissions notice may describe several awards.
02   Read the source~A quoted deadline is a text match. Check whether it concerns an embassy nomination, department review or final submission. Look for an extension.
03   Record a reminder~Only after confirming the date, add a task in Planner. Include the time zone, portal and name of the responsible office.""",'Research desk|China notices')
field('Use a past call wisely','Cycles','Cycles    /    Posting months are historical signals.',"""01   Build a watch list~Find the same institution in Cycles and Notices. Cycles excludes entries with no dated announcement.
02   Work ahead~If a call appeared in November, set an October review task. Request transcripts early and allow time for translations.
03   Recheck the year~A prior cycle cannot establish eligibility, stipend or a deadline. Keep watching the programme site until the new prospectus appears.""",'Research desk|Scholarships')
field('Trace a Chinese article','Library','Library    /    Search by title, author or DOI across the collection.',"""01   Start with the source~Open Case paper below. Confirm the authors and original Chinese title on teaching the history of journalism. Check the DOI against the citation.
02   Compare perspectives~Open CN journals and follow a journal index. Look for a second paper about journalism education. Compare the course, evidence and research method.
03   Cite precisely~Copy the published title into Library. If only a publication year or month is known, the first day can be a sorting placeholder.""",'Research desk|Case paper|CN journals')
field('Read an issue gap','Issues','Issues    /    Volume and issue numbers narrow the search.',"""01   Test the sequence~If volume 48 includes issues 1 and 3, a 48/2 flag tells you where to look. Open the journal and compare its archive.
02   Resolve exceptions~Combined issues, online-first articles and subject filters can explain a gap. Numeric checks cannot spot a missing last issue.
03   Judge freshness~Compare the latest indexed date with the publisher. A journal may be listed before any matching article appears.""",'Research desk|CN journals')
field('Track a book release','Books','Books    /    Publication and discovery dates answer different questions.',"""01   Check the edition~Search an ISBN without hyphens. Compare print and electronic identifiers before requesting a library purchase.
02   Establish timing~Book watch distinguishes forthcoming titles, recent releases and older discoveries. A year alone cannot confirm a release day.
03   Keep evidence~Open the DOI or press record and verify editors, translation and edition. A publication date may change before distribution.""",'Research desk|Book watch')
field('Follow an author','Authors','Authors    /    Bylines lead to potential collaborators.',"""01   Explore names~Choose Related reading to see indexed works associated with a name. The count describes this collection only.
02   Verify identity~Use the linked ORCID search, then compare affiliations and article identifiers. A shared name can represent several scholars.
03   Check supervision~Open the faculty directory. Confirm the department, degree and current intake on its own pages before contacting anyone.""",'Research desk|Supervisors')
field('Connect related themes','Topics','Topics    /    Each topic leads to a matching reading list.',"""01   Try a pair~Start with propaganda. Open Related reading and note the author and outlet of a relevant paper.
02   Vary the vocabulary~Repeat with public diplomacy or soft power. Search equivalent Chinese terms separately because title matching is literal.
03   Compare results~Save overlapping items in Matrix. In Theme Explorer, examine how the vocabulary varies over publication years.""",'Research desk|Themes')
field('Build a reading matrix','Matrix','Matrix    /    Your entries remain on this browser profile.',"""01   Select a paper~In Library choose Save to matrix. Open Matrix and write the research question in your own words.
02   Separate the evidence~Record theory, method, sample and findings. If only a citation is available, leave unsupported fields empty.
03   Preserve your notes~Leave the text box to save, then export CSV before clearing browser data. Record a page number for every quotation.""",'Research desk|Workspace')
field('Move references safely','Library','Export    /    The export uses the filtered result set across pages.',"""01   Narrow the selection~Search an exact author name or DOI and read the count before exporting. The export includes results beyond the visible page.
02   Choose a format~For a reference manager try RIS or BibTeX. Import into a temporary collection and inspect one journal article and one edited book.
03   Correct the draft~Style previews need manual review. Check author order, title case, page range, journal, volume and DOI against the original.""",'Research desk|Monitor')
field('Check a silent source','Sources','Sources    /    A failed request leaves coverage unknown.',"""01   Read the status~No match means a parser found no qualifying entries. A timeout, certificate error or HTTP refusal leaves the page unchecked.
02   Inspect the site~Use the official link. Verify the host before entering any information. Avoid following redirects to unrelated services.
03   Investigate a pattern~Compare the latest successful check with the workflow history. Use an authorized feed when a portal requires access.""",'Research desk|Collector logs')
page('Run a weekly audit',"""Monday   Choose a sample~Check one university, one Chinese journal and one academic press against the app. Record the official URL, publication date and time checked.
Tuesday   Test the collector~Inspect the scheduled Research monitor run. A push can synchronize existing files without collecting new records. Review the source-level counts in field.json and discovery.json.
Wednesday   Review candidates~Crossref topic matches can introduce unfamiliar outlets. Check title, ISSN, publisher and editorial policy before recommending a journal. Remove irrelevant matches from the working set.
Thursday   Resolve gaps~Check missing issues and discrepant publication dates. Keep an unresolved item visible if evidence conflicts. Never infer a closing date from a previous intake.
Friday   Hand over~Record unresolved links and responsible reviewers. Verify that the public copy and the next downloadable build include the same guide. Keep licensed records within the permitted audience.""",'Research desk|Collector logs|Latest release')
chapter='16    /    A second look'
urls['Campus logs']=repo+'/actions/workflows/evidence.yml'
urls['OpenAlex logs']=repo+'/actions/workflows/collection.yml'
urls['ROR']='https://ror.readme.io/docs/ror-data-structure'
urls['ORCID']='https://orcid.org/'
field('Read the university trail','Universities','Universities    /    Open the institution, check its status and try a linked office.',"""01   Start with the institution~Search by English name or Chinese characters. Use ROR to distinguish similar names. A directory entry identifies an institution. Its admissions office may operate a separate website.
02   Read the date~Last readable records a successful page check. A timeout or a partial result leaves a gap. Check the university site directly and look for the latest international admissions circular.
03   Keep the evidence~Save the URL, application year and exact wording. Check linked public WeChat notices against the issuing office.""",'Research desk|ROR|Campus logs')
field('Follow the funding evidence','Notices','Notices    /    Search the original wording. Expand a clause when available.',"""01   Choose a route~Compare the embassy route with direct university applications. Record the route beside the date and keep both when they differ.
02   Separate the costs~Search for tuition, accommodation or HSK. Expand Review original clauses. Short matches can refer to different programmes on the same page. Read the full original before budgeting.
03   Set the next check~Save a calendar reminder for a confirmed application date. Check Changes for the previous wording and consult the office if a new date has appeared.""",'Research desk|China notices')
field('Read the circular twice','Circulars','Circulars    /    A PDF may require manual inspection even after text extraction.',"""01   Open the actual document~Compare its heading, date, seal and issuing office with the announcement. Find the correct attachment for your degree and intake.
02   Check the scan~The collector checks up to eight pages and attempts optical recognition on the first four low-text pages when supported. Tables, handwriting and bilingual layouts can confuse it.
03   Protect your application~Verify every number and document requirement. A low-confidence date belongs on a review list until you see it in context.""",'Research desk|Campus logs')
field('Read a correction before citing','Changes','Changes    /    Follow the update and compare it with the original DOI.',"""01   Find both versions~Look up the title or DOI. A Crossref update can be a correction, a new version or a retraction. Follow the notice to see what changed and why.
02   Make a decision~For a retraction, stop using the original as supporting evidence. For a correction, check the specific claim and update the quotation and page in Matrix.
03   Record the check~Keep the notice DOI and review date beside the original. The topic scan covers a selection of notices. Recheck the publisher before submission.""",'Research desk|Campus logs')
field('Discover an unfamiliar journal','Outlets','Outlets    /    Each entry opens a sample publication from its source.',"""01   Follow an article~Search the journal name and inspect a sample. Compare its ISSN, title history and publisher. Different editions can share a translated name.
02   Read the scope~Review recent issues and check the editorial board. Chinese-language counts refer to indexed works and cannot establish journal quality.
03   Build a reading path~Open Library and expand Explore connections. Follow a shared byline to related papers, then examine their methods and samples.""",'Research desk|OpenAlex logs|Monitor')
field('From a byline to a supervisor','Profiles','Profiles    /    Identifiers can connect papers by the same researcher.',"""01   Begin with a paper~Find the researcher and use Read papers. Check the ORCID record against a recent article and an institutional page. A publication affiliation may be historical.
02   Confirm supervision~Find the department directory, programme language and current admissions policy. Verify that this person accepts applicants for your degree this year.
03   Prepare a precise enquiry~Name one publication, one question it raised and the approach you intend to take. Ask about fit before sending private documents.""",'Research desk|ORCID')
field('Keep a licensed search private','Private','Private    /    A temporary reading space for an authorized export.',"""01   Check your licence~Ask the library which personal exports are allowed. Never enter your institutional password here. Select a permitted RIS, BibTeX or CSV file under 4 MB.
02   Inspect the result~Open Private import. Try UTF-8 first and GB18030 for a legacy Chinese export. Check title, byline, year and DOI against the source. A file is read in this tab.
03   Finish safely~Clear private records or close the desk. A copy downloaded to the device remains there. Remove local exports from shared computers.""",'Research desk|Privacy')
field('Carry a reading project forward','Matrix','Matrix    /    Save your research questions, evidence and gaps before switching devices.',"""01   Start a snapshot~Sign in and open Workspace. Save to Notebook stores follows and Matrix notes in your private account. The limit is 12,000 characters per snapshot. Private imports stay outside it.
02   Continue elsewhere~On a second device, sign in to the same CCTC account and select Merge latest backup. Existing local entries win. Check the result before deleting an older snapshot.
03   Make a daily habit~Use Daily calendar check for a 9 am reminder. Email and push require a configured delivery service. Select Read preferences before changing them. Clear both choices and save to stop.""",'Research desk|Sign in|Privacy')


chapter='17    /    Fieldwork'
urls.update({'Access check':repo+'/actions/workflows/readiness.yml','Source runs':repo+'/actions/workflows/harvest.yml','Action centre':repo+'/blob/main/ACTIONS.md','API guide':'https://help.openalex.org/api/authentication/'})
page('One question, three searches','''01   Start with the question~How do journalists describe artificial intelligence in China? In Library search for journalism. Start with Exact phrase. Write down the year, outlet and title of one useful result.
02   Change the vocabulary~Use Related terms for translations. In All topics, try media + WeChat to require a match from both groups. Review the alternatives displayed below the filters.
03   Check the boundaries~Chinese text includes a script signal in the title. That alone cannot establish language or nationality. Reset filters before comparing counts.''','Research desk|Monitor','fdLibrary','Library    /    Filters apply within the selected view.')
page('Follow the evidence','''01   Start at Access~Select a title to visit the original provider. A directory entry tells you where to look. The collection log shows what the app actually retrieved.
02   Inspect Sources~No matches means the filter retained nothing in this batch. A timeout leaves the question open. Search another source and flag the gap in your notebook.
03   Read the original~Confirm edition, title, authors and date. A link to the provider does not grant permission to distribute documents.''','Research desk|Source runs','fdAccess','Access    /    Source routes and private import options.')
page('A supervisor shortlist','''01   Confirm the role~Read the original department profile. Recruitment depends on the cycle, programme and funding route. Ask about the current intake.
02   Resolve similar names~Compare Chinese characters, affiliation, subject and a recent publication. A Latin spelling alone can join two different people.
03   Write a specific question~Describe your project in two sentences. Cite one relevant paper and ask whether the team expects to consider new students.''','Research desk|ORCID','fdSupervisors','Supervisors    /    Read the linked evidence before making contact.')
page('Papers and deposits','''01   Read the label~Repository holds preprints, datasets and records of uncertain publication type. Keep the original identifier. These entries stay separate from the article count.
02   Trace a published version~Find the title and author list in Library. Compare DOI and dates. Record any changes in the conclusions.
03   Check for updates~Search Changes for the DOI. Read the publisher notice. An empty list cannot establish the absence of corrections.''','Research desk|Crossref','fdRepository','Repository    /    Identify the version before citing.')
page('Read a campus result','''01   A readable page~The collector found an index with links. A partial result means a section failed. Check the date of the last successful read.
02   Confirm a scholarship~Find the sponsor, cycle and citizenship criteria. Check tuition, insurance, accommodation and allowance separately. Record missing items as unknown.
03   Verify both deadlines~The university and sponsor may have different deadlines. Keep separate reminders and verify the time zone.''','Research desk|Campus logs','fdUniversities','Universities    /    Homepage and admissions checks can differ.')
page('Private reading room','''01   Export permitted citations~Download a small RIS, BibTeX, tagged text or CSV file. Leave institutional passwords and cookies out of CCTC.
02   Check one record~Select Private import, your file and encoding. Press Read file. Compare the Chinese title, year and first author. Try GB18030 for older exports.
03   Leave the desk clean~Clear private records. Remove any downloaded copy from shared computers. The notebook and public sources remain separate.''','Research desk|Privacy','fdPrivate','Private    /    Test the format with a small sample.')
page('A delivery rehearsal','''01   Register this device~Sign in. Open Alerts & install, select news and save device alerts. Allow notifications. If blocked, review the site permission in your browser.
02   Set one clear interest~Follow a term. Open Research desk and choose Briefing settings. Choose Read preferences, enable push and save. Confirm the saved preference after reopening.
03   Understand the clock~The scheduler checks yesterday in UTC. A matching day produces a count. An empty day is quiet. Test with the app closed. Record the device, time and any duplicate receipt.
04   Stop or troubleshoot~Clear both channels and save. Email requires a separate verified sender. Until it is configured, use Daily calendar check.''','Action centre|Sign in|Research desk')
page('Restart a collection','''01   Confirm the starting point~Fetch main, read SESSION_CHECKPOINT.md and inspect local changes. Keep unrelated edits. Record the release tag before promoting changes.
02   Check access~Run Research access check. A successful authenticated step means the service accepted the credential. Confirm separately that the archive has successful pages beyond page one.
03   Recover a batch~The collector saves records before writing progress. A restart may revisit a batch. Compare distinct identifiers and errors. Wait for a free budget reset if necessary.
04   Verify a release~Compare the site with tagged files and check SHA256SUMS.txt. Preserve the previous working packages until the new release passes inspection.''','Access check|API guide|Latest release')

chapter='18    /    Field notes'
page('Find the next ten',"""01   Start with a question~Choose a destination. Open Scholarship Opportunities and use Filter opportunities. A Chinese university name can reveal notices that an English query misses.
02   Read past the first screen~Go for more adds up to ten results. The third set and later sets use the full content width. Change a filter to return to the first ten.
03   Check the notice~Source notices retain the original title and institution. Publication dates do not establish application deadlines. Check the intake year, international eligibility and application channel on the original page before you shortlist it.
04   Keep a record~In Details open Official source. Save the notice date, required documents and exact closing time. Compare programmes and create a reminder only after checking the call.""",'Open CCTC|Scholarships|Monitor')
page('Check sign-in and delivery',"""01   Sign in once~Open the website in a regular browser window. Choose Continue with Google. After returning, open Account and check your email and Google linked. Reopen the same browser profile to check the session.
02   Register this browser~In Alerts & install choose News and Planner reminders. Save device alerts, allow notifications and use Send server test. Repeat after signing out or changing devices.
03   Separate the channels~An Edge test confirmed a planner reminder with CCTC closed and Edge running. This does not verify research email or delivery on every phone. For research, follow a term and enable the daily briefing separately.
04   Choose a package~Signed-in web sessions can display an installation reminder every five minutes. System alerts need permission. Use Install & share for available packages. Keep the release checksum beside each download.""",'Sign in|Install & share|Latest release')
page('From a notice to an application',"""01   Open Dossiers~In Research desk, select Dossiers. Search for the institution in Chinese or English. The record shows when the clauses were extracted. A missing field means the collector could not identify the wording.
02   Verify the original~Open the source. Compare the intake year, language test, age limit, nationality and exact time zone. Check the nomination deadline separately from the final university deadline.
03   Follow public WeChat links~The WeChat view groups links cited by institutions. Each item links back to the referring notice. Check the author and date of the actual post and look for subsequent corrections.
04   Find a supervisor~Supervisors includes profiles from the Communication University of China journalism school. Distinguish doctoral and master’s supervision. Verify the present intake directly. ORCID bylines in Profiles are research leads.""",'Research desk|Supervisors|China notices')
page('Verify the result',"""01   Read publication notices~Open Changes in Research desk. CCTC compares available identifiers to the Crossref Retraction Watch database. Read the publisher notice. An expression of concern is different from a retraction. A missing warning is no guarantee.
02   Confirm daily delivery~Open Research desk and choose Briefing settings. Enter a term and select Add keyword. Enable Push and choose Save briefing. The app reads the saved keywords back from the server. Check the displayed list and repeat after changing your follows.
03   Check the device~Allow News in Alerts & install on each browser. A successful research notification was received on Windows. Email needs a separate verified sender. Do not share credentials.
04   Apple devices~Use Safari and Add to Home Screen for the public app. The separate iOS and iPadOS build with offline PDF reader is under development. It is not distributed on the App Store.""",'Research desk|Install & share|Latest release')
chapter='19    /    A personal workspace'
urls.update({'Windows ARM64':dl+'CCTC-Setup-arm64.exe','Briefing settings':home+'#field/alerts'})
page('A desk for ten tasks',"""01   Choose a starting point~Open Tools next to Sanctuary. Each painted panel shows the task and what it can help you decide. Scroll to see all ten.
02   Keep your bearings~Choose All tools to return to the gallery. Find a tool in the main menu also opens individual tools by name. Try Book watch or Supervisor finder.""",'Open CCTC|Research desk','tools1440','Student tools    /    The first rows of the gallery on a wide screen.')
page('Read the small print',"""01   Test a single requirement~Choose a degree and funding preference. A match is a lead. Read the original call for exclusions and deadlines before you write.
02   Use the field tip~Expand the strip below each title. In Document review, use the tip to prepare a checklist. Omit passport numbers and personal identifiers.""",'Open CCTC|China notices','funding1440','Scholarship finder    /    The field tip changes with your task.')
page('Practise in both directions',"""01   Keep a short list~Choose Language academy. Start with a word you would use to ask a university about its application process.
02   Test yourself~Cover the translation. Say the phrase, then check it. Reverse the direction for a second attempt and revisit the words you missed tomorrow.""",'Open CCTC|Monitor','academy1440','Language academy    /    Learn a term in context before moving to the next.')
page('A choice at the gate',"""01   Signed out~Continue with Google. Reminders repeat every two minutes until connected. Complete eight fields. Choose from 26 interests, then Personalise my feed or Show everything. No budget is required.
02   Signed in on the web~Every five minutes, choose a download or play Moon gate. Browser shortcuts count as web use. A dedicated app skips the download prompt. Only a browser with notification permission can send a system alert.""",'Sign in|Install & share','prompt1440','Lantern garden    /    You can continue without creating an account.')
page('Seven lanterns to light',"""01   Choose any number~Moon gate has ten puzzles. Solve seven to silence installation reminders. Enter an exact number or choose the correct answer. For multi-select, correctly classify at least four out of five options.
02   Revisit your answers~Try missed puzzles again. A tick locks a correct answer for review. Sign-in reminders are separate. Clearing local data, switching browser profiles or reinstalling can reset progress.""",'Open CCTC|Briefing settings','puzzle1440','Puzzle trail    /    Chinese classics and original variations on familiar riddles.')
page('Choose the right build',"""01   Windows~Check System type in Settings, System, About. Choose x64 for Intel or AMD 64-bit and ARM64 for Windows on Arm. Use the web app on 32-bit systems. The installers are unsigned.
02   Mobile and Mac~Use the release APK on Android or Safari on iPhone and iPad. Mac users should check About This Mac before choosing an archive. The Mac builds are not notarized.""",'Windows x64|Windows ARM64|Latest release','packages1440','Install & share    /    Links follow the latest public release.')
page('Back from a long reading list',"""01   Return to the beginning~After 12 downward scroll gestures in a long list, a crane settles at the left. Mute its chime in Settings. Select TOP to return to the start of the active list. Your search and loaded results stay in place. Reduce Motion skips the flight.
02   Compare collections~In Research desk, type a topic such as media. Choose Search across collections, then pick a count to read matching books, notices, papers, dossiers or supervisor profiles. Check the original source before citing.""","Open CCTC|Monitor","ascent","Explore    /    The return control sits beside the reading list.","Study practice")
page('A five-minute study break',"""01   Open Learn~In HSK studio, choose Full screen. Minimize brings you back without losing your current exercise. Pick a level for vocabulary practice.
02   Visit the Tea house~Match the meaning to one of four Chinese words. Listen to the answer. Review missed words after five questions and try another round.
03   Build a sentence~In Sentence tiles, listen to the Mandarin phrase. Use the English clue and tap the tiles in spoken order. Undo removes the last tile. Check the sentence to see pinyin.
04   Set a personal target~Open Deadline studio and enter the official closing date and time. Pick how early you plan to submit. Check off each task to see the next action and export future milestones to your calendar. The official deadline stays fixed.""","Open CCTC|Install & share",cat="Study practice")
page('Pick up where you left off',"""01   Choose a level~In HSK studio choose Study path and a unit. Preview the cards. Each unit has up to eight entries from the language deck. Tap a word to hear it on a device with a Mandarin voice.
02   Take a turn~Choose Mixed, Meaning, Listening, Pinyin or Tones. Tones checks the marked syllable in the dictionary. Save & return keeps your place in each unit.""","Open CCTC|Install & share","path","Study path    /    Progress is stored for your current profile.","Mandarin practice")
page('Read a campus story',"""01   Listen for clues~Choose Campus stories and play the sentence. Read the Chinese text or open Pinyin. Use the question to listen for one detail. Each level group includes two short stories.
02   Learn from the answer~Read the grammar note. Choose Rebuild sentence to put the pieces in spoken order. Tap a piece to take it back. Use Show pinyin for a clue.""","Open CCTC|Install & share","stories","Campus stories    /    Read, listen and compare your answer with the grammar note.","Mandarin practice")
page('Four checks before you rely on a result',"""01   Citation checks~In Research desk, open Verification and choose Citation checks. Follow the notice to the publisher. A correction, a withdrawal and an expression of concern have different meanings. A missing warning cannot guarantee the record is clear.
02   Campus gaps~Open an institution to check the original admissions page. A partial read means that at least one page opened but some sections could not be checked. Look for the intake year on the page itself.
03   Funding gaps~Open My source check in a dossier. Tick a field after reading the official call for your intake. Progress stays on this device. If the extracted wording changes, check that field again.
04   Supervisors~Read the linked school directory and profile together. The listed role alone cannot establish whether someone is accepting students this year.""","Open CCTC|Monitor",cat="Research practice")
urls['Quick guide']=dl+'CCTC-Quick-Start.pdf'
page('Listen to announcements',"""01   Hear the highlights~Select Announcements below Sources. The green light and colour clear on the first click, even if you stop the audio. The panel opens after the summary or when you choose Read now.
02   Check the schedule~Check times are local. A check can run late or find nothing new. Replay audio repeats the briefing.
03   On shared computers~Guests keep viewed IDs in the browser. Signed-in profiles can sync those IDs. Reading files stay on the device. New announcements can appear between app releases.""","Quick guide|Latest release","announcements","Announcements    /    Product changes and the next collection times.","Product news")
# Shared policy copy ensures the bulletin and printed review cannot drift.
review=Path("announcements.js").read_text(encoding="utf-8").split("const reviewText = `",1)[1].split("`;",1)[0].split("\n\n")
assert len(review)==4
from operations import chapters
urls.update({'Hosting guide':'https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages','Database plans':'https://supabase.com/pricing','Cost ledger':repo+'/blob/main/manual/costs.csv'})
for title,body,keys,shot,cap in chapters:
 page(title,body,keys,shot,cap,'Student roadmap' if shot else 'Operations   /   27 Dec 2026')
for section in review:
 title,body=section.split("\n",1)
 page(title,body,'Open CCTC|China notices',cat='Review only   /   Feed policy')
chapter='Explore    /    Minimalist in 1.14.2'
page('Make Minimalist', '''01    Day view and greetings~The sun glows for one minute and rests for two. Tap Day view to restore daylight and stop the glow. A local voice can greet you by first name at sign-in and thank you when you tap.
02    Make room to read~Turn on Make Minimalist beside Auto theme. The landscape fills the row. Currency and secondary shortcuts hide. Student tools keeps Scholarship Finder and Book Watch. Saved work stays intact.''','Open CCTC|Themes','Windows-minimal','Explore    /    Curled plum petals drift from the landscape across all three cards.')
page('Get your tools back', '''01    Restore the switch~In Minimalist the switch hides itself. Open Settings and choose Show Minimalist Control. The menu comes into view. Turn off Make Minimalist there to restore Learn, Sanctuary, the exchange chart and the full tool set.
02    Choose a comfortable view~On a phone, scroll below the cards for the menu. Turn off Auto theme and select a colour. Reopen Colour & surface for the finish. Use My workspace for saved searches, deadline alerts and your reading queue.''','Open CCTC|Install & share','iPhone-minimal|iPad-minimal','Phone and tablet    /    WebKit layout previews. Controls use the same steps.')
page('Browse first, then match', '''01    Check the right group~Open starts with dated calls. Use Source notices and Programme guides for uncertain dates. Closed keeps earlier deadlines accessible. Compare revisions and check extensions on the official page.
02    Narrow the list~Filter by institution, degree, award, keyword or date. Then try Tools and Scholarship Finder. It compares your profile with wording in the same catalogue. Only the institution can confirm eligibility.''','Scholarships|China notices','filters','Scholarship Opportunities    /    A date filter requires a dated record.')
page('Search and check freshness', '''01    Follow the evidence~Enter a term in Search across CCTC and press Enter. Expand a result group. Try the original Chinese title too. Private files and reading notes stay outside this search.
02    Check the timestamp~Latest updates shows the last successful source check. A successful check may find no new items. After a failure, the last available results remain visible. Retry with Refresh or check the institution directly.''','Open CCTC|Updates','search','Search    /    Each group shows the number of matches available in its index.')
mark('Share the public app');plate(True)
c.save()
doc=PdfReader(file);print(len(doc.pages),len(urls),Path(file).stat().st_size)
out=set()
for page in doc.pages:
 for a in page.get('/Annots',[]):
  u=a.get_object().get('/A',{}).get('/URI')
  if u:out.add(u)
print('external links',len(out))
assert len(doc.pages)==125 and len(out)>28

from quick import spreads
urls['Full guide']=dl+'CCTC-Illustrated-Guide.pdf'
c=Canvas('output/pdf/CCTC-Quick-Start.pdf',pagesize=(W,H),pageCompression=1)
c.setTitle('Chandni Chowk to China | Student quick start 1.14.2')
assert len(spreads)==16
for section,title,screen,first,second,left,right in spreads:
 n=top(section,title)
 framedpic('qa/guide-'+screen+'.png',38,446,524,233)
 y=para(first,40,427,520,14,'S',ink)
 y=para(second,40,y-9,520,14,'S',ink)
 assert y>285,(n,y)
 for x,label in [(163,left),(437,right)]:
  qr(urls[label],x-82,102,164)
  linklabel(x-pm.stringWidth(label,'B',13)/2,70,label,urls[label],s=13)
 box(37,50,526,2,'#D9DEDC');box(37,50,526*n/16,2,red)
 txt(38,32,'CCTC    /    QUICK START     •     1.14.2','B',10,ink)
 linklabel(246,32,'Source code',repo,s=10)
 if n>1:linklabel(340,32,'Start','p1',s=10,internal=True)
 if n>1:linklabel(394,32,'Previous','p'+str(n-1),s=10,internal=True)
 if n<16:linklabel(470,32,'Next','p'+str(n+1),s=10,internal=True)
 txt(525,32,'%02d / 16'%n,'B',10,red)
 c.drawImage('cctc-192.png',W-58,H-65,31,31,mask='auto')
 c.showPage()
c.save()

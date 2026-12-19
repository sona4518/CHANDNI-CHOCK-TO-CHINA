import sys,subprocess,pymupdf as pdf
with pdf.open(stream=sys.stdin.buffer.read(),filetype="pdf") as doc:
 for i in range(min(8,len(doc))):
  p=doc[i]
  text=p.get_text().strip()
  if len(text)<45 and i<4:
   try:
    im=p.get_pixmap(matrix=pdf.Matrix(2000/max(1,p.rect.width,p.rect.height),2000/max(1,p.rect.width,p.rect.height)),colorspace=pdf.csGRAY)
    text=subprocess.run(['tesseract','stdin','stdout','-l','chi_sim+eng'],input=im.tobytes('png'),capture_output=True,timeout=15,check=True).stdout.decode('utf8')
   except (OSError,subprocess.SubprocessError):pass
  print(text[:8000])


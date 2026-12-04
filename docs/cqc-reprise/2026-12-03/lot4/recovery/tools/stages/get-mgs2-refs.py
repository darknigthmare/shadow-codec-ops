import urllib.request,re,html
from pathlib import Path
w=Path('/tmp/cqc-lot4-20261203/stages/references')
for slug,url in [('tanker','https://portforward.com/games/walkthroughs/Metal-Gear-Solid-2-Sons-of-Liberty/1.-Tanker-Chapter.htm'),('plant','https://portforward.com/games/walkthroughs/Metal-Gear-Solid-2-Sons-of-Liberty/2.-Plant-Chapter.htm'),('mgn2','https://metalgear.net/metal-gear-solid-2-locations/')]:
 try:
  s=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=35).read().decode();(w/(slug+'.html')).write_text(s)
  if slug=='mgn2':
   for im in re.findall(r'<img[^>]+>',s,re.I):
    if any(v in im.lower() for v in ['strut','tanker','engine']):print(slug,im[:400])
   continue
  tokens=[]
  for m in re.finditer(r'<p(?:\s[^>]*)?>.*?</p>|<img\b[^>]*>',s,re.S|re.I):
   raw=m.group();kind='img' if raw[:4].lower()=='<img' else 'text'
   if kind=='text':value=html.unescape(re.sub('<.*?>','',raw))
   else:
    match=re.search(r'\bsrc=["\']([^"\']+)',raw);value=html.unescape(match[1]) if match else ''
   tokens.append((kind,value))
  for i,(kind,value) in enumerate(tokens):
   if kind=='text' and re.search(r'engine room|strut [bcf]|dining hall|transformer|warehouse',value,re.I):print(slug, tokens[max(0,i-1):i+3])
 except Exception as e:print(slug,e)

# Zmenší velké obrázky ve v66/www na rozumnou velikost pro telefon. Jména nechává, protože jsou uložená i ve starých hrách.
# Použití: python3 tools/pwa/obrazky.py [--zapsat]    (bez --zapsat jen vypíše, co by udělal)
import io, os, re, sys
from PIL import Image
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../v66/www'); MAX = 1100
text = ''
for d, _, fs in os.walk(W):
    if os.path.basename(d) == 'lib': continue
    for f in fs:
        if f.endswith(('.js', '.css', '.html')): text += open(os.path.join(d, f), encoding='utf-8', errors='ignore').read()
pred = po = 0
for f in sorted(os.listdir(W)):
    if not re.search(r'\.jpe?g$', f, re.I) or f not in text: continue   # nepoužité obrázky nechává být
    p = os.path.join(W, f); s = os.path.getsize(p); im = Image.open(p); fmt = im.format; im = im.convert('RGB')
    if max(im.size) > MAX: im.thumbnail((MAX, MAX), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'JPEG', quality=80, optimize=True, progressive=True)
    pred += s
    if fmt == 'JPEG' and b.tell() > s * 0.8: po += s; continue        # už malý, znovu se nekomprimuje
    po += b.tell(); print(f'{s // 1024:6} → {b.tell() // 1024:4} kB  {fmt:5} {f}')
    if '--zapsat' in sys.argv: open(p, 'wb').write(b.getvalue())
print(f'celkem {pred / 1e6:.1f} → {po / 1e6:.1f} MB')

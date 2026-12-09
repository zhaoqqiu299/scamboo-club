"""Cut the 6 Scammer Card faces (and the card back) out of the official Scammer Cards PDF, for the video and the rules sheet.

The PDF (assets/print/scamboo-scammer-cards.pdf) is US Letter, printed double-sided: page 1 holds the six fronts
(70 x 70 mm) in a 2 x 3 grid centred on the page, in the order of SCAMMERS in js/core/data.js; page 2 holds the backs.

  pdftoppm -r 300 -png assets/print/scamboo-scammer-cards.pdf <pages>/p
  python3 tools/scammer-cards.py <pages> <out>

Writes <out>/<id>.png at 823 x 823 px (about 300 dpi, rounded corners) and <out>/back-scammer.png.
"""
import os, sys
from PIL import Image, ImageDraw

PAGES, OUT = sys.argv[1:3]
os.makedirs(OUT, exist_ok=True)
IDS = ['yahooze', 'scamboo', 'sagi-sushi', 'officer-whang', 'confidence-man', 'perfect-lover-alex']
PT = 300 / 72                                  # pixels per point at 300 dpi
CW = CH = 70 / 25.4 * 72                       # card size in points
X0, Y0 = (612 - 2 * CW) / 2, (792 - 3 * CH) / 2
W = H = 823; R = 34                            # the size the video's card images use; corner radius


def page(n):
    for f in sorted(os.listdir(PAGES)):
        if f.endswith('-%d.png' % n) or f.endswith('-%02d.png' % n): return Image.open(os.path.join(PAGES, f)).convert('RGB')
    raise SystemExit('page %d not found in %s' % (n, PAGES))


def card(im, k):
    c, r = k % 2, k // 2
    box = (round((X0 + c * CW) * PT), round((Y0 + r * CH) * PT), round((X0 + (c + 1) * CW) * PT), round((Y0 + (r + 1) * CH) * PT))
    out = im.crop(box).resize((W, H), Image.LANCZOS).convert('RGBA')
    m = Image.new('L', (W * 4, H * 4), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, W * 4 - 1, H * 4 - 1), R * 4, fill=255)
    out.putalpha(m.resize((W, H), Image.LANCZOS))
    return out


front = page(1)
for i, sid in enumerate(IDS):
    card(front, i).save(os.path.join(OUT, sid + '.png'))
card(page(2), 0).save(os.path.join(OUT, 'back-scammer.png'))
print('wrote', len(IDS) + 1, 'cards to', OUT)

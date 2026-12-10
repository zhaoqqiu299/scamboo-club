"""Cut the 20 Defense Card faces (and the card back) out of the official Defense Cards PDF, for the video and the rules sheet.

The PDF (assets/print/scamboo-defense-cards.pdf) is US Letter, 4 sheets printed double-sided: on each front page the
cards (57 x 89 mm) sit in a 3 x 2 grid centred on the page (the last sheet holds 2), in the order of DEFENSES in js/core/data.js.
Output: <out>/<id>.png at 669 x 1047 px (about 300 dpi) with rounded corners, plus <out>/back-defense.png.

  pdftoppm -r 300 -png assets/print/scamboo-defense-cards.pdf <pages>/p
  python3 tools/defense-cards.py <pages> <out>
"""
import os, sys
from PIL import Image, ImageDraw

PAGES, OUT = sys.argv[1:3]
os.makedirs(OUT, exist_ok=True)
IDS = ['fact-check', 'verify-identity', 'slow-down', 'ask-a-friend', 'report-block', 'change-password',
       'two-factor', 'block-card', 'refuse-otp', 'fraud-alert', 'call-official', 'sleep-on-it',
       'search-it-up', 'too-good', 'no-secrets', 'hang-up', 'check-sender', 'never-pay-upfront',
       'talk-to-family', 'spot-the-bot']
PT = 300 / 72                                  # pixels per point at 300 dpi
CW, CH = 57 / 25.4 * 72, 89 / 25.4 * 72        # card size in points
X0, Y0 = (612 - 3 * CW) / 2, (792 - 2 * CH) / 2
W, H, R = 669, 1047, 34                        # the size the video's card images use; corner radius


def page(n):
    for f in sorted(os.listdir(PAGES)):
        if f.endswith('-%d.png' % n) or f.endswith('-%02d.png' % n): return Image.open(os.path.join(PAGES, f)).convert('RGB')
    raise SystemExit('page %d not found in %s' % (n, PAGES))


def card(im, k):
    c, r = k % 3, k // 3
    box = (round((X0 + c * CW) * PT), round((Y0 + r * CH) * PT), round((X0 + (c + 1) * CW) * PT), round((Y0 + (r + 1) * CH) * PT))
    out = im.crop(box).resize((W, H), Image.LANCZOS).convert('RGBA')
    m = Image.new('L', (W * 4, H * 4), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, W * 4 - 1, H * 4 - 1), R * 4, fill=255)
    out.putalpha(m.resize((W, H), Image.LANCZOS))
    return out


for i, did in enumerate(IDS):
    card(page(1 + 2 * (i // 6)), i % 6).save(os.path.join(OUT, did + '.png'))
card(page(2), 0).save(os.path.join(OUT, 'back-defense.png'))
print('wrote', len(IDS) + 1, 'cards to', OUT)

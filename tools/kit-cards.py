"""Put the repainted lower part of each card on the team's card PDFs, at the exact place of the old one.
Keeps the vector art, crop marks, backs and footer; only the strip below the description changes.
  python3 overlay.py <cards-p4 folder> <folder with Scamboo_Print_*Cards.pdf> <out folder> <tmp>
"""
import os, subprocess, sys
from PIL import Image
from pypdf import PdfReader, PdfWriter
from reportlab.pdfgen import canvas
CARDS, SRC, OUT, TMP = sys.argv[1:5]
os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)
VIC = ['slow-snail', 'brainless-buffalo', 'rancid-raccoon', 'maniac-meerkat', 'lonely-lizard', 'paranoid-pigeon', 'amiable-alpaca', 'lush-llama',
       'curious-capybara', 'generous-giraffe', 'builder-beaver', 'reckless-rhino', 'overthinking-otter', 'diligent-duck', 'friendly-frog', 'nerdy-narwhal',
       'snoopy-shark', 'obnoxious-owl']
DEF = ['fact-check', 'verify-identity', 'slow-down', 'ask-a-friend', 'report-block', 'change-password', 'two-factor', 'block-card', 'refuse-otp', 'fraud-alert']
SCA = ['yahooze', 'scamboo', 'sagi-sushi', 'officer-whang', 'confidence-man', 'perfect-lover-alex']
# name, ids, x0/y0 (1/100 in), card mm, columns, front pages (0-based) and cards per page, strip top (card px)
SETS = [('Victim', VIC, 78, 54, 88, 63, 2, [(0, 8), (2, 8), (4, 2)], 400),
        ('Defense', DEF, 88, 200, 57, 89, 3, [(0, 6), (2, 4)], 675),
        ('Scammer', SCA, 149, 136, 70, 70, 2, [(0, 6)], 575)]
DPI = 300; PT = 72 / DPI
for name, ids, x0, y0, wm, hm, cols, pages, top in SETS:
    src = os.path.join(SRC, 'Scamboo_Print_%sCards.pdf' % name); r = PdfReader(src); w = PdfWriter()
    W, H = wm / 25.4 * DPI, hm / 25.4 * DPI
    ov = os.path.join(TMP, name + '-ov.pdf'); c = canvas.Canvas(ov, pagesize=(612, 792))
    plan = {}; i = 0
    for p, n in pages: plan[p] = ids[i:i + n]; i += n
    for p in range(len(r.pages)):
        if p in plan:
            png = os.path.join(TMP, '%s-%d' % (name, p))
            subprocess.run(['pdftoppm', '-r', str(DPI), '-f', str(p + 1), '-l', str(p + 1), '-png', '-singlefile', src, png], check=True)
            page = Image.open(png + '.png').convert('RGBA')
            for k, cid in enumerate(plan[p]):
                X = round(x0 * 3 + (k % cols) * W) + 2; Y = round(y0 * 3 + (k // cols) * H) + 2
                card = Image.open(os.path.join(CARDS, cid + '.png')).convert('RGBA')
                strip = page.crop((X, Y + top, X + card.width, Y + card.height))       # the paper under the card's corners
                strip.alpha_composite(card.crop((0, top, card.width, card.height)))
                f = os.path.join(TMP, '%s-%s.png' % (name, cid)); strip.convert('RGB').save(f, optimize=True)
                c.drawImage(f, X * PT, 792 - (Y + card.height) * PT, strip.width * PT, strip.height * PT)
        c.showPage()
    c.save()
    o = PdfReader(ov)
    for p, pg in enumerate(r.pages):
        if p in plan: pg.merge_page(o.pages[p])
        w.add_page(pg)
    w.compress_identical_objects(remove_duplicates=True, remove_unreferenced=True)
    out = os.path.join(OUT, 'Scamboo_Print_%sCards.pdf' % name)
    with open(out, 'wb') as fh: w.write(fh)
    print(name, len(w.pages), 'pages', round(os.path.getsize(out) / 1048576, 2), 'MB (was', round(os.path.getsize(src) / 1048576, 2), ')')

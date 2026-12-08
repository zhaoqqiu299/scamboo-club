"""Cut the 27 Victim Card faces (and the card back) out of the official Victim Cards PDF, and take each victim's
picture out of it for the site.

The PDF (assets/print/scamboo-victim-cards.pdf) is US Letter, 4 sheets printed double-sided: on each front page the
cards (88 x 63 mm, landscape) sit in a 2 x 4 grid centred on the page, in the order of VICTIMS in js/core/data.js.
Each card's picture is embedded as an image with a transparency mask, so it comes out clean, without the card behind it.

  pdftoppm -r 300 -png assets/print/scamboo-victim-cards.pdf <pages>/p
  python3 tools/victim-cards.py <pages> <out> [<art folder>]

Writes <out>/<id>.png at 1035 x 740 px (about 300 dpi, rounded corners) and <out>/back-victim.png, for the video and the
rules sheet. With an art folder (assets/img/victims), it also writes <id>.webp (192 x 192) there, and a 600 x 600 one in
the folder beside it (assets/img/victims-hd), for each victim that has no picture yet; the pictures already on the site are kept.
"""
import os, subprocess, sys, tempfile
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
PDF = os.path.join(HERE, '..', 'assets', 'print', 'scamboo-victim-cards.pdf')
PAGES, OUT = sys.argv[1:3]
ARTDIR = sys.argv[3] if len(sys.argv) > 3 else None
os.makedirs(OUT, exist_ok=True)
IDS = ['slow-snail', 'brainless-buffalo', 'rancid-raccoon', 'maniac-meerkat', 'lonely-lizard', 'paranoid-pigeon', 'amiable-alpaca', 'lush-llama',
       'curious-capybara', 'generous-giraffe', 'builder-beaver', 'reckless-rhino', 'overthinking-otter', 'diligent-duck', 'friendly-frog', 'nerdy-narwhal',
       'snoopy-shark', 'obnoxious-owl', 'eager-elephant', 'worried-wombat', 'gullible-goat', 'hasty-hamster', 'kind-koala', 'thrifty-toucan',
       'anxious-antelope', 'hustling-hippo', 'sweet-seal']
PER = 8                                        # cards on each front page
PT = 300 / 72                                  # pixels per point at 300 dpi
CW, CH = 88 / 25.4 * 72, 63 / 25.4 * 72        # card size in points
X0, Y0 = (612 - 2 * CW) / 2, (792 - 4 * CH) / 2
W, H, R = 1035, 740, 34                        # the size the video's card images use; corner radius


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


for i, vid in enumerate(IDS):
    card(page(1 + 2 * (i // PER)), i % PER).save(os.path.join(OUT, vid + '.png'))
card(page(2), 0).save(os.path.join(OUT, 'back-victim.png'))
print('wrote', len(IDS) + 1, 'cards to', OUT)

if ARTDIR:
    # the pictures: on each front page, the large images (with their masks) in card order
    tmp = tempfile.mkdtemp()
    subprocess.run(['pdfimages', '-png', PDF, os.path.join(tmp, 'x')], check=True)
    rows = [l.split() for l in subprocess.run(['pdfimages', '-list', PDF], capture_output=True, text=True, check=True).stdout.splitlines()[2:]]
    pics = []
    for j, r in enumerate(rows):
        if int(r[0]) % 2 == 0 or r[2] != 'image' or max(int(r[3]), int(r[4])) < 400: continue
        m = rows[j + 1]; assert m[2] == 'smask'
        im = Image.open(os.path.join(tmp, 'x-%03d.png' % int(r[1]))).convert('RGB'); im.putalpha(Image.open(os.path.join(tmp, 'x-%03d.png' % int(m[1]))).convert('L'))
        pics.append(im)
    assert len(pics) == len(IDS), len(pics)
    made = 0
    for folder, size, box in [(ARTDIR, 192, 164), (ARTDIR.rstrip('/') + '-hd', 600, 512)]:   # the cards' pictures, and the evidence board's photos
        os.makedirs(folder, exist_ok=True)
        for vid, pic in zip(IDS, pics):
            dst = os.path.join(folder, vid + '.webp')
            if os.path.exists(dst): continue
            bottom = pic.getchannel('A').crop((0, pic.height - 2, pic.width, pic.height)).getbbox() is not None   # cut off by the card's frame
            im = pic.crop(pic.getbbox()); im.thumbnail((box, box), Image.LANCZOS)
            out = Image.new('RGBA', (size, size), (0, 0, 0, 0))
            out.paste(im, ((size - im.width) // 2, size - im.height if bottom else (size - im.height) // 2), im)
            out.save(dst, quality=92, method=6); made += 1
    print('wrote', made, 'new pictures to', ARTDIR, 'and', ARTDIR.rstrip('/') + '-hd')

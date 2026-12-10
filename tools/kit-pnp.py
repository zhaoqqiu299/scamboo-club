"""Build the Print & Play kit and its sheets (assets/print/) from the team's Print & Play PDF.

The team's file (scamboo_printandplay, 12.10) has a cover, then every sheet with a back so it prints double-sided:
Scammer Cards, Victim Cards, Defense Cards, the Board Mat in three tiles, four Player Mats, the chips and the Quick
Reference cards. This tool
  1. repaints the chips on every sheet in the printed chips' colours (tools/recolour-chips.py),
  2. brings the few out-of-date rule lines up to date (tools/pnp-fix-text.py),
  3. writes each sheet as its own PDF (fronts and backs for the cards, fronts only for the rest),
  4. writes the kit: the cover (its list now includes the Rules of Play, with the kit's page numbers), the Rules of
     Play in English, Chinese and Spanish (assets/print/scamboo-rules.pdf, from tools/kit-rules.js), then the team's
     sheets, with a blank back wherever one is needed and every page numbered again at the foot.

  python3 tools/kit-pnp.py <team Print & Play.pdf>
"""
import importlib.util, os, re, subprocess, sys, tempfile
import numpy as np
import pymupdf

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..'); OUT = os.path.join(ROOT, 'assets', 'print')
ARIAL = '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf'   # the same widths as the cover's Arial
# sheet file, the team's pages (1-based) in it, the team's pages for it with the backs, and the cover's line for it
SHEETS = [('scammer-cards', [3, 4], (3, 4), 'Scammer Cards (1 sheet, 6 cards)'),
          ('victim-cards', list(range(5, 13)), (5, 12), 'Victim Cards (4 sheets, 27 cards)'),
          ('defense-cards', list(range(13, 21)), (13, 20), 'Defense Cards (4 sheets, 20 cards)'),
          ('board-mat', [21, 23, 25], (21, 26), 'Board Mat (3 tiles to make one mat)'),
          ('player-mats', [27, 29, 31, 33], (27, 34), 'Player Mats (4 mats, one per player)'),
          ('chips', [35, 37], (35, 38), 'Scam Tactic Chips (2 sheets, 50 chips)'),
          ('reference-cards', [39], (39, 40), 'Reference Cards (1 sheet, 4 cards)')]
TEAM_FIRST, TEAM_LAST = 3, 39            # the team's sheets run from page 3; page 39 (Quick Reference) has no back yet

def recolour_tool():
    spec = importlib.util.spec_from_file_location('recolour', os.path.join(HERE, 'recolour-chips.py'))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m

def recolour_stack(pix):
    """The cover's picture of stacked chips, in the printed chips' colours. Each pixel is read as a mix of one old chip
    colour and the black or white of the rims and names; only the chip colour's share of it changes, so the shading
    and the soft edges stay. Secrecy and Scarcity are left as they are (their old colours are the rims' black and white)."""
    rc = recolour_tool()
    a = np.frombuffer(pix.samples, np.uint8).reshape(pix.height, pix.width, pix.n).astype(float); px = a[..., :3].reshape(-1, 3)
    olds = [(t, np.array(b, float)) for t, b in rc.OLD_BODY if t not in ('secrecy', 'scarcity')]
    best = np.full(len(px), 1e9); out = px.copy()
    for t, B in olds:
        for I in (np.array([20., 20., 20.]), np.array([252., 252., 252.])):
            d = I - B; s = np.clip(((px - B) @ d) / (d @ d), 0, 1)
            off = np.linalg.norm(px - (B + s[:, None] * d), axis=-1)
            win = (off < best) & (off < 24) & (s < 0.98)
            out[win] = px[win] + (1 - s[win, None]) * (rc.rgb(rc.NEW[t][0]) - B); best[win] = off[win]
    a[..., :3] = out.reshape(a.shape[0], a.shape[1], 3)
    return pymupdf.Pixmap(pymupdf.csRGB, pix.width, pix.height, a.round().clip(0, 255).astype(np.uint8).tobytes(), pix.alpha)

def victim_face(src, k, size):
    """Victim Card k (the order of VICTIMS in js/core/data.js) from the recoloured sheet, cut to the cover picture's
    shape (the cards sit 2 x 4 on each front page, centred; the cover's picture trims the card's border)."""
    cw, ch = 88 / 25.4 * 72, 63 / 25.4 * 72; page = src[4 + 2 * (k // 8)]; k %= 8
    x0, y0 = (page.rect.width - 2 * cw) / 2 + (k % 2) * cw, (page.rect.height - 4 * ch) / 2 + (k // 2) * ch
    r = pymupdf.Rect(x0, y0, x0 + cw, y0 + ch) + (4, 4, -4, -4)
    h = r.width * size[1] / size[0]; r.y0 += (r.height - h) / 2; r.y1 = r.y0 + h
    return page.get_pixmap(clip=r, matrix=pymupdf.Matrix(size[0] / r.width, size[0] / r.width), alpha=False)

def cover_pictures(page, src):
    """Bring the cover's two pictures up to date: the chip stack in the new colours, and the Rancid Raccoon card as it is
    in the deck now (2 points, Secrecy and Fear; the cover had an older version)."""
    doc = page.parent
    for xref, smask, w, h, *_ in page.get_images(full=True):
        if (w, h) == (680, 760):
            pix = pymupdf.Pixmap(doc, xref); pix = pymupdf.Pixmap(pix, pymupdf.Pixmap(doc, smask)) if smask else pix
            page.replace_image(xref, pixmap=recolour_stack(pix))
        elif (w, h) == (814, 566):
            page.replace_image(xref, pixmap=victim_face(src, 2, (w, h)))

def run(*a): subprocess.run([sys.executable, *a], check=True)

def footers(page):
    """The page-number spans at the foot of a page (the team's file stamps them in 8 pt Helvetica)."""
    H = page.rect.height
    return [s for b in page.get_text('dict')['blocks'] for l in b.get('lines', []) for s in l['spans']
            if re.fullmatch(r'\s*\d+\s*', s['text']) and s['bbox'][1] > H - 60 and s['size'] < 9]

def strip_footers(doc):
    style = None
    for page in doc:
        fs = footers(page)
        if not fs: continue
        style = style or (fs[0]['size'], fs[0]['color'], page.rect.height - fs[0]['origin'][1])
        for s in fs: page.add_redact_annot(pymupdf.Rect(s['bbox']), fill=False)
        page.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE, graphics=pymupdf.PDF_REDACT_LINE_ART_NONE)
    return style

def number(page, n, style):
    size, color, up = style; rgb = tuple((color >> k & 255) / 255 for k in (16, 8, 0)); t = str(n)
    w = pymupdf.get_text_length(t, fontname='helv', fontsize=size)
    page.insert_text((page.rect.width / 2 - w / 2, page.rect.height - up), t, fontname='helv', fontsize=size, color=rgb)

def cover(page, lines):
    """Replace the cover's What's inside list with `lines` [(what, pages)], in the same place and type."""
    spans = [s for b in page.get_text('dict')['blocks'] for l in b.get('lines', []) for s in l['spans']]
    items = [s for s in spans if s['text'].strip('​ ') == '●']
    top, step = items[0]['origin'][1], items[1]['origin'][1] - items[0]['origin'][1]
    x_dot, x_what = items[0]['origin'][0], 86.4
    x_pages = [s for s in spans if s['text'].strip('​').startswith('pp.')][0]['origin'][0]
    r = pymupdf.Rect(40, items[0]['bbox'][1] + 1, page.rect.width - 40, items[-1]['bbox'][3] - 1)
    page.add_redact_annot(r, fill=False)
    page.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE, graphics=pymupdf.PDF_REDACT_LINE_ART_NONE)
    for k, (what, pp) in enumerate(lines):
        y = top + k * step
        for x, t in ((x_dot, '●'), (x_what, what), (x_pages, pp)):
            page.insert_text((x, y), t, fontsize=12, fontname='arial', fontfile=ARIAL, color=(0, 0, 0))

def main(team):
    tmp = tempfile.mkdtemp()
    rc, fx = os.path.join(tmp, 'rc.pdf'), os.path.join(tmp, 'fx.pdf')
    run(os.path.join(HERE, 'recolour-chips.py'), team, rc)
    run(os.path.join(HERE, 'pnp-fix-text.py'), rc, fx)
    src = pymupdf.open(fx); style = strip_footers(src)
    for name, pages, _, _ in SHEETS:
        d = pymupdf.open()
        for p in pages: d.insert_pdf(src, from_page=p - 1, to_page=p - 1)
        d.save(os.path.join(OUT, 'scamboo-%s.pdf' % name), garbage=4, deflate=True)
    rules = pymupdf.open(os.path.join(OUT, 'scamboo-rules.pdf'))
    kit = pymupdf.open()
    def blank(like): kit.new_page(width=like.rect.width, height=like.rect.height)
    kit.insert_pdf(src, from_page=0, to_page=0); blank(src[0])                       # the cover and its back
    r0 = len(kit) + 1; kit.insert_pdf(rules)
    if len(rules) % 2: blank(rules[-1])                                              # the sheets start on a front
    shift = len(kit) - (TEAM_FIRST - 1)                                              # team page p is kit page p + shift
    kit.insert_pdf(src, from_page=TEAM_FIRST - 1, to_page=TEAM_LAST - 1)
    if TEAM_LAST % 2: blank(src[TEAM_LAST - 1])
    lines = [('Rules of Play (3 languages)', 'pp. %d–%d' % (r0, r0 + len(rules) - 1))]
    lines += [(what, 'pp. %d–%d' % (a + shift, b + shift)) for _, _, (a, b), what in SHEETS]
    cover(kit[0], lines); cover_pictures(kit[0], src)
    for i in range(1, len(kit)): number(kit[i], i + 1, style)
    kit.save(os.path.join(OUT, 'scamboo-print-and-play.pdf'), garbage=4, deflate=True)
    for name in ['print-and-play'] + [s[0] for s in SHEETS]:
        f = os.path.join(OUT, 'scamboo-%s.pdf' % name)
        print('%-36s %3d pages  %5.1f MB' % (os.path.relpath(f, ROOT), len(pymupdf.open(f)), os.path.getsize(f) / 1e6))

if __name__ == '__main__':
    main(sys.argv[1])

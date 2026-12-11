"""Turn the rulebook PDF (assets/print/scamboo-rules.pdf) into the pages of the How to play book on the site.

The book shows the rulebook's pages: the team's rulebook, word for word and with their pictures, set in the site's
layout by tools/kit-rules.js, so the site and the printed rules are the same. The rulebook is in English. (If a PDF ever has a title page per language, "Scamboo!" with "Rules of
Play" / "游戏规则" / "Reglas del juego" under it, each page belongs to the language of the last title page before it.)

  python3 tools/rules-book.py

Writes assets/img/rules/<lang>-<n>-800.webp and -1600.webp (the page as a picture, for the open book and for zooming in),
and assets/img/rules/pages.json: for each language, its pages with their text (read to screen readers).
Needs pdftoppm (poppler) and PyMuPDF.
"""
import json, os, re, subprocess, tempfile
import pymupdf
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PDF = os.path.join(HERE, '..', 'assets', 'print', 'scamboo-rules.pdf')
OUT = os.path.join(HERE, '..', 'assets', 'img', 'rules')
TITLES = {'en': 'Rules of Play', 'zh': '游戏规则', 'es': 'Reglas del juego'}   # the line under "Scamboo!" on a title page


def page_text(page):
    """The page's words in reading order. Our rulebook (tools/kit-rules.js, made by Chromium, in two columns) keeps its
    spaces and writes its text in reading order, column by column, so it is read as it is; a word that a line broke at
    its hyphen is joined again. (A Google Docs export, like the team's own PDF, leaves out the space between two
    differently styled runs, so for one of those the text is rebuilt from the letters' positions: see page_text_docs.)"""
    if (page.parent.metadata or {}).get('creator') == 'Chromium':
        txt = ' '.join(l.strip() for l in page.get_text().split('\n') if l.strip())
        return ' '.join(re.sub(r'(?<=[A-Za-z])- (?=[a-z])', '-', txt).split())
    return page_text_docs(page)


def page_text_docs(page):
    """For a Google Docs export: letters on the same line are joined, with a space wherever there is a visible gap."""
    chars = []
    for b in page.get_text('rawdict')['blocks']:
        for l in b.get('lines', []):
            for s in l['spans']:
                for c in s['chars']:
                    if c['c'] in '​﻿': continue
                    x0, y0, x1, y1 = c['bbox']; chars.append((x0, y0, x1, y1, c['c'], s['size']))
    chars.sort(key=lambda c: (c[1], c[0]))
    lines = []
    for c in chars:
        mid = (c[1] + c[3]) / 2
        for L in lines:
            if L['y0'] - 1 <= mid <= L['y1'] + 1 and abs(c[5] - L['size']) < 6:
                L['c'].append(c); L['y0'] = min(L['y0'], c[1]); L['y1'] = max(L['y1'], c[3]); break
        else:
            lines.append({'y0': c[1], 'y1': c[3], 'size': c[5], 'c': [c]})
    out = []
    for L in sorted(lines, key=lambda L: L['y0']):
        txt, prev = '', None
        for c in sorted(L['c'], key=lambda c: c[0]):
            if prev is not None and c[0] - prev[2] > 0.22 * c[5] and not txt.endswith(' ') and c[4] != ' ': txt += ' '
            txt += c[4]; prev = c
        out.append(' '.join(txt.split()))
    return ' '.join(o for o in out if o)   # one paragraph per page is enough for a screen reader


def main():
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):                                  # the pages of an older rulebook go
        if f.endswith('.webp'): os.remove(os.path.join(OUT, f))
    doc = pymupdf.open(PDF)
    tmp = tempfile.mkdtemp()
    subprocess.run(['pdftoppm', '-r', '188', '-png', PDF, os.path.join(tmp, 'p')], check=True)   # 1598 px wide (Letter)
    pages, lang = {k: [] for k in TITLES}, None
    for i in range(1, len(doc) + 1):
        text = page_text(doc[i - 1])
        for k, title in TITLES.items():
            if text.lower().startswith('scamboo!') and title.lower() in text[:60].lower(): lang = k
        lang = lang or 'en'
        k = len(pages[lang]) + 1
        png = next(os.path.join(tmp, f) for f in os.listdir(tmp) if f.endswith('-%d.png' % i) or f.endswith('-%02d.png' % i))
        im = Image.open(png).convert('RGB')
        im.save(os.path.join(OUT, '%s-%d-1600.webp' % (lang, k)), quality=80, method=6)
        im.resize((800, round(im.height * 800 / im.width)), Image.LANCZOS).save(os.path.join(OUT, '%s-%d-800.webp' % (lang, k)), quality=82, method=6)
        pages[lang].append({'n': k, 'w': im.width, 'h': im.height, 'text': text})
    pages = {k: v for k, v in pages.items() if v}
    json.dump(pages, open(os.path.join(OUT, 'pages.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print({k: len(v) for k, v in pages.items()}, 'pages written to', OUT)


if __name__ == '__main__':
    main()

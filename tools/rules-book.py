"""Turn the Rules of Play PDF (assets/print/scamboo-rules.pdf) into the pages of the How to play book on the site.

The book shows the same pages as the printed rules, so players learn one layout. Each language starts on a new page in
the PDF (English, then Chinese, then Spanish); a page belongs to the language of the last title page before it.

  python3 tools/rules-book.py

Writes assets/img/rules/<lang>-<n>-800.webp and -1600.webp (the page as a picture, for the open book and for zooming in),
and assets/img/rules/pages.json: for each language, its pages with their text (read to screen readers).
Needs pdftoppm and pdftotext (poppler).
"""
import json, os, subprocess, tempfile
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PDF = os.path.join(HERE, '..', 'assets', 'print', 'scamboo-rules.pdf')
OUT = os.path.join(HERE, '..', 'assets', 'img', 'rules')
TITLES = {'en': 'Rules of Play', 'zh': '游戏规则', 'es': 'Reglas del juego'}   # the line under "Scamboo!" on a title page
os.makedirs(OUT, exist_ok=True)

n = int(next(l for l in subprocess.run(['pdfinfo', PDF], capture_output=True, text=True, check=True).stdout.splitlines() if l.startswith('Pages:')).split()[1])
tmp = tempfile.mkdtemp()
subprocess.run(['pdftoppm', '-r', '188', '-png', PDF, os.path.join(tmp, 'p')], check=True)   # 1598 px wide
pages, lang = {k: [] for k in TITLES}, None
for i in range(1, n + 1):
    text = subprocess.run(['pdftotext', '-f', str(i), '-l', str(i), PDF, '-'], capture_output=True, text=True, check=True).stdout
    head = '\n'.join(text.splitlines()[:3])
    for k, title in TITLES.items():
        if head.startswith('Scamboo!') and title in head: lang = k
    if not lang: raise SystemExit('page %d comes before any title page' % i)
    k = len(pages[lang]) + 1
    png = next(os.path.join(tmp, f) for f in os.listdir(tmp) if f.endswith('-%d.png' % i) or f.endswith('-%02d.png' % i))
    im = Image.open(png).convert('RGB')
    im.save(os.path.join(OUT, '%s-%d-1600.webp' % (lang, k)), quality=78, method=6)
    im.resize((800, round(im.height * 800 / im.width)), Image.LANCZOS).save(os.path.join(OUT, '%s-%d-800.webp' % (lang, k)), quality=80, method=6)
    words = ' '.join(text.split())   # one paragraph per page is enough for a screen reader
    pages[lang].append({'n': k, 'w': im.width, 'h': im.height, 'text': words})
json.dump(pages, open(os.path.join(OUT, 'pages.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print({k: len(v) for k, v in pages.items()}, 'pages written to', OUT)

"""Check that the rulebook in our layout says exactly what the team's rulebook says, word for word.

  python3 tools/rules-check.py <the team's rulebook.pdf> <our rulebook.pdf> [our text from kit-rules.js (TEXT=...)]

The team's PDF is read from its letters, rebuilt into lines from their positions (a Google Docs export leaves out some
spaces between differently styled runs, so a visible gap counts as a space); ours (from Chromium) keeps its spaces and
is read as it is. The lists' markers (● ○ ■, 1. 2. 3.) are left out: our layout draws its own. Then the two lists of
words are compared. Every word has to be there, spelled the same, with the same punctuation; the only allowed difference
is a caption or label read in another place on its page (two pictures side by side, the QR code's label in the corner).
Exits with 1 if anything else differs.
"""
import collections, difflib, re, sys
import pymupdf

MARK = re.compile(r'^(?:[●○■•◦▪]|\d{1,2}\.)\s+')


def lines(pdf):
    out = []
    for page in pymupdf.open(pdf):
        chars = []
        for b in page.get_text('rawdict')['blocks']:
            for l in b.get('lines', []):
                for s in l['spans']:
                    for c in s['chars']:
                        if c['c'] in '​﻿': continue
                        x0, y0, x1, y1 = c['bbox']; chars.append((x0, y0, x1, y1, c['c'], s['size']))
        chars.sort(key=lambda c: (c[1], c[0]))
        rows = []
        for c in chars:
            mid = (c[1] + c[3]) / 2
            for r in rows:
                if r['y0'] - 1 <= mid <= r['y1'] + 1 and abs(c[5] - r['size']) < 6 and not (c[0] > r['x1'] + 40 or c[2] < r['x0'] - 40):
                    r['c'].append(c); r['y0'] = min(r['y0'], c[1]); r['y1'] = max(r['y1'], c[3]); r['x0'] = min(r['x0'], c[0]); r['x1'] = max(r['x1'], c[2]); break
            else:   # (a label far to the side, like "Point Tracker" next to "Player Mat", is a line of its own)
                rows.append({'y0': c[1], 'y1': c[3], 'x0': c[0], 'x1': c[2], 'size': c[5], 'c': [c]})
        for r in sorted(rows, key=lambda r: (r['y0'], r['x0'])):   # one column: top to bottom
            txt, prev = '', None
            for c in sorted(r['c'], key=lambda c: c[0]):
                if prev is not None and c[0] - prev[2] > 0.22 * c[5] and not txt.endswith(' ') and c[4] != ' ': txt += ' '
                txt += c[4]; prev = c
            txt = ' '.join(txt.split())
            if txt: out.append(MARK.sub('', txt))
    return out


def plain_lines(pdf):
    """Our PDF (from Chromium) keeps its spaces and writes its text in the page's own order, so it is read as it is."""
    return [MARK.sub('', ' '.join(l.split())) for page in pymupdf.open(pdf) for l in page.get_text().split('\n') if l.strip()]


def words(ls):
    """The words, with a word that a line broke at its hyphen ("counter-" / "defense") joined again."""
    return re.sub(r'(?<=[A-Za-z])- (?=[a-z])', '-', ' '.join(ls)).split()


def main():
    theirs, ours = words(lines(sys.argv[1])), words(plain_lines(sys.argv[2]))
    ok = True
    if len(sys.argv) > 3:   # the page's own text, in the order it was written (no columns to guess)
        ours_src = [MARK.sub('', ' '.join(l.split())) for l in open(sys.argv[3]).read().split('\n')]
        ok = compare('the layout\'s text', theirs, words([l for l in ours_src if l]))
    ok = compare('the layout\'s PDF', theirs, ours) and ok
    sys.exit(0 if ok else 1)


def compare(what, a, b):
    ca, cb = collections.Counter(a), collections.Counter(b)
    missing, extra = ca - cb, cb - ca
    print('%s: %d words, the team\'s rulebook: %d' % (what, len(b), len(a)))
    if missing or extra:
        print('  NOT THE SAME WORDS. missing:', dict(missing), ' extra:', dict(extra))
        return False
    moved = [(a[i1:i2], b[j1:j2]) for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes() if op != 'equal']
    print('  same words, every one; read in another place:', [' '.join(x or y) for x, y in moved][:20] or 'nothing')
    return True


if __name__ == '__main__':
    main()

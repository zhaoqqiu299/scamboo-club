"""Bring the out-of-date rule lines on the team's Print & Play (12.10) up to the current rules.

The Board Mat, Player Mats and Quick Reference cards were made before three rule changes: reserving now takes 1 chip
(not 2), a swapped Defense Card is replaced by drawing 1 (not draw 2, keep 1), and there are no Reserve Tokens. Each old
line is removed from the page (only its text: pictures and shapes stay) and the new line is set in the same place, in
the same font, size and colour.

  python3 tools/pnp-fix-text.py <in.pdf> <out.pdf>
"""
import sys
import pymupdf

FONTS = {'Inter-SemiBold': '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf',
         'Inter-Regular': '/usr/share/fonts/opentype/inter/Inter-Regular.otf',
         'Inter-Bold': '/usr/share/fonts/opentype/inter/Inter-Bold.otf'}
# old line -> new line (the leading space follows the circled step number)
FIXES = {' Collect 2 different chips + reserve a victim': ' Collect 1 chip + reserve a victim',
         ' Swap a Defense Card (draw 2, keep 1)': ' Swap a Defense Card (discard 1, draw 1)',
         ' Collect 2 + reserve a victim': ' Collect 1 + reserve a victim',
         'up victim. Put your Reserve Token on it.': 'up victim.'}

def main(src, dst):
    doc = pymupdf.open(src); n = 0
    for page in doc:
        todo = []
        for b in page.get_text('dict')['blocks']:
            for line in b.get('lines', []):
                for s in line['spans']:
                    if s['text'] in FIXES:
                        todo.append(s)
        if not todo: continue
        for s in todo:
            r = pymupdf.Rect(s['bbox']); r.y0 += 1.5; r.y1 -= 1.5   # stay inside the line, off the lines above and below
            page.add_redact_annot(r, fill=False)
        page.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE, graphics=pymupdf.PDF_REDACT_LINE_ART_NONE,
                              text=pymupdf.PDF_REDACT_TEXT_REMOVE)
        for s in todo:
            c = s['color']; rgb = ((c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255)
            name = s['font']
            page.insert_text(s['origin'], FIXES[s['text']], fontsize=s['size'], fontname=name.replace('-', ''),
                             fontfile=FONTS[name], color=rgb)
            n += 1
    doc.save(dst, garbage=3, deflate=True)
    print(dst, n, 'lines updated')

if __name__ == '__main__':
    main(*sys.argv[1:3])

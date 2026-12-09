"""The pictures of the Print & Play kit's sheets on the site (assets/img/print/<name>.webp), cut from the kit's PDFs.

Each picture shows page 1 of its PDF, framed as before: the tool finds where the current picture sits on page 1 of the
PDF it was made from (git HEAD, or --from <rev>), then cuts the same part out of the PDF as it is now. With :page, or
for a new sheet (no picture yet), the picture is the whole of page 1.

  python3 tools/kit-thumbs.py [--from <rev>] <name>=<pdf name>[:page] ...
  python3 tools/kit-thumbs.py victims=victim-cards defense=defense-cards scammers=scammer-cards chips=chips:page rules=rules:page reference=reference-cards:page

Needs pdftoppm (poppler) and git.
"""
import io, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
H = 420                                                  # the pictures' height on the site

def page1(pdf_bytes, dpi):
    with tempfile.TemporaryDirectory() as d:
        f = os.path.join(d, 'in.pdf'); open(f, 'wb').write(pdf_bytes)
        subprocess.run(['pdftoppm', '-r', str(dpi), '-png', '-f', '1', '-l', '1', '-singlefile', f, os.path.join(d, 'p')], check=True)
        return Image.open(os.path.join(d, 'p.png')).convert('RGB')

def grey(im): return np.asarray(im.convert('L'), float)

def locate(thumb, pdf_bytes):
    """(dpi, x, y) at which the thumbnail is a crop of page 1."""
    t = grey(thumb); best = None
    for dpi in np.arange(30, 90, 1.0):
        pg = grey(page1(pdf_bytes, dpi))
        if pg.shape[0] < t.shape[0] or pg.shape[1] < t.shape[1]: continue
        # sum of squared differences at every offset, from FFT correlations (coarse: every 4th pixel)
        k = 4; P, T = pg[::k, ::k], t[::k, ::k]
        if P.shape[0] < T.shape[0] or P.shape[1] < T.shape[1]: continue
        sh = (P.shape[0] + T.shape[0], P.shape[1] + T.shape[1])
        corr = np.fft.irfft2(np.fft.rfft2(P, sh) * np.conj(np.fft.rfft2(T, sh)), sh)[:P.shape[0] - T.shape[0] + 1, :P.shape[1] - T.shape[1] + 1]
        win = np.fft.irfft2(np.fft.rfft2(P ** 2, sh) * np.conj(np.fft.rfft2(np.ones_like(T), sh)), sh)[:corr.shape[0], :corr.shape[1]]
        ssd = (win - 2 * corr + (T ** 2).sum()) / T.size
        y, x = np.unravel_index(np.argmin(ssd), ssd.shape)
        if best is None or ssd[y, x] < best[0]: best = (ssd[y, x], dpi, x * k, y * k)
    _, dpi, x, y = best
    # refine to the pixel
    pg = grey(page1(pdf_bytes, dpi)); errs = {}
    for dy in range(-4, 5):
        for dx in range(-4, 5):
            yy, xx = y + dy, x + dx
            if 0 <= yy and 0 <= xx and yy + t.shape[0] <= pg.shape[0] and xx + t.shape[1] <= pg.shape[1]:
                errs[(xx, yy)] = ((pg[yy:yy + t.shape[0], xx:xx + t.shape[1]] - t) ** 2).mean()
    (x, y), err = min(errs.items(), key=lambda kv: kv[1])
    return dpi, x, y, err ** 0.5

def main(args):
    rev = 'HEAD'
    if args and args[0] == '--from': rev, args = args[1], args[2:]
    for a in args:
        name, pdf = a.split('='); whole = pdf.endswith(':page'); pdf = pdf.split(':')[0]
        dst = os.path.join(ROOT, 'assets', 'img', 'print', name + '.webp'); src = os.path.join(ROOT, 'assets', 'print', 'scamboo-' + pdf + '.pdf')
        new = open(src, 'rb').read()
        if os.path.exists(dst) and not whole:
            thumb = Image.open(io.BytesIO(subprocess.run(['git', '-C', ROOT, 'show', '%s:assets/img/print/%s.webp' % (rev, name)], capture_output=True, check=True).stdout)).convert('RGB')
            old = subprocess.run(['git', '-C', ROOT, 'show', '%s:assets/print/scamboo-%s.pdf' % (rev, pdf)], capture_output=True, check=True).stdout
            dpi, x, y, err = locate(thumb, old)
            out = page1(new, dpi).crop((x, y, x + thumb.width, y + thumb.height))
            print(name, 'found at %d dpi, (%d, %d), off by %.1f grey levels' % (dpi, x, y, err))
        else:
            pg = page1(new, 150); out = pg.resize((round(pg.width * H / pg.height), H), Image.LANCZOS)
            print(name, 'whole page 1')
        out.save(dst, quality=88, method=6)

if __name__ == '__main__':
    main(sys.argv[1:])

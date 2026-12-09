"""Recolour the chips drawn on the team's card PDFs to the printed chips' colours (Scamboo_chip_colours.pdf).

Every chip on the Victim, Defense, Scammer and Quick Reference sheets is an embedded picture in two colours: the chip's
body, and its rim, icon, braille and name (plus the soft edges between them). For each picture the tool measures those
two colours, tells the tactic from the body colour, then moves every pixel from its place between the old pair to the
same place between the new pair. Only the colour data is rewritten: the picture keeps its transparency mask, size and
colour space, so the cards, text, crop marks and backs stay exactly as the team made them.

  python3 tools/recolour-chips.py <in.pdf> <out.pdf>
"""
import collections, sys
import numpy as np
from pypdf import PdfReader, PdfWriter

# The printed chips (Scamboo_chip_colours.pdf): main colour, then rim and text.
NEW = {'urgency': ('#E69F00', '#000000'), 'scarcity': ('#F2F2EE', '#000000'), 'fear': ('#C12E1F', '#FFFFFF'),
       'authority': ('#0072B2', '#FFFFFF'), 'secrecy': ('#2E2E34', '#FFFFFF'), 'flattery': ('#F7E6DE', '#000000'),
       'reciprocity': ('#009E73', '#000000'), 'socialProof': ('#0072B2', '#000000'), 'falseIdentity': ('#8E8E93', '#000000'),
       'moneyReward': ('#F0E442', '#000000')}
# The body colours the team's chip pictures were drawn in (measured from the sheets). Authority and Social Proof had
# different blues then, which is how the two are told apart. The Quick Reference cards use a darker orange for Urgency.
OLD_BODY = [('urgency', (229, 159, 1)), ('urgency', (200, 106, 0)), ('scarcity', (244, 244, 242)),
            ('fear', (193, 45, 31)), ('authority', (48, 111, 224)), ('secrecy', (22, 22, 22)),
            ('flattery', (244, 207, 191)), ('reciprocity', (1, 174, 66)), ('socialProof', (86, 180, 232)),
            ('falseIdentity', (143, 142, 147)), ('moneyReward', (240, 228, 66))]

def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)

def dist(a, b): return float(np.linalg.norm(np.asarray(a, float) - np.asarray(b, float)))

def measure(a):
    """The picture's body and rim colours, and the share of its solid pixels that lie between the two."""
    px = a[a[..., 3] > 250][:, :3]
    if len(px) < 0.4 * a.shape[0] * a.shape[1]: return None
    common = collections.Counter(map(tuple, px.tolist())).most_common(20)
    B = np.array(common[0][0], float)
    far = [c for c, n in common[1:] if dist(c, B) > 100]
    if not far: return None
    I = np.array(far[0], float); d = I - B
    s = np.clip(((px - B) @ d) / (d @ d), 0, 1)
    off = np.linalg.norm(px - (B + s[:, None] * d), axis=-1)
    return B, I, float((off < 40).mean())

def chip(img):
    """(tactic, old body, old rim) if this picture is one of the round two-colour chips, else None."""
    w, h = img.size
    if not (120 < w < 800 and abs(w - h) < 8): return None
    a = np.asarray(img.convert('RGBA'))
    if a[..., 3][[0, 0, -1, -1], [0, -1, 0, -1]].max() > 10: return None   # a chip's corners are transparent
    m = measure(a)
    if not m or m[2] < 0.97: return None
    B, I, _ = m
    t, ref = min(OLD_BODY, key=lambda tb: dist(tb[1], B))
    if dist(ref, B) > 25: return None
    want = rgb(NEW[t][1])
    if dist(I, (255, 255, 255) if want[0] > 128 else (22, 22, 22)) > 40: return None
    return t, B, I

def recolour(img, t, B, I):
    a = np.asarray(img.convert('RGBA')).astype(float)
    Bn, In = rgb(NEW[t][0]), rgb(NEW[t][1]); d = I - B
    s = np.clip(((a[..., :3] - B) @ d) / (d @ d), 0, 1)
    out = Bn + s[..., None] * (In - Bn)
    return out.round().clip(0, 255).astype(np.uint8)

def main(src, dst):
    r = PdfReader(src); w = PdfWriter(clone_from=r); done = set(); counts = collections.Counter()
    for page in w.pages:
        for im in page.images:
            ref = im.indirect_reference
            if ref is None or ref.idnum in done: continue
            found = chip(im.image)
            if not found: continue
            obj = ref.get_object()   # an 8-bit RGB picture with its transparency in a separate /SMask
            cs = obj['/ColorSpace']; cs = cs.get_object() if hasattr(cs, 'get_object') else cs
            rgbspace = cs == '/DeviceRGB' or (isinstance(cs, list) and cs[0] == '/ICCBased' and cs[1].get_object()['/N'] == 3)
            assert rgbspace and obj['/BitsPerComponent'] == 8 and '/SMask' in obj and '/DecodeParms' not in obj, ref
            t, B, I = found
            obj.set_data(recolour(im.image, t, B, I).tobytes())   # only the colours change; the mask is left untouched
            done.add(ref.idnum); counts[t] += 1
    w.compress_identical_objects(remove_duplicates=True, remove_unreferenced=True)
    w.write(dst)
    # Authority and Social Proof are the same blue now, so count them by their old colours.
    print(dst, sum(counts.values()), 'chip pictures:', dict(sorted(counts.items())))

if __name__ == '__main__':
    main(*sys.argv[1:3])

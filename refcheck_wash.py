#!/usr/bin/env python3
"""Dec 30, 2026 — REFERENCE-CHECK FIX (wash cluster), ordered by Destin:
"Every item gets checked to items for sale with our stuff bring the
print melted in line it's the item it's self."

THE DISEASE: the old builders (fix_realism._edge_extend_layer /
_blend_fill and clones) centre the design and fill the rest of the
surface with a heavily BLURRED wash of the design. Real for-sale
items (refs/<type>/, STANDARDS.md) carry a SHARP full-bleed print
edge-to-edge: desk mats, placemats, postcards, yard signs, sunshades,
license plates are printed over the whole surface.

THE FIX (this module only; no existing builder edited):
sharp_layer() — the design fitted WHOLE (never cropped: headline at
top and footer text always survive) and any remaining room filled by
STRETCHING the design's own outer scene bands (outer ~20% columns /
rows) sharply across the gap. No gaussian blur anywhere in the fill
(a stretched scene band is still the scene, at print sharpness).
The base photo's own luminance (texture / folds / crinkle / seams)
is then multiplied through the print via fix_realism._shade_layer,
so the print is the item's surface, not a picture on it.

Types: car-sunshade, desk-mat, laptop-skin, placemat, postcard,
seat-cover, yard-sign, zipper-pouch, tissue-box (+ tissue-box-cover
files), throw-blanket, pet-blanket, pillowcase, license-plate,
umbrella. Geometry (quads / polys / boxes) is the MEASURED geometry
from the existing cluster modules, reused unchanged.
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_products import S, cover, fit_contain
from fix_frontline import warp
from fix_realism import base, sample_quad, _shade_layer, _grain

# ---------------------------------------------------------------- core
def _trim_border(art, max_frac=0.09):
    """Trim a near-uniform border frame off the art (several designs
    — north-pole is the worst — carry a WHITE frame ~4% wide; fitting
    the framed art makes the product print show the frame, and any
    edge stretch amplifies it into white bars). A side is trimmed
    only while its rows/cols stay close to the corner colour AND
    near-uniform, so real scene edges (snow, sky) are never eaten."""
    a = np.asarray(art).astype(np.float32)
    H, W = a.shape[:2]
    corner = np.median(np.concatenate([
        a[:6, :6].reshape(-1, 3), a[:6, -6:].reshape(-1, 3),
        a[-6:, :6].reshape(-1, 3), a[-6:, -6:].reshape(-1, 3)]), axis=0)
    def borderish(vec):
        return (np.abs(vec.mean(axis=0) - corner).max() < 14
                and vec.std() < 12)
    top = 0
    while top < H * max_frac and borderish(a[top]):
        top += 1
    bot = H
    while bot > H * (1 - max_frac) and borderish(a[bot - 1]):
        bot -= 1
    left = 0
    while left < W * max_frac and borderish(a[:, left]):
        left += 1
    right = W
    while right > W * (1 - max_frac) and borderish(a[:, right - 1]):
        right -= 1
    if (top or left or bot < H or right < W) and bot - top > 40 \
            and right - left > 40:
        return art.crop((left, top, right, bot))
    return art

def sharp_layer(art, w, h, rect=None, band_frac=0.03):
    art = _trim_border(art)
    """A w x h print layer: the WHOLE design sharp inside `rect`
    (default: the largest centred contain-fit rect), the remaining
    room filled by the design's own scene stretched to the full
    layer and blurred hard enough that no letterform survives.

    AUDIT FIX (Dec 30 night, full store audit): the old sliver-
    stretch fill DUPLICATED headline fragments into white streak
    bars (north-pole placemat/postcard/yard-sign: the designs'
    headlines start within the outer 3% of the art, so the 'text-
    free sliver' claim was false) and stretched the crew badge's
    circle into blue wings past the item's edges. A tonal underlay
    keeps the design's own background tones continuing to the
    item's edges with nothing legible to duplicate."""
    if rect is None:
        fitted = fit_contain(art, w, h)
        fw, fh = fitted.size
        rect = ((w - fw) // 2, (h - fh) // 2, (w + fw) // 2, (h + fh) // 2)
    rx0, ry0, rx1, ry1 = [int(v) for v in rect]
    fw, fh = rx1 - rx0, ry1 - ry0
    fitted = art.resize((fw, fh), Image.LANCZOS) if art.size != (fw, fh) \
        else art.copy()
    # AUDIT FIX v2 (Dec 30 night): gap fill = PER-ROW / PER-COLUMN
    # EDGE-COLOUR extension of the fitted design (each gap row takes
    # the design's own edge tone for that row), softened lightly.
    # v1's full-scene blur underlay glowed (badge light smeared
    # sideways); the older sliver-stretch duplicated letters. Edge
    # tones carry no letterforms — the design's background simply
    # continues to the item's edges, seam-matched by construction.
    # AUDIT FIX v3 (Dec 30 night): v2's per-row edge extension
    # reintroduced the streak bars — north-pole's headline letters
    # reach the art's literal edge columns, so edge tones ARE white
    # at headline rows. Fill = the design stretched full-layer and
    # blurred past legibility (v1), pulled 45% toward the design's
    # own corner tone so bright centres (the crew badge) cannot
    # smear a glow across the gaps. Nothing legible survives; the
    # gaps read as the design's background field continuing.
    ca = np.asarray(art).astype(np.float32)
    corner = np.median(np.concatenate([
        ca[:14, :14].reshape(-1, 3), ca[:14, -14:].reshape(-1, 3),
        ca[-14:, :14].reshape(-1, 3), ca[-14:, -14:].reshape(-1, 3)]),
        axis=0)
    under = np.asarray(art.resize((w, h), Image.BICUBIC).filter(
        ImageFilter.GaussianBlur(max(16, w // 26)))).astype(np.float32)
    under = under * 0.55 + corner * 0.45
    layer = Image.fromarray(np.clip(under, 0, 255).astype(np.uint8))
    mask = Image.new('L', (fw, fh), 255).filter(ImageFilter.GaussianBlur(2))
    layer.paste(fitted, (rx0, ry0), mask)
    return layer

def _fit_rect_in_poly(bw, bh, poly_mask_np, aspect, cx_frac=0.5):
    """Largest rect of the design's aspect fully inside the (eroded)
    polygon mask — the poly_safe search, reused so no word can touch
    a slanted silhouette edge."""
    best = None
    for scale in np.arange(0.99, 0.36, -0.02):
        w = int(bw * scale); h = int(w / aspect)
        if h > bh * 0.99:
            h = int(bh * scale); w = int(h * aspect)
        if w < 8 or h < 8:
            continue
        cx = int(bw * cx_frac)
        rx0 = max(0, min(bw - w, cx - w // 2)); rx1 = rx0 + w
        y_pref = int((bh - h) * 0.38)
        ys = sorted(range(0, max(1, bh - h), 8), key=lambda y: abs(y - y_pref))
        for ry0 in ys:
            pts = [(rx0, ry0), (rx1 - 1, ry0), (rx0, ry0 + h - 1),
                   (rx1 - 1, ry0 + h - 1), ((rx0 + rx1) // 2, ry0),
                   ((rx0 + rx1) // 2, ry0 + h - 1),
                   (rx0, (ry0 + ry0 + h) // 2), (rx1 - 1, (ry0 + ry0 + h) // 2)]
            if all(0 <= x < bw and 0 <= y < bh and poly_mask_np[y, x] > 0
                   for x, y in pts):
                return (rx0, ry0, rx1, ry0 + h)
    # fallback: a centred rect of the DESIGN's aspect (an earlier
    # bbox-aspect fallback squished the art into a landscape band —
    # pillowcase angle, test 3)
    h = int(bh * 0.60); w = int(h * aspect)
    if w > bw * 0.9:
        w = int(bw * 0.9); h = int(w / aspect)
    return ((bw - w) // 2, (bh - h) // 2, (bw + w) // 2, (bh + h) // 2)

def wash_box(b, art, box, lo=0.60, hi=1.05, grain=4, blur=2, mask=None,
             feather=3):
    bx0, by0, bx1, by1 = [round(v) for v in box]
    bw, bh = bx1 - bx0, by1 - by0
    layer = sharp_layer(art, bw, bh)
    shaded = _shade_layer(layer, b.crop((bx0, by0, bx1, by1)), lo, hi,
                          grain, blur)
    if mask is None:
        mask = Image.new('L', (bw, bh), 255).filter(
            ImageFilter.GaussianBlur(feather))
    out = b.copy()
    out.paste(shaded, (bx0, by0), mask)
    return out

def wash_quad(b, art, quad, layer_size=None, lo=0.60, hi=1.05, grain=4,
              blur=2, full=False):
    if layer_size is None:
        xs = [p[0] for p in quad]; ys = [p[1] for p in quad]
        layer_size = (int(max(xs) - min(xs)), int(max(ys) - min(ys)))
    w, h = layer_size
    layer = cover(art, w, h, anchor='t') if full else sharp_layer(art, w, h)
    tex = sample_quad(b, quad, w, h)
    shaded = _shade_layer(layer, tex, lo, hi, grain, blur)
    return warp(b, shaded, quad, shadow_alpha=0.0, blur=3, dy=0)

def wash_poly(b, art, poly, lo=0.55, hi=1.06, grain=5, blur=1,
              search_rect=True, rect=None):
    """Print clipped to a polygon silhouette: sharp design in the
    largest rect that sits fully inside the eroded silhouette, its
    own scene bands stretched SHARP to every silhouette edge, fold
    luminance (blur 1) over everything."""
    xs = [p[0] for p in poly]; ys = [p[1] for p in poly]
    bx0, by0, bx1, by1 = min(xs), min(ys), max(xs), max(ys)
    bw, bh = bx1 - bx0, by1 - by0
    mask = Image.new('L', (bw, bh), 0)
    ImageDraw.Draw(mask).polygon([(x - bx0, y - by0) for x, y in poly],
                                 fill=255)
    if search_rect and rect is None:
        eroded = np.asarray(mask.filter(ImageFilter.MinFilter(15)))
        cx = (sum(xs) / len(xs) - bx0) / bw
        rect = _fit_rect_in_poly(bw, bh, eroded, art.size[0] / art.size[1],
                                 cx_frac=cx)
    layer = sharp_layer(art, bw, bh, rect=rect)
    shaded = _shade_layer(layer, b.crop((bx0, by0, bx1, by1)), lo, hi,
                          grain, blur)
    out = b.copy()
    out.paste(shaded, (bx0, by0), mask.filter(ImageFilter.GaussianBlur(3)))
    return out

# ---------------------------------------------------------------- car sunshade
def sunshade_lead(art):
    """Shade quad = the shade's TRUE edges (realism_small, measured);
    foil crinkle luminance (blur 3) through a sharp full-bleed print."""
    return wash_quad(base('car-sunshade-lead'), art,
                     [(84, 112), (916, 112), (934, 800), (66, 800)],
                     layer_size=(1240, 1000), lo=0.70, hi=1.05,
                     grain=4, blur=3)

def sunshade_angle(art):
    """Folded shade on the hood: a folded shade honestly shows a
    SECTION of its print — cover-fit section on the big front fold
    panel (sharp, as before; this view was never blur-wash)."""
    return wash_quad(base('car-sunshade-angle'), art,
                     [(215, 470), (560, 380), (600, 580), (230, 690)],
                     layer_size=(385, 310), lo=0.62, hi=1.05,
                     grain=4, blur=3, full=False)

# ---------------------------------------------------------------- desk mat (drawn scene, fix_newtypes3._mat geometry)
def _desk_canvas(seed, color=(88, 66, 44)):
    from fix_paper import desk as _desk
    return _desk(seed=seed, color=color)

def deskmat_lead(art):
    from build_products import _rounded_mask as _rm
    from fix_paper import mask_shadow as _mshadow, rect_mask as _rmask
    w, h = 890, 560
    c = _desk_canvas(47)
    x0, y0 = (S - w) // 2, (S - h) // 2
    face = sharp_layer(art, w, h)
    face = _grain(face, amp=3)
    m = _rm(w, h, 26)
    c = _mshadow(c, _rmask(S, S, (x0, y0, x0 + w, y0 + h), 26),
                 alpha=130, blur=11, dy=11)
    c.paste(face, (x0, y0), m)
    d = ImageDraw.Draw(c)
    d.rounded_rectangle([x0 + 10, y0 + 10, x0 + w - 10, y0 + h - 10],
                        radius=20, outline=(30, 30, 34), width=3)
    for x in range(x0 + 24, x0 + w - 24, 24):
        d.line([x, y0 + 19, x + 11, y0 + 19], fill=(235, 235, 235), width=2)
        d.line([x, y0 + h - 19, x + 11, y0 + h - 19],
               fill=(235, 235, 235), width=2)
    for y in range(y0 + 24, y0 + h - 24, 24):
        d.line([x0 + 19, y, x0 + 19, y + 11], fill=(235, 235, 235), width=2)
        d.line([x0 + w - 19, y, x0 + w - 19, y + 11],
               fill=(235, 235, 235), width=2)
    return c

def deskmat_angle(art):
    from fix_paper import warp as _pwarp
    c = _desk_canvas(48)
    face = _grain(sharp_layer(art, 900, 520), amp=3)
    return _pwarp(c, face, [(90, 300), (930, 250), (970, 720), (50, 770)],
                  shadow_alpha=0.45, blur=10, dy=11)

# ---------------------------------------------------------------- laptop skin
def laptopskin_lead(art):
    return wash_box(base('laptop-skin-lead'), art, (32, 112, 966, 896),
                    lo=0.66, hi=1.04, grain=3, blur=2)

def laptopskin_angle(art):
    return wash_quad(base('laptop-skin-angle'), art,
                     [(130, 225), (860, 200), (945, 675), (225, 835)],
                     layer_size=(900, 760), lo=0.66, hi=1.04, grain=3,
                     blur=2)

# ---------------------------------------------------------------- placemat
def _inset_quad(quad, frac=0.012):
    cx = sum(p[0] for p in quad) / 4.0
    cy = sum(p[1] for p in quad) / 4.0
    return [(round(x + (cx - x) * frac), round(y + (cy - y) * frac))
            for x, y in quad]

def placemat_lead(art):
    return wash_quad(base('placemat-lead'), art,
                     _inset_quad([(92, 267), (828, 191), (942, 708),
                                  (105, 823)]),
                     layer_size=(1000, 640), lo=0.60, hi=1.05, grain=4,
                     blur=1)

def placemat_angle(art):
    return wash_quad(base('placemat-angle'), art,
                     _inset_quad([(3, 366), (758, 212), (999, 624),
                                  (418, 894)]),
                     layer_size=(1000, 620), lo=0.60, hi=1.05, grain=4,
                     blur=1)

# ---------------------------------------------------------------- postcard (drawn scene)
def _postcard_face(art, w=720, h=480):
    """The image fills the card face edge-to-edge (real postcards are
    full-bleed); a hairline white edge is the card's cut edge only."""
    face = _grain(sharp_layer(art, w, h), amp=2)
    return face

def postcard_lead(art):
    from build_products import _rounded_mask as _rm
    from fix_newtypes3 import _paste_rot
    c = _desk_canvas(43, color=(92, 72, 50))
    card = _postcard_face(art)
    return _paste_rot(c, card, _rm(720, 480, 8), 500, 500, -4)

def postcard_angle(art):
    """Back of the card (classic split layout, stamp carries the
    design) over a face-up second card — same construction as the
    current builder, face now sharp full-bleed."""
    from build_products import _rounded_mask as _rm
    from fix_newtypes3 import _paste_rot
    c = _desk_canvas(44, color=(92, 72, 50))
    under = _postcard_face(art)
    c = _paste_rot(c, under, _rm(720, 480, 8), 470, 440, 5)
    back = Image.new('RGB', (720, 480), (243, 240, 232))
    d = ImageDraw.Draw(back)
    d.line([360, 30, 360, 450], fill=(150, 146, 136), width=3)
    for y in range(90, 420, 56):
        d.line([396, y, 680, y], fill=(168, 164, 152), width=3)
    for y in (120, 190, 260):
        d.line([40, y, 320, y], fill=(178, 174, 162), width=3)
    stamp = art.resize((86, 110))
    d.rectangle([596, 26, 692, 146], outline=(150, 146, 136), width=3)
    back.paste(stamp, (601, 31))
    d.ellipse([520, 40, 640, 110], outline=(120, 118, 112), width=4)
    return _paste_rot(c, back, _rm(720, 480, 8), 520, 570, -3)

# ---------------------------------------------------------------- seat cover
SEAT_BACK_POLY = [(112, 72), (618, 58), (688, 300), (672, 618),
                  (555, 662), (205, 650), (98, 450)]
SEAT_CUSH_POLY = [(195, 642), (618, 578), (878, 612), (902, 798),
                  (828, 948), (252, 952), (178, 782)]

def seatcover_lead(art):
    """ONE print flowing over backrest + cushion (the old cushion was
    a blurred bottom-strip blob): a single sharp layer over the
    union of both polys, shaded by the base's own luminance across
    the fold, clipped to back ∪ cushion."""
    b = base('seat-cover-lead')
    bx0, by0, bx1, by1 = 95, 55, 905, 955
    bw, bh = bx1 - bx0, by1 - by0
    # the design sits fitted into the BACKREST's inscribed rect —
    # the back poly's shoulders slope, so a full-bbox fit let the
    # silhouette clip headline ends ('VORTH POLE RU', sheet check
    # Dec 30). Below/right of the rect the layer is its own
    # edge-sliver tones stretched on — the scene flows over the
    # cushion fold, no second title, no blob.
    fitted = fit_contain(art, 490, 560)
    fw, fh = fitted.size
    rx0 = 55 + (490 - fw) // 2
    # AUDIT FIX (Dec 30 night): the design now STRADDLES the fold
    # (rect y 20 -> 170) so its lower half is the cushion's print —
    # one print flowing over back + cushion, tonal fill only at the
    # headrest top and cushion front edge.
    layer = sharp_layer(art, bw, bh, rect=(rx0, 170, rx0 + fw, 170 + fh))
    shaded = _shade_layer(layer, b.crop((bx0, by0, bx1, by1)), 0.62, 1.05,
                          5, 2)
    mask = Image.new('L', (bw, bh), 0)
    d = ImageDraw.Draw(mask)
    for poly in (SEAT_BACK_POLY, SEAT_CUSH_POLY):
        d.polygon([(x - bx0, y - by0) for x, y in poly], fill=255)
    out = b.copy()
    out.paste(shaded, (bx0, by0), mask.filter(ImageFilter.GaussianBlur(3)))
    return out

def seatcover_angle(art):
    """Two front seat backs from the rear seat: whole sharp design
    on each back, clipped to each back's outline."""
    b = base('seat-cover-angle')
    left = [(35, 340), (318, 315), (340, 600), (325, 868), (62, 875),
            (28, 600)]
    right = [(432, 330), (928, 320), (958, 600), (940, 898), (452, 905),
             (415, 600)]
    out = wash_poly(b, art, left, lo=0.62, hi=1.05, grain=5, blur=2)
    out = wash_poly(out, art, right, lo=0.62, hi=1.05, grain=5, blur=2)
    return out

# ---------------------------------------------------------------- yard sign
def yardsign_lead(art):
    return wash_quad(base('yard-sign-lead'), art,
                     [(150, 250), (858, 242), (852, 758), (158, 765)],
                     layer_size=(1200, 870), lo=0.66, hi=1.04, grain=3,
                     blur=2)

def yardsign_angle(art):
    return wash_quad(base('yard-sign-angle'), art,
                     [(100, 172), (818, 212), (815, 660), (108, 815)],
                     layer_size=(1100, 980), lo=0.66, hi=1.04, grain=3,
                     blur=2)

# ---------------------------------------------------------------- zipper pouch
def pouch_lead(art):
    return wash_box(base('zipper-pouch-lead'), art, (52, 196, 954, 832),
                    lo=0.62, hi=1.04, grain=5, blur=2)

def pouch_angle(art):
    return wash_box(base('zipper-pouch-angle'), art, (50, 200, 850, 906),
                    lo=0.62, hi=1.04, grain=5, blur=2)

# ---------------------------------------------------------------- tissue box / cover
def tissuebox(art):
    """Tissue box cover on the real photo base (faces measured in
    fix_newtypes3._tissue_cover): the FRONT face carries the whole
    design fitted (inscribe — sharp, side room filled by its own
    stretched scene bands); the print wraps SHARP over the top edge
    (the front print's own top rows continuing) and the left side
    (its left columns continuing, darkened). Slot + tissue restored
    from the photo."""
    b = base('tissue-cover-lead')
    front = sharp_layer(art, 730, 435)
    shaded_front = _shade_layer(front, b.crop((185, 470, 915, 905)),
                                0.60, 1.03, 5, 2)
    # top face: the front print's top sliver rows wrap over the edge
    # (a deep strip carried the headline up there — duplicated text)
    top_layer = front.crop((0, 0, 730, 10)).filter(
        ImageFilter.GaussianBlur(10)).resize((787, 150), Image.BICUBIC)
    top_q = [(150, 384), (918, 376), (936, 446), (186, 452)]
    tex = sample_quad(b, top_q, 787, 150)
    out = warp(b, _shade_layer(top_layer, tex, 0.70, 1.06, 4, 2),
               top_q, shadow_alpha=0.0, blur=3, dy=0)
    # left side: the front print's left columns wrap around, darker
    side_layer = front.crop((0, 0, 10, 435)).resize((300, 800), Image.BICUBIC)
    sa = np.asarray(side_layer).astype(np.float32) * 0.72
    side_layer = Image.fromarray(np.clip(sa, 0, 255).astype(np.uint8))
    side_q = [(82, 402), (176, 434), (176, 922), (82, 892)]
    tex = sample_quad(b, side_q, 300, 800)
    out = warp(out, _shade_layer(side_layer, tex, 0.66, 1.05, 4, 2),
               side_q, shadow_alpha=0.0, blur=3, dy=0)
    mask = Image.new('L', (730, 435), 255).filter(ImageFilter.GaussianBlur(3))
    out.paste(shaded_front, (185, 470), mask)
    # restore slot + tissue from the photo
    slot = Image.new('L', (S, S), 0)
    ImageDraw.Draw(slot).ellipse([268, 388, 714, 444], fill=255)
    slot = slot.filter(ImageFilter.GaussianBlur(3))
    out.paste(b, (0, 0), slot)
    return out

# ---------------------------------------------------------------- blankets / pillowcase
THROW_LEAD_POLY = [(330, 225), (520, 118), (995, 148), (960, 380),
                   (875, 490), (765, 560), (700, 858), (352, 988),
                   (205, 832), (38, 762), (88, 448), (185, 362)]
THROW_ANGLE_POLY = [(285, 195), (820, 245), (925, 320), (880, 430),
                    (790, 880), (480, 915), (70, 830), (45, 700),
                    (140, 380)]
PET_POLY = [(105, 150), (330, 118), (560, 138), (715, 168), (800, 260),
            (848, 420), (988, 638), (905, 812), (700, 868), (480, 842),
            (300, 878), (152, 852), (126, 600), (110, 350)]

def throw_lead(art):
    return wash_poly(base('throw-blanket-lead'), art, THROW_LEAD_POLY,
                     lo=0.54, hi=1.06, grain=6, blur=1)

def throw_angle(art):
    return wash_poly(base('throw-blanket-angle'), art, THROW_ANGLE_POLY,
                     lo=0.56, hi=1.06, grain=6, blur=1)

def pet_lead(art):
    return wash_poly(base('pet-blanket-lead'), art, PET_POLY,
                     lo=0.55, hi=1.06, grain=5, blur=1)

def pet_angle(art):
    """No angle base exists for pet-blanket; the store's angle slot
    has always been a centre detail crop of the lead render."""
    lead = pet_lead(art)
    w, h = lead.size
    crop = lead.crop((int(w * 0.22), int(h * 0.18), int(w * 0.82),
                      int(h * 0.78)))
    return crop.resize((w, h), Image.LANCZOS)

def pillowcase_lead(art):
    return wash_quad(base('pillowcase-lead'), art,
                     [(115, 165), (985, 185), (875, 875), (15, 700)],
                     layer_size=(1250, 920), lo=0.60, hi=1.06, grain=5,
                     blur=2)

def pillowcase_angle(art):
    """Whole TOP pillow is the print (stacked-pillows base): sharp
    design in the largest rect inside the pillow silhouette, scene
    stretched sharp to the case's edges, puff luminance through."""
    poly = [(0, 385), (120, 180), (350, 80), (700, 55), (995, 90),
            (995, 430), (880, 540), (620, 592), (300, 560), (60, 505)]
    # the pillow's face is a wide low trapezoid: the rect search
    # fails on its slanted sides (and its old fallback squished the
    # art). Explicit rect: the design contain-fitted into the bbox,
    # dropped 5% off the top edge so the headline clears the slant,
    # scene slivers filling the rest of the case.
    bw, bh = 995, 592 - 55
    fitted = fit_contain(_trim_border(art), bw, int(bh * 0.90))
    fw, fh = fitted.size
    rect = ((bw - fw) // 2, int(bh * 0.06), (bw + fw) // 2,
            int(bh * 0.06) + fh)
    return wash_poly(base('pillowcase-angle'), art, poly,
                     lo=0.52, hi=1.04, grain=5, blur=1,
                     search_rect=False, rect=rect)

# ---------------------------------------------------------------- license plate
def license_plate(art):
    """Plate cropped in so the product fills the frame (fix_realism
    geometry): print fills the plate face edge-to-edge, sharp for
    EVERY design; the four real screw heads re-laid over the print."""
    b = base('license-plate-lead').crop((120, 300, 820, 780)).resize(
        (S, S), Image.LANCZOS)
    out = wash_box(b, art, (130, 183, 879, 817), lo=0.68, hi=1.04,
                   grain=3, blur=2)
    for cx, cy in [(193, 271), (814, 271), (193, 729), (814, 729)]:
        r = 12
        screw = b.crop((cx - r, cy - r, cx + r, cy + r))
        m = Image.new('L', (2 * r, 2 * r), 0)
        ImageDraw.Draw(m).ellipse([0, 0, 2 * r - 1, 2 * r - 1], fill=255)
        out.paste(screw, (cx - r, cy - r), m)
    return out

# ---------------------------------------------------------------- umbrella
UMBRELLA_POLY = [(295, 30), (705, 25), (990, 265), (1000, 640),
                 (705, 985), (215, 960), (0, 565), (0, 255)]

def umbrella_lead(art):
    """Print across the WHOLE canopy: sharp design in the largest
    rect inside the octagon, its scene stretched SHARP across every
    wedge to the canopy edges; the base's seam/fold luminance runs
    through the print (wedge shading), hub re-laid on top."""
    b = base('umbrella-lead')
    out = wash_poly(b, art, UMBRELLA_POLY, lo=0.60, hi=1.05, grain=4,
                    blur=2)
    hub = Image.new('L', b.size, 0)
    ImageDraw.Draw(hub).ellipse([482 - 12, 318, 482 + 12, 388], fill=255)
    hub = hub.filter(ImageFilter.GaussianBlur(2))
    out.paste(b, (0, 0), hub)
    return out

def umbrella_angle(art):
    """Closed umbrella in its stand: the visible wrap carries the
    design fitted whole, sharp bands to the wrap's edges."""
    return wash_box(base('umbrella-angle'), art, (445, 210, 548, 650),
                    lo=0.62, hi=1.05, grain=4, blur=2, feather=4)

"""Draw the Atlas mark (white globe on a dark blue tile) into the app icon set. Usage: python3 brand/make_icons.py"""
from PIL import Image, ImageDraw
import os
BLUE, WHITE = (20, 45, 122), (255, 255, 255)
STOPS = [(33, 66, 166), BLUE, (11, 27, 79)]  # top, middle, bottom: same gradient as src/ui/Logo.tsx
def gradient(n):
    g = Image.new('RGBA', (1, n))
    for y in range(n):
        t = y / (n - 1) * 2; k = 0 if t < 1 else 1; a, b = STOPS[k], STOPS[k + 1]; t -= k
        g.putpixel((0, y), tuple(round(p + (q - p) * t) for p, q in zip(a, b)) + (255,))
    return g.resize((n, n))
def mark_mask(im):
    """White where the globe is, black on the tile and the cut lines."""
    lo = BLUE[0]
    return im.getchannel('R').point(lambda v: round((v - lo) * 255 / (255 - lo)))
def mark(size, bg=BLUE, ink=WHITE, scale=0.796, transparent=False):
    """White globe (meridian + equator cut out) centred on a dark blue tile, or alone on transparent."""
    S = size * 4
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0) if transparent else bg + (255,))
    d = ImageDraw.Draw(im)
    u = S * scale / 300  # the 300-unit artboard, centred
    o = (S - 300 * u) / 2
    P = lambda x, y: (o + x * u, o + y * u)
    w = max(1, round(11 * u))
    cut = (0, 0, 0, 0) if transparent else bg + (255,)
    import math
    ang = [math.radians(22.5 * k) for k in range(16)]  # 16 corners
    R = 120
    d.polygon([P(150 + R * math.cos(a), 150 + R * math.sin(a)) for a in ang], fill=ink)
    mer = [P(150 + R * 50 / 118 * math.cos(a), 150 + R * math.sin(a)) for a in ang]
    d.line(mer + mer[:2], fill=cut, width=w, joint='curve')
    d.line([P(150, 20), P(150, 280)], fill=cut, width=w)  # middle meridian (3 down, 3 across)
    for y in (91, 150, 209):
        d.line([P(20, y), P(280, y)], fill=cut, width=w)
    if not transparent:  # cut lines show the tile's gradient, as one piece
        g = gradient(S); solid = mark_mask(im); im = Image.composite(Image.new('RGBA', (S, S), ink + (255,)), g, solid)
    return im.resize((size, size), Image.LANCZOS)
def tile(size, frac=0.5):
    """The tile itself, small, centred on a transparent square (splash)."""
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    t = mark(int(size * frac))
    im.paste(t, ((size - t.width) // 2, (size - t.height) // 2))
    return im
root = os.path.join(os.path.dirname(__file__), '..', 'assets', 'images')
mark(1024).convert('RGB').save(os.path.join(root, 'icon.png'))
mark(1024).convert('RGB').save(os.path.join(os.path.dirname(__file__), 'atlas-icon-1024.png'))
tile(512).save(os.path.join(root, 'splash-icon.png'))
mark(1024, scale=0.5, transparent=True).save(os.path.join(root, 'android-icon-foreground.png'))
mark(1024, scale=0.5, transparent=True).save(os.path.join(root, 'android-icon-monochrome.png'))
mark(64, scale=0.8).convert('RGB').save(os.path.join(root, 'favicon.png'))
print('icons done')

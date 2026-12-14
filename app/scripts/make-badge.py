# The notification badge (Android status bar): the icon's R cut into rows, white on transparent, 96 x 96
# (24 dp at 4x). Android uses only its alpha. Shapes from public/icon.svg, upright, the row cuts a little wider so
# they still show at 24 dp. Run: python scripts/make-badge.py  → public/icons/badge-96.png
from PIL import Image, ImageDraw

SIZE, SS = 96, 8                      # output size, supersampling
H = 80                                # the R's height in the badge
s = H / 188 * SS                      # icon units → supersampled px (the R spans y 164..352, x 181..344)
ox = (SIZE * SS - 163 * s) / 2 - 181 * s
oy = (SIZE * SS - 188 * s) / 2 - 164 * s
P = lambda x, y: (ox + x * s, oy + y * s)

img = Image.new('L', (SIZE * SS, SIZE * SS), 0)
d = ImageDraw.Draw(img)
def rect(x0, y0, x1, y1, fill=255): d.rectangle([P(x0, y0), P(x1, y1)], fill=fill)
def circle(cx, cy, r, fill=255): d.ellipse([P(cx - r, cy - r), P(cx + r, cy + r)], fill=fill)

# Bowl: a bar with a round right end, and its hole.
rect(181, 164, 272, 280); circle(272, 222, 58)
rect(229, 206, 268, 238, 0); circle(268, 222, 16, 0)
# Stem and leg.
rect(181, 270, 229, 352)
d.polygon([P(244, 270), P(296, 270), P(344, 352), P(292, 352)], fill=255)
# The rows: the icon's four cuts, 13 units instead of 9.
for y in (194, 232, 270, 308):
    rect(170, y - 2, 360, y + 11, 0)

alpha = img.resize((SIZE, SIZE), Image.LANCZOS)
out = Image.new('RGBA', (SIZE, SIZE), (255, 255, 255, 0))
out.putalpha(alpha)
out.save('public/icons/badge-96.png', optimize=True)
print('public/icons/badge-96.png')

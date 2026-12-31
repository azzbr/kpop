# Turns the bold letters of the Neon City font (Chakra Petch, OFL) into outlines for the covers' 3D words.
#   python3 scripts/covers/letters.py      (needs fonttools and brotli)
import json, pathlib
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
here = pathlib.Path(__file__).parent
f = TTFont(here / '../../src/looks/islands/fonts/chakra-petch-latin-700-normal.woff2')
glyphs, names, out = f.getGlyphSet(), f.getBestCmap(), {}
r = lambda *v: [str(round(x)) for x in v]
for ch in "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789?!+-×=.:/#%&' ":
    if ord(ch) not in names: print('not in the font:', ch); continue
    pen, o, cur, start = DecomposingRecordingPen(glyphs), [], None, None
    glyphs[names[ord(ch)]].draw(pen)
    for op, a in pen.value:
        if op == 'moveTo': o += ['m', *r(*a[0])]; start = cur = a[0]
        elif op == 'lineTo': o += ['l', *r(*a[0])]; cur = a[0]
        elif op == 'curveTo': o += ['b', *r(*a[2], *a[0], *a[1])]; cur = a[2]
        elif op == 'qCurveTo':
            for i in range(len(a) - 1):
                end = a[i + 1] if i == len(a) - 2 else ((a[i][0] + a[i + 1][0]) / 2, (a[i][1] + a[i + 1][1]) / 2)
                o += ['q', *r(*end, *a[i])]; cur = end
        elif op == 'closePath' and cur != start: o += ['l', *r(*start)]
    out[ch] = {'ha': round(glyphs[names[ord(ch)]].width), 'o': ' '.join(o)}
h, b = f['hhea'], f['head']
json.dump({'glyphs': out, 'familyName': 'Chakra Petch', 'ascender': h.ascent, 'descender': h.descent, 'underlinePosition': -100, 'underlineThickness': 50, 'boundingBox': {'xMin': b.xMin, 'xMax': b.xMax, 'yMin': b.yMin, 'yMax': b.yMax}, 'resolution': b.unitsPerEm, 'original_font_information': {'license': 'OFL 1.1'}}, open(here / 'letters.json', 'w'), separators=(',', ':'))
print(len(out), 'letters')

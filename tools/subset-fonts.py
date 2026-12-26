#!/usr/bin/env python3
"""
Cut the self-hosted fonts down to the characters this site can actually show.

The eight IBM Plex Sans Arabic files in public/fonts are the full Google Fonts subsets: the Arabic
ones carry the whole Arabic block plus presentation forms, Quranic marks and Arabic mathematical
symbols, and the Latin ones carry the whole Latin range. A visitor's phone downloads every weight
the page uses, so a home page used to pull 259 KB of fonts on a mobile connection before it could
paint its heading.

This keeps every Arabic letter (the whole U+0600-06FF block, so a student's name on a certificate
and an answer from the helper are both covered), the digits, the punctuation the site writes, and
the Latin letters it uses. Everything else goes.

Run it after a build, then commit the fonts it writes:

    npm run build && python3 tools/subset-fonts.py

It writes tools/font-coverage.json, which tools/check-fonts.mjs reads during the build: a page that
starts using a character the fonts no longer carry fails the build instead of showing a hole.
"""
import json
import pathlib
import subprocess
import sys

from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
FONTS = ROOT / 'public' / 'fonts'

# Ranges the site can legitimately show: the Arabic block (all letters, marks and Arabic-Indic
# digits), basic Latin, Latin-1 letters, and the punctuation and symbols the pages write.
RANGES = [
    (0x0020, 0x007E),   # basic Latin
    (0x00A0, 0x024F),   # Latin-1 and Latin Extended-A/B
    (0x0600, 0x06FF),   # Arabic, including letters, harakat, Arabic-Indic digits and punctuation
    (0x200C, 0x200F),   # ZWNJ, ZWJ, LRM, RLM
    (0x2010, 0x2011),   # hyphen, non-breaking hyphen
    (0x2013, 0x2014),   # en dash, em dash
    (0x2018, 0x201D),   # quotes
    (0x2026, 0x2026),   # ellipsis
    (0x20AC, 0x20AC),   # euro
    (0x2122, 0x2122),   # trade mark
    (0x2212, 0x2212),   # minus
    (0xFEFF, 0xFEFF),   # zero width no-break space
]


def used_characters() -> set[int]:
    """Every character the built site writes, from the prerendered pages and the bundles."""
    chars: set[int] = set()
    files = list(DIST.rglob('*.html')) + list((DIST / 'assets').glob('*.js'))
    for path in files:
        text = path.read_text(encoding='utf-8', errors='ignore')
        chars.update(ord(ch) for ch in text)
    return chars


def covered() -> set[int]:
    points: set[int] = set()
    for low, high in RANGES:
        points.update(range(low, high + 1))
    return points


def main() -> int:
    if not DIST.exists():
        print('subset-fonts: build the site first (dist/ is missing)')
        return 1
    used = used_characters()
    points = sorted(covered())
    missing = sorted(c for c in used if c not in set(points) and c > 0x7F)
    unicodes = ROOT / 'tools' / '.font-unicodes.txt'
    unicodes.write_text('\n'.join('%04X' % c for c in points), encoding='utf-8')

    before = after = 0
    drawn_before: set[int] = set()
    drawn_after: set[int] = set()
    for font in sorted(FONTS.glob('plex-*.woff2')):
        size_before = font.stat().st_size
        drawn_before.update(TTFont(font).getBestCmap().keys())
        result = subprocess.run(
            ['pyftsubset', str(font), '--output-file=' + str(font), '--flavor=woff2',
             '--layout-features=*', '--unicodes-file=' + str(unicodes), '--no-hinting'],
            capture_output=True, text=True,
        )
        if result.returncode != 0:
            print(result.stderr.strip())
            return 1
        drawn_after.update(TTFont(font).getBestCmap().keys())
        before += size_before
        after += font.stat().st_size
        print('%-24s %6d -> %6d bytes' % (font.name, size_before, font.stat().st_size))
    unicodes.unlink(missing_ok=True)

    # What the fonts used to be able to draw and now cannot. Nothing in this list may appear on a
    # page: tools/check-fonts.mjs fails the build when it does, which is the guard that keeps a new
    # lesson from landing in a fallback system font.
    lost = sorted(drawn_before - drawn_after)
    coverage = {
        'ranges': RANGES,
        'codepoints': points,
        'lost': lost,
        'used_outside_ranges': missing,
    }
    (ROOT / 'tools' / 'font-coverage.json').write_text(json.dumps(coverage), encoding='utf-8')
    print('total %d -> %d bytes (%d%% smaller)' % (before, after, round(100 - after * 100 / before)))
    if missing:
        print('note: %d characters used on the site fall outside the ranges and have no font glyph: %s'
              % (len(missing), ' '.join(chr(c) for c in missing)))
    return 0


if __name__ == '__main__':
    sys.exit(main())

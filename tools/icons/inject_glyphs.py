#!/usr/bin/env python3
"""Replaces the GLYPHS table in js/icons.js with the freshly converted one (glyphs.js from convert_icons.py).
Usage: python3 inject_glyphs.py path/to/js/icons.js glyphs.js"""
import sys
path, gl = sys.argv[1], sys.argv[2]
s = open(path).read(); new = open(gl).read().rstrip('\n')
a = s.index('const GLYPHS = {'); b = s.index('\nconst GLYPH_U')
open(path, 'w').write(s[:a] + new + '\n' + s[b:])
print('GLYPHS replaced:', len(new), 'bytes')

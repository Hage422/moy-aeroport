#!/usr/bin/env python3
"""Converts the SVG icon drawings (icons_defs.S) into compact canvas operations for js/icons.js.
Masked elements (regist, bridge) are resolved here with real path booleans (skia-pathops), so the game only needs fills and round strokes.
Usage: python3 convert_icons.py > glyphs.js"""
import re, math, sys
import xml.etree.ElementTree as ET
import pathops
from pathops import PathOp
from fontTools.svgLib.path import parse_path
from fontTools.pens.transformPen import TransformPen
from icons_defs import S

NAMES = ['deboard', 'baggage', 'fuel', 'catering', 'board', 'takeoff', 'regist', 'bus', 'bridge', 'parking', 'ready', 'beacon']
ID = (1, 0, 0, 1, 0, 0)

def fmt(x, nd=3):
    s = ('%.' + str(nd) + 'f') % x
    s = s.rstrip('0').rstrip('.') if '.' in s else s
    return '0' if s in ('-0', '') else s

def mul(m, n):                      # m applied after n
    a, b, c, d, e, f = m; A, B, C, D, E, F = n
    return (a*A + c*B, b*A + d*B, a*C + c*D, b*C + d*D, a*E + c*F + e, b*E + d*F + f)

def nums(s): return [float(x) for x in re.findall(r'[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?', s)]

def parse_tf(s):
    m = ID
    for name, args in re.findall(r'(\w+)\s*\(([^)]*)\)', s or ''):
        v = nums(args)
        if name == 'translate': t = (1, 0, 0, 1, v[0], v[1] if len(v) > 1 else 0)
        elif name == 'scale': t = (v[0], 0, 0, v[1] if len(v) > 1 else v[0], 0, 0)
        elif name == 'rotate':
            a = math.radians(v[0]); r = (math.cos(a), math.sin(a), -math.sin(a), math.cos(a), 0, 0)
            t = r if len(v) < 3 else mul(mul((1, 0, 0, 1, v[1], v[2]), r), (1, 0, 0, 1, -v[1], -v[2]))
        else: raise ValueError('transform ' + name)
        m = mul(m, t)
    return m

def shape_d(el):
    t = el.tag; g = lambda k, dflt=0.0: float(el.attrib.get(k, dflt))
    if t == 'path': return el.attrib['d']
    if t in ('circle', 'ellipse'):
        cx, cy = g('cx'), g('cy'); rx = g('r') if t == 'circle' else g('rx'); ry = rx if t == 'circle' else g('ry')
        return f'M{fmt(cx-rx)},{fmt(cy)} A{fmt(rx)},{fmt(ry)} 0 1,0 {fmt(cx+rx)},{fmt(cy)} A{fmt(rx)},{fmt(ry)} 0 1,0 {fmt(cx-rx)},{fmt(cy)} Z'
    if t == 'rect':
        x, y, w, h = g('x'), g('y'), g('width'), g('height'); r = g('rx')
        if r <= 0: return f'M{fmt(x)},{fmt(y)} H{fmt(x+w)} V{fmt(y+h)} H{fmt(x)} Z'
        return (f'M{fmt(x+r)},{fmt(y)} H{fmt(x+w-r)} A{fmt(r)},{fmt(r)} 0 0 1 {fmt(x+w)},{fmt(y+r)} V{fmt(y+h-r)} A{fmt(r)},{fmt(r)} 0 0 1 {fmt(x+w-r)},{fmt(y+h)} '
                f'H{fmt(x+r)} A{fmt(r)},{fmt(r)} 0 0 1 {fmt(x)},{fmt(y+h-r)} V{fmt(y+r)} A{fmt(r)},{fmt(r)} 0 0 1 {fmt(x+r)},{fmt(y)} Z')
    raise ValueError('shape ' + t)

STYLE_KEYS = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'fill-rule']
def inherit(st, el):
    n = dict(st)
    for k in STYLE_KEYS:
        if k in el.attrib: n[k] = el.attrib[k]
    return n
BASE = {'fill': 'black', 'stroke': 'none', 'stroke-width': '1', 'stroke-linecap': 'butt', 'stroke-linejoin': 'miter', 'fill-rule': 'nonzero'}
def paint(v): return None if v in (None, 'none') else v

# ---- geometry (pathops) ----------------------------------------------------------------------------
def to_path(d, m):
    p = pathops.Path(); pen = p.getPen()
    parse_path(d, TransformPen(pen, m) if m != ID else pen)
    return p
def stroked(d, m, st):
    p = to_path(d, m)
    cap = {'round': pathops.LineCap.ROUND_CAP, 'butt': pathops.LineCap.BUTT_CAP, 'square': pathops.LineCap.SQUARE_CAP}[st['stroke-linecap']]
    jn = {'round': pathops.LineJoin.ROUND_JOIN, 'miter': pathops.LineJoin.MITER_JOIN, 'bevel': pathops.LineJoin.BEVEL_JOIN}[st['stroke-linejoin']]
    # the stroke width lives in the local coordinates of the shape: scale it by the matrix (uniform scales only here)
    k = math.sqrt(abs(m[0]*m[3] - m[1]*m[2]))
    q = to_path(d, m); q.stroke(float(st['stroke-width']) * k, cap, jn, 4.0)
    q.convertConicsToQuads(0.004)                                   # round caps and joins come out as conics; the boolean ops only take lines and curves
    q.simplify(fix_winding=True)
    return q
def union_all(paths):
    out = None
    for p in paths:
        out = p if out is None else pathops.op(out, p, PathOp.UNION)
    return out
def path_d(p):
    p.convertConicsToQuads(0.004)                                  # the stroker makes conics for round caps and joins
    out = []; cur = None
    P = lambda pt: '%s,%s' % (fmt(pt[0], 2), fmt(pt[1], 2))
    for verb, pts in p.segments:
        if verb == 'moveTo': out.append('M' + P(pts[0]))
        elif verb == 'lineTo': out.append('L' + P(pts[0]))
        elif verb == 'qCurveTo':                              # off-curve points followed by the end point; implied on-curve points sit halfway between neighbours
            mid = lambda a, b: ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
            if pts[-1] is None:                               # a closed contour made only of off-curve points: it starts halfway between the last and the first
                offs = list(pts[:-1]); start = mid(offs[-1], offs[0]); out.append('M' + P(start))
                for i, o in enumerate(offs):
                    out.append('Q' + P(o) + ' ' + P(start if i == len(offs) - 1 else mid(o, offs[i + 1])))
            else:
                offs, end = list(pts[:-1]), pts[-1]
                for i, o in enumerate(offs):
                    out.append('Q' + P(o) + ' ' + P(end if i == len(offs) - 1 else mid(o, offs[i + 1])))
        elif verb == 'curveTo': out.append('C' + ' '.join(P(q) for q in pts))
        elif verb == 'closePath': out.append('Z')
        elif verb == 'endPath': pass
        else: raise ValueError(verb)
    return ''.join(out)

def shapes(el, st, m, out):                 # collect (kind, d, matrix, style) of every shape under el, in el's parent coordinates
    st = inherit(st, el); m = mul(m, parse_tf(el.attrib.get('transform')))
    if el.tag == 'g':
        for ch in el: shapes(ch, st, m, out)
    else:
        out.append((el, st, m))
def geometry(items, want):                 # want: 'paint' (fill+stroke of what is painted) or 'black' (cut shapes)
    parts = []
    for el, st, m in items:
        d = shape_d(el)
        f, s = paint(st['fill']), paint(st['stroke'])
        if want == 'black': f = f if f in ('#000', '#000000', 'black') else None; s = s if s in ('#000', '#000000', 'black') else None
        if f:
            p = to_path(d, m); p.simplify(fix_winding=True) if hasattr(p, 'simplify') else None; parts.append(p)
        if s: parts.append(stroked(d, m, st))
    return union_all(parts) if parts else None

# ---- conversion -------------------------------------------------------------------------------------
def shape_ops(el, st):
    d = shape_d(el); f, s = paint(st['fill']), paint(st['stroke'])
    ops = []
    if f and s:
        if st['fill-rule'] == 'evenodd': raise ValueError('fill+stroke evenodd')
        ops.append(['B', d, float(st['stroke-width'])])
    elif f: ops.append(['E' if st['fill-rule'] == 'evenodd' else 'F', d])
    elif s: ops.append(['S', d, float(st['stroke-width'])])
    if s and (st['stroke-linecap'] != 'round' or st['stroke-linejoin'] != 'round'): raise ValueError('non-round stroke in ' + d)
    return ops

def convert(parent, st, masks):
    ops = []
    for ch in parent:
        if ch.tag == 'defs':
            for mk in ch: masks[mk.attrib['id']] = mk
            continue
        cst = inherit(st, ch); tf = parse_tf(ch.attrib.get('transform'))
        mid = re.match(r'url\(#([^)]+)\)', ch.attrib.get('mask', ''))
        if mid:
            assert tf == ID, 'mask on a transformed element'
            items = []; shapes(ch, st, ID, items)                # content in the parent's coordinates
            body = geometry(items, 'paint')
            cut_items = []
            for c in masks[mid.group(1)]: shapes(c, dict(BASE, fill='white'), ID, cut_items)
            cut = geometry(cut_items, 'black')
            res = pathops.op(body, cut, PathOp.DIFFERENCE) if cut is not None else body
            ops.append(['F', path_d(res)])
        elif ch.tag == 'g':
            sub = convert(ch, cst, masks)
            ops.append(['G', tf, sub]) if tf != ID else ops.extend(sub)
        else:
            sub = shape_ops(ch, cst)
            ops.append(['G', tf, sub]) if tf != ID else ops.extend(sub)
    return ops

def js_ops(ops, ind):
    pad = ' ' * ind; out = []
    for o in ops:
        if o[0] == 'G':
            m = '[' + ','.join(fmt(v, 6) for v in o[1]) + ']'
            out.append(f"{pad}['G', {m}, [\n" + js_ops(o[2], ind + 2) + f"\n{pad}]]")
        elif o[0] in ('S', 'B'): out.append(f"{pad}['{o[0]}', '{o[1]}', {fmt(o[2])}]")
        else: out.append(f"{pad}['{o[0]}', '{o[1]}']")
    return ',\n'.join(out)

def glyph(name):
    vb, body = S[name]; w, h = [float(x) for x in vb.split()[2:]]
    root = ET.fromstring('<root>' + body + '</root>')
    ops = convert(root, BASE, {})
    return w, h, ops

if __name__ == '__main__':
    print('const GLYPHS = {')
    for n in NAMES:
        w, h, ops = glyph(n)
        print(f"  {n}: [{fmt(w)}, {fmt(h)}, [\n{js_ops(ops, 4)}\n  ]],")
    print('};')

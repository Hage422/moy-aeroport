# New icon designs (v2). Every icon is SVG shapes in its own viewBox; colour = currentColor. Holes are real holes (evenodd / masks).
S = {}

# ---- service icons (bottom panel) ---------------------------------------------------------------------
S['board'] = ('0 0 72 56', '''
<g fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">
  <path stroke-width="3" d="M14,5.5 L23.5,20.5 H16.5 V48.5 H11.5 V20.5 H4.5 Z"/>
  <path fill="none" stroke-width="6.2" d="M30.5,50.6 H38 L58.2,28 H69.4"/>
  <circle cx="46.4" cy="8.6" r="5.9" stroke="none"/>
  <path stroke="none" d="M39.6,41.6 V22.8 A6.8,6.8 0 0 1 53.2,22.8 V27.4 Z"/>
</g>''')
S['deboard'] = ('0 0 72 56', '''
<g fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">
  <path stroke-width="3" d="M14,50.5 L23.5,35.5 H16.5 V7.5 H11.5 V35.5 H4.5 Z"/>
  <path fill="none" stroke-width="6.2" d="M68,50.6 H60.5 L40.3,28 H29.1"/>
  <circle cx="52.1" cy="8.6" r="5.9" stroke="none"/>
  <path stroke="none" d="M58.9,41.6 V22.8 A6.8,6.8 0 0 0 45.3,22.8 V27.4 Z"/>
</g>''')
S['baggage'] = ('0 0 64 64', '''
<g fill="currentColor">
  <path d="M17.2,16 H13 Q5,16 5,24 V45 Q5,53 13,53 H17.2 Z"/>
  <path d="M20,16 H44 V53 H20 Z"/>
  <path d="M46.8,16 H51 Q59,16 59,24 V45 Q59,53 51,53 H46.8 Z"/>
  <path d="M23,17 V11.4 Q23,7.5 27,7.5 H37 Q41,7.5 41,11.4 V17 H37.2 V12.2 Q37.2,11.2 36.2,11.2 H27.8 Q26.8,11.2 26.8,12.2 V17 Z"/>
  <circle cx="15.5" cy="56.4" r="2.1"/><circle cx="48.5" cy="56.4" r="2.1"/>
</g>''')
S['fuel'] = ('0 0 64 64', '''
<g fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">
  <path stroke="none" fill-rule="evenodd" d="M8.5,11 Q8.5,6.5 13,6.5 H35 Q39.5,6.5 39.5,11 V52 H8.5 Z  M14.5,13.4 Q14.5,12.4 15.5,12.4 H32.5 Q33.5,12.4 33.5,13.4 V25.6 Q33.5,26.6 32.5,26.6 H15.5 Q14.5,26.6 14.5,25.6 Z"/>
  <rect x="4.5" y="51" width="39" height="6.6" rx="1.8" stroke="none"/>
  <path fill="none" stroke-width="2.6" d="M39.5,24 H44 Q47.6,24 47.6,27.6 V45.4 Q47.6,51.4 53,51.4 Q58.4,51.4 58.4,45.4 V27"/>
  <path fill="none" stroke-width="4.4" d="M58.4,27.6 V19 L54.4,13"/>
</g>''')
S['catering'] = ('0 0 76 56', '''
<g fill="currentColor" stroke="none" transform="translate(1 0.6)">
  <path fill-rule="evenodd" d="M38,6.3 A21.7,21.7 0 1 1 37.99,6.3 Z  M38,11.1 A16.9,16.9 0 1 0 38.01,11.1 Z"/>
  <path fill-rule="evenodd" d="M38,14.3 A13.7,13.7 0 1 1 37.99,14.3 Z  M38,16.1 A11.9,11.9 0 1 0 38.01,16.1 Z"/>
  <path transform="translate(9.1 0)" d="M-5.7,18.6 V7.3 A1.4,1.4 0 0 1 -2.9,7.3 V16.95 A0.75,0.75 0 0 0 -1.4,16.95 V7.3 A1.4,1.4 0 0 1 1.4,7.3 V16.95 A0.75,0.75 0 0 0 2.9,16.95 V7.3 A1.4,1.4 0 0 1 5.7,7.3 V18.6 C5.7,21.8 2.4,21.2 2.4,24.4 V47.1 A2.4,2.4 0 0 1 -2.4,47.1 V24.4 C-2.4,21.2 -5.7,21.8 -5.7,18.6 Z"/>
  <path d="M70.7,7.6 Q70.7,4.9 68.2,4.9 C65.2,4.9 63,8 63,12.6 V29.2 C63,32.8 66.3,31.4 66.3,35.4 V47.7 A2.2,2.2 0 0 0 70.7,47.7 Z"/>
</g>''')

S['takeoff'] = ('0 0 64 64', '''
<g fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">
  <g transform="translate(33,27) rotate(-36) scale(1.17)">
    <path stroke="none" d="M-28,-1.8 L-20,-4.3 H21 Q29,-4.3 29,0 Q29,4.3 21,4.3 H-20 L-28,1.8 Q-29.2,0 -28,-1.8 Z"/>
    <path stroke-width="2.2" d="M10,-3.4 L-5.6,-24.6 H-12.6 L-6.4,-3.4 Z"/>
    <path stroke-width="2.2" d="M-14.5,-3.4 L-21.4,-12.4 H-26 L-23.6,-3.4 Z"/>
  </g>
  <rect x="3" y="52" width="40" height="6.2" rx="2.4" stroke="none"/>
</g>''')

# ---- upgrade icons --------------------------------------------------------------------------------------
S['regist'] = ('0 0 64 64', '''
<defs>
  <mask id="mk-reg-back" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64"><rect width="64" height="64" fill="#fff"/><rect x="6.6" y="12.6" width="33.6" height="45.6" rx="5.4" fill="#000"/></mask>
  <mask id="mk-reg-front" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64"><rect width="64" height="64" fill="#fff"/>
    <g fill="none" stroke="#000" stroke-linecap="round"><circle cx="23.5" cy="30.2" r="8" stroke-width="1.9"/><ellipse cx="23.5" cy="30.2" rx="3.6" ry="8" stroke-width="1.6"/><path d="M15.5,30.2 H31.5" stroke-width="1.6"/></g>
    <rect x="15.8" y="44" width="15.4" height="2.4" rx="1.2" fill="#000"/><rect x="19" y="48.8" width="9" height="2.4" rx="1.2" fill="#000"/></mask>
</defs>
<g fill="currentColor">
  <g mask="url(#mk-reg-back)"><rect x="26" y="8" width="28.6" height="39" rx="3.4" transform="rotate(13 40 28)"/></g>
  <rect x="9" y="15.2" width="29.2" height="40.6" rx="3.4" mask="url(#mk-reg-front)"/>
</g>''')
S['bus'] = ('0 0 64 64', '''
<g fill="currentColor">
  <path fill-rule="evenodd" d="M16,6 H48 Q55,6 55,13 V50 Q55,56 49,56 H15 Q9,56 9,50 V13 Q9,6 16,6 Z
     M15.5,12.6 H48.5 Q50,12.6 50,14.1 V29.4 Q50,30.9 48.5,30.9 H15.5 Q14,30.9 14,29.4 V14.1 Q14,12.6 15.5,12.6 Z
     M15.6,38.2 a3.4,3.4 0 1,0 6.8,0 a3.4,3.4 0 1,0 -6.8,0 Z
     M41.6,38.2 a3.4,3.4 0 1,0 6.8,0 a3.4,3.4 0 1,0 -6.8,0 Z
     M26.4,36.8 H37.6 Q38.8,36.8 38.8,38 V38.4 Q38.8,39.6 37.6,39.6 H26.4 Q25.2,39.6 25.2,38.4 V38 Q25.2,36.8 26.4,36.8 Z"/>
  <rect x="3.2" y="13" width="4.4" height="13" rx="2"/><rect x="56.4" y="13" width="4.4" height="13" rx="2"/>
  <rect x="13.4" y="54.4" width="8.6" height="5.8" rx="1.8"/><rect x="42" y="54.4" width="8.6" height="5.8" rx="1.8"/>
</g>''')
S['bridge'] = ('0 0 64 64', '''
<defs>
  <mask id="mk-brg" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64"><rect width="64" height="64" fill="#fff"/>
    <circle cx="33.6" cy="19.6" r="3.9" fill="#000"/>
    <g fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round">
      <path d="M33.2,26.4 L31.8,37.6" stroke-width="5.2"/>
      <path d="M31.8,37.6 L27.4,50" stroke-width="4"/>
      <path d="M31.8,37.6 L37.6,43.8 L38.2,50" stroke-width="4"/>
      <path d="M33,28.6 L39,34.6" stroke-width="3.4"/>
      <path d="M33,28.6 L27.4,34.4" stroke-width="3.4"/>
    </g></mask>
</defs>
<g fill="currentColor">
  <rect x="4.4" y="18" width="5.2" height="28" rx="2.2"/>
  <rect x="11.6" y="13.6" width="5.2" height="36.8" rx="2.2"/>
  <rect x="19.2" y="8.6" width="25.6" height="46.8" rx="4.6" mask="url(#mk-brg)"/>
  <rect x="47.2" y="13.6" width="5.2" height="36.8" rx="2.2"/>
  <rect x="54.4" y="18" width="5.2" height="28" rx="2.2"/>
</g>''')
S['parking'] = ('0 0 64 64', '''
<g fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">
  <path stroke-width="4.4" d="M32,5.2 L55.4,18.6 V45.4 L32,58.8 L8.6,45.4 V18.6 Z"/>
  <path stroke-width="5.6" d="M26.4,43.6 V20.6 H34.2 Q41.4,20.6 41.4,27.8 Q41.4,35 34.2,35 H26.4"/>
</g>''')
S['ready'] = ('0 0 64 64', '''
<g fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">
  <path stroke-width="4.4" d="M32,5.2 L55.4,18.6 V45.4 L32,58.8 L8.6,45.4 V18.6 Z"/>
</g>
<g transform="translate(32.2,33.4) scale(0.52) translate(-32,-32)" fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">
  <g transform="translate(33,27) rotate(-36) scale(1.17)">
    <path stroke="none" d="M-28,-1.8 L-20,-4.3 H21 Q29,-4.3 29,0 Q29,4.3 21,4.3 H-20 L-28,1.8 Q-29.2,0 -28,-1.8 Z"/>
    <path stroke-width="2.2" d="M10,-3.4 L-5.6,-24.6 H-12.6 L-6.4,-3.4 Z"/>
    <path stroke-width="2.2" d="M-14.5,-3.4 L-21.4,-12.4 H-26 L-23.6,-3.4 Z"/>
  </g>
  <rect x="3" y="52" width="40" height="6.2" rx="2.4" stroke="none"/>
</g>''')
S['beacon'] = ('0 0 64 64', '''
<g fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">
  <circle cx="32" cy="25" r="4.6" stroke="none"/>
  <path stroke-width="2.4" d="M30,32.6 H34 L38.4,57 H25.6 Z"/>
  <g fill="none" stroke-width="3.1">
    <path d="M23.2,18.2 A11,11 0 0 0 23.2,31.8"/><path d="M40.8,18.2 A11,11 0 0 1 40.8,31.8"/>
    <path d="M17.6,12.4 A18.6,18.6 0 0 0 17.6,37.6"/><path d="M46.4,12.4 A18.6,18.6 0 0 1 46.4,37.6"/>
  </g>
</g>''')

def svg(name, size=None, color='currentColor', extra=''):
    vb, body = S[name]
    w, h = [float(x) for x in vb.split()[2:]]
    if size is None: size = 100
    sc = size / max(w, h)
    return f'<svg viewBox="{vb}" width="{w*sc:.1f}" height="{h*sc:.1f}" style="color:{color}" {extra}>{body}</svg>'

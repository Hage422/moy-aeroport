# Icon drawings

The service and upgrade icons (`GLYPHS` in `js/icons.js`) are drawn here as SVG shapes (`icons_defs.py`, own viewBox per icon, one colour)
and converted to canvas operations. Nothing here is loaded by the game.

    pip install skia-pathops fonttools
    cd tools/icons
    python3 convert_icons.py > glyphs.js            # SVG -> operations; the cut-outs of the masked icons (regist, bridge) are computed here
    python3 inject_glyphs.py ../../js/icons.js glyphs.js

After changing an icon bump the build number (`?v=N` in index.html and `BUILD` in sw.js) as usual.

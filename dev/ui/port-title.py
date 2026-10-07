# Ports dev/ui/title.html (the approved mockup) into the game as js/title.js (CS-202, 2026-10-07). Run again after changing the mockup:
# python3 dev/ui/port-title.py. The mockup stays the place to iterate; this keeps the game's copy identical in look and sound.
import re, json
src = open('dev/ui/title.html').read()
css = src[src.index('<style>') + 7:src.index('</style>')]
body = src[src.index('<body>') + 6:src.index('<script type="importmap">')]
code = src[src.index('<script type="module">') + 22:src.rindex('</script>')]

def rep(s, a, b, n=1):
    assert s.count(a) == n, (a[:80], s.count(a)); return s.replace(a, b)

# ── CSS, scoped by the shadow root
css = css.replace(':root[data-accent="mint"] { --sig: #5ef0a8; } :root[data-accent="violet"] { --sig: #c7a2ff; }\n', '')
css = rep(css, ':root {', ':host {')
css = rep(css, 'html, body { margin: 0; height: 100%; background: #000; overflow: hidden; color: var(--t); font-family: "JetBrains Mono", monospace; }',
          ':host { position: fixed; inset: 0; z-index: 25; background: #000; overflow: hidden; color: var(--t); font-family: "JetBrains Mono", monospace; -webkit-user-select: none; user-select: none; }\n:host([hidden]) { display: none; }')
css = rep(css, 'canvas { display: block; width: 100%; height: 100%; }', 'canvas { display: block; width: 100%; height: 100%; position: absolute; inset: 0; }')

# ── the markup: the menu rows come from the game's own menu at runtime
body = re.sub(r'<div class="row on">.*?</div>(?=\n<span class="ps ps2">)', '<div id="rows"></div>', body, flags=re.S)
assert '<div id="rows"></div>' in body

# ── the code
for imp in re.findall(r'^import .*\n', code, flags=re.M): code = code.replace(imp, '')
code = rep(code, code[code.index('const Q = new URLSearchParams'):code.index('\n', code.index('const Q = new URLSearchParams'))], "const Q = new URLSearchParams(''), STILL = null, PROF = false;")
code = rep(code, "document.documentElement.dataset.accent = Q.get('accent') || 'white';\n", '')
# the ring to compare (Settings → Earth's ring on the equator), read once as the title starts
code = rep(code, "let RING = Q.get('ring') === 'eq' ? 'eq' : 'station';", "let RING = Settings.get('titleRing') ? 'eq' : 'station';")
code = code.replace('document.getElementById(', 'root.getElementById(').replace('document.querySelectorAll(', 'root.querySelectorAll(')
# input comes from the game's menu (Menu.onUi), not window listeners
start = code.index("addEventListener('keydown'"); end = code.index('\n', code.index("root.querySelectorAll('.term .row').forEach((r) => r.addEventListener('pointerenter'"))
code = code[:start] + "ui.again.addEventListener('pointerdown', (e) => { e.stopPropagation(); reset(); });" + code[end:]
code = rep(code, "addEventListener('resize', resize); resize();", "window.addEventListener('resize', resize); resize();")
# the loop runs only while the title shows
code = rep(code, "function frame(now) {", "function frame(now) {\n  if (!shown) { running = false; return; }")
code = rep(code, "  const outLines = [...ui.term.querySelectorAll('.dim, .row, .ps2')];", "  buildRows(); const outLines = [...ui.term.querySelectorAll('.dim, .row, .ps2')];")
tail = code[code.index("if (STILL === 'pluto')"):]
code = code[:code.index("if (STILL === 'pluto')")]
open('js/title.js', 'w').write(open('dev/ui/title-shell.js').read().replace('/*CSS*/', json.dumps(css)).replace('/*BODY*/', json.dumps(body)).replace('/*CODE*/', code))
print('js/title.js', len(open('js/title.js').read()) // 1024, 'KB')

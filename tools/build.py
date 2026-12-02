#!/usr/bin/env python3
"""Build the Scamboo Club artifact page (dist/artifact/index.html + image files).

The page fragment inlines the CSS (with fonts as data URIs) and every script, and
loads Three.js from the jsDelivr CDN through an import map (the site itself uses
the local copy in js/vendor/three). Run: python3 tools/build.py
"""
import base64, json, os, re, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'dist', 'artifact')
CLASSIC = ['js/vendor/preact.umd.js', 'js/vendor/hooks.umd.js', 'js/vendor/htm.umd.js', None,
           'js/core/data.js', 'js/club/chipdata.js', 'js/club/chip3d.js', 'js/core/engine.js', 'js/core/bots.js', 'js/i18n.js', 'js/i18n-club.js', 'js/i18n-v3.js', 'js/notes.js',
           'js/services.js', 'js/sound.js', 'js/club/content.js', 'js/club/characters.js', 'js/club/board3d.js', 'js/club/thoughts.js', 'js/club/showcase.js', 'js/club/explainer.js', 'js/ui/base.js', 'js/club/inworld.js', 'js/game/table.js', 'js/club/ui.js', 'js/app.js']
THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/'

def read(p):
    with open(os.path.join(ROOT, p), encoding='utf-8') as f:
        return f.read()

def css_inlined():
    css = read('css/club.css')
    def rep(m):
        with open(os.path.join(ROOT, m.group(1).replace('../', '')), 'rb') as f:
            return 'url("data:font/woff2;base64,%s")' % base64.b64encode(f.read()).decode('ascii')
    return re.sub(r'url\("(\.\./assets/fonts/[^"]+\.woff2)"\)', rep, css)

def main():
    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT)
    parts = ['<title>Scamboo Club</title>',
             '<meta name="claude:viewport-fit-sides" content="cover">',
             '<meta name="description" content="Explore a 3D neon club, meet six scammer characters, and sit down to play Scamboo!, the card game that teaches you to spot scams by thinking like a scammer.">',
             '<style>\n' + css_inlined() + '\n</style>',
             '<canvas id="club" aria-hidden="true"></canvas>\n<div id="bubbles" hidden></div>\n<div id="hover-label" hidden></div>',
             '<div id="ui"><p style="padding:1rem">Loading the Scamboo Club…</p></div>',
             '<div id="sr-polite" class="vh" aria-live="polite" aria-atomic="true"></div>\n<div id="sr-assertive" class="vh" aria-live="assertive" aria-atomic="true"></div>']
    for p in CLASSIC:
        if p is None:
            parts.append("<script>window.SB = window.SB || {}; window.SB.BUILD = 'artifact';</script>")
        else:
            parts.append('<script>/* %s */\n%s\n</script>' % (p, read(p).replace('</script', '<\\/script')))
    parts.append('<script>SB.app.boot();</script>')
    parts.append('<script type="importmap">%s</script>' % json.dumps({'imports': {'three': THREE_CDN + 'build/three.module.min.js', 'three/addons/': THREE_CDN + 'examples/jsm/'}}))
    parts.append('<script type="module">\n%s\n</script>' % read('js/club/scene.js').replace('</script', '<\\/script'))
    with open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(parts) + '\n')
    shutil.copytree(os.path.join(ROOT, 'assets', 'img'), os.path.join(OUT, 'assets', 'img'))
    print('dist/artifact/index.html  %.0f KB' % (os.path.getsize(os.path.join(OUT, 'index.html')) / 1024))

if __name__ == '__main__':
    main()

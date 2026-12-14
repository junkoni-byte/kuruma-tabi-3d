#!/usr/bin/env python3
"""ゲーム本体（kuruma3d）から、アプリに入れる web フォルダを作る。
three.js は CDN ではなく同梱の vendor/three を使うように import map を書きかえる。"""
import shutil, sys, os, re
src = sys.argv[1] if len(sys.argv) > 1 else '../kuruma3d'
cdn = sys.argv[2] if len(sys.argv) > 2 else None
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web')
shutil.rmtree(out, ignore_errors=True); os.makedirs(out)
for f in ['index.html','plus.js','drive.js','extra.js','real.js','rooms.js','human.js','car.js','ai_model.js']:
    shutil.copy(os.path.join(src, f), out)
for d in ['car','mh','tex','pet']:
    shutil.copytree(os.path.join(src, d), os.path.join(out, d))
if cdn:
    pre = 'https___cdn.jsdelivr.net_npm_three_0.170.0_'
    for f in os.listdir(cdn):
        if not f.startswith(pre): continue
        rel = f[len(pre):]
        rel = rel.replace('build_', 'build/', 1) if rel.startswith('build_') else 'examples/jsm/' + rel[len('examples_jsm_'):].replace('_', '/', 1)
        dst = os.path.join(out, 'vendor', 'three', rel); os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy(os.path.join(cdn, f), dst)
p = os.path.join(out, 'index.html'); h = open(p, encoding='utf-8').read()
h2 = h.replace('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js', './vendor/three/build/three.module.js') \
      .replace('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/', './vendor/three/examples/jsm/')
assert h2 != h, 'import map not found'
open(p, 'w', encoding='utf-8').write(h2)
print('web built:', out)

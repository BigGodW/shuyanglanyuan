# -*- coding: utf-8 -*-
"""把 public/decor 下的生成图重命名为语义化英文名，并压缩为 WebP。"""
import os
import glob
from PIL import Image

D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public', 'decor')

# 关键词 -> 语义化文件名
RULES = [
    ('幽兰盛开于岩石之上', 'hero-ink'),
    ('横幅背景_米白色宣纸底色', 'banner-soft'),
    ('兰花题材装饰背景图', 'section-orchid'),
    ('深色背景图', 'footer-ink'),
    ('兰花温室与兰园景致', 'garden-soft'),
    ('淡雅兰花横幅背景图', 'card-leaf'),
]

files = sorted(glob.glob(os.path.join(D, '*.png')))
if not files:
    raise SystemExit('no png found')

mapping = {}
for f in files:
    base = os.path.basename(f)
    for kw, name in RULES:
        if kw in base:
            mapping[f] = name
            break
    else:
        raise SystemExit('unmatched: ' + base)

# 先全部转 WebP（避免重名覆盖原始 png）
for f, name in mapping.items():
    im = Image.open(f).convert('RGB')
    w, h = im.size
    # 背景图最长边限制在 1920，控制体积
    maxw = 1920
    if w > maxw:
        im = im.resize((maxw, round(h * maxw / w)), Image.LANCZOS)
    out = os.path.join(D, name + '.webp')
    im.save(out, 'WEBP', quality=82, method=6)
    print('%s -> %s  (%dx%d, %.0f KB)' % (
        os.path.basename(f)[:20], name + '.webp', im.size[0], im.size[1],
        os.path.getsize(out) / 1024))

# 转换完成后再删除原 png
for f in mapping:
    os.remove(f)

print('\n--- 剩余文件 ---')
for p in sorted(glob.glob(os.path.join(D, '*'))):
    print('%-24s %8.0f KB' % (os.path.basename(p), os.path.getsize(p) / 1024))

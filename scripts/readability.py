# -*- coding: utf-8 -*-
"""前台可读性批量优化：
1) 低透明度正文对比度提升（40/45/50/55/60 -> 更高档位）
2) 过小字号（10px/11px）提升到 12px 以上
3) 11px -> 13px（xs 标尺放大后 text-xs 已是 13px）
仅处理前台文件，后台管理界面保持紧凑。
"""
import re
import io
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

FRONTEND = [
    'app/pages/index.vue',
    'app/pages/about.vue',
    'app/pages/contact.vue',
    'app/pages/login.vue',
    'app/pages/products.vue',
    'app/pages/news/index.vue',
    'app/pages/news/[id].vue',
    'app/pages/orchids/[id].vue',
    'app/components/PageBanner.vue',
    'app/components/SiteHeader.vue',
    'app/components/SiteFooter.vue',
]

# 透明度提升映射：旧值 -> 新值
ALPHA = {
    ('text-brand-800', '40'): ('text-brand-800', '62'),
    ('text-brand-800', '45'): ('text-brand-800', '65'),
    ('text-brand-800', '50'): ('text-brand-800', '70'),
    ('text-brand-800', '55'): ('text-brand-800', '74'),
    ('text-brand-800', '60'): ('text-brand-800', '78'),
    ('text-brand-900', '40'): ('text-brand-900', '62'),
    ('text-brand-900', '45'): ('text-brand-900', '65'),
    ('text-brand-900', '50'): ('text-brand-900', '72'),
    ('text-brand-100', '40'): ('text-brand-100', '62'),
    ('text-brand-100', '45'): ('text-brand-100', '66'),
    ('text-brand-100', '50'): ('text-brand-100', '70'),
}

# 极小字号提升
SIZE = [
    ('text-[10px]', 'text-xs'),
    ('text-[11px]', 'text-xs'),
    ('text-[12px]', 'text-sm'),
    ('text-[13px]', 'text-sm'),
]


def process(path):
    full = os.path.join(ROOT, path)
    with io.open(full, encoding='utf-8') as f:
        src = f.read()
    orig = src

    for (base, old), (nbase, new) in ALPHA.items():
        src = src.replace('%s/%s' % (base, old), '%s/%s' % (nbase, new))

    for old, new in SIZE:
        src = src.replace(old, new)

    if src != orig:
        with io.open(full, 'w', encoding='utf-8', newline='') as f:
            f.write(src)
        print('updated:', path)
    else:
        print('unchanged:', path)


for p in FRONTEND:
    if os.path.exists(os.path.join(ROOT, p)):
        process(p)
    else:
        print('MISSING:', p)

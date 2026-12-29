#!/usr/bin/env python3
"""產生 view/<作品編號>/index.html：觀賞模式（掛在牆上）的分享頁。

Messenger、臉書的爬蟲不跑 JavaScript，看不懂 view/?id=73，所以每件作品要有一個
自己的靜態頁放預覽標籤；真人打開會立刻轉到 view/?id=<編號>。
縮圖：有 view/og/<編號>.jpg（1200x630）就用它，沒有就用 gallery/thumbs/<編號>.png。

藝廊新增作品或改標題後跑一次：python3 gallery/scripts/build_view_share.py
"""
import html, json, struct, zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BASE = 'https://ileivoivm.github.io/inkField/'
data = json.loads((ROOT / 'gallery/recordings/index.json').read_text(encoding='utf-8'))
works = data if isinstance(data, list) else next(v for v in data.values() if isinstance(v, list))

n = 0
for w in works:
    wid = str(w['id'])
    if not wid.isdigit():
        continue
    og, thumb = ROOT / f'view/og/{wid}.jpg', ROOT / f'gallery/thumbs/{wid}.png'
    if og.exists():
        img, size, src = f'view/og/{wid}.jpg', (1200, 630), og
    elif thumb.exists():
        b = thumb.read_bytes()
        size = struct.unpack('>II', b[16:24]) if b[:4] == b'\x89PNG' else None
        img, src = f'gallery/thumbs/{wid}.png', thumb
    else:
        print('skip', wid, '(no image)')
        continue
    img = f'{BASE}{img}?v={zlib.crc32(src.read_bytes()):08x}'
    e = lambda s: html.escape(str(s), quote=True)
    title = e(f"{w.get('title') or 'untitled'} — {w.get('author') or 'anonymous'}")
    desc = e(f"inkField #{wid} · 照畫下的筆順重播 Replayed stroke by stroke · {w.get('date', '')}")
    dims = (f'<meta property="og:image:width" content="{size[0]}">\n'
            f'<meta property="og:image:height" content="{size[1]}">\n') if size else ''
    out = ROOT / f'view/{wid}/index.html'
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(f'''<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} — inkField</title>
<meta name="description" content="{desc}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="inkField">
<meta property="og:url" content="{BASE}view/{wid}/">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{img}">
{dims}<meta property="og:image:alt" content="{title}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{desc}">
<meta name="twitter:image" content="{img}">
<script>location.replace('../?id={wid}');</script>
</head>
<body style="font-family:sans-serif;background:#cfcfcd;text-align:center;padding:48px 24px">
<p><a href="../?id={wid}" style="color:#1b1b1a">{title}</a></p>
</body>
</html>
''', encoding='utf-8')
    n += 1
print(f'{n} pages')

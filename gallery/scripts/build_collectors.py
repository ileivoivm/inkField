#!/usr/bin/env python3
"""更新 gallery/recordings/collectors.json：哪幾件已被收藏、藏家是誰。

持有人從以太坊合約讀（ownerOf），名字從 OpenSea 每件作品的公開頁讀；沒設名字的只有錢包地址。
藏家轉手或改名後重跑一次：python3 gallery/scripts/build_collectors.py

NFT 編號和藝廊編號從第 9 件起就不一樣（MAP）。MAP 是 2026-12-29 用縮圖逐件比對出來的，不要照編號猜。
"""
import concurrent.futures, datetime, html, json, re, sys, urllib.request
from pathlib import Path

CONTRACT = '0x05fbbeccecb61f710e5b3907a68b28df21965a82'
OUT = Path(__file__).resolve().parents[1] / 'recordings/collectors.json'
RPC = ['https://ethereum-rpc.publicnode.com', 'https://eth.drpc.org', 'https://1rpc.io/eth']
MAP = {
    1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 69, 10: 11,
    11: 12, 12: 13, 13: 14, 14: 15, 15: 16, 16: 17, 17: 70, 18: 19, 19: 64, 20: 66,
    21: 22, 22: 23, 23: 24, 24: 25, 25: 26, 26: 27, 27: 28, 28: 29, 29: 30, 30: 31,
    31: 67, 32: 33, 33: 34, 34: 35, 35: 36, 36: 46, 37: 50, 38: 68, 39: 52, 40: 53,
    41: 54, 42: 55, 43: 56, 44: 57, 45: 58, 46: 59, 47: 71, 48: 61, 49: 62, 50: 63,
}  # NFT 編號: 藝廊編號


def get(url, data=None):
    h = {'User-Agent': 'Mozilla/5.0'}
    if data is not None:
        h['content-type'] = 'application/json'
    return urllib.request.urlopen(urllib.request.Request(url, data, h), timeout=20).read().decode('utf-8')


def owners():
    body = json.dumps([{'jsonrpc': '2.0', 'id': t, 'method': 'eth_call', 'params': [
        {'to': CONTRACT, 'data': f'0x6352211e{t:064x}'}, 'latest']} for t in MAP]).encode()
    for u in RPC:
        try:
            r = {x['id']: '0x' + x['result'][-40:] for x in json.loads(get(u, body))}
            if len(r) == len(MAP):
                return r
        except Exception as e:
            print('rpc', u, e, file=sys.stderr)
    sys.exit('讀不到鏈上資料，collectors.json 沒有更動')


def name(t):
    """回傳 (OpenSea 頁上的持有人地址或帳號頁, 顯示名字)；讀不到回 None。"""
    try:
        m = re.search(r'data-testid="owner">([^<]*)<', get(f'https://opensea.io/item/ethereum/{CONTRACT}/{t}'))
        return html.unescape(m[1]).strip() if m else None
    except Exception as e:
        print('opensea', t, e, file=sys.stderr)


own = owners()
with concurrent.futures.ThreadPoolExecutor(4) as ex:
    names = dict(zip(MAP, ex.map(name, MAP)))
old = json.loads(OUT.read_text(encoding='utf-8'))['items'] if OUT.exists() else {}
items = {}
for t, g in sorted(MAP.items(), key=lambda x: x[1]):
    n = names[t]
    if n is None:  # OpenSea 讀不到：同一位持有人就沿用舊名字
        o = old.get(str(g), {})
        n = o.get('name', '') if o.get('owner') == own[t] else ''
    elif re.fullmatch(r'0x[0-9a-fA-F]{4}(\.\.\.|…)[0-9a-fA-F]{4}', n):
        n = ''  # 沒設名字，OpenSea 顯示的是縮短的地址
    items[str(g)] = {'token': t, 'name': n, 'owner': own[t]}
OUT.write_text(json.dumps({'updated': datetime.date.today().isoformat(), 'contract': CONTRACT, 'items': items},
                          ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(len(items), '件，', len({i['owner'] for i in items.values()}), '位藏家，沒名字的', [g for g, i in items.items() if not i['name']])

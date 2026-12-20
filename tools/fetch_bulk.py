import json, os, sys, time, urllib.request, zlib

OUT = sys.argv[1] if len(sys.argv) > 1 else 'cdb-src'
os.makedirs(OUT, exist_ok=True)
H = {'User-Agent': 'NoctemTabletop/1.0 (card copy builder)', 'Accept': 'application/json'}


def get(url):
    for t in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=H), timeout=60) as r:
                return json.load(r)
        except Exception as e:
            print('  retry', url, e, flush=True)
            time.sleep(5 * (t + 1))
    raise SystemExit('Scryfall did not answer: ' + url)


def download(url, path):
    for t in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': H['User-Agent'], 'Accept': '*/*'}), timeout=300) as r, open(path, 'wb') as f:
                n = 0
                z = None
                while True:
                    b = r.read(1 << 20)
                    if not b:
                        break
                    if z is None:
                        z = zlib.decompressobj(16 + zlib.MAX_WBITS) if b[:2] == b'\x1f\x8b' else False
                    if z:
                        b = z.decompress(b)
                    f.write(b)
                    n += len(b)
                if z:
                    f.write(z.flush())
            print('  saved', os.path.basename(path), round(n / 1e6), 'MB', flush=True)
            return
        except Exception as e:
            print('  retry', url, e, flush=True)
            time.sleep(10 * (t + 1))
    raise SystemExit('Could not download ' + url)


bulk = {b['type']: b for b in get('https://api.scryfall.com/bulk-data')['data']}
for kind in ['oracle_cards', 'default_cards', 'rulings']:
    if kind not in bulk:
        raise SystemExit('Scryfall has no ' + kind + ' bulk file right now')
    print(kind, bulk[kind].get('updated_at', ''), flush=True)
    src = bulk[kind].get('download_uri') or bulk[kind].get('jsonl_download_uri')
    if not src:
        raise SystemExit('Scryfall lists no file for ' + kind)
    lines = '.jsonl' in src.split('?')[0]
    for old in (kind + '.json', kind + '.jsonl'):
        if os.path.exists(os.path.join(OUT, old)):
            os.remove(os.path.join(OUT, old))
    download(src, os.path.join(OUT, kind + ('.jsonl' if lines else '.json')))
json.dump(get('https://api.scryfall.com/sets')['data'], open(os.path.join(OUT, 'sets.json'), 'w'))
open(os.path.join(OUT, 'updated.txt'), 'w').write(bulk['default_cards'].get('updated_at', ''))
print('done', flush=True)

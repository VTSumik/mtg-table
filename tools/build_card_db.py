import json, os, sys, time, datetime, unicodedata

try:
    import ijson
except ImportError:
    ijson = None

SRC = sys.argv[1] if len(sys.argv) > 1 else 'cdb-src'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'db'
os.makedirs(OUT, exist_ok=True)


def items(name):
    path = os.path.join(SRC, name)
    lines = os.path.splitext(path)[0] + '.jsonl'
    if not os.path.exists(path) and os.path.exists(lines):
        with open(lines, encoding='utf-8') as f:
            for row in f:
                row = row.strip().rstrip(',')
                if row and row not in ('[', ']'):
                    yield json.loads(row)
        return
    if ijson:
        with open(path, 'rb') as f:
            for x in ijson.items(f, 'item', use_float=True):
                yield x
    else:
        with open(path, encoding='utf-8') as f:
            for x in json.load(f):
                yield x


RAR = {'common': 'c', 'uncommon': 'u', 'rare': 'r', 'mythic': 'm', 'special': 's', 'bonus': 'b'}
BORDER = {'black': 'b', 'white': 'w', 'borderless': 'l', 'silver': 's', 'gold': 'g', 'yellow': 'y'}
GAMES = {'paper': 1, 'arena': 2, 'mtgo': 4}
FIN = {'nonfoil': 1, 'foil': 2, 'etched': 4}
EFF = {'showcase': 1, 'extendedart': 2, 'etched': 4, 'inverted': 64}
LEG = {'legal': 'l', 'not_legal': 'n', 'banned': 'b', 'restricted': 'r'}
SKIP_LAYOUT = {'art_series'}


def ccol(cs):
    return ''.join(c for c in 'WUBRG' if c in (cs or []))


def cents(v):
    try:
        return int(round(float(v) * 100)) if v not in (None, '') else 0
    except (TypeError, ValueError):
        return 0


def oid_of(c):
    return c.get('oracle_id') or ((c.get('card_faces') or [{}])[0].get('oracle_id')) or ''


def bits(vals, table):
    n = 0
    for v in vals or []:
        n |= table.get(v, 0)
    return n


t0 = time.time()
formats = None
cards, index = [], {}
for c in items('oracle_cards.json'):
    if c.get('layout') in SKIP_LAYOUT or c.get('digital'):
        continue
    oid = oid_of(c)
    if not oid or oid in index:
        continue
    L = c.get('legalities') or {}
    if formats is None:
        formats = list(L.keys())
    faces = c.get('card_faces') or []
    fx = [[f.get('name', ''), f.get('mana_cost', ''), f.get('type_line', ''), f.get('oracle_text', ''), ccol(f.get('colors')), f.get('power', ''), f.get('toughness', ''), f.get('loyalty', ''), f.get('flavor_name', ''), f.get('defense', '')] for f in faces]
    text = c.get('oracle_text')
    if text is None:
        text = '\n//\n'.join(f.get('oracle_text', '') for f in faces)
    mana = c.get('mana_cost')
    if mana is None:
        mana = ' // '.join(f.get('mana_cost', '') for f in faces if f.get('mana_cost'))
    colors = c.get('colors')
    if colors is None:
        colors = sorted({x for f in faces for x in (f.get('colors') or [])})
    parts = [[p.get('id', ''), p.get('name', ''), p.get('component', ''), p.get('type_line', '')] for p in (c.get('all_parts') or []) if p.get('name') != c.get('name')]
    flags = (1 if c.get('reserved') else 0) | (2 if c.get('game_changer') else 0) | (4 if c.get('story_spotlight') else 0)
    index[oid] = len(cards)
    cards.append([
        c.get('name', ''), c.get('layout', ''), mana, c.get('cmc', 0) or 0, c.get('type_line') or ' // '.join(f.get('type_line', '') for f in faces),
        text, ccol(colors), ccol(c.get('color_identity')), '|'.join(c.get('keywords') or []),
        c.get('power', ''), c.get('toughness', ''), c.get('loyalty', ''),
        ''.join(LEG.get(L.get(k), 'n') for k in formats), bits(c.get('games'), GAMES), flags,
        c.get('edhrec_rank') or 0, ''.join(c.get('produced_mana') or []), fx or 0, parts or 0, oid, -1, c.get('defense', ''),
        c.get('id', '')
    ])
print('oracle cards', len(cards), round(time.time() - t0, 1), 's', flush=True)

prints, pidx, illus, artists, aidx = [], {}, {}, [], {}
xs = {}


def shard(oid):
    k = (oid or '')[:2].lower()
    return xs.setdefault(k, {'r': {}, 'f': {}}) if len(k) == 2 else None


games_union = [0] * len(cards)
for c in items('default_cards.json'):
    if c.get('layout') in SKIP_LAYOUT or c.get('digital'):
        continue
    oi = index.get(oid_of(c))
    if oi is None:
        continue
    il = c.get('illustration_id') or ((c.get('card_faces') or [{}])[0].get('illustration_id')) or c['id']
    if il not in illus:
        illus[il] = len(illus)
    a = c.get('artist') or ''
    if a not in aidx:
        aidx[a] = len(artists)
        artists.append(a)
    P = c.get('prices') or {}
    flav = c.get('flavor_name') or ((c.get('card_faces') or [{}])[0].get('flavor_name')) or ''
    eff = bits(c.get('frame_effects'), EFF) | (8 if c.get('full_art') else 0) | (16 if c.get('promo') else 0) | (32 if c.get('textless') else 0) | (128 if c.get('reprint') is False else 0) | (256 if c.get('variation') else 0)
    g = bits(c.get('games'), GAMES)
    games_union[oi] |= g
    pidx[c['id']] = len(prints)
    ft = c.get('flavor_text') or ''
    ff = [f.get('flavor_text') or '' for f in (c.get('card_faces') or [])]
    fl = ft or (ff if any(ff) else None)
    if fl:
        sh = shard(oid_of(c))
        if sh is not None:
            sh['f'][c['id']] = fl
    prints.append([
        oi, c['id'], c.get('set', ''), c.get('collector_number', ''), int((c.get('released_at') or '0000-00-00').replace('-', '')),
        RAR.get(c.get('rarity'), 'c'), aidx[a], bits(c.get('finishes'), FIN) or 1, BORDER.get(c.get('border_color'), 'b'),
        c.get('frame', ''), eff, illus[il], cents(P.get('usd')), cents(P.get('usd_foil')), cents(P.get('usd_etched')), flav, g,
        c.get('lang', 'en')
    ])
for i, card in enumerate(cards):
    card[20] = pidx.get(card[22], -1)
    if card[20] < 0:
        for j, p in enumerate(prints):
            if p[0] == i:
                card[20] = j
                break
    card[13] = card[13] | games_union[i]
    card.pop()
print('prints', len(prints), round(time.time() - t0, 1), 's', flush=True)

sets = []
for s in items('sets.json'):
    if s.get('digital'):
        continue
    sets.append([s.get('code', ''), s.get('name', ''), s.get('set_type', ''), (s.get('released_at') or ''), s.get('icon_svg_uri', ''), s.get('parent_set_code', ''), s.get('card_count', 0)])

if os.path.exists(os.path.join(SRC, 'rulings.json')) or os.path.exists(os.path.join(SRC, 'rulings.jsonl')):
    for r in items('rulings.json'):
        oi = index.get(r.get('oracle_id'))
        if oi is None:
            continue
        sh = shard(r.get('oracle_id'))
        if sh is not None:
            sh['r'].setdefault(r.get('oracle_id'), []).append([r.get('published_at', ''), r.get('source', ''), r.get('comment', '')])

meta = {'v': 1, 'built': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'), 'cards': len(cards), 'prints': len(prints), 'sets': len(sets), 'formats': formats or [], 'source': 'Scryfall bulk data'}
if os.path.exists(os.path.join(SRC, 'updated.txt')):
    meta['scryfall'] = open(os.path.join(SRC, 'updated.txt')).read().strip()


def dump(name, obj):
    path = os.path.join(OUT, name)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))
    print(name, round(os.path.getsize(path) / 1e6, 2), 'MB', flush=True)


dump('cards.json', {'v': 1, 'built': meta['built'], 'formats': meta['formats'], 'cards': cards})
dump('prints.json', {'v': 1, 'built': meta['built'], 'artists': artists, 'prints': prints})
dump('sets.json', {'v': 1, 'built': meta['built'], 'sets': sets})
NEXTRA = {'token', 'double_faced_token', 'emblem', 'planar', 'scheme', 'vanguard', 'augment', 'host'}


def nkey(n):
    return ' '.join(unicodedata.normalize('NFKC', n or '').lower().split())


def name_shards(cards, prints):
    names = {}
    for card in cards:
        pi = card[20]
        if pi is None or pi < 0:
            continue
        pid, ex = prints[pi][1], card[1] in NEXTRA
        for nm in [card[0], card[0].split(' // ')[0]] + [f[0] for f in (card[17] or [])]:
            k = nkey(nm)
            if k and (k not in names or (names[k][1] and not ex)):
                names[k] = (pid, ex)
    out = {}
    for k, (pid, ex) in names.items():
        out.setdefault(k[0] if 'a' <= k[0] <= 'z' else '_', {})[k] = pid
    return out


os.makedirs(os.path.join(OUT, 'n'), exist_ok=True)
nsh = name_shards(cards, prints)
nsize = 0
for ch in 'abcdefghijklmnopqrstuvwxyz_':
    path = os.path.join(OUT, 'n', ch + '.json')
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(nsh.get(ch, {}), f, ensure_ascii=False, separators=(',', ':'))
    nsize += os.path.getsize(path)
print('n/ 27 files', round(nsize / 1e6, 2), 'MB', flush=True)
os.makedirs(os.path.join(OUT, 'x'), exist_ok=True)
xsize = 0
for a in '0123456789abcdef':
    for b in '0123456789abcdef':
        path = os.path.join(OUT, 'x', a + b + '.json')
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(xs.get(a + b, {'r': {}, 'f': {}}), f, ensure_ascii=False, separators=(',', ':'))
        xsize += os.path.getsize(path)
print('x/ 256 files', round(xsize / 1e6, 2), 'MB', flush=True)
dump('meta.json', meta)
if len(cards) < 100 or len(prints) < 100:
    sys.exit('The card copy looks too small, so it was not kept')

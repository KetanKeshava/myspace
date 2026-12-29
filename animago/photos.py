"""Downloads the 120 test photos from iNaturalist, all public domain (CC0), and writes the list check.mjs reads.

python animago/photos.py folder
A name counts as right if it's the animal, something more specific, or a broader group it belongs to.
"""

import json
import pathlib
import sys
import requests
from names import ANI, LABELS, UP, wn

KINDS = {
    'fox': 'fox.n.01',
    'squirrel': 'squirrel.n.01',
    'butterfly': 'butterfly.n.01',
    'duck': 'duck.n.01',
    'eagle': 'eagle.n.01',
    'bear': 'bear.n.01',
    'bison': 'bison.n.01',
    'hare': 'hare.n.01',
    'flamingo': 'flamingo.n.01',
    'lion': 'lion.n.01',
    'elephant': 'elephant.n.01',
    'turtle': 'turtle.n.02',
    'frog': 'frog.n.01',
    'heron': 'heron.n.02',
    'cat': 'cat.n.01',
    'ladybug': 'ladybug.n.01',
    'zebra': 'zebra.n.01',
    'raccoon': 'raccoon.n.02',
    'deer': 'deer.n.01',
    'iguana': 'iguanid.n.01',
}
here, folder = pathlib.Path(__file__).parent, pathlib.Path(sys.argv[1]).absolute()
folder.mkdir(parents=True, exist_ok=True)
photos, urls = json.load(open(here / 'photos.json')), {}
for i in range(0, len(photos), 40):
    ids = ','.join(str(p['observation']) for p in photos[i : i + 40])
    for o in requests.get('https://api.inaturalist.org/v1/observations', params={'id': ids, 'per_page': 60}, timeout=30).json()['results']:
        urls |= {p['id']: p['url'].replace('square', 'medium') for p in o['photos']}
out = []
for p in photos:
    if p['photo'] not in urls:
        print('no longer there:', p['photo'])
        continue
    file = folder / f"{p['kind']}_{p['photo']}.jpg"
    if not file.exists():
        file.write_bytes(requests.get(urls[p['photo']], timeout=30).content)
    kind = wn.synset(KINDS[p['kind']])
    real = {j for j, i in enumerate(ANI) if kind in UP[i]}
    out.append({'file': str(file), 'truth': [n for n, _, m in LABELS if set(m) <= real or real <= set(m)]})
json.dump(out, open(folder / 'list.json', 'w'))
print(len(out), 'photos')

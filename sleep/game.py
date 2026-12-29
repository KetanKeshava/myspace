"""Writes the five nights the game uses, and the scores its page mentions.

    python sleep/game.py nights.csv predictions.npz src/data/nights.json
"""
import json, sys
import numpy as np, pandas as pd
from sklearn.metrics import cohen_kappa_score
from train import FROM_LAB

NIGHTS = {'hare': '1360686', 'fox': '8686948', 'badger': '5498603', 'stag': '8258170', 'owl': '2638030'}
BLOCK = 10  # half minutes in five minutes. The player answers in these, so the model does too.

def by_block(x): return np.concatenate([np.full(len(x[i:i + BLOCK]), np.bincount(x[i:i + BLOCK], minlength=4).argmax()) for i in range(0, len(x), BLOCK)])
def by_minute(x, how): return getattr(x.reshape(-1, 2), how)(1)

table, guesses = pd.read_csv(sys.argv[1], dtype={'person': str}), np.load(sys.argv[2])
table['lab'] = table.stage.map(FROM_LAB).fillna(-1).astype(int)
out = []
for name, person in NIGHTS.items():
    n = table[table.person == person].reset_index(drop=True); model = guesses[person].argmax(1)
    scored = np.where(n.lab >= 0)[0]; a = scored[0]; b = a + (scored[-1] + 1 - a) // BLOCK * BLOCK
    heart = n.heart_rate.interpolate(limit_direction='both').values[a:b]
    move = np.log(n.movement.where(n.readings > 50).interpolate(limit_direction='both').values[a:b] + 1e-3)
    move = np.clip((move - np.quantile(move, .1)) / 4.5, 0, 1)
    lost = by_minute((n.readings.values <= 50)[a:b], 'all')
    lab, model = n.lab.values[a:b], by_block(model[a:b]); ok = lab >= 0
    out.append({'id': name, 'heart': by_minute(heart, 'mean').round().astype(int).tolist(), 'move': np.where(lost, -1, (by_minute(move, 'max') * 99).round()).astype(int).tolist(),  # -1 is a gap in the recording
               
                'lab': ''.join('-' if s < 0 else str(s) for s in lab), 'model': ''.join(map(str, model[::BLOCK]))})
    print(f'{name:7}{len(lab) / 120:.1f} h  model {(lab == model)[ok].mean():.0%}  best possible {(lab == by_block(np.maximum(lab, 0)))[ok].mean():.0%}  all light {(lab == 1)[ok].mean():.0%}')
lab = table.lab.values; model = np.concatenate([guesses[p].argmax(1) for p in sorted(table.person.unique())]); ok = lab >= 0
found = [float(((model == s) & (lab == s)).sum() / (lab == s).sum()) for s in range(4)]
json.dump({'overall': {'agrees': round(float((lab == model)[ok].mean()), 3), 'light': round(float((lab == 1)[ok].mean()), 3), 'kappa': round(float(cohen_kappa_score(lab[ok], model[ok])), 2), 'found': [round(f, 2) for f in found]}, 'nights': out}, open(sys.argv[3], 'w'), separators=(',', ':'))

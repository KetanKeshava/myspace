"""Builds notebook.ipynb from features.py's table and train.py's own code, so the two never drift apart.

    python sleep/kaggle/make_notebook.py
"""
import os, re
import nbformat as nb
here = os.path.dirname(os.path.abspath(__file__))
train = open(f'{here}/../train.py').read()
part = lambda start, end: train[train.index(start):train.index(end)].strip()
md, code = nb.v4.new_markdown_cell, nb.v4.new_code_cell
cells = [
md('''# Reading sleep stages from a watch

A sleep lab uses electrodes on the scalp to tell light sleep from deep sleep and REM. A watch only knows two things: how much the arm moves, and how fast the heart beats. **How much of the night can you recover from those two?**

This notebook trains a small neural network on 31 real nights, and measures it the hard way: every night is scored by a model that never saw that person. There's also [a game where you can try to beat it](https://ketankeshav.in/sleep-game/).

**Contents**
1. The data, and one night drawn out
2. Turning a night into signals
3. The model
4. Scoring each person with a model that never met them
5. Where it goes wrong
6. What I'd try next'''),
code('''import glob
from multiprocessing import Pool
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import torch
import torch.nn as nn
from sklearn.metrics import cohen_kappa_score, confusion_matrix

path = (glob.glob('/kaggle/input/**/nights.csv', recursive=True) + glob.glob('nights.csv'))[0]
table = pd.read_csv(path, dtype={'person': str})
print(f'{table.person.nunique()} people, {len(table):,} half minutes, {len(table) / 120:.0f} hours of sleep')
table.head()'''),
md('''## 1. The data

Each row is 30 seconds of one night. `stage` is what the lab decided: 0 awake, 1 and 2 light sleep, 3 deep sleep, 5 REM. A -1 means the lab didn't score it. A 4 appears in a few nights without an explanation in the source; under the older scoring rules it meant the deepest sleep, so I treat it as deep.

Let's draw one night. It's a good exercise to look at the top two lines and guess the third.'''),
code(part("STAGES = ", "SEEDS = ") + '''
COLORS = ['#cd8d18', '#3ea9ce', '#5662ca', '#b73c59']
ROWS = [3, 1, 0, 2]  # awake at the top, then REM, light and deep

def draw(person, *lines):
    night = table[table.person == person]; hours = night.epoch / 120
    fig, axes = plt.subplots(2 + len(lines), 1, figsize=(12, 3.2 + 1.7 * len(lines)), sharex=True, constrained_layout=True)
    axes[0].plot(hours, night.heart_rate, color='#333333', lw=1.2); axes[0].set_ylabel('Heart rate')
    axes[1].bar(hours, night.movement, width=1 / 120, color='#333333'); axes[1].set_yscale('log'); axes[1].set_ylabel('Movement')
    for ax, (name, stages) in zip(axes[2:], lines):
        for s in range(4): ax.bar(hours[stages == s], .72, width=1 / 119, bottom=ROWS[s] - .36, color=COLORS[s])
        ax.set_yticks(ROWS, STAGES); ax.set_ylabel(name)
    for ax in axes: ax.spines[['top', 'right']].set_visible(False)
    axes[-1].set_xlabel('Hours into the recording'); plt.show()

lab_of = lambda person: table[table.person == person].stage.map(FROM_LAB).fillna(-1).astype(int).values
draw('2638030', ('Sleep lab', lab_of('2638030')))'''),
md('''How the time splits up matters, because it sets the score to beat. Light sleep is more than half of it, so a model that always says "light" already looks half right.'''),
code('''stages = table.stage.map(FROM_LAB).dropna().astype(int)
share = stages.value_counts(normalize=True).sort_index(); share.index = STAGES
share.map('{:.1%}'.format).to_frame('share of the night')'''),
md('''## 2. Turning a night into signals

Two ideas do most of the work:

- **Compare people with themselves.** One person's resting heart rate is another's sprint, so heart rate is centred and scaled within each night.
- **Give it context.** A heart rate of 60 means little alone. Is it lower than the last half hour? Is it steady or jumpy? The model also gets how far into the night it is, because deep sleep comes early and REM comes late.'''),
code(part('def signals', 'class Net')),
md('''## 3. The model

A small one-dimensional convolutional network. Each layer looks twice as far as the one before, so the last sees roughly an hour either side of the half minute it's judging. With only 31 nights, a bigger network would just memorize them.'''),
code(part('class Net', 'def fit') + '''

print(f'{sum(p.numel() for p in Net().parameters()):,} parameters')'''),
code(part('def fit', 'def held_out')),
md('''## 4. Scoring each person with a model that never met them

This is the part that's easy to get wrong. If half minutes are shuffled into training and test sets, neighbors from the same night land on both sides and the score looks wonderful. It isn't.

So: 31 rounds. In each, one person is held out, the model learns from the other 30, and it's scored on the one it never saw. To keep this quick, each round trains one network. The version in the game averages three.'''),
code(part('def held_out', "if __name__") + '''

nights = {p: signals(n) for p, n in table.groupby('person')}
with Pool() as pool: guesses = dict(pool.imap_unordered(held_out, [(p, nights, 1) for p in nights]))

lab = np.concatenate([nights[p][1] for p in nights]); model = np.concatenate([guesses[p].argmax(1) for p in nights])
scored = lab >= 0
print(f'Agrees with the lab   {(lab == model)[scored].mean():.1%}')
print(f'Always saying light   {(lab == 1)[scored].mean():.1%}')
print(f"Cohen's kappa         {cohen_kappa_score(lab[scored], model[scored]):.3f}")'''),
md('''## 5. Where it goes wrong

Read each row as "when the lab said this, the model said...".'''),
code('''grid = confusion_matrix(lab[scored], model[scored], normalize='true')
fig, ax = plt.subplots(figsize=(5.2, 4.6), constrained_layout=True)
ax.imshow(grid, cmap='Blues', vmin=0, vmax=1)
for i in range(4):
    for j in range(4): ax.text(j, i, f'{grid[i, j]:.0%}', ha='center', va='center', color='white' if grid[i, j] > .5 else '#222222')
ax.set_xticks(range(4), STAGES); ax.set_yticks(range(4), STAGES); ax.set_xlabel('Model'); ax.set_ylabel('Sleep lab'); plt.show()'''),
md('''Being awake is the hardest thing to spot, because lying still with your eyes open looks a lot like light sleep from the wrist.

The average also hides how different people are. Most nights are read well, but two do worse than always saying "light". The line under the chart shows how much of the lowest one the watch missed.'''),
code('''each = pd.Series({p: (nights[p][1] == guesses[p].argmax(1))[nights[p][1] >= 0].mean() for p in nights}).sort_values()
fig, ax = plt.subplots(figsize=(7, 7), constrained_layout=True)
ax.barh(each.index, each, height=.7, color='#5662ca'); ax.axvline((lab == 1)[scored].mean(), color='#333333', lw=1, ls='--')
ax.text((lab == 1)[scored].mean() + .005, -1.6, 'always "light"', fontsize=9); ax.set_xlabel('Agreement with the lab, one bar per person'); ax.spines[['top', 'right']].set_visible(False); plt.show()

gone = table.assign(gone=table.movement.isna() | table.heart_rate.isna()).groupby('person').gone.mean()
print(f'Lowest: {each.index[0]} at {each.iloc[0]:.0%}, with {gone[each.index[0]]:.0%} of its half minutes missing a signal')'''),
code('''draw('2638030', ('Sleep lab', lab_of('2638030')), ('Model', guesses['2638030'].argmax(1)))'''),
md('''## 6. What I'd try next

- **Learn from the raw accelerometer**, not half-minute averages. Breathing moves the wrist very slightly, and that's lost here.
- **Pretrain on a larger set of nights** and fine-tune on these.
- **Say "I don't know".** The model's own confidence is right there in the probabilities, and an honest gap is more useful than a wrong stage.

This is a personal project and isn't medical advice.

### Data and credit

This notebook contains information from [Motion and heart rate from a wrist-worn wearable and labeled sleep from polysomnography](https://physionet.org/content/sleep-accel/1.0.0/), which is made available under the [ODC Attribution License](https://opendatacommons.org/licenses/by/1-0/).

- Walch, O. (2019). *Motion and heart rate from a wrist-worn wearable and labeled sleep from polysomnography* (version 1.0.0). PhysioNet. https://doi.org/10.13026/hmhs-py35
- Walch, O., Huang, Y., Forger, D., Goldstein, C. (2019). Sleep stage prediction with raw acceleration and photoplethysmography heart rate data derived from a consumer wearable device. *Sleep*. https://doi.org/10.1093/sleep/zsz180'''),
]
for i, c in enumerate(cells): c.id = f'cell-{i}'
book = nb.v4.new_notebook(cells=cells, metadata={'kernelspec': {'name': 'python3', 'display_name': 'Python 3', 'language': 'python'}, 'language_info': {'name': 'python'}})
nb.write(book, f'{here}/notebook.ipynb')

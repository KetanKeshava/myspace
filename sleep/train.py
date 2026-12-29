"""Trains the model and scores every night with copies that never saw it.

    python sleep/train.py nights.csv predictions.npz
"""
import sys
from multiprocessing import Pool
import numpy as np, pandas as pd, torch, torch.nn as nn

STAGES = ['Wake', 'Light', 'Deep', 'REM']
FROM_LAB = {0: 0, 1: 1, 2: 1, 3: 2, 4: 2, 5: 3}  # N1 and N2 are light sleep, N3 is deep
SEEDS = 3

def signals(night):
    """Seventeen views of one night. Heart rate is compared with the person's own, because everyone's is different."""
    fill = lambda s: s.interpolate(limit_direction='both').fillna(s.median()).fillna(0)
    around = lambda s, width, how: getattr(s.rolling(width, center=True, min_periods=1), how)().fillna(0)
    night = night.reset_index(drop=True)
    heart = fill(night.heart_rate)
    heart = (heart - heart.median()) / max(heart.quantile(.9) - heart.quantile(.1), 4)
    jitter = np.log1p(night.heart_rate_sd.fillna(night.heart_rate_sd.median()))
    move = fill(np.log(night.movement.where(night.readings > 50) + 1e-3)); move -= move.quantile(.2)
    turn = np.log1p(fill(night.arm_angle).diff().abs().fillna(0))
    restless = (move > move.median() + 1).astype(float)
    hours = pd.Series(np.arange(len(night)) / 960)
    views = [heart, around(heart, 11, 'mean') - around(heart, 61, 'mean'), around(heart, 5, 'mean'), around(heart, 21, 'std'), heart - around(heart, 11, 'median'),
             jitter - 1, around(jitter, 11, 'mean') - around(jitter, 81, 'mean'),
             move, around(move, 9, 'max'), around(move, 31, 'mean'), turn, np.log1p(night.arm_angle_sd.fillna(0)), around(restless, 41, 'mean'),
             hours, np.cos(2 * np.pi * hours * 8 / 1.5), np.sin(2 * np.pi * hours * 8 / 1.5),  # sleep runs in cycles of about 90 minutes
             (night.readings < 50).astype(float)]
    return np.nan_to_num(np.stack(views).astype('float32')), night.stage.map(FROM_LAB).fillna(-1).astype(int).values

class Net(nn.Module):
    """Reads each half minute, then looks further and further out, to about an hour either side."""
    def __init__(self, views=17, width=40):
        super().__init__()
        self.first = nn.Conv1d(views, width, 5, padding=2)
        self.wider = nn.ModuleList(nn.Conv1d(width, width, 5, padding=2 * d, dilation=d) for d in (1, 2, 4, 8, 16, 32))
        self.norms = nn.ModuleList(nn.GroupNorm(4, width) for _ in self.wider)
        self.drop, self.last = nn.Dropout(.3), nn.Conv1d(width, len(STAGES), 1)
    def forward(self, x):
        h = torch.relu(self.first(x))
        for conv, norm in zip(self.wider, self.norms): h = h + self.drop(torch.relu(conv(norm(h))))
        return self.last(self.drop(h)).transpose(1, 2)

def fit(nights, seed, steps=260, crop=480):
    torch.manual_seed(seed); pick = np.random.default_rng(seed)
    longest = max(len(y) for _, y in nights)
    X, Y = torch.zeros(len(nights), 17, longest), torch.full((len(nights), longest), -1)
    for i, (x, y) in enumerate(nights): X[i, :, :len(y)] = torch.tensor(x); Y[i, :len(y)] = torch.tensor(y)
    seen = torch.bincount(Y[Y >= 0], minlength=4).float(); weight = (seen.sum() / seen) ** .4; weight /= weight.mean()
    net = Net(); best = torch.optim.AdamW(net.parameters(), 3e-3, weight_decay=2e-2); rate = torch.optim.lr_scheduler.OneCycleLR(best, 5e-3, steps)
    for _ in range(steps):
        rows, at = torch.tensor(pick.choice(len(nights), 10, replace=False)), pick.integers(0, max(1, longest - crop))
        x, y = X[rows][:, :, at:at + crop], Y[rows][:, at:at + crop]
        x = x + torch.randn(len(rows), 17, 1) * .12 + torch.randn_like(x) * .12
        loss = nn.functional.cross_entropy(net(x).reshape(-1, 4), y.reshape(-1), weight=weight, ignore_index=-1, label_smoothing=.05)
        best.zero_grad(); loss.backward(); nn.utils.clip_grad_norm_(net.parameters(), 1); best.step(); rate.step()
    return net.eval()

def held_out(job):
    """Learns from every other night, then scores this one."""
    torch.set_num_threads(1); person, nights, seeds = job
    others, x = [v for k, v in nights.items() if k != person], torch.tensor(nights[person][0])[None]
    nets = [fit(others, seed) for seed in range(seeds)]
    with torch.no_grad(): return person, sum(torch.softmax(net(x), -1)[0].numpy() for net in nets) / seeds

if __name__ == '__main__':
    from sklearn.metrics import cohen_kappa_score, confusion_matrix
    table = pd.read_csv(sys.argv[1], dtype={'person': str})
    nights = {p: signals(n) for p, n in table.groupby('person')}
    with Pool() as pool: guesses = dict(pool.imap_unordered(held_out, [(p, nights, SEEDS) for p in nights]))
    np.savez(sys.argv[2], **guesses)
    lab, model = np.concatenate([nights[p][1] for p in nights]), np.concatenate([guesses[p].argmax(1) for p in nights])
    scored = lab >= 0; lab, model = lab[scored], model[scored]
    print(f'Agrees with the lab on {(lab == model).mean():.1%} of {len(lab):,} half minutes. Kappa {cohen_kappa_score(lab, model):.3f}. Always saying light: {(lab == 1).mean():.1%}.')
    print(pd.DataFrame(confusion_matrix(lab, model, normalize='true').round(2), STAGES, STAGES))

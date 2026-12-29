"""Turns the raw recordings into one row for every half minute of every night.

    python sleep/features.py path/to/sleep-accel nights.csv

The recordings: https://physionet.org/content/sleep-accel/1.0.0/
"""
import glob, os, sys
from multiprocessing import Pool
import numpy as np, pandas as pd

HALF_MINUTE = 30

def night(path):
    folder, person = os.path.dirname(os.path.dirname(path)), os.path.basename(path).split('_')[0]
    labels = np.loadtxt(path)
    heart = pd.read_csv(f'{folder}/heart_rate/{person}_heartrate.txt', header=None).values
    motion = pd.read_csv(f'{folder}/motion/{person}_acceleration.txt', header=None, sep=' ').values
    heart, motion = heart[np.argsort(heart[:, 0])], motion[np.argsort(motion[:, 0])]
    n, start = len(labels), labels[0, 0]

    # How much each reading differs from the one before it, and how the arm is tilted.
    change = np.minimum(np.linalg.norm(np.diff(motion[:, 1:], axis=0), axis=1), 2)
    tilt = np.degrees(np.arctan2(motion[1:, 3], np.hypot(motion[1:, 1], motion[1:, 2])))
    epoch = np.floor((motion[1:, 0] - start) / HALF_MINUTE).astype(int)
    keep = (epoch >= 0) & (epoch < n)
    epoch, change, tilt = epoch[keep], change[keep], tilt[keep]
    readings = np.bincount(epoch, minlength=n)
    arm = pd.Series(tilt).groupby(epoch).agg(['median', 'std']).reindex(range(n))

    # The watch reports a heart rate every few seconds, so each half minute borrows 15 seconds from either side.
    beats = [heart[(heart[:, 0] >= start + i * HALF_MINUTE - 15) & (heart[:, 0] < start + i * HALF_MINUTE + 45), 1] for i in range(n)]
    return pd.DataFrame({
        'person': person, 'epoch': range(n), 'stage': labels[:, 1].astype(int),
        'movement': np.where(readings, np.bincount(epoch, change, minlength=n) / np.maximum(readings, 1), np.nan),
        'readings': readings, 'arm_angle': arm['median'].values, 'arm_angle_sd': arm['std'].values,
        'heart_rate': [b.mean() if len(b) else np.nan for b in beats], 'heart_rate_sd': [b.std() if len(b) else np.nan for b in beats],
    })

if __name__ == '__main__':
    source, out = sys.argv[1:3]
    with Pool() as pool:
        table = pd.concat(pool.map(night, sorted(glob.glob(f'{source}/labels/*_labeled_sleep.txt'))))
    table.round({'movement': 5, 'arm_angle': 2, 'arm_angle_sd': 3, 'heart_rate': 2, 'heart_rate_sd': 3}).to_csv(out, index=False)
    print(f'{len(table):,} half minutes from {table.person.nunique()} nights')

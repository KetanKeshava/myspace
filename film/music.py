"""Plays the tune and the noises under each film. All of it is worked out here: plucked strings, paper, footsteps. No samples.
python3 film/music.py drone cues.json out.wav"""
import json, sys, wave
import numpy as np
R = 44100; rng = np.random.default_rng(11)
name, sheet, path = sys.argv[1:4]
film = json.load(open(sheet)); length = film['length']; N = int(R * length)
dry = np.zeros((N, 2)); wet = np.zeros((N, 2))
def put(t, x, gain, side=0.0, room=0.25):
    a = int(max(0, t) * R); x = x[:max(0, N - a)] * gain; two = np.stack([x * min(1, 1 - side), x * min(1, 1 + side)], 1); dry[a:a + len(x)] += two; wet[a:a + len(x)] += two * room
span = lambda s: np.arange(int(R * s)) / R
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
strings = {}
def pluck(n, long=1.6, soft=0.5, ring=0.996):
    """A string: a burst of noise going round a loop, losing its edge each time."""
    key = (n, long, soft, int(rng.integers(3)))
    if key not in strings:
        f = hz(n); p = int(R / f); x = rng.uniform(-1, 1, p)
        for _ in range(int(1 + soft * 6)): x = 0.5 * (x + np.roll(x, 1))
        x -= x.mean(); rounds = [x]
        for _ in range(int(long * f) + 2): x = ring * 0.5 * (x + np.roll(x, 1)); rounds.append(x)
        y = np.concatenate(rounds); # Averaging neighbors makes each round half a sample longer.
        t = np.arange(int(long * R)) * (f * (p + 0.5)) / R; y = np.interp(t, np.arange(len(y)), y); y /= np.abs(y).max() + 1e-9
        strings[key] = y * np.minimum(1, (long - span(long)[:len(y)]) / 0.08) * np.minimum(1, np.arange(len(y)) / 40)
    return strings[key]
def noise(s, dull=1):
    x = rng.standard_normal(int(R * s)); return np.convolve(x, np.ones(dull) / dull, 'same')
def bell(n, s=1.4):
    t = span(s); f = hz(n); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 3.5) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 7)) * np.minimum(1, t * 900)
def square(n, s, duty=0.25): t = span(s); return np.where((t * hz(n)) % 1 < duty, 1.0, -1.0) * np.minimum(1, t * 400) * np.minimum(1, (s - t) * 60)
def bump(f0, f1, s, k): t = span(s); return np.sin(2 * np.pi * (f1 * t + (f0 - f1) * (1 - np.exp(-t * k)) / k)) * np.exp(-t * 4 / s) * np.minimum(1, t * 800)

# The noises. Each is made fresh, so no two are quite the same.
def paper(): s = 0.16 + rng.uniform(0, 0.08); x = noise(s, 3); return x * np.minimum(1, span(s) * 60) * np.exp(-span(s) * 24)
def scratch():
    s = 0.42; t = span(s); x = np.diff(noise(s, 2), prepend=0); return x * (0.35 + 0.65 * np.abs(np.sin(2 * np.pi * (6.5 * t + 0.6 * np.sin(9 * t))))) * np.minimum(1, (s - t) * 20)
def creak(): s = 0.4; t = span(s); f = 190 + 120 * t / s + 18 * np.sin(40 * t); return np.sign(np.sin(2 * np.pi * np.cumsum(f) / R)) * (np.sin(2 * np.pi * 34 * t) > 0.2) * np.sin(np.pi * t / s) * 0.4
def quack():
    out = []
    for s in (0.17, 0.05, 0.2): t = span(s); f = 230 - 60 * t / s; w = 2 * np.pi * np.cumsum(f) / R; x = sum(np.sin(w * k) / k * np.exp(-((k * f - 1150) / 520) ** 2) * 4 + np.sin(w * k) / k * 0.2 for k in range(1, 14)); out.append(x * np.sin(np.pi * t / s) ** 0.6 * (0 if s == 0.05 else 0.5))
    return np.concatenate(out)
def rewind(): s = 1.4; t = span(s); f = 500 + 1500 * (t / s) + 260 * np.sin(2 * np.pi * 11 * t); return (np.sin(2 * np.pi * np.cumsum(f) / R) * 0.35 + noise(s, 2) * 0.25) * np.minimum(1, t * 12) * np.minimum(1, (s - t) * 9)
def hum(s): t = span(s); f = 116 + 5 * np.sin(2 * np.pi * 0.7 * t) + 3 * np.sin(2 * np.pi * 1.9 * t); w = 2 * np.pi * np.cumsum(f) / R; return sum(np.sin(w * k + k) / k ** 1.3 for k in range(1, 7)) * (0.72 + 0.28 * np.sin(2 * np.pi * 23 * t)) * np.minimum(1, t * 3) * np.minimum(1, (s - t) * 3)
def buzz(): t = span(0.5); return np.sign(np.sin(2 * np.pi * 150 * t)) * (np.sin(2 * np.pi * 4 * t) > 0) * 0.5
def splash(): t = span(0.8); return noise(0.8, 5) * np.exp(-t * 6) * np.minimum(1, t * 40) + 0.5 * bump(500, 120, 0.8, 9)
def knock(): return bump(420, 210, 0.09, 40) + 0.5 * noise(0.09, 7) * np.exp(-span(0.09) * 60)
def click(): # A shutter: open, shut.
    x = np.zeros(int(R * 0.13)); a = noise(0.03, 2) * np.exp(-span(0.03) * 160); x[:len(a)] += a; b = int(R * 0.07); x[b:b + len(a)] += a * 0.7; return x
def chirp(): # A squirrel with something to say.
    out = []
    for k in range(int(rng.integers(3, 5))): t = span(0.055); f = 2300 + 900 * np.sin(np.pi * t / 0.055) - 90 * k; out += [np.sin(2 * np.pi * np.cumsum(f) / R) * np.sin(np.pi * t / 0.055), np.zeros(int(R * 0.035))]
    return np.concatenate(out)
def squawk():
    s = 0.42; t = span(s); f = (760 + 380 * np.sin(np.pi * t / s) ** 0.7 + 30 * np.sin(2 * np.pi * 47 * t)) * (1 - 0.25 * t / s); w = 2 * np.pi * np.cumsum(f) / R; return (sum(np.sin(w * k) / k ** 0.8 for k in range(1, 7)) * 0.4 + noise(s, 3) * 0.35) * (0.62 + 0.38 * np.sin(2 * np.pi * 62 * t)) * np.sin(np.pi * t / s) ** 0.5
def snore(): s = 1.3; t = span(s); return (noise(s, 26) * 2.2 * (0.55 + 0.45 * np.sign(np.sin(2 * np.pi * (31 - 6 * t) * t))) + 0.2 * np.sin(2 * np.pi * 74 * t)) * np.sin(np.pi * t / s) ** 2
def whoosh(): s = 0.5; t = span(s); return noise(s, 7) * np.sin(np.pi * t / s) ** 2
sounds = {'knock': lambda: (knock(), 0.4), 'click': lambda: (click(), 0.4), 'chirp': lambda: (chirp(), 0.075), 'squawk': lambda: (squawk(), 0.13), 'snore': lambda: (snore(), 0.24), 'whoosh': lambda: (whoosh(), 0.3), 'slap': lambda: (paper(), 0.34), 'paper': lambda: (paper(), 0.5), 'scratch': lambda: (scratch(), 0.12), 'step': lambda: (bump(150, 70, 0.09, 40) + 0.3 * noise(0.09, 6) * np.exp(-span(0.09) * 50), 0.13), 'thud': lambda: (bump(170, 58, 0.26, 26) + 0.4 * noise(0.26, 9) * np.exp(-span(0.26) * 30), 0.42), 'stamp': lambda: (bump(210, 52, 0.3, 24) + 0.6 * noise(0.3, 4) * np.exp(-span(0.3) * 40), 0.5),
  'pop': lambda: (bump(320, 860, 0.11, 22), 0.22), 'tick': lambda: (bump(1500, 1100, 0.045, 60), 0.12), 'ding': lambda: (bell(88), 0.13), 'beep': lambda: (np.sin(2 * np.pi * 1318 * span(0.12)) * np.minimum(1, span(0.12) * 300) * np.minimum(1, (0.12 - span(0.12)) * 200), 0.085), 'drip': lambda: (bump(500, 1250, 0.13, 14), 0.2), 'creak': lambda: (creak(), 0.13), 'quack': lambda: (quack(), 0.26), 'rewind': lambda: (rewind(), 0.17), 'buzz': lambda: (buzz(), 0.07), 'splash': lambda: (splash(), 0.36)}
for t, kind, *more in film['cues']:
    x, gain = (hum(more[0]), 0.03) if kind == 'hum' else sounds[kind](); put(t, x, gain * (1 if kind == 'hum' else rng.uniform(0.82, 1.12)), rng.uniform(-0.25, 0.25), 0.3)

# The tune. Each part is [from, to, how, chords], and it stops when the story does.
G, Em, Cc, D, Am = (43, [55, 59, 62, 67]), (40, [55, 59, 64, 67]), (36, [55, 60, 64, 67]), (38, [54, 57, 62, 66]), (45, [57, 60, 64, 69])
Bb = (46, [58, 62, 65, 70])
F, Dm, E = (41, [57, 60, 65, 69]), (38, [57, 62, 65, 69]), (40, [56, 59, 64, 68])
parts = {
  'drone': (112, [(0.4, 6.3, 'wonder', [G, Em, Am, D]), (6.5, 10.7, 'plod', [Em, Em, Am, D]), (11, 15.1, 'wonder', [Em, Am]), (18.3, 23.4, 'build', [G, Cc, Em, D]), (23.6, 46.4, 'full', [G, Em, Cc, D, G, Em, Am, D]), (46.6, 49.8, 'home', [Cc, D])], G, [[(0, 71), (1, 74), (1.5, 76), (2.5, 74)], [(0, 71), (1.5, 67), (2, 69), (3, 71)], [(0, 72), (1, 76), (2, 79), (3, 76)], [(0, 74), (1.5, 73), (2, 74)], [(0, 71), (0.5, 74), (1, 79), (2.5, 78)], [(0, 76), (1, 74), (2, 71)], [(0, 72), (1, 71), (1.5, 72), (2, 76), (3, 72)], [(0, 74), (2, 69), (3, 66)]]),
  'ticketdude': (118, [(0.3, 8.8, 'plod', [Am, Am, Dm, E]), (14.3, 22.6, 'full', [Cc, Am, F, G]), (22.8, 30.4, 'full', [Cc, G, Am, F]), (30.6, 33, 'wonder', [Am, E]), (33.9, 48.4, 'full', [Cc, Am, F, G, Cc, G, F, G]), (48.6, 51.4, 'home', [F, G])], Cc, [[(0, 76), (0.5, 79), (1.5, 76), (2, 72), (3, 74)], [(0, 76), (1, 72), (1.5, 74), (2.5, 69)], [(0, 72), (1, 77), (2, 76), (2.5, 74), (3, 72)], [(0, 74), (1.5, 71), (2, 74), (3, 79)], [(0, 76), (1, 79), (1.5, 81), (2.5, 79)], [(0, 74), (1, 71), (2, 74)], [(0, 72), (0.5, 69), (1, 72), (2, 77), (3, 76)], [(0, 74), (1, 76), (1.5, 74), (2, 71)]]),
  # Theo's console plays the first bars. The strings don't start until he's outdoors.
  'animago': (126, [(0.2, 8.3, 'chip', [F, Dm, Bb, Cc]), (14.3, 16, 'build', [F]), (18, 24.4, 'full', [F, Cc, Dm, Bb]), (24.6, 29.2, 'plod', [Dm, Dm, Bb, Cc]), (29.4, 36.3, 'full', [Bb, Cc, F, Dm]), (36.8, 41.6, 'wonder', [Bb, F]), (43.3, 52.6, 'full', [F, Dm, Bb, Cc]), (52.8, 55.2, 'home', [Bb])], F, [[(0, 72), (0.5, 77), (1.5, 81), (2.5, 79), (3, 77)], [(0, 79), (1, 76), (1.5, 79), (2.5, 72)], [(0, 74), (0.5, 77), (1, 81), (2, 77), (3, 74)], [(0, 77), (1.5, 74), (2, 70), (3, 72)], [(0, 74), (0.5, 77), (1.5, 82), (2.5, 81)], [(0, 79), (1, 76), (2, 79), (3, 84)], [(0, 81), (1, 77), (1.5, 79), (2.5, 77)], [(0, 74), (1, 77), (2, 74), (3, 72)]]),
  # A music box at night, strings by day.
  'advising-bot': (104, [(0.3, 8.5, 'night', [Em, Cc, G, D]), (8.8, 18.5, 'plod', [G, Cc, Am, D]), (23.3, 25.8, 'night', [Em]), (25.9, 29.3, 'build', [Cc, D]), (29.6, 38.9, 'full', [G, D, Em, Cc]), (39.2, 42.5, 'night', [G, Cc]), (42.8, 52.4, 'full', [Cc, G, Am, D]), (52.6, 56.3, 'home', [Cc, D]), (58.5, 58.7, 'home', [D])], G, [[(0, 74), (1, 71), (1.5, 74), (2.5, 79)], [(0, 78), (1.5, 76), (2, 74), (3, 69)], [(0, 71), (0.5, 76), (1.5, 79), (3, 78)], [(0, 76), (1, 79), (2, 76), (3, 72)], [(0, 72), (1, 76), (1.5, 79), (2.5, 76)], [(0, 74), (2, 71), (3, 67)], [(0, 69), (0.5, 72), (1, 76), (2.5, 72)], [(0, 74), (1, 78), (2, 81), (3, 78)]]),
}
tempo, tune, rest, melody = parts[name]; b = 60 / tempo; feel = lambda: rng.normal(0, 0.007)
swing = lambda x: x + (0.13 if x % 1 == 0.5 else 0)
def strum(t, notes, gain, up=False):
    for i, n in enumerate(reversed(notes) if up else notes): put(t + i * 0.014 + feel() * 0.4, pluck(n + 12, 0.9, 0.35, 0.993), gain * rng.uniform(0.8, 1.1), 0.28)
for start, stop, how, chords in tune:
    bar = 0
    while (t := start + bar * 4 * b) < stop - 0.3:
        low, notes = chords[bar % len(chords)]
        def play(x, fn):
            if t + x * b < stop - 0.12: fn(t + swing(x) * b + feel())
        if how == 'chip':
            for i in range(8): play(i / 2, lambda at: put(at, square(notes[[0, 2, 3, 2, 1, 3, 2, 3][i]] + 12, 0.11), 0.045, 0.35, 0.1))
            for x, d in ((0, 0), (1, 12), (2, 0), (3, 12)): play(x, lambda at: put(at, square(low + d, 0.16, 0.5), 0.06, 0.3, 0.1))
            for x, n in melody[bar % len(melody)]: play(x, lambda at: put(at, square(n, 0.2, 0.125), 0.05, 0.3, 0.1))
        if how == 'night':
            for x, k in ((0, 0), (1, 2), (2, 3), (2.5, 1), (3, 2)): play(x, lambda at: put(at, bell(notes[k] + 24, 1.6), 0.055, 0.12, 0.7))
            if bar % 2 == 0: play(0, lambda at: put(at, pluck(low + 12, 2, 0.8, 0.998), 0.2, 0, 0.4))
        if how in ('wonder', 'build'):
            for x, k in ((0, 0), (1, 2), (1.5, 1), (2, 3), (3, 2)): play(x, lambda at: put(at, pluck(notes[k] + 12, 1.8), 0.2, -0.15, 0.5))
        if how == 'plod':
            for x, d in ((0, 0), (1, 7), (2, 0), (3, 5)): play(x, lambda at: put(at, pluck(low + d, 0.7, 0.8, 0.985), 0.42, 0, 0.1))
            for x in (1.5, 3.5): play(x, lambda at: strum(at, notes[1:], 0.09))
        if how in ('full', 'build', 'home'):
            for x, d in ((0, 0), (1.5, 0), (2, 7), (3.5, 12 if bar % 2 else 5)): play(x, lambda at: put(at, pluck(low + d, 0.9, 0.8, 0.99), 0.38, 0, 0.1))
        if how in ('full', 'home'):
            for x, u, g in ((0, 0, 0.1), (1, 0, 0.12), (1.5, 1, 0.07), (2.5, 1, 0.08), (3, 0, 0.12), (3.5, 1, 0.07)): play(x, lambda at: strum(at, notes, g, u))
            for x in (1, 3): play(x, lambda at: put(at, noise(0.06, 2) * np.exp(-span(0.06) * 70), 0.075, 0.1, 0.4))
            # The melody leaves gaps, so it doesn't run on under everything.
            if bar % 8 not in (3, 7) or how == 'home':
                for x, n in melody[bar % len(melody)]: play(x, lambda at: put(at, pluck(n, 1.5, 0.15, 0.998), 0.27 * rng.uniform(0.85, 1.1), -0.22, 0.4))
        bar += 1
end = tune[-1][1]; strum(end, rest[1], 0.16); put(end, pluck(rest[0], 2.2, 0.7), 0.4); put(end + 0.02, pluck(rest[1][-1] + 12, 2.2, 0.2, 0.998), 0.24, -0.2, 0.5)
# A small room with a wooden floor.
for ch in range(2):
    m = int(R * 0.7); tail = rng.standard_normal(m) * np.exp(-span(0.7)[:m] * 9); tail = np.convolve(tail, np.ones(5) / 5, 'same'); size = N + m; dry[:, ch] += np.fft.irfft(np.fft.rfft(wet[:, ch], size) * np.fft.rfft(tail, size), size)[:N] * 0.055
dry *= np.minimum(1, (length - np.arange(N) / R) / 0.8)[:, None]; dry = np.tanh(dry / np.percentile(np.abs(dry), 99.9) * 0.85) * 0.54
with wave.open(path, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((dry * 32767).astype('<i2').tobytes())

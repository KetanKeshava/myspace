"""Writes the tune under each film. Everything is made here from sine waves: no samples. python3 film/music.py drone out.wav"""
import sys, wave
import numpy as np
RATE = 44100; rng = np.random.default_rng(7)
name, path = sys.argv[1], sys.argv[2]
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
def bar(n, long=1.1):  # a wooden bar, struck
    t = np.arange(int(RATE * long)) / RATE; f = hz(n)
    return (np.sin(2*np.pi*f*t) * np.exp(-t*4.2) + 0.32*np.sin(2*np.pi*f*3.93*t) * np.exp(-t*13) + 0.1*np.sin(2*np.pi*f*9.2*t) * np.exp(-t*38)) * np.minimum(1, t*500)
def low(n, long=0.9):  # a plucked bass
    t = np.arange(int(RATE * long)) / RATE; f = hz(n)
    return sum(np.sin(2*np.pi*f*k*t) * np.exp(-t*(3.2+k*1.8)) / k**1.4 for k in range(1, 6)) * np.minimum(1, t*220)
def pad(n, long):  # held softly behind
    t = np.arange(int(RATE * long)) / RATE; f = hz(n)
    return sum(np.sin(2*np.pi*f*d*t + p) for d, p in ((0.998, 0), (1.002, 2), (2.001, 1))) * np.minimum(1, t/0.7) * np.minimum(1, (long-t)/0.7) / 3
def brush(long=0.07):
    x = np.diff(rng.standard_normal(int(RATE * long) + 1)); return x * np.exp(-np.arange(len(x)) / RATE * 70)
def thump():
    t = np.arange(int(RATE * 0.25)) / RATE; return np.sin(2*np.pi*(52*t + 60*(1-np.exp(-t*32))/32)) * np.exp(-t*15)
def swish(long=0.6):
    x = np.convolve(rng.standard_normal(int(RATE * long)), np.ones(9)/9, 'same'); return x * np.sin(np.linspace(0, np.pi, len(x)))**2
# length, tempo, chords, scene changes, things that land with a note: (time, note)
FILMS = {
    'drone': (53, 104, [(50, 57, 62, 66, 69), (47, 59, 62, 66, 71), (43, 55, 62, 67, 71), (45, 57, 61, 64, 69)], [10.6, 22.6, 29, 36.6, 41.6, 47.2], [(48.1, 74), (48.3, 78), (48.5, 81)] + [(24 + i * 0.5, 78 + i % 3 * 3) for i in range(4)] + [(45.9, 78), (46.1, 81)]),
    'ticketdude': (54, 116, [(48, 55, 60, 64, 67), (45, 57, 60, 64, 69), (41, 53, 60, 65, 69), (43, 55, 59, 62, 67)], [9.7, 12.7, 20.3, 30, 36.9, 43.3, 48.7], [(4.2, 72), (4.95, 76), (5.7, 79), (15.1, 79), (16.3, 84), (18.2, 79), (18.4, 84)] + [(21.9 + i * 0.7, 84 if i % 2 else 79) for i in range(12)] + [(32.7 + i * 0.13, 76 + i * 2) for i in range(6)] + [(39.5 + i * 0.32, (72, 74, 76, 79, 81, 84)[i]) for i in range(6)] + [(44.2, 76), (44.55, 79), (44.9, 84), (49.5, 84)]),
}
length, tempo, chords, turns, lands = FILMS[name]; beat = 60 / tempo; end = length - 2.6
mix = np.zeros((int(RATE * length), 2)); room = np.zeros_like(mix)
def put(at, sound, gain, side=0.0, wet=0.3):
    a = int(at * RATE); s = sound[: max(0, len(mix) - a)] * gain; pair = np.stack([s * (1 - max(0, side)), s * (1 + min(0, side))], 1)
    mix[a:a + len(s)] += pair; room[a:a + len(s)] += pair * wet
figure = [2, 4, 3, 4, 2, 3, 4, 3]  # which note of the chord each half beat plays
answer = [4, 3, 2, 3, 4, 2, 3, 4]
n = 0
while (at := n * beat * 4) < end:
    chord = chords[n % 4]; verse = n // 4; quiet = at < 3.5 or verse % 4 == 2
    for v in chord[1:4]: put(at, pad(v, beat * 4 + 0.6), 0.05, 0, 0.6)
    for i, k in enumerate(answer if verse % 2 else figure):
        when = at + i * beat / 2
        if when > end or (quiet and i % 2): continue
        put(when + rng.normal(0, 0.004), bar(chord[k] + 12), (0.15 if i % 4 == 0 else 0.1) * rng.uniform(0.85, 1.1), -0.35 if i % 2 else 0.25)
    if at > 3.5:
        for b, up in ((0, 0), (1.5, 0), (2, 12), (3, 7)):
            if at + b * beat < end: put(at + b * beat, low(chord[0] - 12 + up if chord[0] > 45 else chord[0] + up), 0.2, 0, 0.05)
        if not quiet:
            for b in range(4):
                if at + b * beat < end: put(at + b * beat, thump(), 0.24 if b % 2 == 0 else 0, 0, 0); put(at + (b + 0.5) * beat, brush(), 0.03, 0.3, 0.1)
    n += 1
for v in (chords[0][0], *[c + 12 for c in chords[0][1:]]): put(end, bar(v, 2.5), 0.12)
for t in turns: put(max(0, t - 0.1), swish(), 0.07, 0, 0.3)
for t, v in lands: put(t, bar(v + 12, 0.9), 0.1, 0.15, 0.6)
# A small wooden room.
for ch in range(2):
    m = int(RATE * 1.1); tail = rng.standard_normal(m) * np.exp(-np.arange(m) / RATE * 5.5); tail = np.convolve(tail, np.ones(6)/6, 'same'); size = len(mix) + m
    mix[:, ch] += np.fft.irfft(np.fft.rfft(room[:, ch], size) * np.fft.rfft(tail, size), size)[: len(mix)] * 0.035
fade = np.minimum(1, (length - np.arange(len(mix)) / RATE) / 1.2)[:, None]
mix = np.tanh(mix / np.abs(mix).max() * 1.15) * 0.62 * fade
with wave.open(path, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(RATE); w.writeframes((mix * 32767).astype('<i2').tobytes())

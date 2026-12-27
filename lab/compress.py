"""Prepares the model for the browser's 8-bit arithmetic.

A few hidden dimensions carry huge values. Rounding a whole vector to 256 levels then wipes out
the small ones: on the dev messages it cost about a quarter of the correct fields. balance() shrinks
those dimensions in each norm and grows the matching weights, which changes nothing mathematically
but leaves far less to lose (SmoothQuant, arXiv 2211.10438).
"""
import random, torch
from data import prompt, sample, target

def groups(m):
    """Each norm, with the layers that read its output."""
    for i, b in enumerate(m.blocks): yield f"{i}.1", b.n1, [b.q, b.k, b.v]; yield f"{i}.2", b.n2, [b.gate, b.up]
    yield "end", m.norm, None

@torch.no_grad()
def measure(m, tok, count=24):
    """Typical extremes per dimension, on training messages, with the adapter off and on."""
    top, hooks, r = {}, [], random.Random(11)
    def watch(name): return lambda _, a, out: top.__setitem__(name, torch.maximum(top.get(name, torch.zeros(out.shape[-1])), out[0, 1:].abs().amax(0)))
    for name, norm, _ in groups(m): hooks.append(norm.register_forward_hook(watch(name)))
    for i in range(count):
        q, a = sample(r); m(torch.tensor([tok.encode(prompt(q) + target(a)).ids]), float(i % 2))
    for h in hooks: h.remove()
    factors = {}
    for name, _, readers in groups(m):
        w = m.embed.weight if readers is None else torch.cat([getattr(x, "base", x).weight for x in readers])
        d = (top[name].clamp(min=1e-4) / w.abs().amax(0).clamp(min=1e-4)).sqrt(); factors[name] = d / d.log().mean().exp()
    return factors

@torch.no_grad()
def balance(m, factors):
    for name, norm, readers in groups(m):
        d = factors[name]; norm.weight.div_(d)
        if readers is None: m.balance.copy_(d); continue
        for x in readers:
            getattr(x, "base", x).weight.mul_(d)
            if hasattr(x, "a"): x.a.weight.mul_(d)

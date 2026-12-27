"""python train.py <base folder> <output adapter> [steps]"""
import random, sys, time, torch, torch.nn.functional as F
from safetensors.torch import save_file
from tokenizers import Tokenizer
from data import prompt, sample, target
from model import load

base, out, steps = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 700
torch.manual_seed(7); r = random.Random(7)
tok = Tokenizer.from_file(f"{base}/tokenizer.json").compile(); m = load(base)
params = [p for n, p in m.named_parameters() if ".a." in n or ".b." in n]
for p in m.parameters(): p.requires_grad_(False)
for p in params: p.requires_grad_(True)
print(f"training {sum(p.numel() for p in params):,} of {sum(p.numel() for p in m.parameters()):,} weights", flush=True)
opt, size, peak, t0, avg = torch.optim.AdamW(params, lr=1e-3, weight_decay=0.01), 8, 1.5e-3, time.time(), None

for step in range(steps):
    rows = []
    for _ in range(size):
        text, answer = sample(r)
        a, b = tok.encode(prompt(text)).ids, tok.encode(target(answer) + "<|im_end|>").ids
        rows.append((a + b, len(a)))
    T = max(len(x) for x, _ in rows)
    ids, lab = torch.full((size, T), 2), torch.full((size, T), -100)
    for i, (x, n) in enumerate(rows): ids[i, : len(x)] = torch.tensor(x); lab[i, n - 1 : len(x) - 1] = torch.tensor(x[n:])
    lr = peak * min(1, (step + 1) / 30) * max(0.05, 1 - step / steps)
    for g in opt.param_groups: g["lr"] = lr
    pick = lab != -100
    # Every message starts with the same instructions, so compute that part once and share it.
    P = int((ids == ids[:1]).all(0).int().cumprod(0).sum())
    _, shared = m(ids[:1, :P], 1.0)
    shared = [(k.expand(size, -1, -1, -1), v.expand(size, -1, -1, -1)) for k, v in shared]
    logits, _ = m(ids[:, P:], 1.0, shared, pick=pick[:, P:])
    loss = F.cross_entropy(logits, lab[pick])
    opt.zero_grad(); loss.backward(); torch.nn.utils.clip_grad_norm_(params, 1.0); opt.step()
    avg = loss.item() if avg is None else 0.95 * avg + 0.05 * loss.item()
    if step % 20 == 0 or step == steps - 1: print(step, f"loss {avg:.4f}", f"{time.time() - t0:.0f}s", flush=True)
    if step % 100 == 99 or step == steps - 1: save_file({n: p.detach().clone() for n, p in m.named_parameters() if p.requires_grad}, out)

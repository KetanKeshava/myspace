"""SmolLM2-135M (a Llama) written out in full, with a LoRA adapter whose strength is an input."""
import json, math, torch, torch.nn as nn, torch.nn.functional as F
from safetensors.torch import load_file

DIM, LAYERS, HEADS, KV, HIDDEN, VOCAB, EPS, THETA = 576, 30, 9, 3, 1536, 49152, 1e-5, 100000.0
HEAD = DIM // HEADS

class Norm(nn.Module):
    def __init__(self): super().__init__(); self.weight = nn.Parameter(torch.ones(DIM))
    def forward(self, x): return x * torch.rsqrt(x.pow(2).mean(-1, keepdim=True) + EPS) * self.weight

class LoRA(nn.Module):
    """base(x) + strength * B(A(x)). With strength 0 this is exactly the original layer."""
    def __init__(self, i, o, rank, alpha=2.0):
        super().__init__()
        self.base = nn.Linear(i, o, bias=False)
        self.a, self.b, self.alpha = nn.Linear(i, rank, bias=False), nn.Linear(rank, o, bias=False), alpha
        nn.init.kaiming_uniform_(self.a.weight, a=math.sqrt(5)); nn.init.zeros_(self.b.weight)
    def forward(self, x, strength): return self.base(x) + strength * self.alpha * self.b(self.a(x))

def rotate(x, cos, sin):
    a, b = x[..., : HEAD // 2], x[..., HEAD // 2 :]
    return x * cos + torch.cat((-b, a), -1) * sin

class Block(nn.Module):
    def __init__(self, rank):
        super().__init__()
        self.n1, self.n2 = Norm(), Norm()
        self.q, self.k = LoRA(DIM, DIM, rank), LoRA(DIM, KV * HEAD, rank)
        self.v, self.o = LoRA(DIM, KV * HEAD, rank), LoRA(DIM, DIM, rank)
        self.gate, self.up, self.down = (nn.Linear(DIM, HIDDEN, bias=False), nn.Linear(DIM, HIDDEN, bias=False), nn.Linear(HIDDEN, DIM, bias=False))
    def forward(self, x, s, cos, sin, mask, past):
        B, T, _ = x.shape; h = self.n1(x)
        q = rotate(self.q(h, s).view(B, T, HEADS, HEAD).transpose(1, 2), cos, sin)
        k = rotate(self.k(h, s).view(B, T, KV, HEAD).transpose(1, 2), cos, sin)
        v = self.v(h, s).view(B, T, KV, HEAD).transpose(1, 2)
        if past is not None: k, v = torch.cat((past[0], k), 2), torch.cat((past[1], v), 2)
        L = k.shape[2]
        # Three query heads share each key and value head.
        qq = q.reshape(B, KV, HEADS // KV * T, HEAD)
        w = (qq @ k.transpose(2, 3)) / math.sqrt(HEAD)
        w = w.view(B, KV, HEADS // KV, T, L) + mask
        out = torch.softmax(w, -1).view(B, KV, HEADS // KV * T, L) @ v
        x = x + self.o(out.view(B, HEADS, T, HEAD).transpose(1, 2).reshape(B, T, DIM), s)
        h = self.n2(x)
        return x + self.down(F.silu(self.gate(h)) * self.up(h)), (k, v)

class Model(nn.Module):
    def __init__(self, rank=8):
        super().__init__()
        self.embed = nn.Embedding(VOCAB, DIM); self.blocks = nn.ModuleList(Block(rank) for _ in range(LAYERS)); self.norm = Norm()
        # Per-dimension balance between the last norm and the output layer; see compress.py.
        self.register_buffer("balance", torch.ones(DIM))
        self.register_buffer("freq", 1.0 / THETA ** (torch.arange(0, HEAD, 2).float() / HEAD), persistent=False)
    def output(self, x): return x @ (self.embed.weight * self.balance).T
    def forward(self, ids, strength, past=None, pick=None):
        T = ids.shape[1]; P = 0 if past is None else past[0][0].shape[2]
        pos = torch.arange(P, P + T).float()
        f = pos[:, None] * self.freq[None]; f = torch.cat((f, f), -1); cos, sin = f.cos(), f.sin()
        mask = torch.where(torch.arange(P + T)[None] > torch.arange(P, P + T)[:, None], -1e9, 0.0)
        x, new = self.embed(ids), []
        for i, b in enumerate(self.blocks):
            x, kv = b(x, strength, cos, sin, mask, None if past is None else past[i]); new.append(kv)
        x = self.norm(x)
        if pick is not None: x = x[pick]
        return self.output(x), new

def load(folder, rank=8, adapter=None):
    m, w, s = Model(rank), load_file(f"{folder}/model.safetensors"), {}
    s["embed.weight"], s["norm.weight"] = w["model.embed_tokens.weight"], w["model.norm.weight"]
    for i in range(LAYERS):
        p, n = f"model.layers.{i}.", f"blocks.{i}."
        s[n + "n1.weight"], s[n + "n2.weight"] = w[p + "input_layernorm.weight"], w[p + "post_attention_layernorm.weight"]
        for k in "qkvo": s[f"{n}{k}.base.weight"] = w[f"{p}self_attn.{k}_proj.weight"]
        for k in ("gate", "up", "down"): s[f"{n}{k}.weight"] = w[f"{p}mlp.{k}_proj.weight"]
    missing, extra = m.load_state_dict({k: v.float() for k, v in s.items()}, strict=False)
    assert not extra and all(".a." in k or ".b." in k or k == "balance" for k in missing), (missing, extra)
    if adapter: m.load_state_dict(load_file(adapter), strict=False)
    return m

@torch.no_grad()
def generate(m, tok, text, strength, limit=90):
    ids, past, out = torch.tensor([tok.encode(text).ids]), None, []
    while len(out) < limit:
        logits, past = m(ids, strength, past)
        t = int(logits[0, -1].argmax())
        if t in (0, 2): break
        out.append(t); ids = torch.tensor([[t]])
    return tok.decode(out)

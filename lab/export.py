"""python export.py <base folder> <adapter> <output folder>

Writes what the browser downloads:
  graph.onnx    the computation and the adapter, whose strength is a runtime input
  part-N.bin    the frozen weights, 4-bit in blocks of 32, plus an 8-bit embedding
  info.json     where everything is

The browser runtime has no fast 4-bit kernel, so src/lib/engine.ts expands the weights
to 8-bit once, on load. Small to download, quick to run.
"""
import hashlib, json, os, sys, numpy as np, onnx
from onnx import TensorProto as T, helper as H, numpy_helper as N
from tokenizers import Tokenizer
from compress import balance, measure
from model import DIM, EPS, HEAD, HEADS, KV, LAYERS, THETA, VOCAB, load

BLOCK, LONGEST, PART, MS = 32, 512, 20_000_000, "com.microsoft"
nodes, inits, packed, weights = [], [], bytearray(), []
expanded = 0

def init(name, a): inits.append(N.from_array(np.ascontiguousarray(a), name)); return name
def op(kind, inputs, out, domain="", **attrs): nodes.append(H.make_node(kind, inputs, [out] if isinstance(out, str) else out, name=(out if isinstance(out, str) else out[0]) + "_op", domain=domain, **attrs)); return out

def outside(name, kind, dims, size):
    """A tensor the browser will supply from the expanded weights."""
    global expanded
    t = T(); t.name, t.data_type, t.data_location = name, kind, T.EXTERNAL; t.dims.extend(dims)
    for k, v in (("location", "weights"), ("offset", str(expanded)), ("length", str(size))): t.external_data.add(key=k, value=v)
    inits.append(t); at = expanded; expanded += size + -size % 64
    return at

def pack(a):
    at = len(packed); packed.extend(a.tobytes()); packed.extend(b"\0" * (-len(packed) % 4)); return at

def four_bit(w):
    """Blocks of 32 weights, each with a scale and zero point; a short search picks the range with least error."""
    b = w.reshape(w.shape[0], -1, BLOCK); lo, hi = np.minimum(b.min(-1), 0), np.maximum(b.max(-1), 0)
    best = None
    for shrink in np.linspace(1, 0.76, 9):
        s = np.maximum((hi - lo) * shrink / 15, 1e-7); z = np.clip(np.round(-lo * shrink / s), 0, 15)
        q = np.clip(np.round(b / s[..., None]) + z[..., None], 0, 15); e = (((q - z[..., None]) * s[..., None] - b) ** 2).sum(-1)
        if best is None: best = [e, s, z, q]
        else: m = e < best[0]; best = [np.where(m, e, best[0]), np.where(m, s, best[1]), np.where(m, z, best[2]), np.where(m[..., None], q, best[3])]
    _, s, z, q = best; q, z = q.astype(np.uint8), z.astype(np.uint8)
    return q[..., 0::2] | (q[..., 1::2] << 4), s.astype(np.float16), z

def tensor(name, w, bits):
    out, inn = w.shape; entry = {"in": inn, "out": out, "bits": bits}
    if bits == 4: entry["q"], entry["s"], entry["z"] = map(pack, four_bit(w))
    else: s = np.abs(w).max(1) / 127; entry["q"], entry["s"] = pack(np.round(w / s[:, None]).astype(np.int8)), pack(s.astype(np.float32))
    entry["w"] = outside(name + ".w", T.INT8, [inn, out], inn * out); entry["k"] = outside(name + ".k", T.FLOAT, [out], out * 4)
    weights.append(entry)

quantized = set()
def linear(name, x, w, out, bits=4):
    if x not in quantized: quantized.add(x); op("DynamicQuantizeLinear", [x], [x + ".u8", x + ".scale", x + ".zero"])
    tensor(name, w, bits)
    op("Cast", [op("MatMulInteger", [x + ".u8", name + ".w", x + ".zero"], out + ".i")], out + ".f", to=T.FLOAT)
    return op("Mul", [out + ".f", op("Mul", [x + ".scale", name + ".k"], out + ".k")], out)

def main(base, adapter, folder):
    m = load(base, adapter=adapter)
    balance(m, measure(m, Tokenizer.from_file(f"{base}/tokenizer.json").compile()))
    w = {k: v.detach().numpy() for k, v in m.state_dict().items()}
    f = np.arange(LONGEST)[:, None] / THETA ** (np.arange(0, HEAD, 2) / HEAD)
    init("cos", np.cos(f).astype(np.float32)); init("sin", np.sin(f).astype(np.float32))
    init("from", np.array([-1], np.int64)); init("to", np.array([2**31], np.int64)); init("time", np.array([1], np.int64))
    norm = lambda name, x, out: op("SimplifiedLayerNormalization", [x, init(name, w[name])], out, axis=-1, epsilon=EPS, stash_type=1)
    def lora(p, x, out):
        y = linear(p + ".base", x, w[p + ".base.weight"], p + ".y")
        # The adapter's own scale of 2 is folded into B.
        a = op("MatMul", [x, init(p + ".A", w[p + ".a.weight"].T)], p + ".xa"); b = op("MatMul", [a, init(p + ".B", 2.0 * w[p + ".b.weight"].T)], p + ".xb")
        return op("Add", [y, op("Mul", [b, "strength"], p + ".xs")], out)
    x, ins, outs = "embeds", [], []
    for i in range(LAYERS):
        p = f"blocks.{i}"; h = norm(f"{p}.n1.weight", x, f"{p}.h")
        q, k, v = (lora(f"{p}.{c}", h, f"{p}.{c}.out") for c in "qkv")
        op("GroupQueryAttention", [q, k, v, f"past_k{i}", f"past_v{i}", "seqlens_k", "total", "cos", "sin"], [f"{p}.att", f"new_k{i}", f"new_v{i}"], MS, num_heads=HEADS, kv_num_heads=KV, do_rotary=1, rotary_interleaved=0)
        x = op("Add", [x, lora(f"{p}.o", f"{p}.att", f"{p}.o.out")], f"{p}.r"); h = norm(f"{p}.n2.weight", x, f"{p}.m")
        g, u = (linear(f"{p}.{c}", h, w[f"{p}.{c}.weight"], f"{p}.{c}.y") for c in ("gate", "up"))
        op("Mul", [g, op("Sigmoid", [g], f"{p}.gs")], f"{p}.ga"); op("Mul", [f"{p}.ga", u], f"{p}.gu")
        x = op("Add", [x, linear(f"{p}.down", f"{p}.gu", w[f"{p}.down.weight"], f"{p}.d")], f"{p}.x")
        for c in "kv":
            ins.append(H.make_tensor_value_info(f"past_{c}{i}", T.FLOAT, [1, KV, "p", HEAD])); outs.append(H.make_tensor_value_info(f"new_{c}{i}", T.FLOAT, [1, KV, "n", HEAD]))
    linear("embed", op("Slice", [norm("norm.weight", x, "final"), "from", "to", "time"], "end"), w["embed.weight"] * w["balance"], "logits", bits=8)
    ins = [H.make_tensor_value_info("embeds", T.FLOAT, [1, "t", DIM]), H.make_tensor_value_info("strength", T.FLOAT, []), H.make_tensor_value_info("seqlens_k", T.INT32, [1]), H.make_tensor_value_info("total", T.INT32, [])] + ins
    g = H.make_graph(nodes, "g", ins, [H.make_tensor_value_info("logits", T.FLOAT, [1, 1, VOCAB])] + outs, inits)
    graph = H.make_model(g, opset_imports=[H.make_opsetid("", 21), H.make_opsetid(MS, 1)], ir_version=10).SerializeToString()
    for name in os.listdir(folder):
        if name.startswith("part-"): os.remove(f"{folder}/{name}")
    open(f"{folder}/graph.onnx", "wb").write(graph); parts = []
    for i in range(0, len(packed), PART): parts.append(f"part-{i // PART}.bin"); open(f"{folder}/{parts[-1]}", "wb").write(packed[i : i + PART])
    json.dump({"version": hashlib.sha256(graph + packed).hexdigest()[:12], "graph": len(graph), "bytes": len(packed), "expanded": expanded, "parts": parts, "balance": [round(float(x), 6) for x in w["balance"]], "weights": weights}, open(f"{folder}/info.json", "w"))
    print(f"{(len(graph) + len(packed)) / 1e6:.1f} MB in {len(parts) + 1} files")

if __name__ == "__main__": main(*sys.argv[1:4])

"""Used by namer.py and cutter.py. Stores the big weights as int8 per channel, turned back into floats when the model starts."""

import onnx, sys, numpy as np
from onnx import numpy_helper as nh, helper as h


def pack(src, dst):
    m = onnx.load(src)
    g = m.graph
    keep = []
    new = []
    nodes = []
    for n in [n for n in g.node if n.op_type == 'Constant' and n.attribute[0].name == 'value']:
        t = n.attribute[0].t
        t.name = n.output[0]
        g.initializer.append(t)
        g.node.remove(n)
    for t in g.initializer:
        a = nh.to_array(t)
        if a.dtype != np.float32 or a.size < 1024:
            keep.append(t)
            continue
        best = None
        for ax in range(a.ndim):
            if a.shape[ax] > a.size / 8:
                continue
            o = tuple(i for i in range(a.ndim) if i != ax)
            s = np.maximum(np.abs(a).max(o, keepdims=True) / 127, 1e-12)
            q = np.clip(np.rint(a / s), -127, 127)
            e = ((q * s - a) ** 2).sum()
            if best is None or e < best[0]:
                best = (e, ax, s.reshape(-1).astype('f4'), q.astype('i1'))
        if best is None:
            keep.append(t)
            continue
        _, ax, s, q = best
        n = t.name
        new += [nh.from_array(q, n + '_q'), nh.from_array(s, n + '_s')]
        nodes.append(h.make_node('DequantizeLinear', [n + '_q', n + '_s'], [n], axis=ax, name=n + '_dq'))
    del g.initializer[:]
    g.initializer.extend(keep + new)
    old = list(g.node)
    del g.node[:]
    g.node.extend(nodes + old)
    onnx.checker.check_model(m)
    onnx.save(m, dst)


if __name__ == '__main__':
    pack(*sys.argv[1:])

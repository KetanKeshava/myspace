"""Exports the model that names the animal.

python animago/namer.py public/catch/name.onnx
MobileNetV4 (Apache 2.0, from timm) knows 11,821 things. This keeps the animals and squeezes everything else into
256 stand-ins, which is all it takes to answer "is there an animal here at all?"
It also returns a 12 by 12 map of where the photo is most interesting, which tells the cutter where to aim.
"""

import sys
import numpy as np
import timm
import torch
from sklearn.cluster import MiniBatchKMeans
from names import ANI, S
from pack import pack

model = timm.create_model('mobilenetv4_conv_medium.e250_r384_in12k', pretrained=True).eval()
w, b = model.classifier.weight.detach(), model.classifier.bias.detach()
animals = set(ANI)
rest = [i for i in range(len(S)) if i not in animals]
group = torch.tensor(MiniBatchKMeans(256, n_init=1, random_state=0).fit(w[rest].numpy()).labels_)
used = [k for k in range(256) if (group == k).any()]


class Namer(torch.nn.Module):
    def __init__(self):
        super().__init__()
        self.body, self.animals, self.other = model, torch.nn.Linear(1280, len(ANI)), torch.nn.Linear(1280, len(used))
        self.animals.weight.data, self.animals.bias.data = w[ANI], b[ANI]
        self.other.weight.data = torch.stack([w[rest][group == k].mean(0) for k in used])
        self.other.bias.data = torch.stack([torch.logsumexp(b[rest][group == k], 0) for k in used])

    def forward(self, pixels):
        f = self.body.forward_features(pixels)
        h = self.body.forward_head(f, pre_logits=True)
        a = self.animals(h)
        return a, torch.logsumexp(a, 1) - torch.logsumexp(self.other(h), 1), f.pow(2).sum(1).sqrt()


out = sys.argv[1]
torch.onnx.export(
    Namer().eval().requires_grad_(False),
    (torch.zeros(1, 3, 384, 384),),
    out,
    input_names=['pixels'],
    output_names=['animals', 'sure', 'heat'],
    opset_version=17,
    dynamo=False,
)
pack(out, out)

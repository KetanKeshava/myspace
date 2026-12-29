"""Exports the model that cuts the animal out.

python animago/cutter.py public/catch/look.onnx public/catch/cut.onnx
SlimSAM-uniform-77 (Apache 2.0) expects a picture 1,024 pixels wide, which takes about ten seconds in a browser.
Resizing what it knows about positions lets it work at 512, in a little over one.
"""

from pack import pack
import torch, sys, torch.nn.functional as F
from transformers import SamModel

z = 512
g = z // 16
m = SamModel.from_pretrained('nielsr/slimsam-77-uniform', attn_implementation='eager').eval().requires_grad_(False)
v = m.vision_encoder
v.pos_embed = torch.nn.Parameter(F.interpolate(v.pos_embed.permute(0, 3, 1, 2), (g, g), mode='bicubic', align_corners=False).permute(0, 2, 3, 1))
v.patch_embed.image_size = (z, z)
m.config.vision_config.image_size = z
m.config.prompt_encoder_config.image_size = z
m.prompt_encoder.input_image_size = z
m.prompt_encoder.image_embedding_size = (g, g)
m.config.prompt_encoder_config.image_embedding_size = g
for l in v.layers:
    a = l.attn
    if l.window_size == 0:
        for n in ('rel_pos_h', 'rel_pos_w'):
            r = getattr(a, n)
            setattr(a, n, torch.nn.Parameter(F.interpolate(r.T[None], 2 * g - 1, mode='linear')[0].T))


def pos():
    e = torch.ones(g, g)
    y = (e.cumsum(0) - 0.5) / g
    x = (e.cumsum(1) - 0.5) / g
    return m.shared_image_embedding(torch.stack([x, y], -1)).permute(2, 0, 1)[None]


m.requires_grad_(False)


class E(torch.nn.Module):
    def forward(s, pixel_values):
        return m.vision_encoder(pixel_values)[0]


class D(torch.nn.Module):
    def __init__(s):
        super().__init__()
        s.register_buffer('p', pos().detach())

    def forward(s, points, labels, embedding):
        sp, de = m.prompt_encoder(input_points=points, input_labels=labels, input_boxes=None, input_masks=None)
        o = m.mask_decoder(
            image_embeddings=embedding,
            image_positional_embeddings=s.p,
            sparse_prompt_embeddings=sp,
            dense_prompt_embeddings=de,
            multimask_output=True,
        )
        return o[1], o[0]


with torch.no_grad():
    x = torch.zeros(1, 3, z, z)
    e = E()(x)
    torch.onnx.export(E(), (x,), sys.argv[1], input_names=['pixels'], output_names=['embedding'], opset_version=17, dynamo=False)
    torch.onnx.export(
        D(),
        (torch.zeros(1, 1, 2, 2), torch.ones(1, 1, 2, dtype=torch.long), e),
        sys.argv[2],
        input_names=['points', 'labels', 'embedding'],
        output_names=['scores', 'masks'],
        dynamic_axes={'points': {2: 'n'}, 'labels': {2: 'n'}},
        opset_version=17,
        dynamo=False,
    )
for f in sys.argv[1:3]:
    pack(f, f)

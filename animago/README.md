# Catch one

The browser demo at https://ketankeshav.in/animago/#catch. It finds the animal in a photo, names it, cuts it out as a sticker and scores the shot.

AnimaGo itself is a team project from the 2025 Civic Tech Hackathon, and [its code is here](https://github.com/Tetraslam/AnimaGo). This is a new, smaller version of the idea that I built for my site. It doesn't use the team's code. Photos stay on the visitor's device.

## How it did

| | |
| --- | --- |
| Wildlife photos given a correct name | 110 of 120 |
| Photos with no animal, and none claimed | 240 of 240 |

The 120 photos cover 20 kinds of animals. I left out ones where I couldn't clearly see the animal myself, and tuned a few settings while looking at the rest, so expect a little less on new photos. A broad answer counts if it's true: "wading bird" is right for a flamingo. The 240 photos with no animal are everyday scenes from COCO's validation set.

I judged the cutouts by eye. Most are the whole animal. Some lose thin legs or stop at the head, which is why the page lets you tap a part to add it.

## How it works

1. **Name it.** MobileNetV4 looks at the whole photo. If animals don't outweigh everything else, it says there's no animal. Otherwise it gives the most specific name that's more likely than not, so an uncertain fox is just "fox".
2. **Aim.** The same model leaves a rough map of where it found something. The page aims at the strongest spot.
3. **Cut.** SlimSAM, a slimmed-down Segment Anything, offers three cuts from that spot. The page keeps the most complete one that still looks like the animal.
4. **Score.** Up to 40 points for sharp, 30 for close and 30 for centered.

| File | What it does |
| --- | --- |
| `names.py` | Everyday names, and the groups to fall back to |
| `namer.py` | Makes `name.onnx`, the model that names the animal |
| `cutter.py` | Makes `look.onnx` and `cut.onnx`, the model that cuts it out |
| `pack.py` | Stores the weights in a quarter of the space |
| `photos.py`, `photos.json` | The test photos |
| `check.mjs` | Runs the page's own code over the test photos |
| `../src/scripts/catch-core.ts` | The aiming, choosing and naming |
| `../src/scripts/catch.ts`, `catch.worker.ts` | The page, and the models behind it |

## Run it

```bash
pip install -r animago/requirements.txt
```

```bash
python -m nltk.downloader wordnet
```

```bash
python animago/names.py public/catch/names.json
```

```bash
python animago/namer.py public/catch/name.onnx
```

```bash
python animago/cutter.py public/catch/look.onnx public/catch/cut.onnx
```

```bash
python animago/photos.py test-photos
```

```bash
node animago/check.mjs test-photos/list.json
```

If a model changes, update its size and the version in `src/data/catch.json`.

## Credits

- [MobileNetV4](https://huggingface.co/timm/mobilenetv4_conv_medium.e250_r384_in12k), weights by Ross Wightman, Apache 2.0. Changed: the last layer is cut down to animals.
- [SlimSAM](https://github.com/czg1225/SlimSAM), based on Meta's Segment Anything, Apache 2.0. Changed: it works on smaller pictures.
- Names from [WordNet](https://wordnet.princeton.edu/), Princeton University.
- Sample and test photos from [iNaturalist](https://www.inaturalist.org/), all released into the public domain by the people who took them. The samples are credited on the page.

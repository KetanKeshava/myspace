# Beat my sleep model

The model behind https://ketankeshav.in/sleep-game/. It reads arm movement and heart rate from a watch and says, for every half minute of a night, whether the person was awake or in light, deep or REM sleep.

Every night is scored by a version of the model that never saw that person.

| | |
| --- | --- |
| Agrees with the sleep lab | 70.8% of 26,773 half minutes |
| Always answering "light" | 55.2% |
| Cohen's kappa, four stages | 0.53 |
| Found: awake, light, deep, REM | 51%, 74%, 63%, 75% |

This is a personal project on public data. It isn't connected to my work at Apnimed, and it isn't medical advice.

## Run it

Download the recordings from [PhysioNet](https://physionet.org/content/sleep-accel/1.0.0/), then:

```bash
pip install -r sleep/requirements.txt
```

```bash
python sleep/features.py path/to/sleep-accel nights.csv
```

```bash
python sleep/train.py nights.csv predictions.npz
```

```bash
python sleep/game.py nights.csv predictions.npz src/data/nights.json
```

| File | What it does |
| --- | --- |
| `features.py` | One row for every half minute of every night |
| `train.py` | The model, and the scoring: 31 rounds, each with one person held out |
| `game.py` | The five nights in the game, and the numbers its page mentions |
| `kaggle/` | The same work as a notebook, built from `train.py` |

## The data

Contains information from [Motion and heart rate from a wrist-worn wearable and labeled sleep from polysomnography](https://physionet.org/content/sleep-accel/1.0.0/), which is made available under the [ODC Attribution License](https://opendatacommons.org/licenses/by/1-0/). `src/data/nights.json` is derived from it and is shared under the same license.

- Walch, O. (2019). *Motion and heart rate from a wrist-worn wearable and labeled sleep from polysomnography* (version 1.0.0). PhysioNet. https://doi.org/10.13026/hmhs-py35
- Walch, O., Huang, Y., Forger, D., Goldstein, C. (2019). Sleep stage prediction with raw acceleration and photoplethysmography heart rate data derived from a consumer wearable device. *Sleep*, 42(12). https://doi.org/10.1093/sleep/zsz180
- Pollard, T., et al. (2026). PhysioNet. *Nature Health*. https://doi.org/10.1038/s44360-026-00096-z

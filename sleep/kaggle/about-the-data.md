**Title:** Sleep stages from an Apple Watch, 31 nights

**Subtitle:** Movement and heart rate every 30 seconds, with stages scored in a sleep lab

**License:** ODC Attribution License (ODC-By)

**Description:**

One row for every half minute of 31 nights: what a watch recorded, and what a sleep lab decided. It's small, tidy and ready to use, so you can go straight to the interesting question: how much can a watch really know about sleep?

I made it from raw recordings published by Olivia Walch on PhysioNet. The raw version has every accelerometer reading. This one summarizes each half minute.

| Column | What it is |
| --- | --- |
| `person` | The person's number in the original recordings |
| `epoch` | Half minutes since scoring began |
| `stage` | The lab's answer: 0 awake, 1 N1, 2 N2, 3 N3, 5 REM, -1 not scored. A few nights use 4, which the source doesn't explain |
| `movement` | Average change between accelerometer readings, in g |
| `readings` | How many accelerometer readings there were. Few or none means a gap |
| `arm_angle`, `arm_angle_sd` | Median tilt of the watch in degrees, and how much it varied |
| `heart_rate`, `heart_rate_sd` | Average beats per minute, and how much it varied. Includes 15 seconds either side |

**When you score a model, keep each person entirely in training or entirely in testing.** Neighboring half minutes are nearly identical, so a random split will look far better than it is.

You can also [try to beat my model](https://ketankeshav.in/sleep-game/) by eye.

**Credit**

Contains information from [Motion and heart rate from a wrist-worn wearable and labeled sleep from polysomnography](https://physionet.org/content/sleep-accel/1.0.0/), which is made available under the [ODC Attribution License](https://opendatacommons.org/licenses/by/1-0/). Please cite the original work:

- Walch, O. (2019). *Motion and heart rate from a wrist-worn wearable and labeled sleep from polysomnography* (version 1.0.0). PhysioNet. https://doi.org/10.13026/hmhs-py35
- Walch, O., Huang, Y., Forger, D., Goldstein, C. (2019). Sleep stage prediction with raw acceleration and photoplethysmography heart rate data derived from a consumer wearable device. *Sleep*, 42(12). https://doi.org/10.1093/sleep/zsz180
- Pollard, T., et al. (2026). PhysioNet. *Nature Health*. https://doi.org/10.1038/s44360-026-00096-z

# Data

`data/external/` is **gitignored**. Put third-party datasets there; they are
never committed to this public repo. Only derived summary numbers (for
example per-letter thresholds) go into the code, with a citation below.

## Mendeley ASL Image Dataset → `data/external/mendeley-asl/`

"American Sign Language Image Dataset (figerspelling original + keypoints +
evaluation)", Mendeley Data, V1, DOI 10.17632/97yd3b5f5h.1.
https://data.mendeley.com/datasets/97yd3b5f5h/1

- **License:** CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).
- **Changes we made:** we ran MediaPipe Hands over the "Dataset Original"
  images to get 21-point landmarks, then computed per-letter statistics to
  calibrate the classifier thresholds. No images are redistributed.
- No endorsement by the dataset authors is implied.

To use it, download the zip (about 3.5 GB) from the page above in a browser
and save it into `data/external/mendeley-asl/`.

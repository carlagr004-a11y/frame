# Training

Notebooks, scripts and settings files for training this project's models. Put each run's settings in
a file here and its results in `wiki/experiments/`.

- `data/`: datasets. Git ignores this folder, because datasets are large and may hold private
  pictures. Record in `wiki/datasets.md` where the data is kept.
- `runs/`: training output (checkpoints, curves). Also ignored by git; copy the final model to
  `site/models/` or upload it to Hugging Face.

Set up Python here with `uv venv --python 3.12` (`handbook/setup.md`).

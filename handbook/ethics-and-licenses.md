# Ethics, consent and licenses

Checked on 2026-11-26. This page is guidance for class projects, not legal advice.

## People in your data

- People who can be recognised in pictures, recordings or texts must agree to their use, in writing,
  for this purpose, with the option to withdraw. This includes classmates and family.
- Do not train on a living person's face, voice or name to imitate them without their consent.
  Hugging Face hosts many LoRAs of real singers and actors; they are an example of the problem, not a
  source.
- Voice cloning: clone only your own voice, or a voice whose owner agreed in writing.
- Keep private data out of the public repository. `training/data/` is excluded from git by default
  for this reason.

## Rights in your data

- Pictures from the internet are usually protected by copyright. Prefer your own photos and drawings,
  or open-access collections that publish public-domain or CC0 images: the Art Institute of Chicago,
  The Met, the Rijksmuseum, Wikimedia Commons (check each file).
- Record the source and license of every item, or at least of every collection, in
  `wiki/datasets.md`.
- Collections from communities (Indigenous, religious, local archives) may carry rules beyond
  copyright. The CARE principles (Collective benefit, Authority to control, Responsibility, Ethics)
  describe them.

## Model licenses

| Kind | Examples | What it means for your project |
|---|---|---|
| Permissive | Apache-2.0 (Qwen3.5, Gemma 4, FLUX.2 klein 4B, Z-Image, Depth Anything V2 Small), MIT | use, change and publish freely, with credit |
| Copyleft | AGPL-3.0 (YOLO26 and models trained from it), GPL-3.0 | your website's source code must be published under the same license; a public GitHub repository with an AGPL `LICENSE` file does this |
| Free below a revenue limit | FLUX Kommunity License (FLUX.3 Image Klein, below USD 5 million), LFM license (below USD 10 million), Llama community licenses | fine for class projects; read the terms before any commercial use; LoRAs trained on the model fall under it too |
| Non-commercial or research only | Qwen-Image research license, Apple's ML research license (Depth Pro 2), RMBG, FLUX.2 klein 9B | fine for study and exhibition; ask before selling anything made with it |
| Gated | SAM 3, FLUX.3 Image Klein, RMBG | each downloader must log in and accept terms, so a public website cannot load them for visitors |

A fine-tuned model or LoRA keeps the license of its base model. The dataset's license may add
conditions too.

## Being honest about outputs

- Label pictures, audio and text made by AI as such. Article 50 of the EU AI Act requires this for
  many uses since 2 August 2026.
- Say on the page what the model gets wrong and what its training data did and did not include.
  Detections, labels and scores are guesses.
- Test the model on examples from groups or styles your data covers poorly, and write down what you
  find. Bias in the base model passes into your fine-tune unless your data changes it.
- Projects that analyse bodies, faces or identities (Gaze Analyst detects how paintings present women's
  bodies) should explain their categories and their reasons on the page.

# Training an image LoRA

Checked on 2026-11-26. An image LoRA teaches a picture model a style, a subject or a visual vocabulary
from 20 to 50 of your own pictures. The result is a file of 20 to 300 MB that you switch on and off,
and mix at different strengths, in tools such as ComfyUI.

## Base model

Agents and older tutorials default to Stable Diffusion 1.5 or SDXL. Current models follow prompts far
better and need fewer tricks.

| Base model | License | Graphics memory for training | Choose it when |
|---|---|---|---|
| FLUX.2 klein base 4B (January 2026) | Apache-2.0 | about 12 GB and up with ai-toolkit's low-memory options (unverified for 8 GB) | the default: open license, good quality, fast |
| FLUX.3 Image Klein base (October 2026, 5.6 billion weights) | FLUX Kommunity License (free below USD 5 million revenue); gated, needs a Hugging Face login | 16 GB or more (unverified) | the best quality, and the license fits your plans; your LoRA falls under the same license |
| Z-Image base (January 2026, 6 billion weights) | Apache-2.0 | 16 GB or more | photographic subjects; LoRAs trained on Z-Image also load in the fast Z-Image Turbo |
| Z-Image Turbo with ostris' training adapter | Apache-2.0 | 16 GB or more | ai-toolkit's `zimage:turbo` setting keeps Turbo's 8-step drawing while the LoRA trains; used for the Goethe-Institut workshop in 2026 |
| Stable Diffusion 1.5 (2022) | CreativeML OpenRAIL-M | 6 to 8 GB; also trains in a browser | only when the computer cannot run anything newer |

Train on the "base" version of a model; the fast "distilled" or "turbo" versions are made for drawing,
not for training.

## Dataset

- 20 to 50 pictures, all showing what you want the LoRA to learn, varied in everything else.
- Square crops or similar proportions, at least 1024 pixels on the short side for the models above
  (512 for SD 1.5). Remove blurry pictures, watermarks and text unless the text is the point.
- A caption per picture with a trigger word (`datasets.md`). Describe what varies, so that the LoRA
  learns what stays the same.
- Rights and consent (`../ethics-and-licenses.md`). Do not train on a living artist's work or a real
  person's face without permission.

## Tools

| Tool | Interface | Systems | Install |
|---|---|---|---|
| ai-toolkit (ostris), commit 73c84b09 | web interface at http://localhost:8675 | Windows and Linux with NVIDIA; macOS experimental | `git clone https://github.com/ostris/ai-toolkit.git`, then `run_windows.bat` (Windows) or `./run_linux.sh`; on Windows the AI-Toolkit-Easy-Install script sets up Python and CUDA if the normal way fails |
| OneTrainer | desktop window with presets | Windows and Linux with NVIDIA; Mac scripts exist | `git clone https://github.com/Nerogar/OneTrainer.git`, then `install.bat` and `start-ui.bat` on Windows, `install.sh` and `start-ui.sh` elsewhere |
| kohya sd-scripts v0.13.1 | command line | Windows, Linux, macOS | for SD 1.5 and SDXL |
| Hosted trainers (fal.ai and others) | web | any | paid per run; no setup |

ai-toolkit supports FLUX.2 klein, FLUX.3 Image Klein, Z-Image and Z-Image Turbo. Its first run
downloads the base model (tens of gigabytes), so start it on a fast connection with enough disk space.

## Settings to start with

- Rank 16. A larger rank stores more detail and needs more pictures.
- Learning rate 0.0001. Higher learns faster and breaks sooner.
- About 100 steps per picture, 1,000 to 3,000 steps in total.
- Save the LoRA and draw sample pictures every 250 steps, from three of your captions and one prompt
  your pictures do not contain.
- 8-bit weights and the low-memory option on cards with less than 24 GB.

Too many steps make the LoRA copy your pictures instead of learning what they share. The saved files
form a timeline: in the AI Showcase workshop's examples, a middle file often worked better than the
last one.

## Comparing

Draw the same prompts with the same seed at LoRA strengths 0, 0.5, 0.75 and 1, and with the different
saved files. Use prompts with subjects your pictures never show: they reveal what the LoRA learned as
style and what it learned as content. Keep the grid in `wiki/experiments/`.

## On the website

Drawing pictures in a browser is possible but heavy: a current model is a download of several
gigabytes and takes about a minute per picture on a fast laptop (AI Showcase runs Z-Image Turbo with
LoRAs this way). Most image-LoRA projects work better as:

- a gallery of comparisons (base model and LoRA, same prompts and seeds), with the prompts, settings
  and the training pictures' sources shown;
- the LoRA file published on Hugging Face with a model card, linked from the site;
- an interactive part that runs in the browser, such as a captioning or dataset tool, around the
  gallery.

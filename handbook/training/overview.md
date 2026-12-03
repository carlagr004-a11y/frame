# Training: which kind, and where

Checked on 2026-11-26.

## First ask whether you need to train

Training takes days of data work and hours of computing. Try the cheaper options first, and keep
their results: they are the comparison that shows what your training changed.

| Approach | What changes | Data | Time | Example |
|---|---|---|---|---|
| A prompt or system prompt | nothing in the model; you instruct it | none | minutes | a chat model told to answer as a museum guide |
| Retrieval (RAG) | nothing; the model gets your texts with each question | your documents | an hour | answers based on an exhibition catalogue |
| Embeddings plus a small classifier | a tiny model on top of a frozen one | 10 to 50 examples per category | seconds to minutes | sorting facade photos by style (`classifiers.md`) |
| Fine-tuning a detector | the whole small model | 100 to 1,000 labelled pictures | 30 minutes to a few hours | Gaze Analyst (`vision-yolo.md`) |
| LoRA | small extra matrices beside the frozen model | 20 to 50 pictures, or 100 to 1,000 text examples | minutes to hours | a drawing style; a writing voice (`image-loras.md`, `language-models.md`) |
| Full fine-tune of a large model | all weights | thousands of examples | hours to days | rarely needed in class |
| Training from scratch | everything | very much | very long | only tiny teaching models |

LoRA (low-rank adaptation) keeps the original model frozen and trains two small matrices next to some
of its layers. The result is a small file (megabytes instead of gigabytes) that can be switched on and
off and mixed at different strengths, which makes before-and-after comparisons easy.

## Where to train

| Place | Graphics | Good for | Watch out for |
|---|---|---|---|
| Your Windows or Linux computer with an NVIDIA card | 8 GB or more (12 to 24 GB for image LoRAs on current models) | everything on this list | install the CUDA build of PyTorch (`../setup.md`) |
| A Mac with Apple silicon (M1 or newer, 16 GB or more) | shared memory | YOLO26 (MPS), language-model LoRAs (MLX-LM), small image LoRAs | some training tools support Macs only experimentally; slower than a large NVIDIA card for images |
| Google Colab, free | an NVIDIA T4 (16 GB) when available | YOLO26, language models up to about 4B with Unsloth | sessions end after idle time or when the free quota runs out; save to Drive or Hugging Face as you go |
| Kaggle notebooks, free | T4 or P100 | the same, more predictable | about 30 GPU hours per week, sessions up to 12 hours, phone verification required |
| Rented cloud GPUs (RunPod, Lambda, Vast.ai and others) or Colab Pro | any size, paid by the hour | image LoRAs on large models without your own card | costs money; stop the machine when finished |
| The browser | the visitor's graphics card | tiny models, a new last layer, small LoRAs (AI Showcase trains Qwen3 0.6B text LoRAs and SD 1.5 picture LoRAs in the browser) | slow for anything larger |
| Your laptop without a usable graphics card | none | embeddings plus a classifier | anything else: use Colab or Kaggle |

Measured times from AI Showcase, for orientation: a text LoRA on Qwen3 0.6B with MLX-LM on a Mac mini
(M4 Pro) took 15 seconds; an SD 1.5 picture LoRA with 200 steps in kohya sd-scripts on the same Mac,
6.4 minutes; 300 steps in the browser, about 12 minutes. Z-Image picture LoRAs ran for hours on large
graphics cards, so the workshop trained them overnight. Black Forest Labs advertises FLUX.2 klein LoRAs
in under an hour on one large card.

## The routine for every training run

1. Write down what you expect to change, and keep a fixed set of test inputs (prompts with a fixed
   seed, or pictures not used in training).
2. Run a very short training first (a few steps or one epoch) to test the whole path: data loading,
   saving, exporting, loading the result in the browser.
3. Run the real training. Save checkpoints along the way; a middle checkpoint is often better than the
   last one.
4. Compare the result with the base model on the test inputs, side by side.
5. Record everything in `wiki/experiments/` (template there): data, base model and version, settings,
   time, hardware, results, what to try next.

## Training with an agent

Agents can write training scripts and notebooks, but they often use outdated arguments and models.
Prefer the official notebooks and example configurations of each tool (linked on its page), and ask
the agent to adapt them rather than write from memory. Let the agent read the error messages; most
training errors are version mismatches or memory limits (`../troubleshooting.md`).

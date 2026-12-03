# 0001: Detection strategy for the first version

Date: 2026-12-03

## Context

FRAME needs to identify the main subject of a photograph in the browser, on phones and laptops,
within a 2-3 week deadline. The Colab experiments tested YOLO26m, Florence-2-base and Grounding DINO
tiny. YOLO is small and browser-friendly but only knows 80 everyday classes. Grounding DINO can find
buildings and architectural parts from text prompts but is a heavy Python model. Training a custom
detector would need a labelled architecture dataset that does not exist yet.

## Decision

Use YOLO26n exported to ONNX with ONNX Runtime Web, plus a JavaScript port of the student's
main-subject heuristic. Add tap-to-correct: the visitor can choose among detected candidates, or tap
the subject when nothing is found. Architecture detection is a later milestone.

Accept the AGPL-3.0 license of YOLO26: the site's source code is published under AGPL-3.0, with
credit to Ultralytics. The repository is public.

## Consequences

- The core works on phones and is achievable in the timeframe.
- Buildings, arches and balconies are not detected automatically. Two of the five test photos need
  manual correction, and the page must say so honestly.
- The interface gains a useful interaction: the visitor can correct the machine, which also makes the
  analysis more trustworthy.
- The browser version will not match the Colab YOLO26m results exactly; it uses the smaller n model.
- A later architecture mode can use OWLv2 (heavy) or a custom YOLO26n trained on a documented dataset.

# Systems that combine models and code

Many projects are more than one model: input goes through several steps, ordinary code combines the
results, and something turns them into what a person sees, hears or reads. Some sketches of such
systems, each with its stages:

| Project | Stages |
|---|---|
| A map guide that answers questions about a neighbourhood | language model with tools (`agents.md`) → geocoding and OpenStreetMap places → map markers → answer in plain language |
| A painting guide from a reference picture | depth model + edge detection + colour clustering + composition rules → rules written by the student → ordered painting steps |
| An archive you can talk to | text extraction (OCR) → embeddings → search → language model answers from the passages (RAG) |
| A sound piece that reacts to speech | microphone → speech to text → classifier or language model → choice of sounds → playback |
| A camera installation | webcam → pose or hand landmarks → ordinary code measures gestures → visuals |
| A collection sorter | pictures → embeddings → classifier trained on the student's categories → map of the collection |

## Plan the stages first

Write the stages into `wiki/project.md` before writing code, each with what it takes in and gives out,
and whether it needs a model at all:

| Stage | In | Out | How |
|---|---|---|---|
| (name) | (data) | (data) | model, ordinary code, web service, or the visitor |

Not every stage needs AI. Edges, colour palettes, word counts, distances on a map, rhythms in a sound
are ordinary computation: faster, predictable and easy to explain. Use a model where ordinary code
fails, such as understanding a question, depth from one picture, or finding objects.

## Pass plain data between stages

Give every stage a plain JSON result, for example:

```json
{
  "place": { "name": "Gwangjang Market", "lat": 37.570, "lon": 126.999 },
  "nearby": [{ "name": "Cafe Onion", "kind": "cafe", "distance_m": 120 }],
  "weather": { "temperature_celsius": 4, "conditions": "overcast" }
}
```

Then each stage can be tested on its own, shown on its own, replaced later (a better model) without
touching the others, and saved for comparison.

## Turning results into words

1. Rules first. Plain JavaScript turns facts into sentences ("The darkest values cover 18 percent of
   the picture; block them in first."). Rules are predictable and testable, and the student can write
   their own expertise into them.
2. A language model can then rephrase the rule output, change its tone or language. Give it the JSON
   and the sentences, and ask it not to add facts. Small models invent details when they are asked to
   analyse something themselves.
3. A vision-language model can describe what a picture shows, which rules cannot. Present its words
   as a suggestion.

`snippets/llm-text.js` has `jsonFromReply()` for prompts that ask a model for JSON.

## JavaScript or Python

The browser runs JavaScript. Python is fine for trying ideas in a notebook, but the website needs
JavaScript in the end:

- Prototype in whichever language is easier, with a few test inputs, and keep the inputs and expected
  results in `wiki/experiments/`.
- Port the final version to JavaScript and compare its output with the prototype on the same inputs.
- Pyodide runs Python with NumPy and OpenCV inside the browser, at the cost of a download of tens of
  megabytes and a slower start. It suits analysis that is long, already written in Python, and hard to
  port. Load it in a worker.

## Speed

- Load each model only when it is needed, and keep it loaded for the next input.
- Run each model in its own worker; heavy ordinary code can have a worker too.
- Show each stage's result as soon as it is ready instead of waiting for all of them.
- Scale inputs down before analysis: 512 to 1024 pixels is enough for most picture models, 16,000
  samples per second for speech.

# Agents in the browser

Checked on 2026-11-26. Working code: `examples/agent.html`, `examples/map-agent.html`,
`snippets/agent.js`, `snippets/agent-tools.js`.

An agent is a language model that can ask your page to do things: move a map, search a collection,
look up the weather, change a drawing, filter a dataset. The model never runs anything itself. It
writes a request in a fixed format; your JavaScript decides whether to run it and gives the result
back. Then the model continues, until it answers in plain text.

## The loop

1. The system prompt lists the tools: a name, a description the model reads, and the arguments as a
   JSON Schema. Open models such as Qwen and Gemma were trained on the "Hermes" format, with tools
   inside `<tools></tools>` and calls inside `<tool_call></tool_call>`.
2. The model replies. If the reply contains a tool call, the page runs that tool's JavaScript.
3. The result goes back into the conversation inside `<tool_response></tool_response>`, and the model
   is asked again.
4. A reply without a tool call is the answer. Stop after a fixed number of steps (six is plenty), so
   a confused model cannot loop forever.

`snippets/agent.js` has this loop with a parser that forgives the formatting mistakes small models
make (single quotes, a missing closing tag, a code fence instead of the tags).

## Tools

- A tool can act on the page (move the map, highlight a painting, play a sound) or fetch data from a
  web service. Page tools are the most interesting for art and design projects: the model becomes a
  way to steer your own interface with words.
- Write descriptions for the model: what the tool does, when to use it, what the arguments mean, with
  an example value.
- Return short results (names, numbers, a few sentences). Small models lose track in long prompts.
- Errors are results too: return `{ error: "..." }` and the model can try again differently.
- Web services must allow requests from web pages (CORS) and must not need a secret key, because
  anything in a public website is readable. Free services that work: Open-Meteo (weather and
  geocoding), Wikipedia and Wikidata, the Art Institute of Chicago, OpenStreetMap's Nominatim and
  Overpass (`data-and-maps.md`), the World Bank and Eurostat. `snippets/agent-tools.js` has several.
- Ask the visitor before tools with side effects run (the `approve` option of `runAgent`).

## Which model

| Model | Where | Notes (2026-11-26) |
|---|---|---|
| Qwen3.5 2B or 4B | WebLLM in the browser, WebGPU | the smallest current models that follow the tool format; 2B is about 2.2 GB of graphics memory |
| Qwen3.5 0.8B | WebLLM | too small for tools: in our test it repeated the same call six times, or called a function named "function_name" |
| Qwen3 1.7B | WebLLM | older (2025); handled two-step tasks (find a place, then list cafes near it) in our test |
| Gemma 4 E2B | WebLLM, Transformers.js | follows the same format (AI Showcase) |
| Chrome's built-in model | Chrome desktop only | no download for the visitor; `snippets/llm-chrome.js` |
| Qwen3.5 9B, Qwen3.8 27B | Ollama or LM Studio on the visitor's computer | far more reliable; `snippets/llm-local-server.js` |

## Making small models work

- Fewer tools per question. Every tool description lengthens the prompt. `pickTool()` in
  `snippets/agent.js` chooses one tool by keywords before the model sees the question.
- Bigger tools. One tool that finds a place and lists what is near it works better than two tools the
  model has to chain.
- Temperature 0 and thinking switched off (`enable_thinking: false` for Qwen) give faster, steadier
  calls.
- Catch repeats: if the model makes the same call twice, answer "you already made this call" instead
  of running it again. `runAgent` does this.
- Show every call and result on the page. Visitors (and you) see what the model asked for, and the
  agent stops being a black box.
- Test with the questions visitors will really ask, and write the failures into `wiki/experiments/`.

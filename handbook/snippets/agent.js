// From the AI Showcase project. An agent loop for small open models in the browser, written out so
// every step is visible. It works with any chat function, so the same loop runs with WebLLM, wllama,
// Chrome's built-in model or a local Ollama server (see the llm-*.js snippets).
//
//   1. Send the conversation, with the tool descriptions in the system prompt, to the model.
//   2. If the reply contains tool calls, run them, add the results to the conversation, go back to 1.
//   3. If the reply contains no tool call, it is the final answer.
//   4. Stop after maxSteps model calls, so a confused model cannot loop forever.
//
// The prompt follows the "Hermes" format that Qwen, Gemma and many other open models were trained on:
// tools as JSON inside <tools></tools>, calls inside <tool_call></tool_call>, results inside
// <tool_response></tool_response>. Small models make formatting mistakes; the parser forgives them.
//
//   const tools = [{ name: 'fly_to', description: 'Move the map to a place', parameters: {...}, run: async (args) => ... }];
//   const messages = [{ role: 'system', content: buildSystemPrompt('You control a map.', tools) },
//                     { role: 'user', content: 'Show me Seoul' }];
//   const { answer } = await runAgent({ chat, messages, tools, onEvent: console.log });

/**
 * @typedef {{ role: 'system' | 'user' | 'assistant', content: string }} ChatMessage
 * @typedef {{ name: string, arguments: Record<string, any> }} ToolCall
 * @typedef {object} Tool
 * @property {string} name
 * @property {string} description  what the model reads to decide when to use the tool
 * @property {{ type: 'object', properties: Record<string, any>, required?: string[] }} parameters  JSON Schema of the arguments
 * @property {(args: Record<string, any>) => unknown | Promise<unknown>} run  your JavaScript; return text or plain data
 * @typedef {(request: { messages: ChatMessage[], onToken?: (piece: string) => void, signal?: AbortSignal }) => Promise<string>} ChatFunction
 */

/**
 * The system prompt that tells the model which tools exist and how to call them.
 * @param {string} instructions  your own instructions: role, tone, what the page is for
 * @param {Tool[]} tools
 */
export function buildSystemPrompt(instructions, tools) {
  const signatures = tools
    .map((t) => JSON.stringify({ type: 'function', function: { name: t.name, description: t.description, parameters: t.parameters } }))
    .join('\n');
  return `${instructions.trim()}

You can call functions. Their signatures are inside <tools></tools>:
<tools>
${signatures}
</tools>

To call a function, reply with a JSON object inside <tool_call></tool_call> tags, and nothing else:
<tool_call>
{"name": "function_name", "arguments": {"argument": "value"}}
</tool_call>

The result comes back inside <tool_response></tool_response>. Use the results to answer. When you
have enough information, answer the user in plain sentences without any tool call. Never invent a
function result.`;
}

/** Almost-JSON to JSON: single quotes to double quotes, trailing commas removed. @param {string} text */
export function looseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return JSON.parse(text.replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, (_, s) => JSON.stringify(s)).replace(/,\s*([}\]])/g, '$1'));
  }
}

/** The outermost {...} in a string, counting braces outside of strings. @param {string} text */
function firstObject(text) {
  const start = text.indexOf('{');
  if (start < 0) return null;
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (c === '"' && text[i - 1] !== '\\') inString = !inString;
    if (inString) continue;
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return text.slice(start, i + 1);
  }
  return null;
}

/**
 * Tool calls in a model's reply. Accepts a missing closing tag, single quotes, trailing commas, a
 * ```json fence instead of the tags, and "parameters" instead of "arguments".
 * @param {string} text
 * @returns {ToolCall[]}
 */
export function parseToolCalls(text) {
  const visible = text.replace(/<think>[\s\S]*?(<\/think>|$)/g, '');
  const candidates = [...visible.matchAll(/<tool_call>([\s\S]*?)(<\/tool_call>|$)/g)].map((m) => m[1]);
  if (!candidates.length) candidates.push(...[...visible.matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].map((m) => m[1]));
  /** @type {ToolCall[]} */
  const calls = [];
  for (const candidate of candidates) {
    const json = firstObject(candidate);
    if (!json) continue;
    try {
      const obj = looseJson(json);
      const name = obj.name ?? obj.function?.name;
      let args = obj.arguments ?? obj.parameters ?? obj.function?.arguments ?? {};
      if (typeof args === 'string') args = looseJson(args);
      if (typeof name === 'string') calls.push({ name, arguments: args });
    } catch {
      // Unreadable: the loop treats the text as an answer instead.
    }
  }
  return calls;
}

/** The text around the tool calls, without thinking. @param {string} text */
export function textOutsideCalls(text) {
  return text.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').replace(/<tool_call>[\s\S]*?(<\/tool_call>|$)/g, '').trim();
}

/**
 * Run the agent until it answers, is stopped, or reaches the step limit.
 * @param {object} options
 * @param {ChatFunction} options.chat
 * @param {ChatMessage[]} options.messages  system prompt (from buildSystemPrompt) and conversation
 * @param {Tool[]} options.tools
 * @param {number} [options.maxSteps]
 * @param {(event: { type: string, [key: string]: any }) => void} [options.onEvent]  thought, call, result, answer, limit
 * @param {(call: ToolCall) => Promise<boolean>} [options.approve]  ask the visitor before a call runs
 * @param {(piece: string) => void} [options.onToken]
 * @param {AbortSignal} [options.signal]
 */
export async function runAgent({ chat, messages, tools, maxSteps = 6, onEvent = () => {}, approve, onToken, signal }) {
  const conversation = [...messages];
  const done = new Set(); // calls already made, to catch a model that repeats itself
  for (let step = 1; step <= maxSteps; step++) {
    const text = await chat({ messages: conversation, onToken, signal });
    if (signal?.aborted) return { answer: '', messages: conversation };
    conversation.push({ role: 'assistant', content: text });

    const calls = parseToolCalls(text);
    if (calls.length === 0) {
      const answer = textOutsideCalls(text);
      onEvent({ type: 'answer', text: answer, step });
      return { answer, messages: conversation };
    }
    const thought = textOutsideCalls(text);
    if (thought) onEvent({ type: 'thought', text: thought, step });

    const responses = [];
    for (const call of calls) {
      onEvent({ type: 'call', call, step });
      if (approve && !(await approve(call))) {
        responses.push(JSON.stringify({ name: call.name, error: 'The user did not allow this call.' }));
        continue;
      }
      let result;
      let ok = true;
      const key = JSON.stringify([call.name, call.arguments ?? {}]);
      try {
        const tool = tools.find((t) => t.name === call.name);
        if (!tool) throw new Error(`There is no function called "${call.name}"`);
        // Small models often repeat a call that already worked; saying so makes them move on.
        if (done.has(key)) throw new Error('You already made this call; its result is above. Call a different function, or answer the user now.');
        done.add(key);
        result = await tool.run(call.arguments ?? {});
      } catch (error) {
        // The model sees its mistake and can try again.
        ok = false;
        result = { error: error instanceof Error ? error.message : String(error) };
      }
      onEvent({ type: 'result', call, result, ok, step });
      responses.push(JSON.stringify({ name: call.name, content: result }));
    }
    // Results go back as a user message: every chat template understands that.
    conversation.push({ role: 'user', content: responses.map((r) => `<tool_response>\n${r}\n</tool_response>`).join('\n') });
  }
  onEvent({ type: 'limit', step: maxSteps });
  return { answer: '', messages: conversation };
}

/**
 * Pick one tool by keywords before asking the model. Every tool description makes the prompt longer,
 * and a model of under 2 billion weights loses track of the question in a long prompt. With one tool
 * in the prompt, it only has to decide whether to call it.
 * @param {string} question
 * @param {[string, string[]][]} keywords  [tool name, words that point to it], checked in order
 */
export function pickTool(question, keywords) {
  const q = question.toLowerCase();
  for (const [name, words] of keywords) if (words.some((w) => q.includes(w))) return name;
  return null;
}

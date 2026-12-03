// From the AI Showcase project. Show a language model's Markdown answer formatted (bold, lists,
// tables, code), safely. Model output is untrusted: marked turns Markdown into HTML, and that HTML
// could contain anything the model wrote (<script>, <img onerror=...>). The HTML is parsed into a
// separate document, where nothing runs, and only allowed elements and attributes are copied into
// the page. Everything else becomes plain text.
//
//   showMarkdown(answerElement, replyText);   // call again with the longer text while it streams

import { Marked } from 'https://cdn.jsdelivr.net/npm/marked@18.1.1/lib/marked.esm.js';

const escapeHtml = (/** @type {string} */ s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// HTML that the model writes is shown as text: a model asked for a web page should show its code.
const markdown = new Marked({ gfm: true, breaks: true, renderer: { html: ({ text }) => escapeHtml(text) } });

const ALLOWED = new Set(['p', 'br', 'hr', 'strong', 'em', 'del', 'code', 'pre', 'blockquote', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'a']);
const DROPPED = new Set(['script', 'style', 'iframe', 'object', 'embed', 'template', 'noscript', 'svg', 'math']);

/** @param {Node} node @param {Node} target */
function copySafe(node, target) {
  for (const child of node.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) {
      target.appendChild(document.createTextNode(child.textContent ?? ''));
      continue;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) continue;
    const element = /** @type {Element} */ (child);
    const tag = element.tagName.toLowerCase();
    if (DROPPED.has(tag)) continue;
    if (tag === 'img') {
      // No pictures: a model could otherwise make the browser load any address. Show the description.
      const alt = element.getAttribute('alt');
      if (alt) target.appendChild(document.createTextNode(alt));
      continue;
    }
    if (!ALLOWED.has(tag)) {
      copySafe(element, target); // unknown tag: keep its text
      continue;
    }
    const el = document.createElement(tag);
    if (tag === 'a') {
      const href = element.getAttribute('href') ?? '';
      // Only web and mail links; "javascript:" and "data:" links could run code.
      if (/^(https?:|mailto:)/i.test(href)) {
        el.setAttribute('href', href);
        el.setAttribute('rel', 'noopener noreferrer nofollow');
        el.setAttribute('target', '_blank');
      }
    }
    copySafe(element, el);
    target.appendChild(el);
  }
}

/** Markdown to a safe DOM fragment. @param {string} text */
export function renderSafeMarkdown(text) {
  const html = /** @type {string} */ (markdown.parse(text, { async: false }));
  const parsed = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  const fragment = document.createDocumentFragment();
  copySafe(parsed.body, fragment);
  return fragment;
}

/** @param {Element} element @param {string} text */
export function showMarkdown(element, text) {
  element.replaceChildren(renderSafeMarkdown(text));
}

// Checks before publishing, with no packages to install. Run it with:  node tools/check-site.mjs
// The deploy workflow runs it too and stops publishing when it reports an error.
//
// It looks for the problems that most often break a site on GitHub Pages although it worked locally:
// files that are too large, links to files that do not exist (also when only upper and lower case
// differ, which Windows and macOS ignore but GitHub Pages does not), links starting with "/",
// libraries loaded from a CDN without a fixed version, and access tokens that must never be public.

import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const SITE = join(ROOT, 'site');
const MB = 1024 * 1024;

/** @type {string[]} */ const errors = [];
/** @type {string[]} */ const warnings = [];
const rel = (/** @type {string} */ path) => relative(ROOT, path).split(sep).join('/');

// ---------------------------------------------------------------- which files to look at

/** Every file in a folder, recursively. */
function walk(/** @type {string} */ dir) {
  /** @type {string[]} */ const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    // Skip what .gitignore excludes, for folders that are not a git repository yet (an unzipped copy).
    if (['.git', 'node_modules', '.venv', 'venv'].includes(entry.name)) continue;
    if (['training/data', 'training/runs'].includes(rel(join(dir, entry.name)))) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(path));
    else out.push(path);
  }
  return out;
}

/** Files git would publish: tracked ones plus new ones that .gitignore does not exclude. */
function repoFiles() {
  try {
    const list = execSync('git ls-files --cached --others --exclude-standard', { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return list.split('\n').filter(Boolean).map((p) => join(ROOT, p)).filter((p) => existsSync(p));
  } catch {
    return walk(ROOT); // git is not installed or this is not a git folder
  }
}

const TEXT = new Set(['.html', '.htm', '.css', '.js', '.mjs', '.cjs', '.json', '.md', '.txt', '.yml', '.yaml', '.py', '.ipynb', '.toml', '.env', '.cfg', '.ini', '.sh', '.bat', '.ps1', '.svg']);
const isText = (/** @type {string} */ path) => TEXT.has(extname(path).toLowerCase()) || !extname(path);

// ---------------------------------------------------------------- 1. required files

if (!existsSync(join(SITE, 'index.html'))) errors.push('site/index.html is missing; GitHub Pages needs it as the start page.');
if (!existsSync(join(ROOT, 'README.md'))) warnings.push('README.md is missing; visitors of the repository need it.');

// ---------------------------------------------------------------- 2. sizes and secrets in the repository

const SECRETS = [
  [/hf_[A-Za-z0-9]{30,}/, 'a Hugging Face token'],
  [/sk-(?:proj-|ant-)?[A-Za-z0-9_-]{20,}/, 'an OpenAI or Anthropic API key'],
  [/gh[pousr]_[A-Za-z0-9]{36,}/, 'a GitHub token'],
  [/github_pat_[A-Za-z0-9_]{40,}/, 'a GitHub token'],
  [/AKIA[0-9A-Z]{16}/, 'an AWS key'],
  [/AIza[0-9A-Za-z_-]{35}/, 'a Google API key'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'a private key'],
];

let siteBytes = 0;
for (const path of repoFiles()) {
  const size = statSync(path).size;
  if (path.startsWith(SITE + sep)) siteBytes += size;
  if (size > 100 * MB) errors.push(`${rel(path)} is ${(size / MB).toFixed(0)} MB. Git refuses files over 100 MB; host it on Hugging Face (handbook/github-pages.md).`);
  else if (size > 50 * MB) warnings.push(`${rel(path)} is ${(size / MB).toFixed(0)} MB. Consider Hugging Face for files over 50 MB.`);
  if (isText(path) && size < 5 * MB && !rel(path).startsWith('tools/check-site')) {
    const text = readFileSync(path, 'utf8');
    for (const [pattern, name] of SECRETS) {
      if (/** @type {RegExp} */ (pattern).test(text)) errors.push(`${rel(path)} seems to contain ${name}. Remove it, and revoke it on the service's website if it was ever pushed.`);
    }
  }
}
if (siteBytes > 1000 * MB) errors.push(`site/ holds ${(siteBytes / MB).toFixed(0)} MB; GitHub Pages allows 1 GB.`);
else if (siteBytes > 500 * MB) warnings.push(`site/ holds ${(siteBytes / MB).toFixed(0)} MB of the 1 GB GitHub Pages allows.`);

// ---------------------------------------------------------------- 3. links and imports inside site/

/** Does this path exist with exactly this upper and lower case? */
function existsExactly(/** @type {string} */ path) {
  if (!existsSync(path)) return false;
  let current = ROOT;
  for (const part of relative(ROOT, path).split(sep)) {
    if (part === '' || part === '.') continue;
    if (part === '..') return existsSync(path);
    if (!readdirSync(current).includes(part)) return false;
    current = join(current, part);
  }
  return true;
}

/** Collect the addresses a file refers to. */
function references(/** @type {string} */ path, /** @type {string} */ text) {
  const ext = extname(path).toLowerCase();
  /** @type {string[]} */ const refs = [];
  const add = (/** @type {RegExp} */ re) => { for (const m of text.matchAll(re)) refs.push(m[1]); };
  if (ext === '.html' || ext === '.htm') {
    const noComments = text.replace(/<!--[\s\S]*?-->/g, '');
    for (const m of noComments.matchAll(/\s(?:src|href|poster|data-src)\s*=\s*["']([^"']+)["']/gi)) refs.push(m[1]);
    for (const m of noComments.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) refs.push(...references('inline.js', m[1]));
  } else if (ext === '.css') {
    add(/url\(\s*["']?([^"')]+)["']?\s*\)/g);
    add(/@import\s+["']([^"']+)["']/g);
  } else if (ext === '.js' || ext === '.mjs') {
    const code = text.replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    add(/\bimport\s[^'"]*?from\s*["']([^"']+)["']/g);
    add(/\bimport\s*["']([^"']+)["']/g);
    add(/\bimport\(\s*["']([^"']+)["']\s*\)/g);
    add(/new URL\(\s*["']([^"']+)["']\s*,\s*import\.meta\.url\s*\)/g);
    add(/\bfetch\(\s*["'](\.{1,2}\/[^"']+)["']/g);
    add(/new Worker\(\s*["']([^"']+)["']/g);
  }
  return refs;
}

const CDN = /^https:\/\/(?:cdn\.jsdelivr\.net\/npm|esm\.run|unpkg\.com|esm\.sh)\/((?:@[^/@]+\/)?[^/@?#]+)(?:@([^/?#]+))?/;

for (const path of walk(SITE)) {
  const ext = extname(path).toLowerCase();
  if (!['.html', '.htm', '.css', '.js', '.mjs'].includes(ext)) continue;
  const text = readFileSync(path, 'utf8');
  for (const ref of references(path, text)) {
    if (/^(?:mailto:|tel:|data:|blob:|javascript:|#)/i.test(ref) || ref.includes('${')) continue;
    const cdn = CDN.exec(ref);
    if (cdn) {
      if (!cdn[2] || !/^\d+\.\d+\.\d+/.test(cdn[2])) {
        warnings.push(`${rel(path)} loads ${cdn[1]} without an exact version (${ref}). Write it as ${cdn[1]}@1.2.3, so a new release cannot break the site.`);
      }
      continue;
    }
    if (/^(?:https?:)?\/\//i.test(ref)) continue;
    if (ref.startsWith('/')) {
      errors.push(`${rel(path)} links to "${ref}". On GitHub Pages the site lives under /<repository>/, so this points outside it. Use a relative link such as ".${ref}".`);
      continue;
    }
    const clean = decodeURIComponent(ref.split(/[?#]/)[0]);
    if (!clean) continue;
    let target = resolve(dirname(path), clean);
    if (clean.endsWith('/')) target = join(target, 'index.html');
    if (!existsSync(target)) {
      errors.push(`${rel(path)} refers to "${ref}", which does not exist.`);
    } else if (!existsExactly(target)) {
      errors.push(`${rel(path)} refers to "${ref}", but the file's upper and lower case differ. It works on Windows and macOS and fails on GitHub Pages.`);
    }
  }
}

// ---------------------------------------------------------------- report

for (const w of warnings) console.log(`warning: ${w}`);
for (const e of errors) console.log(`error:   ${e}`);
if (errors.length) {
  console.log(`\n${errors.length} error(s), ${warnings.length} warning(s). Fix the errors before publishing.`);
  process.exit(1);
}
console.log(`\nNo errors${warnings.length ? `, ${warnings.length} warning(s)` : ''}. site/ holds ${(siteBytes / MB).toFixed(1)} MB.`);

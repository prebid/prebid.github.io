#!/usr/bin/env node
'use strict';

// Extract the Prebid.js integration examples that pages read from
// site.data.prebidjs_examples["integrationExamples/..."] into _data/prebidjs_examples.json.
// Files come from prebid/Prebid.js at `prebidjs_examples_ref` in _config.yml, or from a local
// Prebid.js checkout named by PREBIDJS_EXAMPLES_DIR. Each example marks what the docs show:
//   <!-- docs:html:start --> ... <!-- docs:html:end -->   markup for the html tab
//   // docs:js:start ... // docs:js:end                   script for the js tab and the result
// A missing file or marker fails the build. When GitHub can't be reached, an existing
// _data/prebidjs_examples.json for the same ref and paths is kept.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');

const REPOSITORY = 'prebid/Prebid.js';
const ROOT = path.resolve(__dirname, '../..');
const CONFIG = path.join(ROOT, '_config.yml');
const OUTPUT = path.join(ROOT, '_data/prebidjs_examples.json');
const SKIP_DIRS = new Set(['_site', 'node_modules', 'vendor', 'pagefind']);
const REFERENCE = /site\.data\.prebidjs_examples\[\s*["']([^"']+)["']\s*\]/g;
const EXAMPLE_PATH = /^integrationExamples\/[\w-]+(?:\/[\w.-]+)*\.html$/;

function readRef(config) {
  const match = config.match(/^prebidjs_examples_ref:\s*["']?([\w./-]+)["']?\s*(?:#.*)?$/m);
  assert(match, '_config.yml: prebidjs_examples_ref is missing');
  return match[1];
}

async function findReferences(dir = ROOT, found = new Set()) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await findReferences(full, found);
    } else if (/\.(md|html)$/.test(entry.name)) {
      for (const [, example] of (await fs.readFile(full, 'utf8')).matchAll(REFERENCE)) {
        assert(EXAMPLE_PATH.test(example) && !example.split('/').includes('..'),
          `${path.relative(ROOT, full)}: invalid Prebid.js example path "${example}"`);
        found.add(example);
      }
    }
  }
  return found;
}

function dedent(lines) {
  const indents = lines.filter(line => line.trim()).map(line => line.match(/^ */)[0].length);
  const min = indents.length ? Math.min(...indents) : 0;
  return lines.map(line => line.slice(min).trimEnd());
}

function trimBlank(lines) {
  let start = 0;
  let end = lines.length;
  while (start < end && !lines[start].trim()) start++;
  while (end > start && !lines[end - 1].trim()) end--;
  return lines.slice(start, end);
}

// Lines strictly between the one start and one end marker line of a section.
function section(lines, name, pattern, file) {
  const find = edge => lines.flatMap((line, index) => pattern(`docs:${name}:${edge}`).test(line) ? [index] : []);
  const starts = find('start');
  const ends = find('end');
  assert(starts.length === 1 && ends.length === 1 && starts[0] < ends[0],
    `${file}: expected one docs:${name}:start marker followed by one docs:${name}:end marker`);
  return lines.slice(starts[0] + 1, ends[0]);
}

const htmlMarker = marker => new RegExp(`^\\s*<!--\\s*${marker}\\s*-->\\s*$`);
const jsMarker = marker => new RegExp(`^\\s*//\\s*${marker}\\s*$`);

function extractExample(source, file) {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const html = trimBlank(dedent(section(lines, 'html', htmlMarker, file)));
  const js = trimBlank(dedent(section(lines, 'js', jsMarker, file)));
  for (const [name, part] of [['html', html], ['js', js]]) {
    assert(part.length > 0, `${file}: the docs:${name} section is empty`);
    assert(!part.some(line => /docs:\w+:(start|end)/.test(line)), `${file}: unexpected docs marker inside the docs:${name} section`);
  }
  return { html: html.join('\n'), js: js.join('\n') };
}

async function readSource(file, ref, localDir) {
  if (localDir) return fs.readFile(path.join(localDir, file), 'utf8');
  const url = `https://raw.githubusercontent.com/${REPOSITORY}/${ref}/${file}`;
  const response = await fetch(url);
  if (!response.ok) {
    const error = new Error(`${url}: HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.text();
}

async function readExisting() {
  try {
    return JSON.parse(await fs.readFile(OUTPUT, 'utf8'));
  } catch {
    return {};
  }
}

async function buildExamples({ ref, files, localDir, read = readSource }) {
  const examples = {};
  for (const file of [...files].sort()) {
    examples[file] = {
      ...extractExample(await read(file, ref, localDir), file),
      ref: localDir ? 'local' : ref,
      url: `https://github.com/${REPOSITORY}/blob/${ref}/${file}`,
    };
  }
  return examples;
}

async function main() {
  const ref = readRef(await fs.readFile(CONFIG, 'utf8'));
  const files = await findReferences();
  const localDir = process.env.PREBIDJS_EXAMPLES_DIR;
  let examples;
  try {
    examples = await buildExamples({ ref, files, localDir });
  } catch (error) {
    const existing = await readExisting();
    const reusable = !localDir && (error.status === undefined || error.status >= 500) && error.code !== 'ERR_ASSERTION' &&
      [...files].every(file => existing[file] && existing[file].ref === ref);
    if (!reusable) {
      throw new Error(`Could not extract the Prebid.js examples at ${localDir || ref}: ${error.message}\n` +
        'Check the example path and its docs markers, or set PREBIDJS_EXAMPLES_DIR to a local Prebid.js checkout to build offline.');
    }
    console.warn(`Prebid.js examples: ${error.message}; keeping ${path.relative(ROOT, OUTPUT)} for ${ref}`);
    return;
  }
  await fs.writeFile(OUTPUT, `${JSON.stringify(examples, null, 2)}\n`);
  console.log(`Prebid.js examples: ${files.size} extracted from ${localDir || `${REPOSITORY}@${ref}`}`);
}

if (require.main === module) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { OUTPUT, buildExamples, main, extractExample, findReferences, readRef };

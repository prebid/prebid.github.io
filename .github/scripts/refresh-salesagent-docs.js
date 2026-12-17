#!/usr/bin/env node
'use strict';

// Publish the salesagent guides listed in _data/salesagent_docs.yml, fetched at the
// latest salesagent release tag. Every page is built and checked in memory before
// anything is written, so a missing file, an unresolvable link or Markdown this
// site cannot render stops the build and the last deployed site stays live.
// Relative images point at raw.githubusercontent.com at the same tag; none are copied.
// Mermaid blocks, which GitHub draws as diagrams, are shown as their source text.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');

const REPOSITORY = 'prebid/salesagent';
const ROOT = path.resolve(__dirname, '../..');
const MANIFEST = path.join(ROOT, '_data/salesagent_docs.yml');
const OUTPUT_DIR = 'agents/salesagent';
const MANIFEST_KEYS = ['source', 'path', 'title', 'description', 'order'];
const ALERTS = { NOTE: 'info', TIP: 'success', IMPORTANT: 'info', WARNING: 'warning', CAUTION: 'danger' };

// The manifest is a list of flat `key: value` maps; anything else is rejected
// rather than guessed at, since the build has no YAML library before `npm ci`.
function parseManifest(text) {
  const entries = [];
  let entry;
  text.replace(/\r\n/g, '\n').split('\n').forEach((line, index) => {
    if (/^\s*(#.*)?$/.test(line)) return;
    const match = line.match(/^(- |  )([a-z_]+): (.+)$/);
    assert(match, `_data/salesagent_docs.yml line ${index + 1}: expected "- key: value" or "  key: value"`);
    const [, prefix, key, raw] = match;
    if (prefix === '- ') entries.push(entry = {});
    assert(entry, `_data/salesagent_docs.yml line ${index + 1}: field outside a list item`);
    assert(!(key in entry), `_data/salesagent_docs.yml line ${index + 1}: duplicate ${key}`);
    entry[key] = /^\d+$/.test(raw) ? Number(raw) : raw.trim();
  });
  return entries;
}

function validateManifest(entries) {
  assert(entries.length > 0, 'Empty Sales Agent docs manifest');
  const sources = new Set();
  const paths = new Set();
  const orders = new Set();
  for (const entry of entries) {
    assert.deepEqual(Object.keys(entry).sort(), [...MANIFEST_KEYS].sort(), `Manifest entry fields: ${JSON.stringify(entry)}`);
    assert.match(entry.source, /^docs\/[\w./-]+\.md$/, `Invalid manifest source: ${entry.source}`);
    assert.match(entry.path, new RegExp(`^${OUTPUT_DIR}/[\\w/-]+\\.md$`), `Invalid manifest path: ${entry.path}`);
    for (const p of [entry.source, entry.path]) assert(!p.split('/').includes('..'), `Invalid manifest path: ${p}`);
    for (const key of ['title', 'description']) {
      assert(typeof entry[key] === 'string' && entry[key].length > 0 && !/[{}"]/.test(entry[key]), `Invalid ${key}: ${entry.source}`);
    }
    assert(Number.isSafeInteger(entry.order) && entry.order > 0, `Invalid order: ${entry.source}`);
    for (const [seen, value] of [[sources, entry.source], [paths, entry.path], [orders, entry.order]]) {
      assert(!seen.has(value), `Duplicate manifest value: ${value}`);
      seen.add(value);
    }
  }
  return [...entries].sort((a, b) => a.order - b.order);
}

function siteUrl(entry) {
  return `/${entry.path.replace(/\.md$/, '.html')}`;
}

// GitHub's heading anchors; kramdown's GFM parser generates the same ids.
function slug(text) {
  return text
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '')
    .replace(/ /g, '-');
}

const LIST_ITEM = /^\s*(?:[-*+]|\d+[.)])\s/;
const INDENTED = /^(?: {4}|\t)/;

// true for each line outside code: fenced blocks (including fences inside blockquotes) and
// indented code blocks. An indented run counts as code only after a blank line that does not
// follow a list item or its indented continuation, where indentation continues the list instead.
function proseLines(lines) {
  let fence = null;
  let indented = false;
  let previousBlank = true;
  let inList = false;
  return lines.map(line => {
    const blank = !line.trim();
    const marker = line.replace(/^(?:\s*>)+/, '').match(/^\s*(`{3,}|~{3,})(.*)$/);
    let prose;
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = null;
      prose = false;
    } else if (indented && (blank || INDENTED.test(line))) {
      prose = false;
    } else if (!blank && previousBlank && !inList && INDENTED.test(line)) {
      indented = true;
      prose = false;
    } else {
      indented = false;
      if (marker) fence = marker[1];
      prose = !marker;
      if (!blank) inList = LIST_ITEM.test(line) || (inList && (INDENTED.test(line) || !previousBlank));
    }
    previousBlank = blank;
    return prose;
  });
}

// Calls fn(line) for each line outside fenced code blocks; fn may return a replacement.
function mapProse(lines, fn) {
  const prose = proseLines(lines);
  return lines.map((line, index) => {
    if (!prose[index]) return line;
    const result = fn(line);
    return result === undefined ? line : result;
  });
}

function anchors(markdown) {
  const ids = new Set();
  const counts = new Map();
  const lines = markdown.split('\n');
  const prose = proseLines(lines);
  const add = text => {
    const base = slug(text);
    const count = counts.get(base) || 0;
    counts.set(base, count + 1);
    ids.add(count ? `${base}-${count}` : base);
  };
  lines.forEach((line, index) => {
    if (!prose[index]) return;
    const heading = line.match(/^ {0,3}#{1,6}\s+(.*?)(?:\s+#+)?\s*$/);
    const next = lines[index + 1];
    // Setext: a one-line paragraph underlined with === or ---.
    const setext = prose[index + 1] && /^ {0,3}(?:=+|-+)\s*$/.test(next || '') && line.trim() &&
      !(lines[index - 1] || '').trim() && !/^ {0,3}(?:#|>|[-*+]\s|\d+[.)]\s|\||<)/.test(line);
    if (heading) add(heading[1]);
    else if (setext) add(line.trim());
    for (const match of line.matchAll(/\b(?:id|name)\s*=\s*["']([^"']+)["']/g)) ids.add(match[1]);
  });
  return ids;
}

// Replace code spans with placeholders so links inside them are left alone.
function withoutCodeSpans(line, fn) {
  const spans = [];
  const masked = line.replace(/(`+)[\s\S]*?\1/g, span => `\u0000${spans.push(span) - 1}\u0000`);
  return fn(masked).replace(/\u0000(\d+)\u0000/g, (_, i) => spans[i]);
}

function createLinkResolver({ tag, entries, tree, sources }) {
  const bySource = new Map(entries.map(entry => [entry.source, entry]));
  const anchorCache = new Map();
  const anchorsOf = source => {
    if (!anchorCache.has(source)) anchorCache.set(source, anchors(sources.get(source)));
    return anchorCache.get(source);
  };
  const checkAnchor = (source, fragment, from) => {
    if (!fragment) return;
    assert(anchorsOf(source).has(decodeURIComponent(fragment)), `${from}: no heading for #${fragment} in ${source}`);
  };

  return function resolve(url, from, { image = false } = {}) {
    if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(url)) return url;
    if (url.startsWith('#')) {
      checkAnchor(from, url.slice(1), from);
      return url;
    }
    assert(!url.includes('?'), `${from}: unsupported query string in link ${url}`);
    const [rawPath, fragment = ''] = url.split('#');
    const decoded = decodeURIComponent(rawPath);
    const joined = decoded.startsWith('/') ? decoded.slice(1) : path.posix.join(path.posix.dirname(from), decoded);
    const target = path.posix.normalize(joined).replace(/\/$/, '');
    assert(target !== '.' && !target.startsWith('..'), `${from}: link leaves the repository: ${url}`);
    const hash = fragment ? `#${fragment}` : '';
    const type = tree.get(target);
    assert(type, `${from}: link target does not exist at ${tag}: ${url}`);

    if (type === 'tree') {
      assert(!image, `${from}: image points at a directory: ${url}`);
      const readme = bySource.get(`${target}/README.md`);
      if (readme) {
        checkAnchor(readme.source, fragment, from);
        return siteUrl(readme) + hash;
      }
      return `https://github.com/${REPOSITORY}/tree/${tag}/${encodeURI(target)}${hash}`;
    }
    if (image) return `https://raw.githubusercontent.com/${REPOSITORY}/${tag}/${encodeURI(target)}`;
    const page = bySource.get(target);
    if (page) {
      checkAnchor(page.source, fragment, from);
      return siteUrl(page) + hash;
    }
    return `https://github.com/${REPOSITORY}/blob/${tag}/${encodeURI(target)}${hash}`;
  };
}

const INLINE_LINK = /(!?)\[((?:[^[\]]|\[[^[\]]*\])*)\]\(\s*(<[^>\n]*>|[^\s()]+)(\s+(?:"[^"]*"|'[^']*'|\([^()]*\)))?\s*\)/g;

const referenceLabel = label => label.trim().replace(/\s+/g, ' ').toLowerCase();

function rewriteLinks(markdown, from, resolve) {
  const lines = markdown.split('\n');
  // Reference definitions used by images (`![alt][label]`, `![label]`) resolve as images.
  const imageLabels = new Set();
  mapProse(lines, line => withoutCodeSpans(line, text => {
    for (const [, alt, label] of text.matchAll(/!\[((?:[^[\]]|\[[^[\]]*\])*)\](?:\[([^\]]*)\])?(?!\()/g)) {
      imageLabels.add(referenceLabel(label || alt));
    }
    return text;
  }));
  return mapProse(lines, line => withoutCodeSpans(line, text => {
    const definition = text.match(/^( {0,3}\[((?!\^)[^\]]+)\]:\s*)(<[^>]*>|\S+)(.*)$/);
    if (definition) {
      const [, prefix, label, target, rest] = definition;
      const url = resolve(target.replace(/^<|>$/g, ''), from, { image: imageLabels.has(referenceLabel(label)) });
      return `${prefix}${url}${rest}`;
    }
    return text
      .replace(INLINE_LINK, (_, bang, label, target, title = '') => {
        const angled = target.startsWith('<');
        const url = resolve(angled ? target.slice(1, -1) : target, from, { image: bang === '!' });
        return `${bang}[${label}](${angled ? `<${url}>` : url}${title})`;
      })
      .replace(/(<(?:a|img|source)\b[^>]*?\b)(href|src)(\s*=\s*)(["'])([^"']*)\4/gi, (_, before, attr, eq, quote, url) =>
        `${before}${attr}${eq}${quote}${resolve(url, from, { image: attr.toLowerCase() === 'src' })}${quote}`);
  })).join('\n');
}

// GitHub alerts (`> [!NOTE]`) become the site's Bootstrap alerts.
function convertAlerts(markdown, from) {
  const lines = markdown.split('\n');
  const prose = proseLines(lines);
  const out = [];
  let open = false;
  lines.forEach((line, index) => {
    if (open && /^ {0,3}>/.test(line)) {
      out.push(line.replace(/^ {0,3}> ?/, ''));
      return;
    }
    if (open) {
      out.push('</div>', '');
      open = false;
    }
    const marker = prose[index] && line.match(/^(\s*)>\s*\[!(\w+)\](.*)$/);
    if (marker) {
      const [, indent, kind, rest] = marker;
      assert(indent.length <= 3 && !rest.trim() && Object.hasOwn(ALERTS, kind),
        `${from}: unsupported GitHub alert syntax: ${line.trim()}`);
      out.push('', `<div class="alert alert-${ALERTS[kind]}" role="alert" markdown="1">`);
      open = true;
      return;
    }
    out.push(line);
  });
  if (open) out.push('</div>', '');
  return out.join('\n');
}

// GitHub lets a code span wrap onto the next line; kramdown ends it there, and a continuation
// line that starts with `<tenant>` then opens a raw HTML block that swallows the headings after it.
// Join each wrapped code span onto one line.
function joinWrappedCodeSpans(markdown) {
  const lines = markdown.split('\n');
  const prose = proseLines(lines);
  const open = line => /`/.test(line.replace(/(`+)[^`]*?\1/g, ''));
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    while (prose[i] && open(line) && prose[i + 1] && lines[i + 1].trim()) {
      line = `${line.replace(/\s+$/, '')} ${lines[i + 1].trim()}`;
      i++;
    }
    out.push(line);
  }
  return out.join('\n');
}

// Constructs GitHub renders but kramdown would misread, or that would break the raw wrapper.
function checkSupported(markdown, from) {
  assert(!/^---\s*$/.test(markdown.split('\n')[0]), `${from}: source has front matter`);
  assert(!/\{%-?\s*(end)?raw\b/.test(markdown), `${from}: source contains a Liquid raw tag`);
  mapProse(markdown.split('\n'), line => {
    withoutCodeSpans(line, text => {
      assert(!text.includes('$$'), `${from}: "$$" would be rendered as kramdown math: ${line.trim()}`);
      assert(!/^\s*\{:/.test(text), `${from}: kramdown attribute or extension syntax: ${line.trim()}`);
      return text;
    });
  });
}

function notice(entry, tag) {
  const blob = ref => `https://github.com/${REPOSITORY}/blob/${ref}/${entry.source}`;
  return `<div class="alert alert-info" role="alert">This page is published from <a href="${blob(tag)}"><code>${entry.source}</code></a> ` +
    `in the <a href="https://github.com/${REPOSITORY}">${REPOSITORY}</a> repository at release ` +
    `<a href="https://github.com/${REPOSITORY}/releases/tag/${tag}">${tag}</a>. <a href="${blob('main')}">Edit on GitHub</a></div>`;
}

function renderPage(entry, markdown, { tag, resolve }) {
  const text = joinWrappedCodeSpans(markdown.replace(/\r\n/g, '\n'));
  checkSupported(text, entry.source);
  const body = convertAlerts(rewriteLinks(text, entry.source, resolve), entry.source);
  const [first, ...others] = body.replace(/^\n+/, '').split('\n');
  const heading = /^# /.test(first) ? [first, ''] : [];
  const rest = (heading.length ? others : [first, ...others]).join('\n').replace(/^\n+/, '');
  const frontMatter = [
    '---',
    'layout: page_v2',
    `title: ${JSON.stringify(entry.title)}`,
    `description: ${JSON.stringify(entry.description)}`,
    'sidebarType: 10',
    `salesagent_source: ${JSON.stringify(entry.source)}`,
    `salesagent_ref: ${JSON.stringify(tag)}`,
    '---',
  ];
  return [
    ...frontMatter,
    '',
    '{% raw %}',
    ...heading,
    notice(entry, tag),
    '',
    rest,
  ].join('\n').replace(/\n*$/, '\n{% endraw %}\n');
}

async function fetchOk(fetcher, url, what) {
  const headers = { 'User-Agent': 'prebid.github.io-docs-build' };
  if (url.startsWith('https://api.github.com/')) {
    headers.Accept = 'application/vnd.github+json';
    if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const response = await fetcher(url, { headers, signal: AbortSignal.timeout(30000) });
  assert(response.ok, `${what} download failed: HTTP ${response.status} ${url}`);
  return response;
}

async function refreshDocs({ root = ROOT, fetcher = fetch } = {}) {
  const entries = validateManifest(parseManifest(await fs.readFile(path.join(root, '_data/salesagent_docs.yml'), 'utf8')));
  const api = `https://api.github.com/repos/${REPOSITORY}`;
  const release = await (await fetchOk(fetcher, `${api}/releases/latest`, 'Latest release')).json();
  const tag = release.tag_name;
  assert(typeof tag === 'string' && /^[A-Za-z0-9][\w.-]*$/.test(tag), `Invalid release tag: ${tag}`);

  const listing = await (await fetchOk(fetcher, `${api}/git/trees/${encodeURIComponent(tag)}?recursive=1`, 'Repository tree')).json();
  assert(Array.isArray(listing.tree) && !listing.truncated, 'Incomplete salesagent repository tree');
  const tree = new Map(listing.tree.map(item => [item.path, item.type]));

  const sources = new Map();
  for (const entry of entries) {
    assert.equal(tree.get(entry.source), 'blob', `${entry.source} does not exist at ${tag}`);
    const url = `https://raw.githubusercontent.com/${REPOSITORY}/${tag}/${entry.source}`;
    sources.set(entry.source, (await (await fetchOk(fetcher, url, entry.source)).text()).replace(/\r\n/g, '\n'));
  }

  const resolve = createLinkResolver({ tag, entries, tree, sources });
  const pages = entries.map(entry => [entry.path, renderPage(entry, sources.get(entry.source), { tag, resolve })]);

  const output = path.join(root, OUTPUT_DIR);
  await fs.rm(output, { recursive: true, force: true });
  for (const [file, content] of pages) {
    await fs.mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await fs.writeFile(path.join(root, file), content);
  }
  console.log(`Sales Agent docs: ${pages.length} pages from ${REPOSITORY}@${tag}`);
  return { tag, pages: pages.map(([file]) => file) };
}

if (require.main === module) {
  refreshDocs().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { MANIFEST, OUTPUT_DIR, anchors, convertAlerts, createLinkResolver, parseManifest, refreshDocs, renderPage, rewriteLinks, siteUrl, slug, validateManifest };

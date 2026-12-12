'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const {
  MANIFEST, convertAlerts, createLinkResolver, parseManifest, refreshDocs, renderPage, rewriteLinks, siteUrl, validateManifest,
} = require('./refresh-salesagent-docs');

const TAG = 'v9.9.9';
const entries = [
  { source: 'docs/quickstart.md', path: 'agents/salesagent/quickstart.md', title: 'Quickstart', description: 'Start', order: 1 },
  { source: 'docs/user-guide/README.md', path: 'agents/salesagent/user-guide/overview.md', title: 'User guide', description: 'Use', order: 2 },
];
const sources = new Map([
  ['docs/quickstart.md', '# Quickstart\n\n## Step 1: Run it\n'],
  ['docs/user-guide/README.md', '# User guide\n\n## First steps\n\n<a name="custom"></a>\n'],
]);
const tree = new Map([
  ['docs', 'tree'], ['docs/quickstart.md', 'blob'], ['docs/user-guide', 'tree'], ['docs/user-guide/README.md', 'blob'],
  ['docs/development', 'tree'], ['docs/development/architecture.md', 'blob'], ['docs/images/flow.png', 'blob'], ['src/app.py', 'blob'],
]);
const resolve = createLinkResolver({ tag: TAG, entries, tree, sources });
const blob = file => `https://github.com/prebid/salesagent/blob/${TAG}/${file}`;
const rewrite = markdown => rewriteLinks(markdown, 'docs/quickstart.md', resolve);

test('the committed manifest is valid and the sidebar lists its pages in order', async () => {
  const manifest = validateManifest(parseManifest(await fs.readFile(MANIFEST, 'utf8')));
  const sidebar = await fs.readFile(path.resolve(__dirname, '../../_data/sidebar.yml'), 'utf8');
  const links = [...sidebar.matchAll(/^ {2}link: (\/agents\/salesagent\/\S+)\s*$/gm)].map(match => match[1]);
  assert.deepEqual(links, manifest.map(siteUrl));
});

test('the manifest rejects entries it cannot publish safely', () => {
  assert.throws(() => parseManifest('- source: docs/a.md\n    nested: value\n'), /expected/);
  const entry = { ...entries[0] };
  assert.throws(() => validateManifest([entry, { ...entry, order: 2 }]), /Duplicate/);
  assert.throws(() => validateManifest([{ ...entry, path: 'dev-docs/quickstart.md' }]), /Invalid manifest path/);
  assert.throws(() => validateManifest([{ ...entry, source: 'docs/../secrets.md' }]), /Invalid manifest path/);
  assert.throws(() => validateManifest([{ ...entry, extra: 'field' }]), /fields/);
});

test('links to published pages become site URLs and keep their anchors', () => {
  assert.equal(rewrite('[guide](user-guide/README.md#first-steps)'), '[guide](/agents/salesagent/user-guide/overview.html#first-steps)');
  assert.equal(rewrite('[guide](user-guide/)'), '[guide](/agents/salesagent/user-guide/overview.html)');
  assert.equal(rewrite('[custom](./user-guide/README.md#custom "Title")'), '[custom](/agents/salesagent/user-guide/overview.html#custom "Title")');
  assert.equal(rewrite('[step](#step-1-run-it)'), '[step](#step-1-run-it)');
  assert.equal(rewrite('[ref]: user-guide/README.md'), '[ref]: /agents/salesagent/user-guide/overview.html');
  assert.equal(rewrite('<a href="user-guide/README.md">guide</a>'), '<a href="/agents/salesagent/user-guide/overview.html">guide</a>');
});

test('other relative links point at GitHub at the release tag; absolute links are unchanged', () => {
  assert.equal(rewrite('[arch](development/architecture.md#adapter-pattern)'), `[arch](${blob('docs/development/architecture.md')}#adapter-pattern)`);
  assert.equal(rewrite('[`src/app.py`](../src/app.py)'), `[\`src/app.py\`](${blob('src/app.py')})`);
  assert.equal(rewrite('[dev](development/)'), `[dev](https://github.com/prebid/salesagent/tree/${TAG}/docs/development)`);
  assert.equal(rewrite('![flow](images/flow.png)'), `![flow](https://raw.githubusercontent.com/prebid/salesagent/${TAG}/docs/images/flow.png)`);
  assert.equal(rewrite('![flow][diagram]\n\n[Diagram]: images/flow.png'),
    `![flow][diagram]\n\n[Diagram]: https://raw.githubusercontent.com/prebid/salesagent/${TAG}/docs/images/flow.png`);
  assert.equal(rewrite('[arch][a]\n\n[a]: development/architecture.md'), `[arch][a]\n\n[a]: ${blob('docs/development/architecture.md')}`);
  for (const link of ['[x](https://example.com/a.md)', '[x](mailto:a@example.com)', '<https://example.com>']) {
    assert.equal(rewrite(link), link);
  }
});

test('links with single-quoted or parenthesized titles are rewritten too', () => {
  const site = '/agents/salesagent/user-guide/overview.html';
  assert.equal(rewrite("[guide](user-guide/README.md 'User guide')"), `[guide](${site} 'User guide')`);
  assert.equal(rewrite('[guide](user-guide/README.md (User guide))'), `[guide](${site} (User guide))`);
});

test('indented code blocks are left alone; indented list continuations are not code', () => {
  const code = 'Example:\n\n    [x](missing.md)\n\n    [y](missing.md)\n\nAfter.';
  assert.equal(rewrite(code), code);
  assert.equal(rewrite('1. Step\n\n    [guide](user-guide/README.md)'), '1. Step\n\n    [guide](/agents/salesagent/user-guide/overview.html)');
});

test('Setext headings are anchors', () => {
  const setext = new Map([...sources, ['docs/quickstart.md', '# Quickstart\n\nDetails\n-------\n\nMore info\n=========\n']]);
  const resolveSetext = createLinkResolver({ tag: TAG, entries, tree, sources: setext });
  const link = '[d](#details) [m](#more-info)';
  assert.equal(rewriteLinks(link, 'docs/quickstart.md', resolveSetext), link);
  assert.throws(() => rewriteLinks('[x](#nope)', 'docs/quickstart.md', resolveSetext), /no heading for #nope/);
});

test('links inside code are left alone', () => {
  const code = '```md\n[x](missing.md)\n```\n`[y](missing.md)`\n- item\n\n    ~~~\n    [z](missing.md)\n    ~~~\n\n> ~~~md\n> [q](missing.md)\n> ~~~';
  assert.equal(rewrite(code), code);
});

test('unresolvable links fail the build', () => {
  assert.throws(() => rewrite('[x](missing.md)'), /does not exist at v9\.9\.9/);
  assert.throws(() => rewrite('[x](user-guide/README.md#nope)'), /no heading for #nope/);
  assert.throws(() => rewrite('[x](#nope)'), /no heading for #nope/);
  assert.throws(() => rewrite('[x](../../outside.md)'), /leaves the repository/);
});

test('GitHub alerts become site alerts; unknown alert syntax fails', () => {
  assert.equal(convertAlerts('Text\n> [!NOTE]\n> Read **this**.\n\nAfter', 'x.md'),
    'Text\n\n<div class="alert alert-info" role="alert" markdown="1">\nRead **this**.\n</div>\n\n\nAfter');
  assert.match(convertAlerts('> [!WARNING]\n> Careful', 'x.md'), /alert-warning/);
  assert.match(convertAlerts('> [!CAUTION]\n> Careful', 'x.md'), /alert-danger/);
  assert.equal(convertAlerts('```\n> [!NOTE]\n```', 'x.md'), '```\n> [!NOTE]\n```');
  assert.equal(convertAlerts('> [!TIP]\n> ```sh\n> run\n> ```', 'x.md'),
    '\n<div class="alert alert-success" role="alert" markdown="1">\n```sh\nrun\n```\n</div>\n');
  assert.equal(convertAlerts('> Plain quote', 'x.md'), '> Plain quote');
  assert.throws(() => convertAlerts('> [!SUMMARY]\n> x', 'x.md'), /unsupported GitHub alert/);
  assert.throws(() => convertAlerts('> [!NOTE] inline text', 'x.md'), /unsupported GitHub alert/);
});

test('pages get front matter, a source notice and a raw block around the body', () => {
  const page = renderPage(entries[0], '# Quickstart\n\nOpen {{ request.script_root }}/admin.\n', { tag: TAG, resolve });
  const [, frontMatter, body] = page.split(/^---$/m);
  assert.deepEqual(frontMatter.trim().split('\n'), [
    'layout: page_v2', 'title: "Quickstart"', 'description: "Start"', 'sidebarType: 10',
    'salesagent_source: "docs/quickstart.md"', `salesagent_ref: "${TAG}"`,
  ]);
  const lines = body.trim().split('\n');
  assert.equal(lines[0], '{% raw %}');
  assert.equal(lines[1], '# Quickstart');
  assert.match(lines[3], /^<div class="alert alert-info" role="alert">This page is published from .*releases\/tag\/v9\.9\.9/);
  assert.match(lines[3], /<a href="https:\/\/github.com\/prebid\/salesagent\/blob\/main\/docs\/quickstart.md">Edit on GitHub<\/a>/);
  assert.equal(lines.at(-1), '{% endraw %}');
  assert(body.includes('{{ request.script_root }}'));
});

test('sources the raw block or kramdown would mangle fail the build', () => {
  const render = markdown => renderPage(entries[0], markdown, { tag: TAG, resolve });
  assert.throws(() => render('# Q\n\n{% endraw %}\n'), /Liquid raw tag/);
  assert.throws(() => render('---\ntitle: x\n---\n# Q\n'), /front matter/);
  assert.throws(() => render('# Q\n\n$$x$$\n'), /kramdown math/);
  assert.throws(() => render('# Q\n\n{: .class}\n'), /kramdown attribute/);
  assert.doesNotThrow(() => render('# Q\n\n```bash\necho $$\n```\n'));
});

test('a code span that wraps onto the next line is joined, so kramdown keeps it whole', () => {
  const render = markdown => renderPage(entries[0], markdown, { tag: TAG, resolve });
  const page = render('# Q\n\nthe server logs `No webhooks configured for\n<tenant>/<principal>`.\n\n## Next\n');
  assert(page.includes('the server logs `No webhooks configured for <tenant>/<principal>`.\n\n## Next'));
  assert(!/^<tenant>/m.test(page));
  const fenced = '```text\nlog `open\n<tenant>\n```\n';
  assert(render(`# Q\n\n${fenced}`).includes(fenced));
  assert(render('# Q\n\n`a` and `b`\nnext line\n').includes('`a` and `b`\nnext line'));
});

function fakeGitHub(files) {
  return async url => {
    if (url.endsWith('/releases/latest')) return { ok: true, json: async () => ({ tag_name: TAG }) };
    if (url.includes('/git/trees/')) {
      return { ok: true, json: async () => ({ truncated: false, tree: [...tree].map(([p, type]) => ({ path: p, type })) }) };
    }
    const file = url.replace(`https://raw.githubusercontent.com/prebid/salesagent/${TAG}/`, '');
    return files.has(file) ? { ok: true, text: async () => files.get(file) } : { ok: false, status: 404 };
  };
}

test('a refresh writes every manifest page and replaces stale output; a failure writes nothing', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'salesagent-docs-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const manifest = entries.map(e => Object.entries(e).map(([k, v], i) => `${i ? '  ' : '- '}${k}: ${v}`).join('\n')).join('\n\n');
  await fs.mkdir(path.join(root, '_data'));
  await fs.writeFile(path.join(root, '_data/salesagent_docs.yml'), manifest);
  await fs.mkdir(path.join(root, 'agents/salesagent'), { recursive: true });
  await fs.writeFile(path.join(root, 'agents/salesagent/stale.md'), 'stale');

  const result = await refreshDocs({ root, fetcher: fakeGitHub(sources) });
  assert.equal(result.tag, TAG);
  assert.deepEqual(result.pages, entries.map(e => e.path));
  assert.match(await fs.readFile(path.join(root, 'agents/salesagent/user-guide/overview.md'), 'utf8'), /# User guide/);
  await assert.rejects(fs.access(path.join(root, 'agents/salesagent/stale.md')));

  const broken = new Map(sources).set('docs/quickstart.md', '# Q\n\n[x](missing.md)\n');
  await assert.rejects(refreshDocs({ root, fetcher: fakeGitHub(broken) }), /does not exist/);
  const missing = new Map(sources);
  missing.delete('docs/user-guide/README.md');
  await assert.rejects(refreshDocs({ root, fetcher: fakeGitHub(missing) }), /HTTP 404/);
  assert.match(await fs.readFile(path.join(root, 'agents/salesagent/quickstart.md'), 'utf8'), /# Quickstart/);
});

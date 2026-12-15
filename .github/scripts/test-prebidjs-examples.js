'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { test } = require('node:test');
const { buildExamples, extractExample, findReferences, readRef } = require('./fetch-prebidjs-examples');

const EXAMPLE = [
  '<html>',
  '<head>',
  '    <script async src="../../build/dev/prebid.js"></script>',
  '    <script>',
  '        // docs:js:start',
  '        const adUnits = [{',
  '            code: \'div-1\',',
  '            bids: [{ bidder: \'appnexus\', params: { placementId: 1 } }]',
  '        }];',
  '',
  '        pbjs.que.push(() => pbjs.addAdUnits(adUnits));',
  '        // docs:js:end',
  '    </script>',
  '</head>',
  '<body>',
  '    <h2>Test page</h2>',
  '    <!-- docs:html:start -->',
  '    <div id="div-1">',
  '        <script>googletag.cmd.push(() => googletag.display(\'div-1\'));</script>',
  '    </div>',
  '    <!-- docs:html:end -->',
  '</body>',
  '</html>',
].join('\r\n');

test('extracts and dedents the marked html and js', () => {
  const { html, js } = extractExample(EXAMPLE, 'example.html');
  assert.equal(html, [
    '<div id="div-1">',
    '    <script>googletag.cmd.push(() => googletag.display(\'div-1\'));</script>',
    '</div>',
  ].join('\n'));
  assert.equal(js, [
    'const adUnits = [{',
    '    code: \'div-1\',',
    '    bids: [{ bidder: \'appnexus\', params: { placementId: 1 } }]',
    '}];',
    '',
    'pbjs.que.push(() => pbjs.addAdUnits(adUnits));',
  ].join('\n'));
  assert(!js.includes('build/dev/prebid.js') && !html.includes('Test page'));
});

test('fails on missing, repeated, reversed or unbalanced markers', () => {
  const broken = [
    EXAMPLE.replace('<!-- docs:html:end -->', ''),
    EXAMPLE.replace('// docs:js:start', '// docs:js:start\r\n// docs:js:start'),
    EXAMPLE.replace('// docs:js:start', '// docs:js:tmp').replace('// docs:js:end', '// docs:js:start').replace('// docs:js:tmp', '// docs:js:end'),
    EXAMPLE.replace('    <div id="div-1">', '    <!-- docs:js:start -->'),
  ];
  for (const source of broken) {
    assert.throws(() => extractExample(source, 'example.html'), /example\.html: (expected one docs:\w+:start|unexpected docs marker)/);
  }
});

test('builds entries with the ref and a source link', async () => {
  const file = 'integrationExamples/gpt/example.html';
  const examples = await buildExamples({ ref: '11.0.0', files: new Set([file]), read: async () => EXAMPLE });
  assert.equal(examples[file].ref, '11.0.0');
  assert.equal(examples[file].url, `https://github.com/prebid/Prebid.js/blob/11.0.0/${file}`);
  await assert.rejects(buildExamples({ ref: '11.0.0', files: new Set([file]), read: async () => '<html></html>' }), /expected one docs:html:start/);
});

test('reads the configured ref and finds the examples pages use', async () => {
  const root = path.resolve(__dirname, '../..');
  assert.match(readRef(await fs.readFile(path.join(root, '_config.yml'), 'utf8')), /^[\w./-]+$/);
  assert.throws(() => readRef('title: Prebid\n'), /prebidjs_examples_ref is missing/);
  assert((await findReferences()).has('integrationExamples/gpt/hello_world_request_hook.html'));
});

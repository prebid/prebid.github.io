const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const script = fs.readFileSync(path.join(__dirname, '../../assets/js/prebidBundler.js'), 'utf8');

function download(modules, version = '11.58.0') {
  const files = {
    'package.json': { name: 'Prebid.js', version, globalVarName: 'pbjs' },
    'modules/.submodules.json': { parentModules: { userId: ['currentIdSystem', 'retiredIdSystem'] } },
    'dist/chunks/dependencies.json': {},
    'dist/chunks/prebid-core.js': '/* core */',
    'dist/chunks/userId.js': '/* userId */',
    'dist/chunks/currentIdSystem.js': '/* currentIdSystem */'
  };
  if (version !== '11.39.0') {
    files['dist/chunks/checksums.json'] = { 'prebid-core.js': 'core', 'userId.js': 'parent', 'currentIdSystem.js': 'current' };
  }
  const window = {};
  async function fetch(url) {
    const file = url.split(version + '/')[1];
    if (file.startsWith('metadata/modules/')) return Response.json({});
    if (!(file in files)) return new Response(null, { status: 404 });
    return typeof files[file] === 'string' ? new Response(files[file]) : Response.json(files[file]);
  }
  vm.runInNewContext(script, { window, URL, TextDecoder, fetch });
  return window.prebidBundler.download({ version, modules });
}

test('rejects a selection with no available modules', async () => {
  await assert.rejects(download(['retiredBidAdapter']), /11\.58\.0.*retiredBidAdapter/);
});

test('an automatically added parent does not count as a selected module', async () => {
  await assert.rejects(download(['retiredIdSystem']), /11\.58\.0.*retiredIdSystem/);
});

test('keeps available submodules and parents and reports skipped selections', async () => {
  const { source, missing } = await download(['retiredBidAdapter', 'currentIdSystem']);
  assert.deepEqual([...missing], ['retiredBidAdapter']);
  assert.match(source, /Modules: userId, currentIdSystem /);
  assert.doesNotMatch(source, /retiredBidAdapter/);
});

test('older releases without checksums still load the requested chunks', async () => {
  const { source } = await download(['currentIdSystem'], '11.39.0');
  assert.match(source, /Modules: userId, currentIdSystem /);
});

'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const snapshot = require('../../_data/salesagent_scoreboard.json');
const storyboardSample = require('./salesagent-storyboard-sample.json');
const {
  refreshScoreboard, refreshStoryboard, summarizeScoreboard, summarizeStoryboard,
} = require('./refresh-salesagent-scoreboard');

test('the committed snapshot has consistent counts and supported metadata', () => {
  assert.deepEqual(summarizeScoreboard(snapshot), snapshot);
});

test('a new schema cannot silently change the rendered meanings', () => {
  assert.throws(() => summarizeScoreboard({ ...snapshot, schema_version: 2 }), /Unsupported.*schema/);
  const board = structuredClone(snapshot);
  board.statuses.pop();
  assert.throws(() => summarizeScoreboard(board), /Unexpected status definitions/);
});

test('incomplete or duplicated feature data cannot misstate the totals', () => {
  const missing = structuredClone(snapshot);
  missing.features.pop();
  assert.throws(() => summarizeScoreboard(missing), /Feature counts disagree/);
  const duplicate = structuredClone(snapshot);
  duplicate.features.push(duplicate.features[0]);
  assert.throws(() => summarizeScoreboard(duplicate), /Duplicate feature/);
  const fractional = structuredClone(snapshot);
  fractional.totals.passing = 1.5;
  assert.throws(() => summarizeScoreboard(fractional), /non-negative integer/);
});

test('source links must match the measured commit and CI run', () => {
  assert.throws(() => summarizeScoreboard({ ...snapshot, commit_url: 'https://example.com' }), /Invalid commit URL/);
  assert.throws(() => summarizeScoreboard({ ...snapshot, run_url: 'https://example.com' }), /Invalid CI run URL/);
});

test('failed downloads and invalid responses preserve the existing snapshot', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'salesagent-scoreboard-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const destination = path.join(dir, 'scoreboard.json');
  await fs.writeFile(destination, 'last good snapshot');
  await assert.rejects(refreshScoreboard(destination, async () => ({ ok: false, status: 503 })), /HTTP 503/);
  assert.equal(await fs.readFile(destination, 'utf8'), 'last good snapshot');
  await assert.rejects(refreshScoreboard(destination, async () => ({ ok: true, json: async () => ({}) })), /Unsupported/);
  assert.equal(await fs.readFile(destination, 'utf8'), 'last good snapshot');
});

test('a successful refresh stores the summary and leaves per-scenario detail upstream', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'salesagent-scoreboard-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const destination = path.join(dir, 'scoreboard.json');
  await refreshScoreboard(destination, async () => ({ ok: true, json: async () => ({ ...snapshot, scenarios: [] }) }));
  assert.deepEqual(JSON.parse(await fs.readFile(destination, 'utf8')), snapshot);
});

// The sample is real storyboard_scoreboard.py output: the roadmap graded against
// AdCP 3.2.7, with a synthetic runner record.
test('the storyboard sample summarizes to the fields the page renders', () => {
  const summary = summarizeStoryboard(storyboardSample);
  assert.equal(summary.published, true);
  assert.deepEqual(summary.protocols, storyboardSample.protocols);
  assert.equal(summary.build_next.length, 10);
  assert.equal(summary.roadmap.build_next_total, storyboardSample.build_next.length);
  assert.equal(summary.roadmap.ungradable,
    storyboardSample.roadmap.items.filter(item => item.status === 'ungradable').length);
  assert(summary.build_next.every(item => !('status' in item)), 'only rendered fields are kept');
  for (const area of summary.areas) {
    for (const protocol of summary.protocols) {
      const counts = area.protocols[protocol];
      assert(counts === null || Object.keys(counts).join() === 'passed,failed,skipped');
    }
  }
});

test('a storyboard board from another source or schema is refused', () => {
  assert.throws(() => summarizeStoryboard({ ...storyboardSample, schema_version: 2 }), /Unsupported.*storyboard schema/);
  assert.throws(() => summarizeStoryboard({ ...storyboardSample, run_url: 'https://example.com' }), /storyboard: Invalid CI run URL/);
  const board = structuredClone(storyboardSample);
  board.build_next[0].reason = 'add_test_controller';
  assert.throws(() => summarizeStoryboard(board), /Unexpected build-next reason/);
});

test('an unpublished storyboard board renders as not yet published', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'salesagent-storyboard-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const destination = path.join(dir, 'storyboard.json');
  await refreshStoryboard(destination, async () => ({ ok: false, status: 404 }));
  assert.deepEqual(JSON.parse(await fs.readFile(destination, 'utf8')), { published: false });
  await fs.writeFile(destination, 'last good snapshot');
  await assert.rejects(refreshStoryboard(destination, async () => ({ ok: false, status: 503 })), /HTTP 503/);
  assert.equal(await fs.readFile(destination, 'utf8'), 'last good snapshot');
  await refreshStoryboard(destination, async () => ({ ok: true, status: 200, json: async () => storyboardSample }));
  assert.deepEqual(JSON.parse(await fs.readFile(destination, 'utf8')), summarizeStoryboard(storyboardSample));
});

test('use cases Sales Agent does not offer are split out of the main totals', () => {
  const board = structuredClone(snapshot);
  const unbuilt = board.features.filter(feature => feature.use_case === 'BR-UC-014');
  assert(unbuilt.length > 0, 'the snapshot has a BR-UC-014 feature');
  for (const feature of unbuilt) Object.assign(feature, { offered: false, missing_tools: ['si_get_offering'] });
  const summary = summarizeScoreboard(board);
  assert.deepEqual(summary.unoffered_use_cases.map(row => [row.use_case, row.missing_tools]), [['BR-UC-014', ['si_get_offering']]]);
  assert.equal(summary.offered_totals.scenarios + summary.unoffered_scenarios, summary.totals.scenarios);
  assert.equal(summary.offered_totals.not_collected + summary.unoffered_not_collected, summary.totals.not_collected);
  assert.throws(() => summarizeScoreboard({ ...board, features: [{ ...board.features[0], offered: 'no' }, ...board.features.slice(1)] }),
    /offered: expected a boolean/);
});

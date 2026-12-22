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

// The sample is real storyboard_scoreboard.py output (prebid/salesagent#2839 at af52bc4ad)
// over CI run 48143408882's storyboard-run and BDD artifacts, graded against AdCP 3.2.7.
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
  const status = structuredClone(storyboardSample);
  status.roadmap.items[0].status = 'passing';
  assert.throws(() => summarizeStoryboard(status), /unexpected status passing/);
});

test('failing counts this run\'s failures, not the ledger\'s', () => {
  const summary = summarizeStoryboard(storyboardSample);
  assert.equal(summary.roadmap.failing, 0);
  assert.deepEqual([summary.roadmap.on_path, summary.roadmap.ungradable, summary.roadmap.no_failures,
    summary.roadmap.by_bundle, summary.roadmap.not_run], [59, 47, 9, 1, 3]);
  assert(summary.build_next.some(item => item.not_run), 'a storyboard the run graded no step of is marked');
  const ledgerOnly = structuredClone(storyboardSample);
  ledgerOnly.roadmap.totals.failing = ledgerOnly.roadmap.totals.ledgered_failing = 3;
  assert.throws(() => summarizeStoryboard(ledgerOnly), /count this run's failing storyboards/);

  const failing = structuredClone(storyboardSample);
  const item = failing.roadmap.items.find(row => row.measured_by === 'steps' && row.ledgered_failures === 0);
  Object.assign(item, { status: 'failing', run_failed: 2, ledger_disagrees: true });
  for (const counts of Object.values(storyboardSteps(failing, item.storyboard_id).protocols)) Object.assign(counts, { passed: 0, failed: 1 });
  failing.roadmap.totals.failing = 1;
  failing.ledger_disagreements = [item.storyboard];
  failing.build_next.unshift({ ...item, reason: 'failing' });
  const summary2 = summarizeStoryboard(failing);
  assert.equal(summary2.roadmap.failing, 1);
  assert.deepEqual(summary2.ledger_disagreements, [item.storyboard]);
  assert.deepEqual([summary2.build_next[0].reason, summary2.build_next[0].run_failed], ['failing', 2]);
  failing.ledger_disagreements = [];
  assert.throws(() => summarizeStoryboard(failing), /ledger_disagreements must list/);
  item.run_failed = 0;
  assert.throws(() => summarizeStoryboard(failing), /failing must mean a failed step/);
});

function storyboardSteps(board, storyboardId) {
  return board.areas.flatMap(area => area.storyboards).find(storyboard => storyboard.storyboard_id === storyboardId);
}

test('storyboards with no graded step are counted by why the run skipped them', () => {
  const summary = summarizeStoryboard(storyboardSample);
  const byReason = Object.fromEntries(summary.roadmap.not_run_by_reason.map(row => [row.reason, row.count]));
  assert.deepEqual(byReason, { capability_unsupported: 2, not_applicable: 1 });
  assert.equal(summary.roadmap.not_run_by_reason.reduce((total, row) => total + row.count, 0), summary.roadmap.not_run);
  assert.equal(summary.roadmap.not_run_by_reason.find(row => row.reason === 'capability_unsupported').description, null);
  assert.match(summary.roadmap.not_run_by_reason.find(row => row.reason === 'not_applicable').description, /applicability gate/);
  assert(summary.build_next.every(item => item.not_run === (item.skip_reason !== null)));

  const mixed = structuredClone(storyboardSample);
  const skipped = mixed.roadmap.items.find(item => item.status === 'not_run' && storyboardSteps(mixed, item.storyboard_id));
  storyboardSteps(mixed, skipped.storyboard_id).protocols.mcp.skipped_by_reason = { not_applicable: 1 };
  const mixedRows = summarizeStoryboard(mixed).roadmap.not_run_by_reason;
  assert(mixedRows.some(row => row.reason === 'several_reasons'));

  const graded = structuredClone(storyboardSample);
  storyboardSteps(graded, skipped.storyboard_id).protocols.mcp.passed = 1;
  assert.throws(() => summarizeStoryboard(graded), /not_run, but the run graded 1 of its steps/);
  const miscounted = structuredClone(storyboardSample);
  Object.assign(miscounted.roadmap.items.find(item => item.measured_by === 'steps'), { status: 'failing', run_failed: 3, ledger_disagrees: true });
  assert.throws(() => summarizeStoryboard(miscounted), /run_failed disagrees with the step dispositions/);
});

test('a verdict says where it came from, and only graded steps carry a failure count', () => {
  const refused = (mutate, pattern) => {
    const board = structuredClone(storyboardSample);
    mutate(board.roadmap.items, board);
    assert.throws(() => summarizeStoryboard(board), pattern);
  };
  const find = (items, test) => items.find(test);
  refused(items => Object.assign(find(items, item => item.status === 'not_run'), { run_failed: 0, ledger_disagrees: false }),
    /run_failed must be set exactly when measured_by is steps/);
  refused(items => { find(items, item => item.status === 'ungradable').run_failed = 0; }, /run_failed must be set exactly/);
  refused(items => { find(items, item => item.measured_by === 'bundle').run_failed = 0; }, /run_failed must be set exactly/);
  refused(items => { find(items, item => item.measured_by === 'steps').run_failed = null; }, /run_failed must be set exactly/);
  refused(items => { find(items, item => item.measured_by === 'bundle').measured_by = 'runner'; }, /unexpected measured_by runner/);
  refused(items => { find(items, item => item.status === 'ungradable').measured_by = 'bundle'; }, /status ungradable with measured_by bundle/);
  refused(items => { find(items, item => item.status === 'not_run').ledger_disagrees = false; }, /ledger_disagrees must be null/);
  refused(items => { find(items, item => item.measured_by === 'steps').ledger_disagrees = null; }, /ledger_disagrees must be false/);
  // With a bundle verdict, the runner says passing: any ledgered failure is a disagreement.
  refused(items => { find(items, item => item.measured_by === 'bundle').ledgered_failures = 1; }, /ledger_disagrees must be true/);
  refused((items, board) => {
    const bundle = find(items, item => item.measured_by === 'bundle');
    board.areas[0].storyboards.push({ storyboard_id: bundle.storyboard_id, protocols: { mcp: { passed: 1, failed: 0, skipped: 0 } } });
  }, /measured by bundle, but the run graded some of its steps/);
  refused((items, board) => { board.roadmap.totals.ungradable = 46; }, /totals.ungradable must count/);
});

test('an unmeasured board grades nothing from the run', () => {
  const board = structuredClone(storyboardSample);
  board.measured = false;
  assert.throws(() => summarizeStoryboard(board), /measured=false/);
  for (const item of board.roadmap.items) {
    Object.assign(item, { measured_by: null, run_failed: null, ledger_disagrees: null });
    if (item.status !== 'ungradable') item.status = 'not_measured';
  }
  board.roadmap.totals.failing = null;
  board.ledger_disagreements = [];
  board.build_next = board.build_next.map(item => ({ ...item, status: 'not_measured', measured_by: null, run_failed: null }));
  const summary = summarizeStoryboard(board);
  assert.equal(summary.roadmap.failing, null);
  assert.deepEqual([summary.roadmap.not_run, summary.roadmap.no_failures, summary.roadmap.ungradable], [0, 0, 47]);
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
  // Start from every use case offered, so the expected rows are exactly the ones marked below.
  for (const feature of board.features) Object.assign(feature, { offered: true, missing_tools: [] });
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

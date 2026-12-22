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

// The sample is real storyboard_scoreboard.py output (prebid/salesagent#2839 at c25827de4)
// over CI run 51085741673's storyboard-run and BDD artifacts, graded against AdCP 3.2.7.
test('the storyboard sample summarizes to the fields the page renders', () => {
  const summary = summarizeStoryboard(storyboardSample);
  assert.equal(summary.published, true);
  assert.equal(summary.schema_version, 2);
  assert.deepEqual(summary.protocols, storyboardSample.protocols);
  const { roadmap } = summary;
  assert.deepEqual([roadmap.on_path, roadmap.off_path, roadmap.needs_controller, roadmap.ungradable,
    roadmap.no_failures, roadmap.by_bundle, roadmap.not_run, roadmap.failing, roadmap.scenario_live],
  [59, 92, 48, 0, 9, 1, 50, 0, 12]);
  assert.equal(summary.build_next.length, 80);
  assert.deepEqual([roadmap.build_next_failing, roadmap.unsupported_on_path, roadmap.unsupported_off_path], [0, 14, 66]);
  assert(summary.build_next.every(item => item.reason === 'capability_unsupported' && item.message));
  assert.deepEqual(Object.keys(summary.build_next[0]),
    ['storyboard', 'storyboard_id', 'on_path', 'reason', 'checks', 'run_failed', 'message', 'tracking_issues']);
  assert.deepEqual(summary.bdd_gap_counts, {
    total: 47, requires_controller: 41, untested_tracked: 12, untested_untracked: 32, claimed_not_live: 3, claim_not_measured: 0,
  });
  assert.deepEqual(Object.keys(summary.bdd_gaps[0]), ['storyboard', 'gap', 'checks', 'requires_controller', 'tracking_issues']);
  for (const area of summary.areas) {
    for (const protocol of summary.protocols) {
      const counts = area.protocols[protocol];
      assert(counts === null || Object.keys(counts).join() === 'passed,failed,skipped');
    }
  }
});

test('a storyboard board from another source or schema is refused', () => {
  assert.throws(() => summarizeStoryboard({ ...storyboardSample, schema_version: 1 }), /Unsupported.*storyboard schema/);
  assert.throws(() => summarizeStoryboard({ ...storyboardSample, schema_version: 3 }), /Unsupported.*storyboard schema/);
  assert.throws(() => summarizeStoryboard({ ...storyboardSample, run_url: 'https://example.com' }), /storyboard: Invalid CI run URL/);
  const board = structuredClone(storyboardSample);
  board.build_next[0].reason = 'untested_tracked';
  assert.throws(() => summarizeStoryboard(board), /Unexpected build-next reason/);
  const status = structuredClone(storyboardSample);
  status.roadmap.items[0].status = 'passing';
  assert.throws(() => summarizeStoryboard(status), /unexpected status passing/);
});

function storyboardSteps(board, storyboardId) {
  return board.areas.flatMap(area => area.storyboards).find(storyboard => storyboard.storyboard_id === storyboardId);
}

function sampleItem(board, test) {
  return board.roadmap.items.find(test);
}

// The parts of a board the generator derives from its items, after a test edits the items.
function rederive(board) {
  const items = board.roadmap.items;
  board.roadmap.totals.failing = board.measured ? items.filter(item => item.status === 'failing').length : null;
  board.ledger_disagreements = items.filter(item => item.ledger_disagrees).map(item => item.storyboard);
  board.build_next = [
    ...items.filter(item => item.status === 'failing').map(item => ({ ...item, reason: 'failing' })),
    ...items.filter(item => item.status === 'not_run' && 'capability_unsupported' in item.skip_reasons)
      .map(item => ({ ...item, reason: 'capability_unsupported' })),
  ];
  return board;
}

// Fail one step per protocol of a storyboard in this run.
function failStoryboard(board, item, message = 'Expected a media buy') {
  const steps = storyboardSteps(board, item.storyboard_id);
  for (const counts of Object.values(steps.protocols)) {
    Object.assign(counts, { passed: 0, failed: 1, skipped: 0, not_selected: 0, skipped_by_reason: {} });
  }
  const failed = Object.keys(steps.protocols).length;
  Object.assign(item, {
    status: 'failing', measured_by: 'steps', run_failed: failed, skip_reasons: {}, message,
    ledger_disagrees: item.on_path ? item.ledgered_failures === 0 : null,
  });
}

test('failing counts this run\'s failures, not the ledger\'s', () => {
  const ledgerOnly = structuredClone(storyboardSample);
  ledgerOnly.roadmap.totals.failing = ledgerOnly.roadmap.totals.ledgered_failing = 3;
  assert.throws(() => summarizeStoryboard(ledgerOnly), /count this run's failing storyboards/);

  const failing = structuredClone(storyboardSample);
  const item = sampleItem(failing, row => row.storyboard_id === 'capability_discovery');
  failStoryboard(failing, item);
  const summary = summarizeStoryboard(rederive(failing));
  assert.equal(summary.roadmap.failing, 1);
  assert.deepEqual(summary.ledger_disagreements, [item.storyboard]);
  failing.ledger_disagreements = [];
  assert.throws(() => summarizeStoryboard(failing), /ledger_disagreements must list/);
  rederive(failing);
  item.run_failed = 0;
  assert.throws(() => summarizeStoryboard(failing), /failing must mean a failed step/);
});

test('build next lists the run\'s failures, then the capabilities Sales Agent does not declare', () => {
  const board = structuredClone(storyboardSample);
  const onPath = sampleItem(board, row => row.storyboard_id === 'capability_discovery');
  const offPath = sampleItem(board, row => !row.on_path && 'capability_unsupported' in row.skip_reasons);
  failStoryboard(board, onPath);
  failStoryboard(board, offPath, 'Expected an account');
  const summary = summarizeStoryboard(rederive(board));
  assert.deepEqual(summary.build_next.slice(0, 3).map(item => [item.storyboard, item.storyboard_id, item.on_path, item.reason, item.run_failed, item.message]), [
    [onPath.storyboard, 'capability_discovery', true, 'failing', 2, 'Expected a media buy'],
    [null, offPath.storyboard_id, false, 'failing', 2, 'Expected an account'],
    ['protocols/media-buy/scenarios/account_change_feed.yaml', 'media_buy_seller/account_change_feed', true, 'capability_unsupported', null,
      summary.build_next[2].message],
  ]);
  assert.match(summary.build_next[2].message, /account\.change_feed\.supported/);
  assert.deepEqual([summary.roadmap.failing, summary.roadmap.off_path_failing, summary.roadmap.build_next_failing,
    summary.roadmap.unsupported_on_path, summary.roadmap.unsupported_off_path], [1, 1, 2, 14, 65]);

  const refused = (mutate, pattern) => {
    const copy = structuredClone(board);
    mutate(copy);
    assert.throws(() => summarizeStoryboard(copy), pattern);
  };
  const order = /build_next must list this run's failing storyboards, then those it skipped as capability_unsupported/;
  refused(copy => copy.build_next.reverse(), order);
  refused(copy => { copy.build_next[0].reason = 'capability_unsupported'; }, order);
  refused(copy => copy.build_next.pop(), order);
  // A storyboard the run graded with no failure is never listed.
  refused(copy => copy.build_next.push({ ...sampleItem(copy, row => row.storyboard_id === 'version_negotiation'), reason: 'capability_unsupported' }), order);
  refused(copy => { copy.build_next[2].message = 'edited'; }, order);
});

test('a storyboard off the roadmap\'s path carries the run\'s outcome and no roadmap fields', () => {
  const board = structuredClone(storyboardSample);
  const item = sampleItem(board, row => !row.on_path && row.storyboard_id === 'account_identity_reconciliation');
  const listed = summarizeStoryboard(board).build_next.find(row => row.storyboard_id === item.storyboard_id);
  assert.deepEqual(listed, {
    storyboard: null, storyboard_id: 'account_identity_reconciliation', on_path: false, reason: 'capability_unsupported',
    checks: null, run_failed: null, message: item.message, tracking_issues: [],
  });

  const refused = (mutate, pattern) => {
    const copy = structuredClone(board);
    mutate(sampleItem(copy, row => row.storyboard_id === item.storyboard_id), copy);
    assert.throws(() => summarizeStoryboard(copy), pattern);
  };
  refused(row => { row.storyboard = 'protocols/account/identity.yaml'; }, /storyboard must be null off the roadmap's path/);
  refused(row => { row.checks = 3; }, /checks must be null off the roadmap's path/);
  refused(row => { row.tracking_issues = [12]; }, /tracking_issues must be \[\] off the roadmap's path/);
  refused(row => { row.on_path = 'no'; }, /on_path: expected a boolean/);
  refused(row => { row.ledger_disagrees = false; }, /ledger_disagrees must be null/);
  refused(row => { row.status = 'ungradable'; }, /ungradable, but the run has steps of it or it is off the roadmap's path/);
  refused(row => { row.skip_reasons = { not_applicable: 2 }; }, /skip_reasons disagrees with the step dispositions/);
  refused(row => { row.message = ''; }, /message: expected a string or null/);
  refused((row, copy) => {
    for (const area of copy.areas) area.storyboards = area.storyboards.filter(steps => steps.storyboard_id !== row.storyboard_id);
  }, /off the roadmap's path, but the run has no step of it/);
});

test('storyboards with no graded step are counted by why the run skipped them', () => {
  const summary = summarizeStoryboard(storyboardSample);
  const byReason = Object.fromEntries(summary.roadmap.not_run_by_reason.map(row => [row.reason, row.count]));
  assert.deepEqual(byReason, { missing_test_controller: 35, capability_unsupported: 14, not_applicable: 1 });
  assert.equal(summary.roadmap.not_run_by_reason.reduce((total, row) => total + row.count, 0), summary.roadmap.not_run);
  assert.equal(summary.roadmap.not_run_by_reason.find(row => row.reason === 'capability_unsupported').description, null);
  assert.match(summary.roadmap.not_run_by_reason.find(row => row.reason === 'not_applicable').description, /applicability gate/);

  const mixed = structuredClone(storyboardSample);
  const skipped = sampleItem(mixed, item => item.on_path && item.status === 'not_run' && 'not_applicable' in item.skip_reasons);
  storyboardSteps(mixed, skipped.storyboard_id).protocols.mcp.skipped_by_reason = { missing_test_controller: 1 };
  assert.throws(() => summarizeStoryboard(mixed), /skip_reasons disagrees with the step dispositions/);
  skipped.skip_reasons = { not_applicable: 1, missing_test_controller: 1 };
  assert(summarizeStoryboard(mixed).roadmap.not_run_by_reason.some(row => row.reason === 'several_reasons'));

  const graded = structuredClone(storyboardSample);
  storyboardSteps(graded, skipped.storyboard_id).protocols.mcp.passed = 1;
  assert.throws(() => summarizeStoryboard(graded), /not_run, but the run graded 1 of its steps/);
  const miscounted = structuredClone(storyboardSample);
  Object.assign(sampleItem(miscounted, item => item.measured_by === 'steps'), { status: 'failing', run_failed: 3, ledger_disagrees: true });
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
  refused(items => { find(items, item => item.measured_by === 'bundle').run_failed = 0; }, /run_failed must be set exactly/);
  refused(items => { find(items, item => item.measured_by === 'steps').run_failed = null; }, /run_failed must be set exactly/);
  refused(items => { find(items, item => item.measured_by === 'bundle').measured_by = 'runner'; }, /unexpected measured_by runner/);
  refused(items => { find(items, item => item.measured_by === 'bundle').status = 'ungradable'; }, /status ungradable with measured_by bundle/);
  // Only an on-path storyboard the run has no step of is ungradable.
  refused(items => Object.assign(find(items, item => item.on_path && item.status === 'not_run'), { status: 'ungradable' }),
    /ungradable, but the run has steps of it/);
  refused(items => { find(items, item => item.on_path && item.status === 'not_run').ledger_disagrees = false; }, /ledger_disagrees must be null/);
  refused(items => { find(items, item => item.measured_by === 'steps').ledger_disagrees = null; }, /ledger_disagrees must be false/);
  // With a bundle verdict, the runner says passing: any ledgered failure is a disagreement.
  refused(items => { find(items, item => item.measured_by === 'bundle').ledgered_failures = 1; }, /ledger_disagrees must be true/);
  refused((items, board) => {
    const bundle = find(items, item => item.measured_by === 'bundle');
    board.areas[0].storyboards.push({ storyboard_id: bundle.storyboard_id, protocols: { mcp: { passed: 1, failed: 0, skipped: 0 } } });
  }, /measured by bundle, but the run graded some of its steps/);
  refused(items => { items.push(structuredClone(items[0])); }, /Duplicate roadmap item/);
  // totals.ungradable counts the on-path storyboards that need comply_test_controller, at most all of them.
  refused((items, board) => { board.roadmap.totals.ungradable = 60; }, /totals.ungradable must count/);
});

test('bdd_gaps lists every on-path storyboard with a BDD coverage gap, by gap kind', () => {
  const refused = (mutate, pattern) => {
    const board = structuredClone(storyboardSample);
    mutate(board);
    assert.throws(() => summarizeStoryboard(board), pattern);
  };
  const listing = /bdd_gaps must list every on-path storyboard with a gap, by gap kind/;
  refused(board => board.bdd_gaps.pop(), listing);
  refused(board => board.bdd_gaps.reverse(), listing);
  refused(board => { board.bdd_gaps[0].checks += 1; }, listing);
  refused(board => { sampleItem(board, item => item.storyboard_id === board.bdd_gaps[0].storyboard_id).gap = null; }, listing);
  refused(board => { delete board.bdd_gaps; }, /Missing BDD gaps/);
  refused(board => { board.bdd_gaps[0].gap = 'untested'; }, /unexpected gap untested/);
  refused(board => { board.bdd_gaps[0].requires_controller = 'yes'; }, /requires_controller: expected a boolean/);
  refused(board => { board.bdd_gaps[0].tracking_issues = ['#1772']; }, /invalid tracking issues/);
  refused(board => { board.roadmap.totals.ungradable = 40; }, /bdd_gaps needs comply_test_controller for more storyboards/);

  const summary = summarizeStoryboard(storyboardSample);
  assert.deepEqual(summary.bdd_gaps[0], {
    storyboard: 'protocols/media-buy/scenarios/billing_finality_delivery.yaml', gap: 'untested_tracked', checks: 21,
    requires_controller: true, tracking_issues: [1772],
  });
});

test('an unmeasured board grades nothing from the run', () => {
  const board = structuredClone(storyboardSample);
  board.measured = false;
  assert.throws(() => summarizeStoryboard(board), /measured=false/);
  Object.assign(board, { protocols: [], scores: [], skip_reasons: [], areas: [] });
  const controller = new Set(board.bdd_gaps.filter(row => row.requires_controller).map(row => row.storyboard_id));
  board.roadmap.items = board.roadmap.items.filter(item => item.on_path).map(item => ({
    ...item, measured_by: null, run_failed: null, ledger_disagrees: null, skip_reasons: {}, message: null,
    // With no runner record, a storyboard that needs comply_test_controller is ungradable.
    status: controller.has(item.storyboard_id) || 'missing_test_controller' in item.skip_reasons ? 'ungradable' : 'not_measured',
  }));
  board.roadmap.totals.ungradable = 47;
  const summary = summarizeStoryboard(rederive(board));
  assert.equal(summary.roadmap.failing, null);
  assert.deepEqual([summary.roadmap.off_path, summary.roadmap.not_run, summary.roadmap.no_failures,
    summary.roadmap.ungradable, summary.roadmap.not_measured, summary.build_next.length], [0, 0, 0, 47, 12, 0]);
  board.roadmap.totals.ungradable = 48;
  assert.throws(() => summarizeStoryboard(board), /totals.ungradable must count/);
  board.roadmap.totals.ungradable = 47;
  board.roadmap.items[0].message = 'Storyboard requires controller';
  assert.throws(() => summarizeStoryboard(board), /a runner message, but the run has no step of it/);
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

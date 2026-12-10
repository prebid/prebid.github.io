#!/usr/bin/env node
'use strict';

// Keep the fields rendered by Jekyll; per-scenario details stay at the public URL.
// Validate before replacing the snapshot. A failed refresh stops deployment and
// leaves the last successfully deployed site in place.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');

const REPOSITORY = 'prebid/salesagent';
const SOURCE = `https://raw.githubusercontent.com/${REPOSITORY}/coverage-scoreboard/scoreboard.json`;
const DESTINATION = path.resolve(__dirname, '../../_data/salesagent_scoreboard.json');
const STATUSES = ['passing', 'partial', 'dormant', 'xfail', 'failing', 'skipped', 'not_collected', 'untagged'];
const COUNTS = ['scenarios', ...STATUSES];

function validateCounts(counts, label) {
  assert(counts && typeof counts === 'object', `${label}: missing counts`);
  for (const key of COUNTS) {
    assert(Number.isSafeInteger(counts[key]) && counts[key] >= 0, `${label}.${key}: expected a non-negative integer`);
  }
  assert.equal(STATUSES.reduce((total, key) => total + counts[key], 0), counts.scenarios,
    `${label}: status counts must sum to scenarios`);
}

function summarizeScoreboard(board) {
  assert.equal(board.schema_version, 1, 'Unsupported Sales Agent scoreboard schema');
  validateSource(board, 'scoreboard');
  assert(Array.isArray(board.statuses), 'Missing status definitions');
  assert.deepEqual(board.statuses.map(status => status.id).sort(), [...STATUSES].sort(), 'Unexpected status definitions');
  for (const status of board.statuses) {
    assert(typeof status.label === 'string' && status.label.length > 0, 'Missing status label');
    assert(typeof status.description === 'string' && status.description.length > 0, 'Missing status description');
  }

  validateCounts(board.totals, 'totals');
  assert(board.totals.scenarios > 0, 'Empty scoreboard');
  assert(Array.isArray(board.features) && board.features.length > 0, 'Missing feature counts');
  const featureNames = new Set();
  const totals = Object.fromEntries(COUNTS.map(key => [key, 0]));
  for (const feature of board.features) {
    assert(typeof feature.feature === 'string' && feature.feature.length > 0, 'Missing feature name');
    assert(!featureNames.has(feature.feature), `Duplicate feature: ${feature.feature}`);
    featureNames.add(feature.feature);
    assert(typeof feature.use_case === 'string' && feature.use_case.length > 0, 'Missing use case');
    validateCounts(feature, feature.feature);
    // `offered` is absent from boards published before it existed: those count as offered.
    assert(feature.offered === undefined || typeof feature.offered === 'boolean', `${feature.feature}.offered: expected a boolean`);
    assert(feature.missing_tools === undefined || Array.isArray(feature.missing_tools), `${feature.feature}.missing_tools: expected a list`);
    for (const key of COUNTS) totals[key] += feature[key];
  }
  for (const key of COUNTS) assert.equal(totals[key], board.totals[key], `Feature counts disagree with totals.${key}`);

  const { schema_version, generated_at, repository, commit, commit_url, run_id, run_url, statuses, totals: counts, features } = board;
  return {
    schema_version, generated_at, repository, commit, commit_url, run_id, run_url, statuses, totals: counts, features,
    ...splitByOffering(features),
  };
}

// The main table covers use cases Sales Agent ships; a use case whose tools it does not
// offer at all gets its own table, since its scenarios have nothing to run against.
function splitByOffering(features) {
  const offeredTotals = Object.fromEntries(COUNTS.map(key => [key, 0]));
  const unoffered = new Map();
  for (const feature of features) {
    if (feature.offered !== false) {
      for (const key of COUNTS) offeredTotals[key] += feature[key];
      continue;
    }
    const row = unoffered.get(feature.use_case) || { use_case: feature.use_case, scenarios: 0, not_collected: 0, missing_tools: [] };
    row.scenarios += feature.scenarios;
    row.not_collected += feature.not_collected;
    row.missing_tools = [...new Set([...row.missing_tools, ...(feature.missing_tools || [])])].sort();
    unoffered.set(feature.use_case, row);
  }
  const unofferedUseCases = [...unoffered.values()].sort((a, b) => a.use_case.localeCompare(b.use_case));
  return {
    offered_totals: offeredTotals,
    unoffered_use_cases: unofferedUseCases,
    unoffered_scenarios: unofferedUseCases.reduce((total, row) => total + row.scenarios, 0),
    unoffered_not_collected: unofferedUseCases.reduce((total, row) => total + row.not_collected, 0),
  };
}

// The storyboard conformance board, published beside scoreboard.json from the same CI
// run once prebid/salesagent publishes it. Until then the source is a 404, and the
// page says "not yet published" instead of failing the build.
const STORYBOARD_SOURCE = `https://raw.githubusercontent.com/${REPOSITORY}/coverage-scoreboard/storyboard.json`;
const STORYBOARD_DESTINATION = path.resolve(__dirname, '../../_data/salesagent_storyboard.json');
const NOT_PUBLISHED = { published: false };
// Items shown in the "build next" list; the full roadmap stays upstream.
const BUILD_NEXT_LIMIT = 10;
const STEP_COUNTS = ['passed', 'failed', 'skipped'];
// A storyboard's verdict from the published CI run, and the coverage gaps build_next lists.
const ITEM_STATUSES = ['failing', 'ungradable', 'no_failures', 'not_run', 'not_measured'];
// Where a verdict came from: the run's graded steps, or the runner's one-storyboard bundle verdict.
const MEASURED_BY = ['steps', 'bundle', null];
const GAPS = ['untested_tracked', 'untested_untracked', 'claimed_not_live', 'claim_not_measured'];

function validateSource(board, label) {
  assert.equal(board.repository, REPOSITORY, `${label}: unexpected repository`);
  assert(typeof board.generated_at === 'string' && board.generated_at.endsWith('Z') &&
    Number.isFinite(Date.parse(board.generated_at)), `${label}: Invalid generation timestamp`);
  assert.match(board.commit, /^[a-f0-9]{40}$/, `${label}: Invalid source commit`);
  assert.match(board.run_id, /^\d+$/, `${label}: Invalid CI run id`);
  assert.equal(board.commit_url, `https://github.com/${REPOSITORY}/commit/${board.commit}`, `${label}: Invalid commit URL`);
  assert.equal(board.run_url, `https://github.com/${REPOSITORY}/actions/runs/${board.run_id}`, `${label}: Invalid CI run URL`);
}

function validateStepCounts(counts, label) {
  assert(counts && typeof counts === 'object', `${label}: missing counts`);
  for (const key of STEP_COUNTS) {
    assert(Number.isSafeInteger(counts[key]) && counts[key] >= 0, `${label}.${key}: expected a non-negative integer`);
  }
}

function stepCounts(protocols, names) {
  const out = {};
  for (const name of names) {
    const counts = protocols[name];
    out[name] = counts ? Object.fromEntries(STEP_COUNTS.map(key => [key, counts[key]])) : null;
  }
  return out;
}

// Why the run graded no step of a storyboard, from the step dispositions in board.areas (the
// same steps the board's status comes from): the one skip reason all its skipped steps share,
// NOT_IN_RUN when the run has no step of it, NOT_SELECTED when every step was unselected, or
// SEVERAL_REASONS. Also checks that the graded statuses agree with those steps.
const NOT_IN_RUN = 'not_in_run';
const NOT_SELECTED = 'not_selected';
const SEVERAL_REASONS = 'several_reasons';

function stepsByStoryboard(areas) {
  const steps = new Map();
  for (const area of areas) {
    for (const storyboard of area.storyboards) {
      const total = steps.get(storyboard.storyboard_id) || { graded: 0, failed: 0, not_selected: 0, reasons: {} };
      for (const counts of Object.values(storyboard.protocols)) {
        total.graded += counts.passed + counts.failed;
        total.failed += counts.failed;
        total.not_selected += counts.not_selected || 0;
        for (const [reason, n] of Object.entries(counts.skipped_by_reason || {})) {
          assert(Number.isSafeInteger(n) && n >= 0, `areas.${storyboard.storyboard_id}.skipped_by_reason.${reason}`);
          if (n > 0) total.reasons[reason] = (total.reasons[reason] || 0) + n;
        }
      }
      steps.set(storyboard.storyboard_id, total);
    }
  }
  return steps;
}

function ungradedReason(item, steps) {
  const total = steps.get(item.storyboard_id);
  if (!total) return NOT_IN_RUN;
  assert.equal(total.graded, 0, `roadmap.${item.storyboard}: not_run, but the run graded ${total.graded} of its steps`);
  const reasons = Object.keys(total.reasons);
  if (reasons.length === 1) return reasons[0];
  return reasons.length === 0 && total.not_selected > 0 ? NOT_SELECTED : SEVERAL_REASONS;
}

function summarizeStoryboard(board) {
  assert.equal(board.schema_version, 1, 'Unsupported Sales Agent storyboard schema');
  validateSource(board, 'storyboard');
  assert.equal(typeof board.measured, 'boolean', 'Missing storyboard measured flag');
  assert.match(board.adcp_version, /^\d+\.\d+\.\d+/, 'Invalid AdCP version');
  assert(Array.isArray(board.protocols), 'Missing storyboard protocols');
  assert(Array.isArray(board.scores) && board.scores.length === board.protocols.length, 'Scores must cover every protocol');
  for (const score of board.scores) {
    assert(board.protocols.includes(score.protocol), `Unexpected protocol ${score.protocol}`);
    validateStepCounts(score, `scores.${score.protocol}`);
    assert(Number.isSafeInteger(score.storyboards) && score.storyboards >= 0, `scores.${score.protocol}.storyboards`);
  }
  assert(!board.measured || board.scores.length > 0, 'A measured board must carry scores');

  assert(Array.isArray(board.skip_reasons), 'Missing skip reasons');
  const skipReasons = board.skip_reasons.map(row => {
    assert(typeof row.reason === 'string' && row.reason.length > 0, 'Missing skip reason');
    assert(Number.isSafeInteger(row.total) && row.total >= 0, `skip_reasons.${row.reason}.total`);
    // The pinned runner-output contract defines the reason, or null when it does not.
    assert(row.description === null || typeof row.description === 'string', `skip_reasons.${row.reason}.description`);
    const byProtocol = Object.fromEntries(board.protocols.map(name => [name, row.by_protocol[name] || 0]));
    return { reason: row.reason, description: row.description || null, total: row.total, by_protocol: byProtocol };
  });

  assert(Array.isArray(board.areas), 'Missing storyboard areas');
  const areas = board.areas.map(area => {
    assert(typeof area.track === 'string' && area.track.length > 0, 'Missing area track');
    for (const counts of Object.values(area.protocols)) validateStepCounts(counts, `areas.${area.track}`);
    return {
      track: area.track,
      label: area.label || area.track,
      protocols: stepCounts(area.protocols, board.protocols),
      storyboards: area.storyboards.map(storyboard => {
        for (const counts of Object.values(storyboard.protocols)) {
          validateStepCounts(counts, `areas.${area.track}.${storyboard.storyboard_id}`);
        }
        return { storyboard_id: storyboard.storyboard_id, protocols: stepCounts(storyboard.protocols, board.protocols) };
      }),
    };
  });

  assert(board.roadmap && Array.isArray(board.roadmap.items) && board.roadmap.totals, 'Missing storyboard roadmap');
  const items = board.roadmap.items;
  const steps = stepsByStoryboard(board.areas);
  const ungraded = new Map();
  for (const item of items) {
    const label = `roadmap.${item.storyboard}`;
    assert(typeof item.storyboard === 'string' && item.storyboard.length > 0, 'Missing roadmap storyboard');
    assert(ITEM_STATUSES.includes(item.status), `${label}: unexpected status ${item.status}`);
    // A measured board grades every storyboard from the run; an unmeasured one grades none
    // (an ungradable storyboard is ungradable either way).
    assert(board.measured ? item.status !== 'not_measured' : ['not_measured', 'ungradable'].includes(item.status),
      `${label}: status ${item.status} on a board with measured=${board.measured}`);
    // A verdict comes from graded steps (with a failure count) or from a passing bundle
    // verdict (with none); ungradable, not_run and not_measured storyboards have neither.
    assert(MEASURED_BY.includes(item.measured_by), `${label}: unexpected measured_by ${item.measured_by}`);
    assert(item.measured_by === 'steps' ? ['failing', 'no_failures'].includes(item.status)
      : item.measured_by === 'bundle' ? item.status === 'no_failures'
        : ['ungradable', 'not_run', 'not_measured'].includes(item.status),
    `${label}: status ${item.status} with measured_by ${item.measured_by}`);
    assert(item.run_failed === null || (Number.isSafeInteger(item.run_failed) && item.run_failed >= 0), `${label}.run_failed`);
    assert.equal(item.run_failed !== null, item.measured_by === 'steps', `${label}: run_failed must be set exactly when measured_by is steps`);
    assert.equal(item.status === 'failing', item.run_failed > 0, `${label}: failing must mean a failed step in this run`);
    assert(Number.isSafeInteger(item.ledgered_failures) && item.ledgered_failures >= 0, `${label}.ledgered_failures`);
    const disagrees = item.measured_by === 'steps' ? (item.ledgered_failures > 0) !== (item.run_failed > 0)
      : item.measured_by === 'bundle' ? item.ledgered_failures > 0 : null;
    assert.equal(item.ledger_disagrees, disagrees, `${label}.ledger_disagrees must be ${disagrees}`);
    assert(item.gap === null || GAPS.includes(item.gap), `${label}: unexpected gap ${item.gap}`);
    assert(typeof item.storyboard_id === 'string' && item.storyboard_id.length > 0, `${label}: missing storyboard_id`);
    const total = steps.get(item.storyboard_id);
    if (item.measured_by === 'steps') {
      assert(total && total.graded > 0, `${label}: measured by steps, but the run graded none of its steps`);
      assert.equal(total.failed, item.run_failed, `${label}: run_failed disagrees with the step dispositions`);
    } else if (item.measured_by === 'bundle') {
      assert(!total || total.graded === 0, `${label}: measured by bundle, but the run graded some of its steps`);
    }
    if (item.status === 'not_run') ungraded.set(item.storyboard_id, ungradedReason(item, steps));
  }
  const reasonCounts = {};
  for (const reason of ungraded.values()) reasonCounts[reason] = (reasonCounts[reason] || 0) + 1;
  const notRunByReason = Object.entries(reasonCounts)
    .map(([reason, count]) => ({
      reason, count,
      description: (board.skip_reasons.find(row => row.reason === reason) || {}).description || null,
    }))
    .sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason));
  const totals = board.roadmap.totals;
  // totals.ungradable counts every storyboard that needs comply_test_controller; one of
  // those whose steps failed in this run shows as failing instead.
  const ungradable = items.filter(item => item.status === 'ungradable').length;
  assert(Number.isSafeInteger(totals.ungradable) && totals.ungradable >= ungradable &&
    totals.ungradable <= ungradable + items.filter(item => item.status === 'failing').length,
  'roadmap.totals.ungradable must count the storyboards that need comply_test_controller');
  // `failing` counts this run's failures (null when nothing was measured), not the ledger's.
  assert.equal(totals.failing, board.measured ? items.filter(item => item.status === 'failing').length : null,
    'roadmap.totals.failing must count this run\'s failing storyboards');
  assert.equal(typeof totals.liveness_measured, 'boolean', 'Missing roadmap.totals.liveness_measured');
  assert(Number.isSafeInteger(totals.scenario_live) && totals.scenario_live >= 0, 'roadmap.totals.scenario_live');
  assert(Array.isArray(board.ledger_disagreements), 'Missing ledger disagreements');
  assert.deepEqual(board.ledger_disagreements, items.filter(item => item.ledger_disagrees).map(item => item.storyboard),
    'ledger_disagreements must list every roadmap item whose ledger_disagrees is true');

  assert(Array.isArray(board.build_next), 'Missing build-next list');
  const buildNext = board.build_next.slice(0, BUILD_NEXT_LIMIT).map(item => {
    assert(typeof item.storyboard === 'string' && item.storyboard.length > 0, 'Missing build-next storyboard');
    assert(['failing', ...GAPS].includes(item.reason), `Unexpected build-next reason ${item.reason}`);
    assert(item.status !== 'ungradable', `${item.storyboard}: an ungradable storyboard is not build-next work`);
    assert(Array.isArray(item.tracking_issues) && item.tracking_issues.every(Number.isSafeInteger), 'Invalid tracking issues');
    return {
      storyboard: item.storyboard,
      reason: item.reason,
      checks: item.checks,
      run_failed: item.run_failed,
      not_run: item.status === 'not_run',
      skip_reason: ungraded.get(item.storyboard_id) || null,
      tracking_issues: item.tracking_issues,
      note: item.note || null,
    };
  });
  const roadmap = {
    on_path: items.length,
    ungradable,
    failing: totals.failing,
    no_failures: items.filter(item => item.status === 'no_failures').length,
    by_bundle: items.filter(item => item.measured_by === 'bundle').length,
    not_run: items.filter(item => item.status === 'not_run').length,
    not_run_by_reason: notRunByReason,
    liveness_measured: totals.liveness_measured,
    scenario_live: totals.scenario_live,
    build_next_total: board.build_next.length,
  };

  const { schema_version, generated_at, repository, commit, commit_url, run_id, run_url, adcp_version, measured, protocols, scores } = board;
  return {
    published: true, schema_version, generated_at, repository, commit, commit_url, run_id, run_url, adcp_version,
    measured, protocols,
    scores: scores.map(({ protocol, passed, failed, skipped, storyboards }) => ({ protocol, passed, failed, skipped, storyboards })),
    skip_reasons: skipReasons, areas, roadmap, ledger_disagreements: board.ledger_disagreements, build_next: buildNext,
  };
}

async function refreshStoryboard(destination = STORYBOARD_DESTINATION, fetcher = fetch) {
  const response = await fetcher(STORYBOARD_SOURCE, { signal: AbortSignal.timeout(30000) });
  if (response.status === 404) {
    await fs.writeFile(destination, `${JSON.stringify(NOT_PUBLISHED, null, 2)}\n`);
    console.log('Sales Agent storyboard board: not published yet');
    return;
  }
  assert(response.ok, `Storyboard download failed: HTTP ${response.status}`);
  const summary = summarizeStoryboard(await response.json());
  await fs.writeFile(destination, `${JSON.stringify(summary, null, 2)}\n`);
  console.log(`Sales Agent storyboard board: AdCP ${summary.adcp_version}, CI run ${summary.run_id}, generated ${summary.generated_at}`);
}

async function refreshScoreboard(destination = DESTINATION, fetcher = fetch) {
  const response = await fetcher(SOURCE, { signal: AbortSignal.timeout(30000) });
  assert(response.ok, `Scoreboard download failed: HTTP ${response.status}`);
  const summary = summarizeScoreboard(await response.json());
  await fs.writeFile(destination, `${JSON.stringify(summary, null, 2)}\n`);
  console.log(`Sales Agent coverage: ${summary.totals.scenarios} scenarios, CI run ${summary.run_id}, generated ${summary.generated_at}`);
}

if (require.main === module) {
  refreshScoreboard().then(() => refreshStoryboard()).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { refreshScoreboard, refreshStoryboard, summarizeScoreboard, summarizeStoryboard };

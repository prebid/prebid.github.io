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
  assert.equal(board.repository, REPOSITORY, 'Unexpected scoreboard repository');
  assert(typeof board.generated_at === 'string' && board.generated_at.endsWith('Z') &&
    Number.isFinite(Date.parse(board.generated_at)), 'Invalid generation timestamp');
  assert.match(board.commit, /^[a-f0-9]{40}$/, 'Invalid source commit');
  assert.match(board.run_id, /^\d+$/, 'Invalid CI run id');
  assert.equal(board.commit_url, `https://github.com/${REPOSITORY}/commit/${board.commit}`, 'Invalid commit URL');
  assert.equal(board.run_url, `https://github.com/${REPOSITORY}/actions/runs/${board.run_id}`, 'Invalid CI run URL');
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
    for (const key of COUNTS) totals[key] += feature[key];
  }
  for (const key of COUNTS) assert.equal(totals[key], board.totals[key], `Feature counts disagree with totals.${key}`);

  const { schema_version, generated_at, repository, commit, commit_url, run_id, run_url, statuses, totals: counts, features } = board;
  return { schema_version, generated_at, repository, commit, commit_url, run_id, run_url, statuses, totals: counts, features };
}

async function refreshScoreboard(destination = DESTINATION, fetcher = fetch) {
  const response = await fetcher(SOURCE, { signal: AbortSignal.timeout(30000) });
  assert(response.ok, `Scoreboard download failed: HTTP ${response.status}`);
  const summary = summarizeScoreboard(await response.json());
  await fs.writeFile(destination, `${JSON.stringify(summary, null, 2)}\n`);
  console.log(`Sales Agent coverage: ${summary.totals.scenarios} scenarios, CI run ${summary.run_id}, generated ${summary.generated_at}`);
}

if (require.main === module) {
  refreshScoreboard().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { refreshScoreboard, summarizeScoreboard };

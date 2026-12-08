'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const snapshot = require('../../_data/salesagent_scoreboard.json');
const { refreshScoreboard, summarizeScoreboard } = require('./refresh-salesagent-scoreboard');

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

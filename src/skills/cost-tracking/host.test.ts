import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';

import { _initTestDatabase, storeCost } from '../../db.js';
import { handleCostTrackingTask } from './host.js';

let ipcDir: string;

beforeEach(() => {
  _initTestDatabase();
  ipcDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cost-ipc-'));
});

afterEach(() => {
  fs.rmSync(ipcDir, { recursive: true, force: true });
});

function readResult(requestId: string) {
  const resultFile = path.join(ipcDir, 'cost_results', `${requestId}.json`);
  return JSON.parse(fs.readFileSync(resultFile, 'utf-8'));
}

const baseCost = {
  chat_jid: 'group@g.us',
  group_folder: 'main',
  model: 'claude-sonnet-4-5-20250929',
  input_tokens: 1000,
  output_tokens: 500,
  cost_usd: 0.01,
};

describe('handleCostTrackingTask', () => {
  it('get_costs_by_day returns daily aggregation', async () => {
    storeCost({ ...baseCost, timestamp: '2024-06-15T10:00:00.000Z', cost_usd: 0.01 });
    storeCost({ ...baseCost, timestamp: '2024-06-15T14:00:00.000Z', cost_usd: 0.02 });
    storeCost({ ...baseCost, timestamp: '2024-06-16T10:00:00.000Z', cost_usd: 0.05 });

    await handleCostTrackingTask(
      { type: 'cost_tracking', action: 'get_costs_by_day' },
      'req-1',
      ipcDir,
    );

    const result = readResult('req-1');
    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(2);
    expect(result.data[0].day).toBe('2024-06-15');
    expect(result.data[0].total_cost).toBeCloseTo(0.03);
    expect(result.data[1].day).toBe('2024-06-16');
  });

  it('get_costs_by_group returns group-filtered data', async () => {
    storeCost({ ...baseCost, group_folder: 'main', timestamp: '2024-06-15T10:00:00.000Z', cost_usd: 0.01 });
    storeCost({ ...baseCost, group_folder: 'family', timestamp: '2024-06-15T10:00:00.000Z', cost_usd: 0.02 });

    await handleCostTrackingTask(
      { type: 'cost_tracking', action: 'get_costs_by_group', group_folder: 'main' },
      'req-2',
      ipcDir,
    );

    const result = readResult('req-2');
    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].total_cost).toBeCloseTo(0.01);
  });

  it('get_costs_by_group without group_folder returns failure', async () => {
    await handleCostTrackingTask(
      { type: 'cost_tracking', action: 'get_costs_by_group' },
      'req-3',
      ipcDir,
    );

    const result = readResult('req-3');
    expect(result.success).toBe(false);
    expect(result.message).toContain('group_folder is required');
  });

  it('get_total_costs returns global aggregation', async () => {
    storeCost({ ...baseCost, timestamp: '2024-06-15T10:00:00.000Z', cost_usd: 0.01 });
    storeCost({ ...baseCost, timestamp: '2024-06-16T10:00:00.000Z', cost_usd: 0.02 });

    await handleCostTrackingTask(
      { type: 'cost_tracking', action: 'get_total_costs' },
      'req-4',
      ipcDir,
    );

    const result = readResult('req-4');
    expect(result.success).toBe(true);
    expect(result.data.total_cost).toBeCloseTo(0.03);
    expect(result.data.num_requests).toBe(2);
  });

  it('unknown action returns failure', async () => {
    await handleCostTrackingTask(
      { type: 'cost_tracking', action: 'get_magic_costs' } as never,
      'req-5',
      ipcDir,
    );

    const result = readResult('req-5');
    expect(result.success).toBe(false);
    expect(result.message).toContain('Unknown action');
  });
});

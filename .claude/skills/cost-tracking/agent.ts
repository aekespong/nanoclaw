/**
 * Cost Tracking - MCP Tool Definitions (Agent/Container Side)
 *
 * These tools run inside the container and communicate with the host via IPC.
 * The host-side implementation is in host.ts.
 */

// @ts-ignore - SDK available in container environment only
import { tool } from '@anthropic-ai/claude-agent-sdk';
import fs from 'fs';
import path from 'path';
import { z } from 'zod';

// IPC directories (inside container)
const IPC_DIR = '/workspace/ipc';
const TASKS_DIR = path.join(IPC_DIR, 'tasks');
const RESULTS_DIR = path.join(IPC_DIR, 'cost_results');

function writeIpcFile(dir: string, data: object): string {
  fs.mkdirSync(dir, { recursive: true });
  const requestId = `${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  const filePath = path.join(dir, `${requestId}.json`);
  fs.writeFileSync(filePath, JSON.stringify(data));
  return requestId;
}

async function waitForResult(requestId: string, maxWait = 60000): Promise<{ success: boolean; message: string; data?: unknown }> {
  const resultFile = path.join(RESULTS_DIR, `${requestId}.json`);
  const pollInterval = 1000;
  let elapsed = 0;

  while (elapsed < maxWait) {
    if (fs.existsSync(resultFile)) {
      try {
        const result = JSON.parse(fs.readFileSync(resultFile, 'utf-8'));
        fs.unlinkSync(resultFile);
        return result;
      } catch (err) {
        return { success: false, message: `Failed to read result: ${err}` };
      }
    }
    await new Promise(resolve => setTimeout(resolve, pollInterval));
    elapsed += pollInterval;
  }

  return { success: false, message: 'Request timed out' };
}

export interface SkillToolsContext {
  groupFolder: string;
  isMain: boolean;
}

export function registerCostTrackingTools(_context: SkillToolsContext) {
  tool(
    'mcp__cost_tracking__get_costs_by_day',
    'Get API costs broken down by day and model',
    {
      start_date: z.string().optional().describe('Start date in YYYY-MM-DD format (optional)'),
      end_date: z.string().optional().describe('End date in YYYY-MM-DD format (optional)'),
    },
    async ({ start_date, end_date }) => {
      const requestId = writeIpcFile(TASKS_DIR, {
        type: 'cost_tracking',
        action: 'get_costs_by_day',
        start_date,
        end_date,
      });

      const result = await waitForResult(requestId);
      if (!result.success) {
        return {
          content: [{ type: 'text' as const, text: `Error: ${result.message}` }],
          isError: true,
        };
      }

      return {
        content: [{ type: 'text' as const, text: JSON.stringify(result.data, null, 2) }],
      };
    },
  );

  tool(
    'mcp__cost_tracking__get_costs_by_group',
    'Get API costs for a specific group/conversation',
    {
      group_folder: z.string().describe('Group folder name (e.g., "main", "family-chat")'),
      start_date: z.string().optional().describe('Start date in YYYY-MM-DD format (optional)'),
      end_date: z.string().optional().describe('End date in YYYY-MM-DD format (optional)'),
    },
    async ({ group_folder, start_date, end_date }) => {
      const requestId = writeIpcFile(TASKS_DIR, {
        type: 'cost_tracking',
        action: 'get_costs_by_group',
        group_folder,
        start_date,
        end_date,
      });

      const result = await waitForResult(requestId);
      if (!result.success) {
        return {
          content: [{ type: 'text' as const, text: `Error: ${result.message}` }],
          isError: true,
        };
      }

      return {
        content: [{ type: 'text' as const, text: JSON.stringify(result.data, null, 2) }],
      };
    },
  );

  tool(
    'mcp__cost_tracking__get_total_costs',
    'Get total API costs across all groups',
    {
      start_date: z.string().optional().describe('Start date in YYYY-MM-DD format (optional)'),
      end_date: z.string().optional().describe('End date in YYYY-MM-DD format (optional)'),
    },
    async ({ start_date, end_date }) => {
      const requestId = writeIpcFile(TASKS_DIR, {
        type: 'cost_tracking',
        action: 'get_total_costs',
        start_date,
        end_date,
      });

      const result = await waitForResult(requestId);
      if (!result.success) {
        return {
          content: [{ type: 'text' as const, text: `Error: ${result.message}` }],
          isError: true,
        };
      }

      return {
        content: [{ type: 'text' as const, text: JSON.stringify(result.data, null, 2) }],
      };
    },
  );
}

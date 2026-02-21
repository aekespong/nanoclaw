/**
 * Cost Tracking - Host-side IPC handler
 *
 * Processes cost tracking requests from the container and queries the database.
 */

import fs from 'fs';
import path from 'path';
import { getCostsByDay, getCostsByGroup, getTotalCosts } from '../../db.js';

interface CostTrackingTask {
  type: 'cost_tracking';
  action: 'get_costs_by_day' | 'get_costs_by_group' | 'get_total_costs';
  start_date?: string;
  end_date?: string;
  group_folder?: string;
}

export async function handleCostTrackingTask(
  task: CostTrackingTask,
  requestId: string,
  ipcDir: string,
): Promise<boolean> {
  const resultsDir = path.join(ipcDir, 'cost_results');
  fs.mkdirSync(resultsDir, { recursive: true });
  const resultFile = path.join(resultsDir, `${requestId}.json`);

  try {
    let data: unknown;

    switch (task.action) {
      case 'get_costs_by_day':
        data = getCostsByDay(task.start_date, task.end_date);
        break;

      case 'get_costs_by_group':
        if (!task.group_folder) {
          fs.writeFileSync(
            resultFile,
            JSON.stringify({ success: false, message: 'group_folder is required' }),
          );
          return true;
        }
        data = getCostsByGroup(task.group_folder, task.start_date, task.end_date);
        break;

      case 'get_total_costs':
        data = getTotalCosts(task.start_date, task.end_date);
        break;

      default:
        fs.writeFileSync(
          resultFile,
          JSON.stringify({ success: false, message: `Unknown action: ${(task as { action: string }).action}` }),
        );
        return true;
    }

    fs.writeFileSync(
      resultFile,
      JSON.stringify({ success: true, data }),
    );
    return true;
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    fs.writeFileSync(
      resultFile,
      JSON.stringify({ success: false, message: errorMessage }),
    );
    return true;
  }
}

import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('cost-tracking skill package', () => {
  const repoRoot = process.cwd();
  const skillDir = path.join(repoRoot, '.claude', 'skills', 'cost-tracking');

  it('skill.yaml is valid', () => {
    const yamlPath = path.join(skillDir, 'skill.yaml');
    expect(fs.existsSync(yamlPath)).toBe(true);

    const content = fs.readFileSync(yamlPath, 'utf-8');
    expect(content).toContain('name: cost-tracking');
    expect(content).toContain('version: 1.0.0');
    expect(content).toContain('agent.ts');
    expect(content).toContain('host.ts');
  });

  it('all declared files exist in skill dir', () => {
    expect(fs.existsSync(path.join(skillDir, 'agent.ts'))).toBe(true);
    expect(fs.existsSync(path.join(skillDir, 'host.ts'))).toBe(true);
  });

  it('deployed files exist', () => {
    expect(fs.existsSync(path.join(repoRoot, 'container', 'skills', 'cost-tracking', 'agent.ts'))).toBe(true);
    expect(fs.existsSync(path.join(repoRoot, 'src', 'skills', 'cost-tracking', 'host.ts'))).toBe(true);
  });

  it('host.ts imports cost functions', () => {
    const content = fs.readFileSync(path.join(skillDir, 'host.ts'), 'utf-8');
    expect(content).toContain('getCostsByDay');
    expect(content).toContain('getCostsByGroup');
    expect(content).toContain('getTotalCosts');
  });

  it('agent.ts defines IPC tools', () => {
    const content = fs.readFileSync(path.join(skillDir, 'agent.ts'), 'utf-8');
    expect(content).toContain('get_costs_by_day');
    expect(content).toContain('get_costs_by_group');
    expect(content).toContain('get_total_costs');
  });
});

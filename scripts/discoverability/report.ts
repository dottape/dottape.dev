import { appendFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Config } from './config.ts';
import type { Evidence } from './http.ts';

type Status = 'PASS' | 'FAIL' | 'WARNING' | 'PARTIAL' | 'NOT RUN' | 'BLOCKED' | 'NOT APPLICABLE';
export type Check = { name: string; status: Status; detail: string };

export function report(config: Config) {
  const checks: Check[] = [];
  const requests: Evidence[] = [];
  const network: Record<string, unknown> = {};
  const data = { timestamp: new Date().toISOString(), mode: config.mode, origin: config.origin, checks, network, requests };
  const failed = () => checks.some(c => c.status === 'FAIL' || c.status === 'BLOCKED');
  function add(name: string, status: Status, detail = '') { checks.push({ name, status, detail }); }

  async function save() {
    const rows = checks.map(c => '| ' + c.name + ' | ' + c.status + ' | ' + c.detail + ' |');
    const summary = [
      '# DotTape discoverability · ' + (failed() ? 'FAIL' : 'Checks completed'),
      '', data.timestamp + ' · ' + config.mode + ' · ' + config.origin, '',
      '| Check | Status | Evidence |', '| --- | --- | --- |', ...rows, '',
      'The JSON file records each HTTP attempt. User-agent simulations cannot prove crawler identity, indexing, retrieval or citation.',
      '',
    ].join('\n');
    await mkdir(config.output, { recursive: true });
    await writeFile(join(config.output, 'report.json'), JSON.stringify(data, null, 2) + '\n');
    await writeFile(join(config.output, 'report.md'), summary);
    if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, summary);
    return summary;
  }

  return { data, add, save, failed };
}

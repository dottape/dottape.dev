import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { proposalSchema, checkProject, timing } from '../apps/studio/src/project.ts';

const root = new URL('../plugins/dottape/', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8');
const manifest = file => JSON.parse(read(file));

test('Codex and Claude Code share one remote Studio server with no static credentials', () => {
  const codex = manifest('.codex-plugin/plugin.json');
  const claude = manifest('.claude-plugin/plugin.json');
  const marketplace = manifest('.agents/plugins/marketplace.json');
  assert.equal(claude.name, 'dottape');
  assert.deepEqual(codex, { ...claude, skills: './skills/', mcpServers: './.mcp.json' });
  assert.equal(marketplace.name, 'dottape-local');
  assert.equal(marketplace.plugins.length, 1);
  const [entry] = marketplace.plugins;
  assert.equal(entry.name, codex.name);
  assert.deepEqual(entry.source, { source: 'local', path: './' });
  assert.deepEqual(entry.policy, { installation: 'AVAILABLE', authentication: 'ON_USE' });
  assert.deepEqual(manifest(codex.mcpServers), {
    mcpServers: { dottape: { type: 'http', url: 'https://api.dottape.dev/mcp' } },
  });
});

test('the public skill covers the tools and its sample is a valid local plan', () => {
  const guide = read('skills/create-tape/SKILL.md');
  assert.match(guide, /^---\nname: create-tape\ndescription: /);
  for (const name of ['create_project', 'get_project', 'list_projects', 'plan_tape'])
    assert.ok(guide.includes('`' + name + '`'));
  const example = JSON.parse(guide.split('```json\n')[1].split('\n```')[0]);
  const plan = checkProject(proposalSchema.parse(example.project), true);
  assert.deepEqual(plan, example.project);
  assert.deepEqual(timing(plan).map(s => s.remainingSeconds), [740, 710]);
});

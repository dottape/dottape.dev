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

test('the optional Suno examples add one independent library connection without credentials', () => {
  const url = 'https://api.suno.com/mcp';
  const scopes = ['api:v0', 'profile:read', 'library:read'];
  assert.deepEqual(manifest('examples/claude-suno.json'), {
    mcpServers: { suno: { type: 'http', url, oauth: { scopes: scopes.join(' ') } } },
  });
  const lines = read('examples/codex-suno.toml').trim().split(/\r?\n/);
  assert.equal(lines.shift(), '[mcp_servers.suno]');
  const fields = lines.map(line => line.split(' = '));
  assert.equal(fields.length, 3);
  assert.deepEqual(Object.fromEntries(fields.map(([key, value]) => [key, JSON.parse(value)])), {
    url, scopes, enabled_tools: ['library-list'],
  });
});

test('the assistant handoff sends only selected track metadata in an approved plan', () => {
  const guide = read('skills/create-tape/SKILL.md');
  const example = JSON.parse(guide.split('```json\n')[1].split('\n```')[0]);
  const { sides } = checkProject(proposalSchema.parse(example.project), true);
  assert.deepEqual(Object.keys(sides.A[0]).sort(), ['seconds', 'sunoId', 'title']);
  assert.deepEqual(Object.keys(sides.B[0]).sort(), ['seconds', 'title']);
  for (const file of ['skills/create-tape/SKILL.md', 'README.md']) {
    assert.doesNotMatch(read(file), /Import from Suno|\/api\/studio\/suno\//i);
  }
});

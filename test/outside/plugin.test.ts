import assert from 'node:assert/strict';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { chmod } from 'node:fs/promises';
import { folderFor } from '../driver/folder.ts';
import { rootFile, rootPath, rootText } from '../driver/root.ts';

const HOSTS = { claude: 'hooks/hooks.json', codex: 'hooks/codex.json', copilot: 'hooks/copilot.json' };
const MANIFESTS = { claude: '.claude-plugin/plugin.json', codex: '.codex-plugin/plugin.json', copilot: '.plugin/plugin.json' };
/** The names that each program gives to the three moments. */
const EVENTS = { claude: ['SessionStart', 'SubagentStart', 'Stop'], codex: ['SessionStart', 'SubagentStart', 'Stop'], copilot: ['sessionStart', 'subagentStart', 'agentStop'] };
const hosts = ['claude', 'codex', 'copilot'] as const;
type Hook = { command?: string; args?: string[]; hooks?: Hook[] };

test('each program that runs agents finds the hook file made for it, and that asks the one script at three moments', async () => {
  for (const host of hosts) {
    const { hooks } = await rootFile(`plugin/${HOSTS[host]}`) as { hooks: Record<string, Hook[]> };
    assert.deepEqual(Object.keys(hooks), EVENTS[host]);
    const typed = Object.values(hooks).map(([one]) => one?.args?.join(' ') ?? one?.hooks?.[0]?.command ?? '');
    for (const [n, moment] of ['start', 'child', 'end'].entries()) assert.match(typed[n] ?? '', new RegExp(`PLUGIN_ROOT\\}/hooks/front-desk\\.sh"? ${host} ${moment}$`));
    const { hooks: named } = await rootFile(`plugin/${MANIFESTS[host]}`) as { hooks?: string };
    // Claude Code takes hooks/hooks.json by itself, and a second time when it is named.
    assert.equal(named?.replace('./', ''), host === 'claude' ? undefined : HOSTS[host]);
  }
  assert.match(await rootText('plugin/hooks/front-desk.sh'), /"\$program" hook "\$moment" "\$host"/);
});

test('the plugin has one name and one version, that of the command, wherever they stand', async () => {
  const { version } = await rootFile('package.json') as { version: string };
  for (const host of hosts) {
    const manifest = await rootFile(`plugin/${MANIFESTS[host]}`) as { name: string; version: string };
    assert.deepEqual([manifest.name, manifest.version], ['front-desk', version], host);
  }
  const { plugins } = await rootFile('.claude-plugin/marketplace.json') as { plugins: { name: string; source: string }[] };
  assert.deepEqual(plugins.map(({ name, source }) => [name, source]), [['front-desk', './plugin']]);
  assert.match(await rootText('plugin/skills/front-desk/SKILL.md'), /^---\nname: front-desk\ndescription: .{1,1024}\n---\n/);
});

test('a command that gives the hook nothing tells the agent to look before it asks in the chat', { skip: process.platform === 'win32' }, async (t) => {
  const folder = await folderFor(t, { isRoomy: true });
  await folder.put('.local/bin/front-desk', '#!/bin/sh\n');
  await chmod(folder.path('.local/bin/front-desk'), 0o700);
  const script = `${rootPath}plugin/hooks/front-desk.sh`;
  const { stdout } = spawnSync('bash', [script, 'claude', 'start'], { env: { HOME: folder.path(''), PATH: '/usr/bin:/bin' }, encoding: 'utf8' });
  assert.equal(JSON.parse(stdout).hookSpecificOutput.additionalContext, 'This computer has a page for questions to the owner, Front Desk, but its command front-desk did not answer in time. Before you ask the owner anything, type front-desk status: when it ends with 0, ask on the page, else ask in the chat.');
});

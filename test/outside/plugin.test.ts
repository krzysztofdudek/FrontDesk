import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import test, { type TestContext } from 'node:test';
import type { Readable, Writable } from 'node:stream';
import { rootFile, rootText } from '../driver/root.ts';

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

test('a command that gives the hook nothing tells the agent to look before it asks in the chat', async () => {
  const script = await rootText('plugin/hooks/front-desk.sh');
  assert.ok(script.includes("text='This computer has a page for questions to the owner, Front Desk, but its command front-desk did not answer in time. Before you ask the owner anything, type front-desk status: when it ends with 0, ask on the page, else ask in the chat.'"));
  assert.match(script, /read -r -t 7 answer/);
  for (const host of hosts) for (const [, seconds] of (await rootText(`plugin/${HOSTS[host]}`)).matchAll(/"timeout(?:Sec)?": (\d+)/g)) assert.ok(Number(seconds) > 7, host);
});

/** The hook with a command of its own making. Every process that comes of it holds the third pipe, so its end says that none is left. */
async function hooked(t: TestContext, command: string, seconds: number) {
  const folder = await mkdtemp(join(tmpdir(), 'front-desk-hook-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  await writeFile(join(folder, 'front-desk'), `#!/bin/sh\n${command}\n`);
  await chmod(join(folder, 'front-desk'), 0o755);
  await writeFile(join(folder, 'hook.sh'), (await rootText('plugin/hooks/front-desk.sh')).replace('read -r -t 7 answer', `read -r -t ${seconds} answer`));
  const hook = spawn('bash', [join(folder, 'hook.sh'), 'claude', 'start'], { env: { ...process.env, PATH: `${folder}${delimiter}${process.env['PATH']}`, HOME: folder }, stdio: ['ignore', 'pipe', 'pipe', 'pipe', 'pipe'] });
  const [out, held, go] = [hook.stdio[1] as Readable, hook.stdio[3] as Readable, hook.stdio[4] as Writable];
  const [shown, left] = [out.toArray(), held.toArray()];
  await once(hook, 'exit');
  return { shown: async () => Buffer.concat(await shown).toString(), left: async () => Buffer.concat(await left).toString(), go };
}
const posix = { skip: process.platform === 'win32' };

test('a command that the hook lets go is ended, with all that it started', posix, async (t) => {
  const hook = await hooked(t, 'tail -f /dev/null &\ntail -f /dev/null', 1);
  assert.match(await hook.shown(), /did not answer in time/);
  assert.equal(await hook.left(), '');
});

test('a command that answers in time is not touched, and goes on as long as it likes', posix, async (t) => {
  const hook = await hooked(t, `echo '{}'\nread -r word <&4\necho "still here" >&3`, 7);
  assert.equal(await hook.shown(), '{}\n');
  hook.go.end('go\n');
  assert.equal(await hook.left(), 'still here\n');
});

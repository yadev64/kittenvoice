import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { installHooks, uninstallHooks, claudeSettingsFile, opencodePluginFile, integrationStatus } from '../../cli/install-hooks.mjs';

let home;
beforeEach(() => {
  home = fs.mkdtempSync(path.join(os.tmpdir(), 'kvh-'));
  process.env.KITTENVOICE_TEST_HOME = home;
  delete process.env.CLAUDE_CONFIG_DIR;
});

const original = {
  model: 'opus',
  hooks: { Stop: [{ hooks: [{ type: 'command', command: '/usr/local/bin/other-tool' }] }] },
};

test('installs alongside existing hooks, is idempotent, and uninstall restores the original', () => {
  fs.mkdirSync(path.join(home, '.claude'));
  fs.mkdirSync(path.join(home, '.config', 'opencode'), { recursive: true });
  fs.writeFileSync(claudeSettingsFile(), JSON.stringify(original, null, 2));

  const r1 = installHooks({ cliPath: '/opt/kv/cli/kittenvoice.mjs', node: '/usr/bin/node' });
  assert.equal(r1.claude.changed, true);
  assert.ok(r1.claude.backup && fs.existsSync(r1.claude.backup));
  const s = JSON.parse(fs.readFileSync(claudeSettingsFile(), 'utf8'));
  assert.equal(s.hooks.Stop.length, 2);
  assert.equal(s.hooks.Stop[0].hooks[0].command, '/usr/local/bin/other-tool');
  assert.match(s.hooks.Stop[1].hooks[0].command, /"\/usr\/bin\/node" "\/opt\/kv\/cli\/kittenvoice.mjs" hook claude-stop/);
  assert.match(s.hooks.UserPromptSubmit[0].hooks[0].command, /hook claude-prompt$/);
  assert.equal(s.model, 'opus');

  const plugin = fs.readFileSync(opencodePluginFile(), 'utf8');
  assert.ok(plugin.includes('/opt/kv/cli/kittenvoice.mjs') && !plugin.includes('__KITTENVOICE_CLI__'));

  const r2 = installHooks({ cliPath: '/opt/kv/cli/kittenvoice.mjs', node: '/usr/bin/node' });
  assert.equal(r2.claude.changed, false);
  assert.equal(r2.opencode.changed, false);
  assert.equal(integrationStatus().claude.installed, true);

  const u = uninstallHooks();
  assert.equal(u.claude.removed, 2);
  assert.deepEqual(JSON.parse(fs.readFileSync(claudeSettingsFile(), 'utf8')), original);
  assert.equal(fs.existsSync(opencodePluginFile()), false);
});

test('skips agents that are not installed; refuses to touch invalid JSON', () => {
  assert.deepEqual(installHooks({}), {});
  fs.mkdirSync(path.join(home, '.claude'));
  fs.writeFileSync(claudeSettingsFile(), '{ not json');
  assert.throws(() => installHooks({ claude: true }));
  assert.equal(fs.readFileSync(claudeSettingsFile(), 'utf8'), '{ not json');
});

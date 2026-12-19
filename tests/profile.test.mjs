import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const read = path => JSON.parse(readFileSync(path, 'utf8'));

test('isolated profile installs all packages, retains edits, and uses the pinned CLI', t => {
  const agent = mkdtempSync(join(tmpdir(), 'pi-profile-'));
  t.after(() => rmSync(agent, { recursive: true, force: true }));
  const options = { cwd: root, env: { ...process.env, PI_PROFILE_HOME: agent }, encoding: 'utf8' };
  const setup = () => execFileSync(process.execPath, ['setup.mjs'], options);
  setup();
  const file = join(agent, 'settings.json');
  const settings = read(file);
  assert.equal(settings.packages.length, Object.keys(read(join(root, 'package.json')).dependencies).length + 1);
  for (const path of settings.packages) assert.ok(existsSync(join(path, 'package.json')), path);
  assert.deepEqual(read(join(agent, 'extensions/pi-auto-goal/config.json')), read(join(root, 'config/auto-goal.json')));
  const workers = read(join(agent, 'extensions/pi-interactive-subagents/config.json'));
  assert.ok(existsSync(workers.subagentExtensions[0]));
  assert.ok(settings.extensions.some(path => path.endsWith('/review-guard.ts') && existsSync(path)));
  const ide = join(root, '.runtime/pi-nvim/node_modules/@ldelossa/pi-ide/reviews.ts');
  assert.match(readFileSync(ide, 'utf8'), /approved and saved/);
  settings.defaultModel = 'local-choice';
  writeFileSync(file, JSON.stringify(settings));
  setup();
  assert.deepEqual(read(file), settings);
  const cli = (...args) => execFileSync(join(root, 'bin/pi'), args, options);
  assert.equal(cli('--version').trim(), read(join(root, 'package.json')).dependencies['@earendil-works/pi-coding-agent']);
  assert.match(cli('list'), /pi-auto-goal-jev/);
});

test('the public rules distinguish navigation, reviews and ordinary tasks', async () => {
  const { collectTurnSnapshot } = await import('../.runtime/pi-auto-goal-jev/src/session-context.ts');
  const config = { ...read(join(root, 'config/auto-goal.json')), maxUserRequestChars: 1000, maxFinalOutputChars: 1000 };
  function label(toolName, content, final, isError = false) {
    return collectTurnSnapshot([
      { type: 'message', message: { role: 'user', content: 'next' } },
      { type: 'message', message: { role: 'toolResult', toolName, isError, content } },
      { type: 'message', message: { role: 'assistant', content: final, stopReason: 'stop' } },
    ], config).pauseLabel;
  }
  assert.match(label('navigate_walkthrough', 'Stop 3/8', 'Here is step 3'), /walkthrough/);
  assert.equal(label('navigate_walkthrough', 'error', 'Failed', true), undefined);
  const proposal = 'Proposed change for demo.ts is pending IDE review. Nothing written yet.';
  assert.match(label('edit', proposal, 'Pending Neovim review'), /awaiting/);
  assert.match(label('write', proposal, 'Changes are ready for Neovim review.'), /awaiting/);
  assert.match(label('edit', proposal, 'The edit was discarded.'), /rejection/);
  assert.equal(label('edit', 'saved', 'Pending review'), undefined);
  assert.equal(label('bash', proposal, 'Pending review'), undefined);
});

import { execFile } from 'node:child_process';
import { mkdir, readFile, writeFile, mkdtemp, rename, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const root = import.meta.dirname;
const runtime = join(root, '.runtime');
const json = async path => JSON.parse(await readFile(join(root, path), 'utf8'));
const components = await json('components.json');
const agent = process.env.PI_PROFILE_HOME || join(homedir(), '.local/share/softwaredeployed-pi/agent');
if (!agent.startsWith('/')) throw new Error('PI_PROFILE_HOME must be absolute');
if (!existsSync(join(root, 'node_modules/.bin/pi'))) throw new Error('Run npm ci first');
await mkdir(runtime, { recursive: true });

async function install([name, { repo, commit, npm }]) {
  const dest = join(runtime, name);
  const existing = existsSync(dest);
  const cwd = existing ? dest : await mkdtemp(join(runtime, 'install-'));
  const git = (...args) => exec('git', args, { cwd });
  try {
    if (!existing) {
      await git('init', '-q');
      await git('fetch', '-q', '--depth=1', 'https://github.com/' + repo + '.git', commit);
      await git('checkout', '-q', '--detach', commit);
    }
    if ((await git('rev-parse', 'HEAD')).stdout.trim() !== commit) {
      throw new Error('Unexpected component revision: ' + name + '. Move .runtime aside and rerun setup.');
    }
    if (npm && !existing) {
      await exec('npm', ['ci', '--omit=dev', '--legacy-peer-deps', '--no-audit', '--no-fund'], { cwd });
    }
    if (!existing) await rename(cwd, dest);
    console.log('Ready:', repo, commit.slice(0, 10));
  } finally {
    if (!existing) await rm(cwd, { recursive: true, force: true });
  }
}

const results = await Promise.allSettled(Object.entries(components).map(install));
const errors = results.filter(r => r.status === 'rejected').map(r => r.reason);
if (errors.length) throw new AggregateError(errors, 'Component setup failed');

async function seed(file, value) {
  const path = join(agent, file);
  await mkdir(join(path, '..'), { recursive: true, mode: 0o700 });
  try {
    await writeFile(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    console.log('Created:', path);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    console.log('Kept existing:', path);
  }
}

const settings = await json('config/settings.json');
const packages = Object.keys((await json('package.json')).dependencies)
  .filter(name => name !== '@earendil-works/pi-coding-agent')
  .map(name => join(root, 'node_modules', name));
settings.packages = [
  join(runtime, 'pi-auto-goal-jev'),
  ...packages,
  join(runtime, 'pi-nvim/node_modules/@ldelossa/pi-ide'),
];
settings.extensions = [...(settings.extensions ?? []), join(runtime, 'pi-nvim/review-guard.ts')];
await seed('extensions/pi-interactive-subagents/config.json', {
  subagentExtensions: [join(runtime, 'pi-nvim/subagent-review.ts')],
});
await seed('extensions/pi-auto-goal/config.json', await json('config/auto-goal.json'));
await seed('extensions/pi-extensions-i18n/config.json', { locale: 'en-US' });
await seed('settings.json', settings);
console.log('Run bin/pi --version, then bin/pi and /login.');

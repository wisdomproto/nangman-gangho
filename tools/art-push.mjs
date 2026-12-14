import {execFileSync} from 'node:child_process';
import {chmod, mkdir, readFile, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {artDir, baseline, changedObjects, manifest, parseManifest, scan, updateManifest} from './art-files.mjs';
import {registerKey, syncObjects} from './art-upload.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const git = (...args) => execFileSync('git', args, {cwd:root, encoding:'utf8'}).trim();
const fromCommit = sha => parseManifest(git('show', sha + ':art/manifest.json'));
const current = async () => parseManifest(await readFile(manifest, 'utf8'));
const marker = '# Nangman Gangho WebP hook';
const target = /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)wisdomproto\/nangman-gangho(?:\.git)?\/?$/i;
const manifestDirty = () => Boolean(git('diff','--name-only','HEAD','--','art/manifest.json'));

async function install() {
  const dir = resolve(root, git('rev-parse','--git-path','hooks'));
  if (dir !== resolve(root, git('rev-parse','--git-common-dir'), 'hooks')) {
    throw new Error('Custom core.hooksPath in use. Integrate the artwork commands with the existing hooks.');
  }
  const hooks = ['pre-commit','pre-push'];
  await mkdir(dir, {recursive:true});
  for (const name of hooks) {
    const old = await readFile(join(dir, name), 'utf8').catch(error=>{
      if (error.code !== 'ENOENT') throw error;
    });
    if (old !== undefined && !old.startsWith('#!/bin/sh\n' + marker + '\n')) throw new Error('Existing hook: ' + name);
  }
  await registerKey();
  const node = process.execPath.replaceAll('\\','/').replaceAll("'", "'\\''");
  // GUI Git clients and regular terminals may not inherit the installer's PATH.
  const invoke = command => {
    const args = ' tools/art-push.mjs ' + command + ' "$@"';
    return 'if command -v node >/dev/null 2>&1; then exec node' + args + "; fi; exec '" + node + "'" + args;
  };
  for (const name of hooks) {
    const path = join(dir, name);
    const script = ['#!/bin/sh',marker,invoke(name),''].join('\n');
    await writeFile(path, script, {mode:0o755});
    await chmod(path, 0o755);
  }
  const alias = git('config','--default','','--get','alias.art-push');
  const prefix = '!ng_art_push() { ';
  if (!alias || alias === '!node tools/art-push.mjs publish' || alias.startsWith(prefix)) {
    git('config','--local','alias.art-push',prefix + invoke('publish') + '; }; ng_art_push');
  }
  console.log('Installed WebP hooks for this checkout.');
}

async function prePush(remoteUrl) {
  if (!target.test(remoteUrl)) return;
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  const refs = input.trim().split(/\r?\n/).filter(Boolean).map(line => line.split(/\s+/));
  const main = refs.find(([,sha,ref])=>ref === 'refs/heads/main' && !/^0+$/.test(sha));
  if ((!refs.length && git('branch','--show-current') === 'main') || (main && main[1] === git('rev-parse','HEAD'))) {
    const saved = fromCommit('HEAD');
    const pending = changedObjects(saved, await scan(artDir, saved, await baseline()));
    if (pending.length || manifestDirty()) throw new Error('Uncommitted WebP edits. Commit with your code or run git art-push for artwork alone.');
  }
  if (!main) return;
  const [,sha,,old] = main;
  const before = /^0+$/.test(old) ? {} : fromCommit(old);
  const delta = changedObjects(before, fromCommit(sha));
  const {uploaded, reused} = await syncObjects(delta);
  console.log('WebP changes:', delta.length, '| R2 uploaded:', uploaded, '| reused:', reused);
}

// Ignored files alone don't mark the Git index dirty. Commit only the manifest,
// even if unrelated changes have already been staged.
async function publish() {
  if (git('branch','--show-current') !== 'main' || !target.test(git('remote','get-url','--push','origin'))) {
    throw new Error('Use git art-push on the main branch of wisdomproto/nangman-gangho.');
  }
  await updateManifest();
  if (!manifestDirty()) return console.log('No WebP changes. To retry a previous push, use git push.');
  const runGit = (...args) => execFileSync('git', args, {cwd:root, stdio:'inherit'});
  runGit('commit','--only','-m','art: update game WebP assets','--','art/manifest.json');
  runGit('push','origin','main');
}

async function run([command, remote, url]) {
  if (command === 'install') return install();
  if (command === 'publish') return publish();
  if (command === 'pre-commit') {
    if (await updateManifest()) git('add','--','art/manifest.json');
    return;
  }
  if (command === 'pre-push') return prePush(url);
  if (command === 'preflight' || command === 'repair') {
    const entries = changedObjects({}, await current());
    const result = await syncObjects(entries, {checkOnly:command === 'preflight'});
    console.log('R2 objects verified:', result.uploaded + result.reused, '| uploaded:', result.uploaded);
    return;
  }
  throw new Error('Usage: node tools/art-push.mjs install|publish|preflight|repair');
}

run(process.argv.slice(2)).catch(error=>{
  console.error('WebP sync failed:', error.message, error.cause?.message || '');
  process.exitCode = 1;
});

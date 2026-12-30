#!/usr/bin/env node
// Publishes this package to GitHub Packages as @headspacemeditation/<name>.
//   GITHUB_TOKEN=<token with write:packages> yarn publish:github [--dry-run]
// Builds, rewrites package.json for the published copy (see
// github-packages-manifest.cjs), runs `npm publish`, then
// always restores the original package.json. The token is passed to npm via the
// environment only; it is never written to disk.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const rewrite = require('./github-packages-manifest.cjs');

const REGISTRY = 'https://npm.pkg.github.com';
// Already built above. npm 10 still runs "prepare" with --ignore-scripts, and
// a yarn build against the renamed manifest fails, so drop publish lifecycle
// scripts from the temporary manifest.
const LIFECYCLE = ['prepare', 'prepublish', 'prepublishOnly', 'prepack', 'postpack', 'publish', 'postpublish'];

function run(cmd, args, env = process.env) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', env, shell: process.platform === 'win32' });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} exited with ${r.status}`);
}

function main(argv) {
  const dryRun = argv.includes('--dry-run');
  const token = process.env.GITHUB_TOKEN;
  if (!token && !dryRun) throw new Error('GITHUB_TOKEN (write:packages) is required');

  const file = path.resolve('package.json');
  const original = fs.readFileSync(file, 'utf8');
  const pkg = rewrite(JSON.parse(original));
  if (pkg.publishConfig?.registry !== REGISTRY) {
    throw new Error(`publishConfig.registry must be ${REGISTRY}`);
  }

  const buildScript = JSON.parse(original).scripts?.build;
  if (buildScript) run('yarn', ['build']);

  for (const name of LIFECYCLE) delete pkg.scripts?.[name];
  fs.writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`);
  try {
    const env = { ...process.env };
    if (token) env['npm_config_//npm.pkg.github.com/:_authToken'] = token;
    run('npm', ['publish', '--ignore-scripts', `--registry=${REGISTRY}`, ...(dryRun ? ['--dry-run'] : [])], env);
  } finally {
    fs.writeFileSync(file, original);
  }
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}

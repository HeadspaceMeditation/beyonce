#!/usr/bin/env node
// Used by scripts/publish-github-packages.cjs (yarn publish:github).
// GitHub Packages only accepts the @headspacemeditation scope, so the published
// package.json is renamed and its @ginger.io/* deps become npm aliases
// ("@ginger.io/x": "npm:@headspacemeditation/x@<range>"): consumers still get
// node_modules/@ginger.io/x. Source keeps @ginger.io/* names, so imports and
// local development are unchanged. Same logic as ginger-vault-clients
// typescript/scripts/github-packages-manifest.cjs.
const fs = require('fs');
const path = require('path');

const FROM = '@ginger.io/';
const TO = '@headspacemeditation/';

function rewrite(pkg) {
  if (pkg.name.startsWith(FROM)) pkg.name = TO + pkg.name.slice(FROM.length);
  for (const field of [
    'dependencies',
    'optionalDependencies',
    'peerDependencies',
  ]) {
    for (const [dep, range] of Object.entries(pkg[field] || {})) {
      if (!dep.startsWith(FROM) || range.startsWith('npm:')) continue;
      if (range.startsWith('workspace:')) {
        throw new Error(`${pkg.name}: unresolved ${field} ${dep}@${range}`);
      }
      pkg[field][dep] = `npm:${TO}${dep.slice(FROM.length)}@${range}`;
    }
  }
  return pkg;
}

module.exports = rewrite;

if (require.main === module) {
  const file = path.resolve('package.json');
  const pkg = rewrite(JSON.parse(fs.readFileSync(file, 'utf8')));
  fs.writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`);
}

const assert = require('assert');
const { test } = require('node:test');
const rewrite = require('./github-packages-manifest.cjs');

test('renames the package and aliases @ginger.io deps', () => {
  const pkg = rewrite({
    name: '@ginger.io/vault-clinical-notes',
    dependencies: { '@ginger.io/vault-core': '^2.2.0', protobufjs: '^6.9.0' },
    devDependencies: { typescript: '^4.5.4' },
  });
  assert.deepStrictEqual(pkg, {
    name: '@headspacemeditation/vault-clinical-notes',
    dependencies: {
      '@ginger.io/vault-core': 'npm:@headspacemeditation/vault-core@^2.2.0',
      protobufjs: '^6.9.0',
    },
    devDependencies: { typescript: '^4.5.4' },
  });
  assert.deepStrictEqual(rewrite(structuredClone(pkg)), pkg);
});

test('rejects unresolved workspace ranges', () => {
  assert.throws(() =>
    rewrite({
      name: '@ginger.io/a',
      dependencies: { '@ginger.io/b': 'workspace:*' },
    }),
  );
});

test('keeps existing npm: aliases and non-@ginger.io names', () => {
  const pkg = {
    name: '@ginger.io/beyonce',
    dependencies: {
      '@ginger.io/jay-z': 'npm:@headspacemeditation/jay-z@0.0.16',
      uuid: '^8.3.2',
    },
  };
  assert.deepStrictEqual(rewrite(structuredClone(pkg)), {
    ...pkg,
    name: '@headspacemeditation/beyonce',
  });
});

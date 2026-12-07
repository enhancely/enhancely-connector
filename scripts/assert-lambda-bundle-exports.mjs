import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const Module = require('node:module');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const bundles = [
  'packages/adapter-lambda-edge/dist/origin-request.js',
  'packages/adapter-lambda-edge/dist/companion.js',
  'infra/modules/lambda-edge-injector/dist/origin-request.js',
  'infra/modules/lambda-edge-injector/dist/companion.js',
];

for (const relativePath of bundles) {
  const filename = path.join(root, relativePath);
  const compiled = new Module(filename);
  compiled.filename = filename;
  compiled.paths = Module._nodeModulePaths(path.dirname(filename));
  compiled._compile(fs.readFileSync(filename, 'utf8'), filename);

  assert.deepEqual(
    Object.keys(compiled.exports).sort(),
    ['handler'],
    `${relativePath} must export only the Lambda handler`
  );

  // The nodejs24.x runtime no longer supports callback handlers
  // (event, context, callback). Keep every entrypoint an async function that
  // never takes the callback parameter.
  const { handler } = compiled.exports;
  assert.equal(
    handler.constructor.name,
    'AsyncFunction',
    `${relativePath} handler must be an async function`
  );
  assert.ok(handler.length < 3, `${relativePath} handler must not take a callback parameter`);
}

console.log('Lambda bundle exports verified: one async handler without callback');

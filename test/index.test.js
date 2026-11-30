const test = require('node:test');
const assert = require('node:assert');
const { greet, add } = require('../index');

test('greet', () => {
  assert.strictEqual(greet('OSS'), 'Hello, OSS!');
});

test('add', () => {
  assert.strictEqual(add(1, 2), 3);
});
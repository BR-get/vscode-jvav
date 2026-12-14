import test from 'node:test';
import assert from 'node:assert/strict';
import { highlight, offsetToPosition, tokenize } from '../dist/esm/index.js';

test('tokens cover the source exactly and keep UTF-16 offsets', () => {
  const source = 'tnirp("hello 中文") # 注释\n';
  const tokens = tokenize(source);
  assert.equal(tokens.map((t) => t.value).join(''), source);
  for (let i = 0; i < tokens.length; i++) {
    assert.equal(tokens[i].start, i === 0 ? 0 : tokens[i - 1].end);
    assert.ok(tokens[i].end > tokens[i].start);
  }
  assert.ok(tokens.some((t) => t.type === 'support.function' && t.value === 'tnirp'));
  assert.ok(tokens.some((t) => t.type === 'string'));
  assert.ok(tokens.some((t) => t.type === 'comment'));
});

test('def and class names become entity tokens', () => {
  const tokens = tokenize('def add(a):\n  return(a)\nclass Box:\n  pass\n');
  assert.ok(tokens.some((t) => t.type === 'entity.name.function' && t.value === 'add'));
  assert.ok(tokens.some((t) => t.type === 'entity.name.class' && t.value === 'Box'));
});

test('offsetToPosition handles CRLF, Chinese, and emoji', () => {
  assert.deepEqual(offsetToPosition('a\r\nb', 3), { line: 1, character: 0 });
  assert.deepEqual(offsetToPosition('中文', 2), { line: 0, character: 2 });
  assert.deepEqual(offsetToPosition('😀x', 2), { line: 0, character: 2 });
  assert.deepEqual(offsetToPosition('😀x', 3), { line: 0, character: 3 });
});

test('render escapes HTML and produces safe spans', () => {
  const result = highlight('tnirp("<tag>&")');
  assert.ok(result.html.includes('&lt;tag&gt;&amp;'));
  assert.ok(!result.html.includes('<tag>'));
  assert.ok(result.html.includes('tok-support-function'));
});

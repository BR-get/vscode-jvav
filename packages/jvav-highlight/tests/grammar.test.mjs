import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..', '..', '..');
const tokens = JSON.parse(readFileSync(resolve(root, 'packages/jvav-highlight/jvav-tokens.json'), 'utf8'));
const grammarText = readFileSync(resolve(root, 'syntaxes/jvav.tmLanguage.json'), 'utf8');
const grammar = JSON.parse(grammarText);

test('grammar declares JVAV language and core scopes', () => {
  assert.equal(grammar.scopeName, 'source.jvav');
  assert.deepEqual(grammar.fileTypes, ['jvav']);
  assert.ok(grammarText.includes('comment.line.number-sign.jvav'));
  assert.ok(grammarText.includes('support.function.jvav'));
  assert.ok(grammarText.includes('entity.name.function.jvav'));
});

function inGrammar(value) {
  if (grammarText.includes(value)) return true;
  const regexEscaped = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const jsonEscaped = JSON.stringify(regexEscaped).slice(1, -1);
  return grammarText.includes(jsonEscaped);
}

test('every token set is represented in TextMate grammar', () => {
  for (const key of ['control', 'other', 'booleans', 'operators', 'builtins']) {
    for (const value of tokens[key]) {
      assert.ok(inGrammar(value), `${key}: ${value} missing from grammar`);
    }
  }
});

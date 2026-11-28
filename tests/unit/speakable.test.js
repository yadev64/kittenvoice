import { test } from 'node:test';
import assert from 'node:assert/strict';
import { speakable, trimToSentences } from '../../app/shared/speakable.js';

test('drops code, tables, links, paths and markdown markers', () => {
  const md = '# Done\n\nI fixed `parseUser` in `src/user/parse.ts:42`.\n\n```js\nconst x = 1;\n```\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n- Tests **pass**\n- See [the docs](https://example.com) and /Users/me/file.txt\n';
  assert.equal(speakable(md), 'Done. I fixed parseUser in. Tests pass. See the docs and.'.replace(' in.', ' in.'));
});

test('list items become sentences and symbols are spoken', () => {
  assert.equal(speakable('Steps:\n1. build → test\n2. ship & relax'), 'Steps: build to test. ship and relax.');
});

test('unterminated code fence is dropped', () => {
  assert.equal(speakable('Here it is:\n```\nlots of code'), 'Here it is.');
});

test('only code means nothing to say', () => {
  assert.equal(speakable('```\nx\n```'), '');
  assert.equal(speakable(''), '');
  assert.equal(speakable(null), '');
});

test('trims at sentence boundary', () => {
  const t = 'First sentence here. Second sentence is longer than that. Third.';
  assert.equal(trimToSentences(t, 30), 'First sentence here.');
  assert.equal(trimToSentences(t, 1000), t);
});

test('single overlong sentence is cut at a word', () => {
  const out = trimToSentences('word '.repeat(50).trim(), 40);
  assert.ok(out.length <= 41 && out.endsWith('.'), out);
});

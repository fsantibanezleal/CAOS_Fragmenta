/** The `?topic=` deep link a documentation page opens on: only an id the page has, never a crash outside a browser. */

import assert from 'node:assert/strict';
import test from 'node:test';

import { topicFromUrl, topicPath } from '../src/lib/topic';

const IDS = ['verdict', 'arms', 'pooling'];

test('a link names a topic the page has: the page opens on it', () => {
  assert.equal(topicFromUrl(IDS, '?topic=pooling'), 'pooling');
  assert.equal(topicFromUrl(IDS, topicPath('/methodology', 'verdict').split('/methodology')[1]), 'verdict');
});

test('an unknown, empty or absent topic opens the first topic, and no window is needed', () => {
  assert.equal(topicFromUrl(IDS, '?topic=nope'), undefined);
  assert.equal(topicFromUrl(IDS, '?topic='), undefined);
  assert.equal(topicFromUrl(IDS, ''), undefined);
  assert.equal(topicFromUrl(IDS), undefined);
});

test('the path carries the id encoded', () => {
  assert.equal(topicPath('/benchmark', 'a b'), '/benchmark?topic=a%20b');
});

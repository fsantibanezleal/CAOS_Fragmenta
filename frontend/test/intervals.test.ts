/**
 * The interval arms the tables list: the three shrunk anchors answer with a 90 percent interval since engine 0.8.0.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { INTERVAL_ARMS } from '../src/lib/intervals';

test('the interval tables list the three shrunk anchors beside the scale-free anchor', () => {
  for (const arm of ['scale-free-anchor', 'shrunk-anchor', 'shrunk-anchor-transfer', 'shrunk-anchor-imputed']) assert.ok((INTERVAL_ARMS as readonly string[]).includes(arm), arm);
});

test('adversarial: an interval list without the imputed anchor is found', () => {
  const planted = INTERVAL_ARMS.filter((a) => a !== 'shrunk-anchor-imputed');
  assert.ok(!planted.includes('shrunk-anchor-imputed' as never));
  assert.equal(planted.length, INTERVAL_ARMS.length - 1);
});

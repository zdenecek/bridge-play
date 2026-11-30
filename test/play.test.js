import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bestCard, contractFromMinimax, handsFromPbn, position, toPbn, undo } from '../dist/index.js';

const hands = handsFromPbn('N:T85.A98.KQ72.752 2.543.J96.AQJT64 AQJ73.KJT762..83 K964.Q.AT8543.K9');

test('pbn round trip', () => {
  assert.equal(toPbn(hands), 'N:T85.A98.KQ72.752 2.543.J96.AQJT64 AQJ73.KJT762..83 K964.Q.AT8543.K9');
});

test('a trick is won by the highest trump', () => {
  const play = { contract: { strain: 'H', declarer: 'S' }, played: ['DA', 'D2', 'D6', 'H2'] };
  const pos = position(hands, play);
  assert.equal(pos.lastTrick.winner, 'S');
  assert.deepEqual(pos.won, { NS: 1, EW: 0 });
  assert.equal(pos.next, 'S');
});

test('an illegal card and everything after it is dropped', () => {
  const play = { contract: { strain: 'NT', declarer: 'S' }, played: ['DA', 'C2', 'D6'] };
  position(hands, play);
  assert.deepEqual(play.played, ['DA']);
});

test('undo in auto play goes back to declarer side', () => {
  const play = { contract: { strain: 'H', declarer: 'S' }, played: ['DA', 'D2', 'D6', 'H2', 'SA', 'S4'], auto: true };
  undo(hands, play);
  assert.deepEqual(play.played, ['DA', 'D2', 'D6', 'H2']);
});

test('best card is the lowest of equals', () => {
  assert.equal(bestCard(['SK', 'S9', 'S4'], new Map([['SK', 3], ['S9', 5], ['S4', 5]])), 'S4');
});

test('minimax', () => {
  assert.deepEqual(contractFromMinimax('5HDE-500'), { level: 5, strain: 'H', declarer: 'E' });
});

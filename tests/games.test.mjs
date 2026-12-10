/**
 * Unit tests for the game engine: scoring, streaks, survival lives,
 * deterministic shuffling and session completion.
 * Run: node --test tests/games.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession, pointsFor, shuffle, createRandom, SCORING } from '../src/games/engine.js';

const opts = (correct) => [0, 1, 2, 3].map((i) => ({ ar: `خ${i}`, en: `o${i}` })).map((option, i) => (i === correct ? { ar: 'صح', en: 'right' } : option));

const questions = [
  { id: 'a', difficulty: 1, correctIndex: 0, status: 'published', prompt: { ar: 'أ', en: 'a' }, explanation: { ar: 'س', en: 'e' }, options: opts(0) },
  { id: 'b', difficulty: 2, correctIndex: 1, status: 'published', prompt: { ar: 'ب', en: 'b' }, explanation: { ar: 'س', en: 'e' }, options: opts(1) },
  { id: 'c', difficulty: 3, correctIndex: 2, status: 'published', prompt: { ar: 'ج', en: 'c' }, explanation: { ar: 'س', en: 'e' }, options: opts(2) }
];

test('base points follow difficulty', () => {
  assert.equal(pointsFor({ difficulty: 1, secondsLeft: 0, secondsTotal: 30, streak: 0 }), SCORING.base[1]);
  assert.equal(pointsFor({ difficulty: 2, secondsLeft: 0, secondsTotal: 30, streak: 0 }), SCORING.base[2]);
  assert.equal(pointsFor({ difficulty: 3, secondsLeft: 0, secondsTotal: 30, streak: 0 }), SCORING.base[3]);
});

test('speed bonus scales with time left and never exceeds the cap', () => {
  const none = pointsFor({ difficulty: 1, secondsLeft: 0, secondsTotal: 30, streak: 0 });
  const full = pointsFor({ difficulty: 1, secondsLeft: 30, secondsTotal: 30, streak: 0 });
  const over = pointsFor({ difficulty: 1, secondsLeft: 60, secondsTotal: 30, streak: 0 });
  assert.equal(full, none + SCORING.speedBonus);
  assert.equal(over, full, 'time left above the total is clamped');
});

test('streak multiplier grows then caps', () => {
  const at3 = pointsFor({ difficulty: 1, secondsLeft: 0, secondsTotal: 30, streak: 3 });
  const at5 = pointsFor({ difficulty: 1, secondsLeft: 0, secondsTotal: 30, streak: 5 });
  const at9 = pointsFor({ difficulty: 1, secondsLeft: 0, secondsTotal: 30, streak: 9 });
  assert.ok(at3 > SCORING.base[1]);
  assert.equal(at5, at9, 'multiplier stops at the cap');
});

test('shuffle is deterministic for a seed and does not mutate input', () => {
  const input = [1, 2, 3, 4, 5];
  const a = shuffle(input, createRandom(42));
  const b = shuffle(input, createRandom(42));
  assert.deepEqual(a, b);
  assert.deepEqual(input, [1, 2, 3, 4, 5]);
  assert.deepEqual([...a].sort(), input);
});

test('a correct answer scores and grows the streak; a wrong one resets it', () => {
  const session = createSession({ questions, mode: 'classic', count: 3, seed: 7 });
  const first = session.current;
  const result = session.answer(first.correctIndex, { secondsLeft: 10, secondsTotal: 30 });
  assert.equal(result.correct, true);
  assert.ok(result.earned > 0);
  assert.equal(session.state.streak, 1);

  const second = session.current;
  const wrong = session.answer((second.correctIndex + 1) % second.options.length, { secondsLeft: 10, secondsTotal: 30 });
  assert.equal(wrong.correct, false);
  assert.equal(wrong.earned, 0);
  assert.equal(session.state.streak, 0);
});

test('a classic session finishes after its question count', () => {
  const session = createSession({ questions, mode: 'classic', count: 2, seed: 3 });
  session.answer(session.current.correctIndex);
  assert.equal(session.state.finished, false);
  session.answer(session.current.correctIndex);
  assert.equal(session.state.finished, true);
  const summary = session.summary();
  assert.equal(summary.answered, 2);
  assert.equal(summary.accuracy, 100);
});

test('survival ends when lives run out', () => {
  const session = createSession({ questions, mode: 'survival', count: 3, seed: 11 });
  let guard = 0;
  while (!session.state.finished && guard < 10) {
    const question = session.current;
    session.answer((question.correctIndex + 1) % question.options.length); // always wrong
    guard += 1;
  }
  assert.equal(session.state.lives, 0);
  assert.equal(session.state.finished, true);
  assert.equal(session.summary().correct, 0);
});

test('a timeout counts as a wrong answer and moves on', () => {
  const session = createSession({ questions, mode: 'timed', count: 3, seed: 5 });
  const result = session.timeout();
  assert.equal(result.correct, false);
  assert.equal(session.state.answers.length, 1);
});

test('difficulty filter only keeps matching questions', () => {
  const session = createSession({ questions, mode: 'classic', difficulty: 2, seed: 1 });
  assert.equal(session.total(), 1);
  assert.equal(session.current.difficulty, 2);
});

test('options are shuffled and correctIndex follows the correct option', () => {
  const pool = [
    { id: 'x', difficulty: 1, status: 'published', prompt: { ar: 'س', en: 'q' }, explanation: { ar: 'ش', en: 'e' },
      options: [{ ar: 'أ', en: 'a' }, { ar: 'ب', en: 'b' }, { ar: 'ج', en: 'c' }, { ar: 'د', en: 'd' }], correctIndex: 0 }
  ];
  const seen = new Set();
  for (let seed = 1; seed <= 40; seed += 1) {
    const session = createSession({ questions: pool, mode: 'classic', seed });
    const question = session.current;
    assert.equal(question.options[question.correctIndex].en, 'a', 'correctIndex must point at the same correct option');
    seen.add(question.correctIndex);
  }
  assert.ok(seen.size > 1, 'the correct answer must not stay in one position');
});

test('archived questions never enter a session', () => {
  const pool = [...questions, { ...questions[0], id: 'old', status: 'archived' }];
  const session = createSession({ questions: pool, mode: 'classic', count: 10, seed: 2 });
  assert.equal(session.total(), 3);
  assert.ok(!session.state.questions.some((question) => question.id === 'old'));
});

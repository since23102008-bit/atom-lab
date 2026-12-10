/**
 * ATOM LAB — game engine (pure logic, no DOM).
 *
 * The engine knows nothing about screens: it builds a session from questions,
 * shuffles deterministically when given a seed, scores answers and reports the
 * result. The UI layer (ui.js) only renders what the engine says.
 *
 * Play modes: 'classic' (fixed number of questions), 'timed' (clock per
 * question), 'survival' (three lives). Scoring is documented in scoring below
 * and covered by tests/games.test.mjs.
 */

/** Scoring is data, so it can be tuned without touching the engine. */
export const SCORING = {
  base: { 1: 10, 2: 15, 3: 20 },
  speedBonus: 5, // scaled by the fraction of the clock left
  streakStep: 0.1, // +10% per consecutive correct answer
  streakCap: 5 // multiplier stops growing after 5 in a row
};

export const MODES = {
  classic: { questions: 10, seconds: 30, lives: null },
  timed: { questions: 10, seconds: 15, lives: null },
  survival: { questions: 30, seconds: 25, lives: 3 }
};

/** Deterministic PRNG (mulberry32) so a seed always yields the same session. */
export function createRandom(seed = Date.now()) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates. Returns a new array; the input is never mutated. */
export function shuffle(items, random = Math.random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function pointsFor({ difficulty, secondsLeft, secondsTotal, streak }) {
  const base = SCORING.base[difficulty] ?? SCORING.base[1];
  const speed =
    secondsTotal > 0 ? SCORING.speedBonus * Math.max(0, Math.min(1, secondsLeft / secondsTotal)) : 0;
  const multiplier = 1 + SCORING.streakStep * Math.min(streak, SCORING.streakCap);
  return Math.round((base + speed) * multiplier);
}

/**
 * Build a playable session.
 * @param {object} options
 * @param {Array} options.questions pool (already validated)
 * @param {'classic'|'timed'|'survival'} [options.mode]
 * @param {number} [options.count] questions in the session
 * @param {number} [options.seed] deterministic shuffle seed
 * @param {number} [options.difficulty] 0 = mixed
 */
export function createSession({ questions, mode = 'classic', count, seed, difficulty = 0 }) {
  const config = MODES[mode] ?? MODES.classic;
  const random = createRandom(seed ?? Date.now());
  // The owner ships the first bank with reviewed:false and asked for it to be
  // playable, so the engine only drops questions explicitly archived.
  const pool = questions.filter((question) => {
    if (question.status === 'archived') return false;
    // A question with fewer than two options cannot be answered or scored.
    if (!Array.isArray(question.options) || question.options.length < 2) return false;
    if (!difficulty) return true;
    return question.difficulty === difficulty;
  });

  // Options are shuffled per session too, otherwise the answer key stays at a
  // fixed position and players learn the position instead of the science.
  const picked = shuffle(pool, random)
    .slice(0, count ?? config.questions)
    .map((question) => {
      const correct = question.options[question.correctIndex];
      const options = shuffle(question.options, random);
      return { ...question, options, correctIndex: options.indexOf(correct) };
    });

  const state = {
    mode,
    questions: picked,
    index: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    lives: config.lives,
    answers: [],
    finished: picked.length === 0
  };

  return {
    get state() {
      return state;
    },
    get current() {
      return state.questions[state.index] ?? null;
    },
    total() {
      return state.questions.length;
    },
    /** Record an answer for the current question. */
    answer(optionIndex, { secondsLeft = 0, secondsTotal = config.seconds } = {}) {
      const question = state.questions[state.index];
      if (!question || state.finished) return null;

      const correct = optionIndex === question.correctIndex;
      const earned = correct
        ? pointsFor({
            difficulty: question.difficulty,
            secondsLeft,
            secondsTotal,
            streak: state.streak
          })
        : 0;

      state.score += earned;
      state.streak = correct ? state.streak + 1 : 0;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      if (mode === 'survival' && !correct) state.lives -= 1;

      const record = { questionId: question.id, optionIndex, correct, earned };
      state.answers.push(record);

      const outOfLives = mode === 'survival' && state.lives <= 0;
      const lastQuestion = state.index >= state.questions.length - 1;
      if (outOfLives || lastQuestion) {
        state.finished = true;
      } else {
        state.index += 1;
      }

      return { ...record, explanation: question.explanation, finished: state.finished };
    },
    /** Skip the current question when the clock runs out. */
    timeout() {
      const question = state.questions[state.index];
      if (!question || state.finished) return null;
      return this.answer(-1, { secondsLeft: 0 });
    },
    summary() {
      const answered = state.answers.length;
      const correct = state.answers.filter((entry) => entry.correct).length;
      return {
        mode,
        score: state.score,
        answered,
        correct,
        accuracy: answered ? Math.round((correct / answered) * 100) : 0,
        bestStreak: state.bestStreak,
        lives: state.lives,
        finished: state.finished
      };
    }
  };
}

/**
 * ATOM LAB — game UI.
 *
 * Renders whatever the engine reports and nothing more: start screen, question,
 * feedback, result. All text goes through i18n keys, all user content through
 * textContent. No sound of any kind (the audio policy allows no music and no
 * melodic effects), and every control is a real button.
 */

import { dataService } from '../core/dataService.js';
import { t, currentLang } from '../core/i18n.js';
import { createSession, MODES } from './engine.js';

const DIFFICULTY_VALUE = { mixed: 0, easy: 1, medium: 2, hard: 3 };

function pick(value, locale) {
  if (value && typeof value === 'object') return value[locale] || value.ar || value.en || '';
  return value || '';
}

export async function initGames(root) {
  if (!root) return;

  const questions = await dataService.questions();
  const playable = questions.filter((question) => question.status !== 'archived');

  if (!playable.length) {
    root.replaceChildren(
      emptyState(t('games.emptyTitle'), t('games.emptyText'))
    );
    return;
  }

  let session = null;
  let timer = null;
  let secondsLeft = 0;
  let selectedMode = 'classic';
  let selectedDifficulty = 'mixed';
  let locked = false;

  const timerBar = document.createElement('div');
  timerBar.className = 'game__timerbar';
  const timerFill = document.createElement('span');
  timerBar.append(timerFill);

  function stopTimer() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  function emptyState(title, text) {
    const box = document.createElement('div');
    box.className = 'empty';
    const heading = document.createElement('p');
    heading.className = 'empty__title';
    heading.textContent = title;
    const paragraph = document.createElement('p');
    paragraph.className = 'empty__text';
    paragraph.textContent = text;
    box.append(heading, paragraph);
    return box;
  }

  function button(label, className = 'btn btn--secondary', onClick) {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = className;
    element.textContent = label;
    if (onClick) element.addEventListener('click', onClick);
    return element;
  }

  function renderStart() {
    stopTimer();
    const wrap = document.createElement('div');
    wrap.className = 'game';

    const heading = document.createElement('h2');
    heading.className = 'game__title';
    heading.textContent = t('games.modeLabel');

    const modes = document.createElement('div');
    modes.className = 'game__modes';
    Object.keys(MODES).forEach((mode) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `mode-card${mode === selectedMode ? ' is-active' : ''}`;
      card.setAttribute('aria-pressed', String(mode === selectedMode));
      const name = document.createElement('span');
      name.className = 'mode-card__name';
      name.textContent = t(`games.modes.${mode}`);
      const hint = document.createElement('span');
      hint.className = 'mode-card__hint';
      hint.textContent = t(`games.modeHints.${mode}`);
      card.append(name, hint);
      card.addEventListener('click', () => {
        selectedMode = mode;
        renderStart();
      });
      modes.append(card);
    });

    const diffLabel = document.createElement('label');
    diffLabel.className = 'game__field';
    diffLabel.textContent = t('games.difficulty');
    const select = document.createElement('select');
    select.className = 'game__select';
    Object.entries(DIFFICULTY_VALUE).forEach(([key, value]) => {
      const option = document.createElement('option');
      option.value = String(value);
      option.textContent = t(`games.difficulties.${key}`);
      if (key === selectedDifficulty) option.selected = true;
      select.append(option);
    });
    select.addEventListener('change', () => {
      selectedDifficulty = Object.keys(DIFFICULTY_VALUE).find(
        (key) => String(DIFFICULTY_VALUE[key]) === select.value
      ) || 'mixed';
    });
    diffLabel.append(select);

    const startButton = button(t('games.startButton'), 'btn btn--primary', () => {
      session = createSession({
        questions: playable,
        mode: selectedMode,
        difficulty: DIFFICULTY_VALUE[selectedDifficulty]
      });
      if (!session.total()) {
        root.replaceChildren(emptyState(t('games.emptyTitle'), t('games.emptyText')));
        return;
      }
      renderQuestion();
    });

    wrap.append(heading, modes, diffLabel, startButton);
    root.replaceChildren(wrap);
  }

  function startTimer() {
    stopTimer();
    const total = MODES[selectedMode].seconds;
    secondsLeft = total;
    updateTimer(total, total);
    timer = setInterval(() => {
      secondsLeft -= 1;
      updateTimer(secondsLeft, total);
      if (secondsLeft <= 0) {
        stopTimer();
        submit(-1);
      }
    }, 1000);
  }

  function updateTimer(left, total) {
    const ratio = Math.max(0, Math.min(1, left / total));
    timerFill.style.inlineSize = `${ratio * 100}%`;
    timerFill.dataset.low = String(ratio <= 0.34);
    const clock = document.getElementById('game-clock');
    if (clock) clock.textContent = String(Math.max(0, left));
  }

  function renderQuestion() {
    stopTimer();
    locked = false;
    const question = session.current;
    if (!question) {
      renderResult();
      return;
    }

    const locale = currentLang();
    const wrap = document.createElement('div');
    wrap.className = 'game';

    const meta = document.createElement('div');
    meta.className = 'game__meta';

    const counter = document.createElement('span');
    counter.textContent = t('games.questionOf', {
      current: session.state.index + 1,
      total: session.total()
    });

    const score = document.createElement('span');
    score.textContent = `${t('games.score')}: ${session.state.score}`;

    meta.append(counter, score);

    if (session.state.lives !== null) {
      const lives = document.createElement('span');
      lives.textContent = `${t('games.lives')}: ${session.state.lives}`;
      meta.append(lives);
    }

    const clockWrap = document.createElement('span');
    clockWrap.className = 'game__clock';
    const clock = document.createElement('span');
    clock.id = 'game-clock';
    clock.textContent = String(MODES[selectedMode].seconds);
    clockWrap.append(`${t('games.timeLeft')}: `, clock);

    const prompt = document.createElement('h2');
    prompt.className = 'game__prompt';
    prompt.textContent = pick(question.prompt, locale);

    const options = document.createElement('div');
    options.className = 'game__options';
    options.setAttribute('role', 'radiogroup');
    options.setAttribute('aria-label', pick(question.prompt, locale));

    const submitButton = button(t('games.submit'), 'btn btn--primary quiz-card__submit', () => {
      if (locked || selectedIndex === null) return;
      submit(selectedIndex);
    });
    submitButton.disabled = true;

    let selectedIndex = null;

    question.options.forEach((option, index) => {
      const choice = document.createElement('button');
      choice.type = 'button';
      choice.className = 'option';
      choice.setAttribute('role', 'radio');
      choice.setAttribute('aria-checked', 'false');
      choice.textContent = pick(option, locale);
      choice.addEventListener('click', () => {
        if (locked) return;
        selectedIndex = index;
        [...options.children].forEach((element, position) => {
          const active = position === index;
          element.classList.toggle('is-selected', active);
          element.setAttribute('aria-checked', String(active));
        });
        submitButton.disabled = false;
        submitButton.focus({ preventScroll: true });
      });
      options.append(choice);
    });

    const actions = document.createElement('div');
    actions.className = 'quiz-card__actions';
    actions.append(submitButton);

    const feedback = document.createElement('div');
    feedback.className = 'game__feedback';
    feedback.setAttribute('aria-live', 'polite');

    const live = document.createElement('p');
    live.className = 'quiz-card__live';
    const dot = document.createElement('span');
    dot.className = 'quiz-card__dot';
    dot.setAttribute('aria-hidden', 'true');
    const modeLabel = document.createElement('span');
    modeLabel.textContent = t(`games.modes.${selectedMode}`);
    live.append(dot, modeLabel);

    const head = document.createElement('header');
    head.className = 'quiz-card__head';
    head.append(prompt);

    const body = document.createElement('div');
    body.className = 'quiz-card__body';
    body.append(meta, clockWrap, timerBar, options, actions, feedback, live);

    const card = document.createElement('section');
    card.className = 'quiz-card';
    card.append(head, body);

    wrap.append(card);
    root.replaceChildren(wrap);
    startTimer();
  }

  function submit(optionIndex) {
    if (locked) return;
    locked = true;
    stopTimer();

    const total = MODES[selectedMode].seconds;
    const result = session.answer(optionIndex, { secondsLeft, secondsTotal: total });
    if (!result) return;

    const question = session.state.questions.find((item) => item.id === result.questionId);
    const locale = currentLang();
    const feedback = root.querySelector('.game__feedback');
    const options = [...root.querySelectorAll('.option')];
    options.forEach((element, index) => {
      element.disabled = true;
      if (question && index === question.correctIndex) element.classList.add('is-correct');
      if (index === optionIndex && !result.correct) element.classList.add('is-wrong');
    });

    const status = document.createElement('p');
    status.className = `game__verdict ${result.correct ? 'is-good' : 'is-bad'}`;
    status.textContent = result.correct
      ? `${t('games.correct')} +${result.earned}`
      : optionIndex === -1
        ? t('games.timeUp')
        : t('games.wrong');

    const explanation = document.createElement('p');
    explanation.className = 'game__explanation';
    explanation.textContent = pick(question?.explanation, locale);

    // Only a question the owner actually checked against a reference carries a
    // source line, so the label never claims a review that did not happen.
    const sourceLine = document.createElement('p');
    sourceLine.className = 'game__source';
    if (question?.reviewed && question.source) {
      const label = document.createElement('span');
      label.textContent = `${t('games.sourceLabel')}: `;
      sourceLine.append(label);
      if (question.reference) {
        const link = document.createElement('a');
        link.href = question.reference;
        link.rel = 'noopener noreferrer nofollow';
        link.target = '_blank';
        link.textContent = question.source;
        sourceLine.append(link);
      } else {
        sourceLine.append(document.createTextNode(question.source));
      }
    }

    const next = button(result.finished ? t('games.finish') : t('games.next'), 'btn btn--primary', () => {
      if (result.finished) renderResult();
      else renderQuestion();
    });

    feedback.replaceChildren(status, explanation, sourceLine, next);
    next.focus();
  }

  function renderResult() {
    stopTimer();
    const summary = session.summary();
    const wrap = document.createElement('div');
    wrap.className = 'game game--result';

    const heading = document.createElement('h2');
    heading.className = 'game__title';
    heading.textContent = t('games.results');

    const score = document.createElement('p');
    score.className = 'game__score';
    score.textContent = String(summary.score);

    const list = document.createElement('dl');
    list.className = 'game__stats';
    [
      [t('games.answered'), `${summary.correct}/${summary.answered}`],
      [t('games.accuracy'), `${summary.accuracy}%`],
      [t('games.bestStreak'), String(summary.bestStreak)]
    ].forEach(([label, value]) => {
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      dd.textContent = value;
      list.append(dt, dd);
    });

    const again = button(t('games.playAgain'), 'btn btn--primary', renderQuestion);
    const modes = button(t('games.backToModes'), 'btn btn--secondary', renderStart);

    wrap.append(heading, score, list, again, modes);
    root.replaceChildren(wrap);
    heading.setAttribute('tabindex', '-1');
    heading.focus();
  }

  renderStart();

  // Mode cards and questions are built by JS, so a language switch has to
  // rebuild the screen. A question in progress keeps its clock and answer.
  document.addEventListener('atomlab:langchange', () => {
    if (!session) renderStart();
    else if (session.state.finished) renderResult();
  });
}

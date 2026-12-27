import { el, hashString } from './dom.js';

const TOPICS = {
  maths: 'Number puzzles',
  logic: 'Logic mysteries',
  words: 'Word riddles',
  science: 'Science clues',
  space: 'Maps & shapes',
};

let bank;
export const puzzleUrl = (year, id) => `#/curriculum/${year}/puzzles${id ? `/${id}` : ''}`;
const progressKey = (year) => `encarta.curriculum.puzzles.${year}`;

export async function loadPuzzles(year) {
  if (!bank) {
    const response = await fetch('/curriculum/puzzles.json');
    if (!response.ok) throw new Error('Could not load the Puzzle Club. Please try again.');
    bank = await response.json();
  }
  return bank[year];
}

function solvedPuzzles(year) {
  try {
    const saved = JSON.parse(localStorage.getItem(progressKey(year)));
    return new Set(Array.isArray(saved) ? saved : []);
  } catch {
    return new Set();
  }
}

function savePuzzle(year, id) {
  try {
    const solved = solvedPuzzles(year);
    solved.add(id);
    localStorage.setItem(progressKey(year), JSON.stringify([...solved]));
    return true;
  } catch {
    return false;
  }
}

export function weeklyPuzzle(year, puzzle) {
  const solved = solvedPuzzles(year).has(puzzle.id);
  return el('aside', { class: 'curriculum-panel puzzle-warmup' },
    el('div', {}, el('h3', {}, 'Puzzle warm-up'),
      el('p', {}, solved ? 'Solved ✓' : TOPICS[puzzle.topic])),
    el('a', { class: 'btn ghost', href: puzzleUrl(year, puzzle.id) }, puzzle.title));
}

function clubView(year, puzzles) {
  const solved = solvedPuzzles(year);
  const count = puzzles.filter((puzzle) => solved.has(puzzle.id)).length;
  const suggested = puzzles.find((puzzle) => !solved.has(puzzle.id)) ?? puzzles[0];
  const cards = el('ul', { class: 'puzzle-cards' });
  const countText = el('p', { class: 'puzzle-result-count', role: 'status' });
  const topics = [['', 'All puzzles'], ...Object.entries(TOPICS)
    .filter(([key]) => puzzles.some((puzzle) => puzzle.topic === key))];
  const filters = topics.map(([key, label]) => el('button', { type: 'button', class: 'btn ghost',
    onclick: () => showTopic(key) }, label));

  function showTopic(topic) {
    const shown = topic ? puzzles.filter((puzzle) => puzzle.topic === topic) : puzzles;
    filters.forEach((button, index) => button.setAttribute('aria-pressed', String(topics[index][0] === topic)));
    countText.textContent = `${shown.length} ${shown.length === 1 ? 'puzzle' : 'puzzles'}`;
    cards.replaceChildren(...shown.map((puzzle) => el('li', {}, el('a', {
      class: 'puzzle-card', href: puzzleUrl(year, puzzle.id),
    }, el('span', { class: 'puzzle-topic' }, TOPICS[puzzle.topic]), el('strong', {}, puzzle.title),
    solved.has(puzzle.id) && el('span', { class: 'puzzle-solved' }, '✓ Solved')))));
  }

  showTopic('');
  return el('div', { class: 'wrap curriculum puzzle-club' },
    el('a', { class: 'curriculum-back', href: `#/curriculum/${year}` }, `← All Year ${year} lessons`),
    el('header', { class: 'puzzle-hero' },
      el('div', {}, el('p', { class: 'puzzle-topic' }, `Year ${year}`),
        el('h1', {}, 'Puzzle Club'), el('p', {}, 'Crack a clue, test an idea or put a story in order.'),
        el('nav', { class: 'curriculum-years', 'aria-label': 'Puzzle year' },
          ['3', '5'].map((choice) => el('a', { href: puzzleUrl(choice),
            'aria-current': choice === year ? 'page' : null }, `Year ${choice}`)))),
      el('div', { class: 'puzzle-start' }, el('p', { class: 'puzzle-topic' }, count === puzzles.length ? 'Play again' : 'Try next'),
        el('h2', {}, suggested.title),
        el('a', { class: 'btn primary', href: puzzleUrl(year, suggested.id) }, 'Play this puzzle'),
        el('p', {}, `${count} of ${puzzles.length} solved`),
        el('progress', { value: count, max: puzzles.length, 'aria-label': 'Puzzles solved' }))),
    el('div', { class: 'curriculum-actions puzzle-filters', role: 'group', 'aria-label': 'Puzzle topics' }, filters),
    countText, cards);
}

function hintControls(hints) {
  const list = el('ol', { class: 'puzzle-hints', 'aria-live': 'polite', tabindex: '-1' });
  const button = el('button', { type: 'button', class: 'btn ghost' }, 'Show a hint');
  let shown = 0;
  button.addEventListener('click', () => {
    list.append(el('li', {}, hints[shown++]));
    if (shown === hints.length) {
      list.focus({ preventScroll: true });
      button.remove();
    } else {
      button.textContent = 'Show next hint';
    }
  });
  return el('div', { class: 'puzzle-hint-box' }, list, button);
}

function orderInput(puzzle, check) {
  const answer = puzzle.answer;
  const picked = [];
  const arranged = el('ol', { class: 'puzzle-arranged', 'aria-live': 'polite', 'aria-label': 'Your order' });
  const undo = el('button', { type: 'button', class: 'btn ghost', onclick: () => {
    const removed = picked.pop();
    update();
    buttons.get(removed).focus({ preventScroll: true });
  } }, 'Undo last');

  const options = [...answer].sort((a, b) => hashString(puzzle.id + a) - hashString(puzzle.id + b));
  if (options.every((item, index) => item === answer[index])) options.push(options.shift());
  const buttons = new Map(options.map((item) => [item, el('button', {
    class: 'btn ghost', type: 'button', onclick: () => {
      picked.push(item);
      update();
      const next = [...buttons.values()].find((button) => !button.disabled) ?? check;
      next.focus({ preventScroll: true });
    },
  }, item)]));

  function update() {
    arranged.replaceChildren(...picked.map((item) => el('li', {}, item)));
    buttons.forEach((button, item) => { button.disabled = picked.includes(item); });
    undo.disabled = picked.length === 0;
    check.disabled = picked.length !== answer.length;
  }

  update();
  return {
    field: el('fieldset', {}, el('legend', {}, 'Tap the cards in order'),
      el('div', { class: 'curriculum-actions' }, [...buttons.values()]), arranged, undo),
    correct: () => answer.every((item, index) => item === picked[index]),
  };
}

function answerInput(puzzle, check) {
  if (Array.isArray(puzzle.answer)) return orderInput(puzzle, check);
  if (typeof puzzle.answer === 'number') {
    const input = el('input', { id: 'puzzle-number', type: 'number', step: 'any', inputmode: 'decimal', required: true });
    return { field: el('div', { class: 'puzzle-number' }, el('label', { for: 'puzzle-number' }, 'Your number'), input),
      correct: () => input.valueAsNumber === puzzle.answer };
  }

  const options = [...puzzle.choices];
  const offset = hashString(puzzle.id) % options.length;
  options.push(...options.splice(0, offset));
  const field = el('fieldset', {}, el('legend', {}, 'Choose your answer'),
    options.map((choice) => el('label', { class: 'curriculum-option' },
      el('input', { type: 'radio', required: true, name: 'answer', value: choice }), choice)));
  return { field, correct: () => field.querySelector('input:checked')?.value === puzzle.answer };
}

function playView(year, puzzle, next, lesson) {
  const check = el('button', { type: 'submit', class: 'btn primary' }, 'Check my answer');
  const { field, correct } = answerInput(puzzle, check);
  const feedback = el('p', { class: 'curriculum-feedback', role: 'status', tabindex: '-1' });
  const answer = Array.isArray(puzzle.answer) ? puzzle.answer.join(' → ') : String(puzzle.answer);
  const solution = el('details', { class: 'curriculum-panel puzzle-solution' },
    el('summary', {}, 'See how it works'),
    el('p', {}, el('strong', {}, 'Answer. '), answer),
    el('p', {}, puzzle.explanation),
    el('h2', {}, 'Try another way'), el('p', {}, puzzle.stretch),
    lesson && el('a', { href: `#/curriculum/${year}/${lesson.id}` }, `Practise with the lesson · ${lesson.title}`));
  const form = el('form', { class: 'curriculum-panel puzzle-play', onsubmit: (event) => {
    event.preventDefault();
    if (!correct()) {
      feedback.dataset.result = 'retry';
      feedback.textContent = 'Try again. Check one clue at a time or open a hint.';
      return;
    }

    const saved = savePuzzle(year, puzzle.id);
    feedback.dataset.result = 'correct';
    feedback.textContent = saved ? 'You solved it! Your progress is saved.' : 'You solved it! This browser could not save your progress.';
    solution.open = true;
    feedback.focus({ preventScroll: true });
  } }, field, check, feedback, hintControls(puzzle.hints));

  return el('div', { class: 'wrap curriculum puzzle-detail' },
    el('nav', { class: 'curriculum-actions', 'aria-label': 'Puzzle navigation' },
      el('a', { class: 'curriculum-back', href: puzzleUrl(year) }, '← Puzzle Club'),
      el('a', { class: 'curriculum-back', href: `#/curriculum/${year}/plan/${puzzle.week}` }, `Week ${puzzle.week} study plan`)),
    el('header', { class: 'curriculum-lesson-title puzzle-title' },
      el('p', { class: 'puzzle-topic' }, `Year ${year} · ${TOPICS[puzzle.topic]}`),
      el('h1', {}, puzzle.title),
      Array.isArray(puzzle.prompt) ? el('ul', { class: 'puzzle-clues' }, puzzle.prompt.map((line) => el('li', {}, line)))
        : el('p', {}, puzzle.prompt),
      solvedPuzzles(year).has(puzzle.id) && el('p', { class: 'puzzle-solved' }, '✓ Solved already. You can play again.')),
    form, solution,
    next && el('a', { class: 'btn ghost curriculum-next', href: puzzleUrl(year, next.id) }, 'Next puzzle →'));
}

export async function puzzleView(year, id, lessons) {
  const puzzles = await loadPuzzles(year);
  if (!id) return clubView(year, puzzles);
  const index = puzzles.findIndex((puzzle) => puzzle.id === id);
  if (index >= 0) {
    const puzzle = puzzles[index];
    return playView(year, puzzle, puzzles[index + 1], lessons.find((lesson) => lesson.id === puzzle.lesson));
  }
  return el('div', { class: 'wrap curriculum' }, el('h1', {}, 'Puzzle unavailable'),
    el('a', { href: puzzleUrl(year) }, 'Back to Puzzle Club'));
}

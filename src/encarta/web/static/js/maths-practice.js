import { el } from './dom.js';

const between = (low, high) => low + Math.floor(Math.random() * (high - low + 1));
const format = (value) => value.toLocaleString('en-AU');

const SKILLS = {
  3: {
    'Addition and subtraction'() {
      const a = between(115, 699);
      const b = between(28, 109);
      const add = between(0, 1) === 1;
      const tens = b - b % 10;
      const ones = b % 10;
      return {
        prompt: `Work out ${a} ${add ? '+' : '−'} ${b}.`,
        answer: add ? a + b : a - b,
        hint: `Split ${b} into ${tens} and ${ones}. ${add ? 'Add' : 'Subtract'} each part in turn.`,
      };
    },
    'Multiplication facts'() {
      const group = [3, 4, 5, 10][between(0, 3)];
      const rows = between(2, 10);
      return {
        prompt: `There are ${rows} rows of ${group} counters. How many counters are there?`,
        answer: rows * group,
        hint: `Count in groups of ${group} for ${rows} steps, or draw an array.`,
      };
    },
    'Time and duration'() {
      const hour = between(1, 10);
      const before = between(4, 18);
      const after = between(3, 24);
      return {
        prompt: `A class runs from ${hour}:${60 - before} pm to ${hour + 1}:${String(after).padStart(2, '0')} pm. How many minutes does it last?`,
        answer: before + after,
        hint: `Count from the start to ${hour + 1}:00, then add the minutes after that hour.`,
      };
    },
    'Australian coins'() {
      const twenties = between(1, 4);
      const fifties = between(1, 3);
      return {
        prompt: `You have ${twenties} × 20c and ${fifties} × 50c. How many cents do you have?`,
        answer: twenties * 20 + fifties * 50,
        hint: 'Find the total for each coin type, then add the two totals.',
      };
    },
    'Missing addends'() {
      const known = between(24, 75);
      const missing = between(12, 57);
      return {
        prompt: `What number goes in the box? ${known} + □ = ${known + missing}`,
        answer: missing,
        hint: `Subtract the known part (${known}) from the total.`,
      };
    },
    'Division into equal groups'() {
      const people = [3, 4, 5, 10][between(0, 3)];
      const each = between(2, 10);
      return {
        prompt: `${people * each} counters are shared equally among ${people} people. How many counters does each person get?`,
        answer: each,
        hint: `Find the number that makes ${people} equal groups add to ${people * each}.`,
      };
    },
    'Tenths that make a whole'() {
      const shaded = between(1, 9);
      return {
        prompt: `A whole is divided into 10 equal parts and ${shaded} are shaded. How many parts are unshaded?`,
        answer: 10 - shaded,
        hint: 'Count on from the shaded parts until you reach ten.',
      };
    },
  },
  5: {
    'Multi-digit multiplication'() {
      const a = between(17, 99);
      const b = between(12, 39);
      return {
        prompt: `Work out ${a} × ${b}.`,
        answer: a * b,
        hint: `Split ${b} into ${b - b % 10} and ${b % 10}. Multiply ${a} by each part and add the products.`,
      };
    },
    'Division with a remainder'() {
      const capacity = between(4, 9);
      const full = between(3, 14);
      const people = capacity * full + between(1, capacity - 1);
      return {
        prompt: `Each canoe fits ${capacity} people. What is the smallest number of canoes needed for ${people} people?`,
        answer: full + 1,
        hint: 'Work out how many canoes you can fill. Any leftover people need one more canoe.',
      };
    },
    'Decimal place value'() {
      const thousandths = between(2, 8);
      const number = between(1, 8) + between(10, 98) / 100 + thousandths / 1000;
      return {
        prompt: `What digit is in the thousandths place in ${number.toFixed(3)}?`,
        answer: thousandths,
        hint: 'After the decimal point, count tenths, hundredths and then thousandths.',
      };
    },
    'Perimeter and area'() {
      const length = between(8, 22);
      const width = between(3, 7);
      const area = between(0, 1) === 1;
      return {
        prompt: `A garden is ${length} m long and ${width} m wide. What is its ${area ? 'area in square metres' : 'perimeter in metres'}?`,
        answer: area ? length * width : 2 * (length + width),
        hint: area ? 'Count the number of square metres in each row, then multiply by the number of rows.'
          : 'Add both long sides and both short sides.',
      };
    },
    'Fractions with like denominators'() {
      const denominator = between(5, 12);
      const a = between(1, denominator - 2);
      const b = between(1, denominator - a);
      return {
        prompt: `A recipe uses ${a}/${denominator} of a litre of one liquid and ${b}/${denominator} of a litre of another. How many pieces of size 1/${denominator} of a litre is that altogether?`,
        answer: a + b,
        hint: 'The pieces have the same size. Add the numerators to count the pieces.',
      };
    },
    'Fractions with related denominators'() {
      const smaller = between(2, 4);
      const larger = smaller * 2;
      const a = between(1, smaller - 1);
      const b = between(1, larger - 2 * a);
      return {
        prompt: `What is ${a}/${smaller} + ${b}/${larger}? Enter the number of parts of size 1/${larger} in the total.`,
        answer: 2 * a + b,
        hint: `Each piece of size 1/${smaller} can be split into two pieces of size 1/${larger}.`,
      };
    },
    'Benchmark percentages'() {
      const percent = [25, 50, 75][between(0, 2)];
      const count = 4 * between(3, 32);
      return {
        prompt: `There are ${count} tiles. ${percent}% of the tiles are blue. How many blue tiles are there?`,
        answer: count * percent / 100,
        hint: 'Find how many are in one quarter. 25% is one quarter, 50% is two quarters and 75% is three quarters.',
      };
    },
    'Metres and centimetres'() {
      const metres = between(1, 12);
      const cm = between(12, 95);
      return {
        prompt: `A rope is ${metres} m and ${cm} cm long. How long is it in centimetres?`,
        answer: metres * 100 + cm,
        hint: 'Each metre counts as 100 centimetres. Add the extra centimetres after converting the metres.',
      };
    },
    '24-hour time'() {
      const hour = between(1, 11);
      const minute = between(10, 59);
      return {
        prompt: `A train departs at ${hour}:${minute} pm. What number should replace ${hour} for the hour in 24-hour time?`,
        answer: hour + 12,
        hint: 'For 1 pm to 11 pm, add 12 to the hour. Leave the minutes unchanged.',
      };
    },
  },
};

export function mathsPractice(year, back) {
  const skills = SKILLS[year];
  const select = el('select', { id: 'practice-skill' },
    Object.keys(skills).map((skill) => el('option', { value: skill }, skill)));
  const panel = el('div', { class: 'curriculum-panel practice-panel' });
  const total = el('p', { role: 'status' }, '0 solved this session');
  let solved = 0;

  function newProblem(focusAnswer = false) {
    const problem = skills[select.value]();
    const input = el('input', { type: 'number', id: 'practice-answer', inputmode: 'numeric', required: true });
    const feedback = el('p', { class: 'curriculum-feedback', role: 'status' });
    const submit = el('button', { class: 'btn primary', type: 'submit' }, 'Check my answer');
    const next = el('button', { class: 'btn ghost', type: 'button', onclick: () => newProblem(true) }, 'New question');
    const form = el('form', { onsubmit: (event) => {
      event.preventDefault();
      if (input.readOnly) return;
      if (input.valueAsNumber !== problem.answer) {
        feedback.textContent = `Try again. ${problem.hint}`;
        feedback.dataset.result = 'retry';
        return;
      }
      solved += 1;
      total.textContent = `${solved} solved this session`;
      feedback.textContent = `That's right. The answer is ${format(problem.answer)}. ${problem.hint}`;
      feedback.dataset.result = 'correct';
      input.readOnly = true;
      next.focus();
      submit.disabled = true;
    } }, el('label', { for: 'practice-answer' }, problem.prompt), input,
      el('details', { class: 'practice-hint' }, el('summary', {}, 'Show a hint'), el('p', {}, problem.hint)),
      el('div', { class: 'curriculum-actions' }, submit, next), feedback);
    panel.replaceChildren(form);
    if (focusAnswer) input.focus();
  }

  select.addEventListener('change', () => newProblem());
  newProblem();
  return el('div', { class: 'wrap curriculum curriculum-lesson' },
    el('a', { class: 'curriculum-back', href: back }, `← All Year ${year} lessons`),
    el('header', { class: 'curriculum-lesson-title' },
      el('p', { class: 'eyebrow' }, `Year ${year} · Maths`),
      el('h1', {}, 'Practise maths'),
      el('p', {}, 'Choose a skill and work at your own pace. Ask for a hint whenever you need one.')),
    el('div', { class: 'curriculum-filters' },
      el('div', { class: 'curriculum-field' }, el('label', { for: 'practice-skill' }, 'Choose a skill'), select)),
    total, panel);
}

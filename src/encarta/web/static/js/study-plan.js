import { el } from './dom.js';
import { weeklyPuzzle } from './puzzles.js';

export const planUrl = (year, week, lesson) => `#/curriculum/${year}/plan${week ? `/${week}` : ''}${lesson ? `/${lesson}` : ''}`;

const DAYS = ['Monday · Maths', 'Tuesday · Science', 'Wednesday · Maths practice', 'Thursday · Explore', 'Friday · Fun challenge'];
const NOTES = [
  'Work through the example. Explain one step out loud.',
  'Make a prediction before you look at the explanation.',
  'Try the quick check and show how you checked your answer.',
  'Try the activity and record one thing you noticed.',
  'Make, investigate or play. Talk about the question below afterwards.',
];
let studyWeeks;

export async function loadStudyWeeks(year) {
  if (!studyWeeks) {
    const response = await fetch('/curriculum/study-weeks.json');
    if (!response.ok) throw new Error('Could not load the study plans. Please try again.');
    studyWeeks = await response.json();
  }
  return studyWeeks[year];
}

function key(year) {
  return `encarta.curriculum.study-plan.${year}`;
}

function completedActivities(year) {
  try {
    const stored = JSON.parse(localStorage.getItem(key(year)));
    return new Set(Array.isArray(stored) ? stored : []);
  } catch {
    return new Set();
  }
}

export function activityCheckbox(year, id, label, onChange = () => {}, accessibleLabel = label) {
  const input = el('input', { type: 'checkbox', checked: completedActivities(year).has(id), 'aria-label': accessibleLabel });
  const status = el('span', { class: 'study-save-status', role: 'status' });
  input.addEventListener('change', () => {
    const done = completedActivities(year);
    if (input.checked) done.add(id);
    else done.delete(id);
    try {
      localStorage.setItem(key(year), JSON.stringify([...done]));
    } catch {
      input.checked = !input.checked;
      status.textContent = 'Progress could not be saved in this browser.';
      return;
    }
    status.textContent = '';
    onChange(done);
  });
  return el('div', { class: 'study-checkbox' }, el('label', {}, input, label), status);
}

export function studyPlanView(year, weekNumber, weeks, lessons, completedChecks, puzzles) {
  const done = completedActivities(year);
  const firstUnfinishedWeek = weeks.findIndex((week) => week.lessons.some((id) => !done.has(id)));
  const number = Number(weekNumber ?? (firstUnfinishedWeek < 0 ? weeks.length : firstUnfinishedWeek + 1));
  const week = weeks[number - 1];
  const back = el('a', { class: 'curriculum-back', href: `#/curriculum/${year}` }, `← All Year ${year} lessons`);
  if (!week) return el('div', { class: 'wrap curriculum' }, back, el('h1', {}, 'Week unavailable'),
    el('a', { href: planUrl(year) }, `Open the Year ${year} study plan`));

  const weekMenu = el('select', { id: 'study-week', onchange: (event) => { window.location.hash = planUrl(year, event.target.value); } },
    weeks.map((item, i) => el('option', { value: i + 1, selected: i + 1 === number }, `Week ${i + 1} · ${item.title}`)));
  const weekProgress = el('progress', { max: week.lessons.length, 'aria-label': `Week ${number} completed activities` });
  const summary = el('p', { role: 'status' });
  const puzzle = puzzles.find((item) => item.week === number);

  function updateProgress(complete) {
    const total = week.lessons.filter((id) => complete.has(id)).length;
    const fullWeeks = weeks.filter((item) => item.lessons.every((id) => complete.has(id))).length;
    weekProgress.value = total;
    summary.textContent = `${total} of ${week.lessons.length} activities this week. ${fullWeeks} of ${weeks.length} weeks complete.`;
  }

  updateProgress(done);
  return el('div', { class: 'wrap curriculum study-plan' }, back,
    el('header', { class: 'curriculum-lesson-title' }, el('p', { class: 'eyebrow' }, `Year ${year}`),
      el('h1', {}, 'Weekly study plan'),
      el('p', {}, 'Pick a week and work through the activities at your pace. Tick each one when you finish.')),
    el('div', { class: 'study-toolbar' },
      el('div', { class: 'curriculum-field' }, el('label', { for: 'study-week' }, 'Choose a week'), weekMenu),
      el('a', { class: 'btn ghost', href: planUrl(year === '3' ? '5' : '3') }, `Year ${year === '3' ? '5' : '3'} study plan`)),
    el('section', { class: 'study-current', 'aria-labelledby': 'study-current-title' },
      el('h2', { id: 'study-current-title' }, `Week ${number} · ${week.title}`), el('p', {}, week.goal),
      weekProgress, summary,
      puzzle && weeklyPuzzle(year, puzzle),
      el('ol', { class: 'study-days' }, week.lessons.map((id, index) => {
        const lesson = lessons.find((item) => item.id === id);
        if (!lesson) throw new Error(`Study plan lesson unavailable: ${id}`);
        return el('li', { class: 'curriculum-panel' },
          el('h3', {}, DAYS[index]),
          el('a', { href: planUrl(year, number, id) }, lesson.title),
          el('p', {}, NOTES[index]),
          completedChecks.has(id) && el('p', { class: 'study-quick-check' }, '✓ Lesson quick check passed'),
          activityCheckbox(year, id, 'Mark done', updateProgress, `Mark done: ${lesson.title}`));
      })),
      el('aside', { class: 'curriculum-panel curriculum-activity study-reflection' },
        el('h3', {}, 'Talk it through'), el('p', {}, week.reflection))),
    el('nav', { class: 'study-nav', 'aria-label': 'Study weeks' },
      number > 1 && el('a', { class: 'btn ghost', href: planUrl(year, number - 1) }, '← Previous week'),
      number < weeks.length && el('a', { class: 'btn ghost', href: planUrl(year, number + 1) }, 'Next week →')));
}

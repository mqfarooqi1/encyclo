import { el, hashString } from './dom.js';

const SUBJECTS = {
  science: { name: 'Science', icon: '🔍', description: 'Observe, predict and test your ideas.' },
  maths: { name: 'Maths', icon: '📐', description: 'Find patterns and explain your solutions.' },
  english: { name: 'English', icon: '✏️', description: 'Read for clues and write for real readers.' },
  hass: { name: 'Humanities', icon: '🗺️', description: 'Investigate places, people and their stories.' },
  thinking: { name: 'Thinking challenges', icon: '💡', description: 'Make, puzzle and try a different approach.' },
};

const CURRICULUM = 'https://www.australiancurriculum.edu.au/';
const SOURCE_BASE = `${CURRICULUM}curriculum-information/understand-this-learning-area/`;
const SOURCES = {
  science: `${SOURCE_BASE}science/`,
  maths: `${SOURCE_BASE}mathematics/`,
  english: `${SOURCE_BASE}english/`,
  hass: `${SOURCE_BASE}humanities-and-social-sciences/`,
};
const url = (year, slug) => `#/curriculum/${year}${slug ? `/${slug}` : ''}`;
const cache = new Map();

async function loadLessons(year) {
  if (!cache.has(year)) {
    const response = await fetch(`/curriculum/year-${year}.json`);
    if (!response.ok) throw new Error(`Could not load the Year ${year} lessons. Please try again.`);
    cache.set(year, await response.json());
  }
  return cache.get(year);
}

function progressKey(year) {
  return `encarta.curriculum.completed.${year}`;
}

function completedLessons(year) {
  try {
    const saved = JSON.parse(localStorage.getItem(progressKey(year)));
    return new Set(Array.isArray(saved) ? saved : []);
  } catch {
    return new Set();
  }
}

function saveCompletion(year, id) {
  const completed = completedLessons(year);
  completed.add(id);
  try {
    localStorage.setItem(progressKey(year), JSON.stringify([...completed]));
    return true;
  } catch {
    return false;
  }
}

function parentNotes(year, lesson) {
  const heading = el('summary', {}, 'For grown-ups');
  if (lesson) {
    return el('details', { class: 'curriculum-notes' }, heading,
      el('p', {}, lesson.code ? `Australian Curriculum v9.0 · ${lesson.code}` : 'Practice and enrichment'),
      SOURCES[lesson.subject] && el('a', {
        href: SOURCES[lesson.subject], target: '_blank', rel: 'noopener noreferrer',
      }, `${SUBJECTS[lesson.subject].name} curriculum overview ↗`));
  }
  return el('details', { class: 'curriculum-notes' }, heading,
    el('p', {}, `Year ${year} lessons support selected Australian Curriculum v9.0 topics and include enrichment activities. Progress marks the quick checks answered correctly and is saved in this browser.`),
    el('a', { href: `${CURRICULUM}resources/work-samples/`, target: '_blank', rel: 'noopener noreferrer' },
      'Browse ACARA work samples ↗'));
}

function yearNavigation(active) {
  return el('nav', { class: 'curriculum-years', 'aria-label': 'School year' },
    ['3', '5'].map((year) => el('a', {
      href: url(year), 'aria-current': year === active ? 'page' : null,
    }, `Year ${year}`)));
}

function overview(year, lessons) {
  const completed = completedLessons(year);
  const count = lessons.filter((lesson) => completed.has(lesson.id)).length;
  const available = lessons.filter((lesson) => !completed.has(lesson.id));
  const draw = available.length ? available : lessons;
  return el('div', { class: 'wrap curriculum' },
    el('header', { class: 'curriculum-hero' },
      el('div', { class: 'curriculum-hero-copy' },
        el('p', { class: 'eyebrow' }, 'Australian Curriculum v9.0'),
        el('h1', {}, 'What will you figure out today?'),
        el('p', {}, 'Pick a short lesson, check your thinking and try a challenge away from the screen.'),
        yearNavigation(year)),
      el('div', { class: 'curriculum-progress' },
        el('strong', {}, `Year ${year} progress`),
        el('progress', { value: count, max: lessons.length, 'aria-label': `Year ${year} quick checks completed` }),
        el('p', {}, `${count} of ${lessons.length} quick checks completed`),
        el('button', { class: 'btn primary', type: 'button', onclick: () => {
          const lesson = draw[Math.floor(Math.random() * draw.length)];
          window.location.hash = url(year, lesson.id);
        } }, 'Surprise me'))),
    el('nav', { class: 'curriculum-subjects', 'aria-label': 'Jump to subject' },
      Object.entries(SUBJECTS).map(([key, subject]) => el('button', {
        class: 'chip-btn', type: 'button', onclick: () => {
          const heading = document.getElementById(`curriculum-${key}`);
          heading.focus({ preventScroll: true });
          heading.scrollIntoView({ block: 'start' });
        },
      }, subject.name))),
    Object.entries(SUBJECTS).map(([key, subject]) => el('section', { class: 'curriculum-group' },
      el('h2', { id: `curriculum-${key}`, tabindex: '-1' },
        el('span', { 'aria-hidden': 'true' }, subject.icon), subject.name),
      el('p', {}, subject.description),
      el('ul', { class: 'curriculum-cards' }, lessons.filter((lesson) => lesson.subject === key).map((lesson) =>
        el('li', {}, el('a', { href: url(year, lesson.id) },
          el('strong', {}, lesson.title),
          completed.has(lesson.id) && el('span', {}, '✓ Check completed'))))))),
    parentNotes(year));
}

function quickCheck(year, lesson) {
  const options = [lesson.distractor1, lesson.distractor2];
  options.splice(hashString(lesson.id) % 3, 0, lesson.answer);
  const check = el('button', { class: 'btn primary', type: 'submit' }, 'Check my answer');
  const feedback = el('p', { class: 'curriculum-feedback', role: 'status' });
  const answers = el('fieldset', {}, el('legend', {}, lesson.question),
    options.map((option, index) => el('label', { class: 'curriculum-option' },
      el('input', { type: 'radio', required: true, name: 'answer', value: index }), option)));

  return el('form', { class: 'curriculum-panel', onsubmit: (event) => {
    event.preventDefault();
    const selected = new FormData(event.currentTarget).get('answer');
    if (selected === null) return;
    const correct = options[Number(selected)] === lesson.answer;
    if (!correct) {
      feedback.textContent = 'Try another answer. You can reread the lesson for a clue.';
      feedback.dataset.result = 'retry';
      return;
    }
    const saved = saveCompletion(year, lesson.id);
    feedback.textContent = `That's right. ${lesson.explanation}${saved ? '' : ' Progress could not be saved in this browser.'}`;
    feedback.dataset.result = 'correct';
    answers.disabled = true;
    // Move focus before removing the active submit target.
    feedback.tabIndex = -1;
    feedback.focus({ preventScroll: true });
    check.disabled = true;
  } }, el('h2', {}, 'Quick check'), answers, check, feedback);
}

function lessonView(year, lesson, lessons) {
  const subject = SUBJECTS[lesson.subject];
  const group = lessons.filter((item) => item.subject === lesson.subject);
  const next = group[group.indexOf(lesson) + 1];
  return el('div', { class: 'wrap curriculum curriculum-lesson' },
    el('a', { class: 'curriculum-back', href: url(year) }, `← All Year ${year} lessons`),
    el('header', { class: 'curriculum-lesson-title' },
      el('p', { class: 'eyebrow' }, `Year ${year} · ${subject.name}`),
      el('h1', {}, lesson.title), el('p', {}, lesson.learn)),
    el('div', { class: 'curriculum-lesson-panels' }, quickCheck(year, lesson),
      el('section', { class: 'curriculum-panel curriculum-activity' },
        el('h2', {}, 'Try it yourself'), el('p', {}, lesson.activity))),
    parentNotes(year, lesson),
    next && el('a', { class: 'btn ghost curriculum-next', href: url(year, next.id) }, `Next lesson · ${next.title} →`));
}

export async function curriculumView(year = '3', slug) {
  const lessons = await loadLessons(year);
  if (!slug) return overview(year, lessons);
  const lesson = lessons.find((item) => item.id === slug);
  if (lesson) return lessonView(year, lesson, lessons);
  return el('div', { class: 'wrap curriculum' },
    el('h1', {}, 'Lesson unavailable'),
    el('a', { href: url(year) }, `Browse Year ${year} lessons`));
}

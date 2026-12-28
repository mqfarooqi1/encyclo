import { el, hashString, readingParagraphs } from './dom.js';
import { mathsPractice } from './maths-practice.js';
import { lessonModels } from './lesson-models.js';
import { activityCheckbox, loadStudyWeeks, planUrl, studyPlanView } from './study-plan.js';
import { FIELDWORK_IMAGE, investigationUrl, investigationView } from './investigations.js';
import { loadPuzzles, puzzleUrl, puzzleView } from './puzzles.js';

const SUBJECTS = {
  science: { name: 'Science', icon: '🔍', description: 'Observe, predict and test your ideas.' },
  maths: { name: 'Maths', icon: '📐', description: 'Find patterns and explain your solutions.' },
  english: { name: 'English', icon: '✏️', description: 'Read for clues and write for real readers.' },
  hass: { name: 'Humanities', icon: '🗺️', description: 'Investigate places, people and their stories.' },
  technology: { name: 'Technologies', icon: '⚙️', description: 'Write instructions, test designs and use data.' },
  arts: { name: 'The Arts', icon: '🎨', description: 'Make and interpret pictures, stories and rhythms.' },
  health: { name: 'Health & PE', icon: '🤝', description: 'Explore teamwork, movement and ways to support others.' },
  languages: { name: 'Languages', icon: '💬', description: 'Explore how people communicate across languages.' },
  thinking: { name: 'Thinking challenges', icon: '💡', description: 'Make, puzzle and try a different approach.' },
};

const CURRICULUM = 'https://www.australiancurriculum.edu.au/';
const SOURCE_BASE = `${CURRICULUM}curriculum-information/understand-this-learning-area/`;
const SOURCES = {
  science: `${SOURCE_BASE}science/`,
  maths: `${SOURCE_BASE}mathematics/`,
  english: `${SOURCE_BASE}english/`,
  hass: `${SOURCE_BASE}humanities-and-social-sciences/`,
  technology: `${SOURCE_BASE}technologies/`,
  arts: `${SOURCE_BASE}the-arts/`,
  health: `${SOURCE_BASE}health-and-physical-education/`,
  languages: `${SOURCE_BASE}languages/`,
  thinking: `${CURRICULUM}curriculum-information/understand-this-general-capability/critical-and-creative-thinking/`,
};
const url = (year, slug) => `#/curriculum/${year}${slug ? `/${slug}` : ''}`;
const cache = new Map();
const filters = new Map();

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

export function yearNavigation(active, slug) {
  return el('nav', { class: 'curriculum-years', 'aria-label': 'School year' },
    ['kindergarten', '3', '5'].map((year) => el('a', {
      href: url(year, year === 'kindergarten' ? undefined : slug),
      'aria-current': year === active ? 'page' : null,
    }, year === 'kindergarten' ? 'Kindergarten' : `Year ${year}`)));
}

function lessonCatalogue(year, lessons, completed, projectsOnly = false) {
  const filterKey = url(year, projectsOnly ? 'projects' : null);
  const saved = filters.get(filterKey);
  const search = el('input', { type: 'search', id: 'lesson-search',
    placeholder: projectsOnly ? 'Paper, torch, bridge…' : 'Fractions, shadows, stories…' });
  const subject = el('select', { id: 'lesson-subject' }, el('option', { value: '' }, projectsOnly ? 'All projects' : 'All lessons'),
    !projectsOnly && el('option', { value: 'projects' }, 'Hands-on projects'),
    !projectsOnly && el('option', { value: 'models' }, 'Interactive models'),
    el('option', { value: 'reasoning' }, 'Explain your reasoning'),
    Object.entries(SUBJECTS).map(([key, value]) => el('option', { value: key }, value.name)));
  search.value = saved?.query ?? '';
  subject.value = saved?.subject ?? '';
  const results = el('div', { class: 'curriculum-results' });
  const count = el('p', { class: 'curriculum-result-count', role: 'status' });

  function update() {
    filters.set(filterKey, { query: search.value, subject: subject.value });
    const words = search.value.trim().toLocaleLowerCase('en-AU').split(/\s+/).filter(Boolean);
    const matched = lessons.filter((lesson) => {
      if (subject.value && ![
        lesson.subject, lesson.steps ? 'projects' : null, lesson.model ? 'models' : null,
        lesson.reasoning ? 'reasoning' : null,
      ].includes(subject.value)) return false;
      const text = [lesson.title, lesson.learn, lesson.question, lesson.activity, lesson.code,
        SUBJECTS[lesson.subject].name, ...(lesson.materials ?? [])]
        .join(' ').toLocaleLowerCase('en-AU');
      return words.every((word) => text.includes(word));
    });
    const item = projectsOnly ? 'project' : 'lesson';
    count.textContent = `${matched.length} ${item}${matched.length === 1 ? '' : 's'}`;
    const sections = Object.entries(SUBJECTS).map(([key, subjectInfo]) => {
      const group = matched.filter((lesson) => lesson.subject === key);
      if (!group.length) return null;
      return el('section', { class: 'curriculum-group' },
        el('h2', {}, el('span', { 'aria-hidden': 'true' }, subjectInfo.icon), subjectInfo.name),
        el('p', {}, subjectInfo.description),
        el('ul', { class: 'curriculum-cards' }, group.map((lesson) =>
          el('li', {}, el('a', { href: url(year, lesson.id) },
            el('strong', {}, lesson.title),
            completed.has(lesson.id) ? el('span', {}, '✓ Check completed')
              : lesson.steps ? el('span', {}, 'Hands-on project')
                : lesson.model ? el('span', {}, 'Interactive model')
                  : lesson.reasoning && el('span', {}, 'Explain your reasoning'))))));
    }).filter(Boolean);
    results.replaceChildren(...sections);
    if (!sections.length) results.append(el('p', {}, `No ${item}s match. Try a different word or subject.`));
  }

  search.addEventListener('input', update);
  subject.addEventListener('change', update);
  update();
  return el('section', { class: 'curriculum-catalogue', 'aria-label': projectsOnly ? 'Project catalogue' : 'Lesson catalogue' },
    el('div', { class: 'curriculum-filters' },
      el('div', { class: 'curriculum-field' }, el('label', { for: 'lesson-search' }, projectsOnly ? 'Find a project' : 'Find a lesson'), search),
      el('div', { class: 'curriculum-field' }, el('label', { for: 'lesson-subject' }, 'Show'), subject)), count, results);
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
        el('h1', {}, `Explore Year ${year}`),
        el('p', {}, 'Follow a study plan, investigate real-world questions or find a lesson you’re curious about.'),
        yearNavigation(year)),
      el('img', { src: FIELDWORK_IMAGE, alt: '', width: 1280, height: 853, decoding: 'async' })),
    el('nav', { class: 'curriculum-choices', 'aria-label': 'Ways to learn' },
      el('div', { class: 'puzzle-entry' }, el('a', { href: puzzleUrl(year) }, 'Puzzle Club'),
        el('p', {}, 'Crack a riddle or solve a short mystery.')),
      el('div', {}, el('a', { href: planUrl(year) }, 'Weekly study plan'),
        el('p', {}, 'Work through five short activities each week.')),
      el('div', {}, el('a', { href: investigationUrl(year) }, 'Investigation Lab'),
        el('p', {}, 'Compare clues, make a decision and explain it.')),
      el('div', {}, el('a', { href: url(year, 'projects') }, 'Hands-on projects'),
        el('p', {}, 'Find something to make, test or try together.')),
      el('div', {}, el('a', { href: url(year, 'practice') }, 'Practise maths'),
        el('p', {}, 'Get a fresh question whenever you’re ready.'))),
    el('div', { class: 'curriculum-progress' },
      el('div', {}, el('strong', {}, `Year ${year} progress`),
        el('progress', { value: count, max: lessons.length, 'aria-label': `Year ${year} quick checks completed` }),
        el('p', {}, `${count} of ${lessons.length} quick checks completed`)),
      el('button', { class: 'btn ghost', type: 'button', onclick: () => {
        const lesson = draw[Math.floor(Math.random() * draw.length)];
        window.location.hash = url(year, lesson.id);
      } }, 'Surprise me')),
    lessonCatalogue(year, lessons, completed),
    parentNotes(year));
}

function projectCatalogue(year, lessons) {
  return el('div', { class: 'wrap curriculum' },
    el('a', { class: 'curriculum-back', href: url(year) }, `← All Year ${year} lessons`),
    el('header', { class: 'curriculum-lesson-title' },
      el('h1', {}, `Year ${year} hands-on projects`),
      el('p', {}, 'Pick something to make or investigate. You can search by a topic or by materials you have.'),
      yearNavigation(year, 'projects')),
    lessonCatalogue(year, lessons.filter((lesson) => lesson.steps), completedLessons(year), true));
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
      feedback.textContent = lesson.hint ? `Try again. ${lesson.hint}`
        : 'Try another answer. You can reread the lesson for a clue.';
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
  } }, el('h2', {}, 'Quick check'), answers,
    lesson.hint && el('details', { class: 'practice-hint' }, el('summary', {}, 'Show a hint'), el('p', {}, lesson.hint)),
    check, feedback);
}

function lessonView(year, lesson, lessons, plan) {
  const subject = SUBJECTS[lesson.subject];
  const group = plan ? plan.lessons.map((id) => lessons.find((item) => item.id === id))
    : lessons.filter((item) => item.subject === lesson.subject);
  const next = group[group.indexOf(lesson) + 1];
  return el('div', { class: 'wrap curriculum curriculum-lesson' },
    el('a', { class: 'curriculum-back', href: plan ? planUrl(year, plan.week) : url(year) },
      plan ? `← Back to Week ${plan.week}` : `← All Year ${year} lessons`),
    el('header', { class: 'curriculum-lesson-title' },
      el('p', { class: 'eyebrow' }, `Year ${year} · ${subject.name}`),
      el('h1', {}, lesson.title), el('div', { class: 'curriculum-reading' }, readingParagraphs(lesson.learn, year))),
    lesson.model && lessonModels[lesson.model]?.(year),
    el('div', { class: 'curriculum-lesson-panels' }, quickCheck(year, lesson),
      el('section', { class: 'curriculum-panel curriculum-activity' },
        el('h2', {}, lesson.steps ? 'Project' : 'Try it yourself'), el('p', {}, lesson.activity),
        lesson.materials && el('div', { class: 'project-materials' },
          el('h3', {}, 'What you need'),
          el('ul', {}, lesson.materials.map((item) => el('li', {}, item)))),
        lesson.steps && el('ol', {}, lesson.steps.map((step) => el('li', {}, step))),
        lesson.stretch && el('p', {}, el('strong', {}, 'Go further. '), lesson.stretch),
        plan && activityCheckbox(year, lesson.id, 'Mark this study activity done'))),
    lesson.reasoning && el('section', { class: 'curriculum-panel curriculum-reasoning' },
      el('h2', {}, 'Think it through'), el('p', {}, lesson.reasoning.prompt),
      el('details', {}, el('summary', {}, 'Compare with an example response'), el('p', {}, lesson.reasoning.example))),
    parentNotes(year, lesson),
    next && el('a', { class: 'btn ghost curriculum-next', href: plan ? planUrl(year, plan.week, next.id) : url(year, next.id) },
      `Next ${plan ? 'activity' : 'lesson'} · ${next.title} →`));
}

export async function curriculumPlanView(year, week, slug) {
  const [weeks, lessons] = await Promise.all([loadStudyWeeks(year), loadLessons(year)]);
  if (!slug) {
    const puzzles = await loadPuzzles(year).catch(() => []);
    return studyPlanView(year, week, weeks, lessons, completedLessons(year), puzzles);
  }
  const planned = weeks[Number(week) - 1];
  const lesson = planned?.lessons.includes(slug) && lessons.find((item) => item.id === slug);
  if (lesson) return lessonView(year, lesson, lessons, { week, lessons: planned.lessons });
  return el('div', { class: 'wrap curriculum' }, el('h1', {}, 'Study activity unavailable'),
    el('a', { href: planUrl(year, planned ? week : null) }, `Back to the Year ${year} study plan`));
}

export async function curriculumLabView(year, slug) {
  return investigationView(year, slug, await loadLessons(year));
}

export async function curriculumPuzzleView(year, slug) {
  return puzzleView(year, slug, slug ? await loadLessons(year) : []);
}

export async function curriculumView(year = '3', slug) {
  if (slug === 'practice') return mathsPractice(year, url(year));
  const lessons = await loadLessons(year);
  if (!slug) return overview(year, lessons);
  if (slug === 'projects') return projectCatalogue(year, lessons);
  const lesson = lessons.find((item) => item.id === slug);
  if (lesson) return lessonView(year, lesson, lessons);
  return el('div', { class: 'wrap curriculum' },
    el('h1', {}, 'Lesson unavailable'),
    el('a', { href: url(year) }, `Browse Year ${year} lessons`));
}

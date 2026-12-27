import { el, hashString, readingParagraphs } from './dom.js';

export const FIELDWORK_IMAGE = '/media/fieldwork-desk.webp';
export const investigationUrl = (year, slug) => `#/curriculum/${year}/lab${slug ? `/${slug}` : ''}`;
const LIMIT = 1600;
let bank;

async function loadInvestigations(year) {
  if (!bank) {
    const response = await fetch('/curriculum/investigations.json');
    if (!response.ok) throw new Error('Could not load the Investigation Lab. Please try again.');
    bank = await response.json();
  }
  return bank[year];
}

function progressKey(year) {
  return `encarta.curriculum.investigations.${year}`;
}

function readProgress(year) {
  try {
    const progress = JSON.parse(localStorage.getItem(progressKey(year)));
    return progress && typeof progress === 'object' && !Array.isArray(progress) ? progress : {};
  } catch {
    return {};
  }
}

function recordFor(progress, id) {
  const item = progress[id];
  return {
    passed: Array.isArray(item?.passed) ? item.passed : [],
    note: typeof item?.note === 'string' ? item.note.slice(0, LIMIT) : '',
  };
}

function complete(investigation, record) {
  return Boolean(record.note.trim()) && investigation.checks.every((_, index) => record.passed.includes(index));
}

function listView(year, investigations) {
  const progress = readProgress(year);
  const finished = investigations.filter((item) => complete(item, recordFor(progress, item.id))).length;
  return el('div', { class: 'wrap curriculum investigation' },
    el('a', { class: 'curriculum-back', href: `#/curriculum/${year}` }, `← All Year ${year} lessons`),
    el('header', { class: 'investigation-hero' },
      el('div', {}, el('p', { class: 'eyebrow' }, `Year ${year}`), el('h1', {}, 'Investigation Lab'),
        el('p', {}, 'Look at clues, choose an answer and explain why. Try one step at a time.'),
        el('p', { class: 'investigation-count' }, `${finished} of ${investigations.length} investigations complete`)),
      el('img', { src: FIELDWORK_IMAGE, alt: '', width: 1280, height: 853, decoding: 'async' })),
    el('nav', { class: 'investigation-switch', 'aria-label': 'School year' },
      ['3', '5'].map((other) => el('a', { class: 'btn ghost', href: investigationUrl(other),
        'aria-current': other === year ? 'page' : null }, `Year ${other} lab`))),
    el('ul', { class: 'investigation-grid' }, investigations.map((item) => {
      const record = recordFor(progress, item.id);
      return el('li', {}, el('a', { class: 'investigation-card', href: investigationUrl(year, item.id) },
        el('span', { class: 'eyebrow' }, item.topic), el('strong', {}, item.title), el('span', {}, item.summary),
        complete(item, record) ? el('span', { class: 'investigation-status' }, '✓ Complete')
          : (record.passed.length || record.note.trim()) && el('span', { class: 'investigation-status' }, 'In progress')));
    })));
}

function evidenceView(evidence) {
  const table = el('table', {}, el('caption', {}, evidence.caption),
    el('thead', {}, el('tr', {}, evidence.columns.map((column) => el('th', { scope: 'col' }, column)))),
    el('tbody', {}, evidence.rows.map(([name, ...cells]) => el('tr', {},
      el('th', { scope: 'row' }, name), cells.map((cell) => el('td', {}, cell))))));
  const chart = Number.isInteger(evidence.chart) ? barChart(evidence) : null;

  return el('section', { class: 'curriculum-panel investigation-evidence' },
    el('h2', {}, 'Look at the clues'), el('p', {}, evidence.note),
    el('div', { class: 'investigation-table' }, table), chart);
}

function barChart(evidence) {
  const column = evidence.chart;
  const max = Math.max(...evidence.rows.map((row) => row[column]));
  const label = evidence.columns[column];
  return el('details', { class: 'investigation-chart' }, el('summary', {}, `Compare in a bar chart · ${label}`),
    el('ul', {}, evidence.rows.map((row) => el('li', {},
      el('span', {}, row[0]), el('meter', { min: 0, max, value: row[column], 'aria-label': `${row[0]} · ${label}` }),
      el('strong', {}, row[column])))));
}

function questionView(investigation, check, index, item, onPass) {
  const feedback = el('p', { role: 'status', class: 'curriculum-feedback' });
  const submit = el('button', { type: 'submit', class: 'btn primary' }, 'Check my choice');
  const choices = check.options.map((option, i) => [option, i]);
  const offset = hashString(`${investigation.id}-${index}`) % choices.length;
  choices.push(...choices.splice(0, offset));
  const group = el('fieldset', {}, el('legend', {}, check.question),
    choices.map(([option, i]) => el('label', { class: 'curriculum-option' },
      el('input', { type: 'radio', name: 'choice', value: i, required: true,
        checked: item.passed.includes(index) && i === check.correct }), option.text)));

  function showResult(selected) {
    const correct = selected === check.correct;
    feedback.dataset.result = correct ? 'correct' : 'retry';
    feedback.textContent = `${correct ? 'That fits the evidence.' : 'Try again.'} ${check.options[selected].feedback}`;
    if (correct) {
      group.disabled = true;
      submit.disabled = true;
    }
  }

  if (item.passed.includes(index)) showResult(check.correct);
  return el('form', { class: 'investigation-question', onsubmit: (event) => {
    event.preventDefault();
    const selection = new FormData(event.currentTarget).get('choice');
    if (selection === null) return;
    const selected = Number(selection);
    if (selected === check.correct) {
      onPass(index);
      feedback.tabIndex = -1;
      feedback.focus({ preventScroll: true });
    }
    showResult(selected);
  } }, group, submit, feedback);
}

function detailView(year, investigation, investigations, lessons) {
  let record = recordFor(readProgress(year), investigation.id);
  const storageStatus = el('p', { class: 'investigation-notebook-status', role: 'status' });
  const next = investigations[investigations.indexOf(investigation) + 1];
  const note = el('textarea', { id: 'investigation-note', rows: 5, maxlength: LIMIT,
    'aria-describedby': 'investigation-note-help' });
  note.value = record.note;

  function save(patch) {
    const progress = readProgress(year);
    const stored = recordFor(progress, investigation.id);
    record = {
      passed: [...new Set([...stored.passed, ...record.passed, ...(patch.passed ?? [])])],
      note: patch.note ?? (progress[investigation.id] ? stored.note : record.note),
    };
    progress[investigation.id] = record;
    try {
      localStorage.setItem(progressKey(year), JSON.stringify(progress));
      storageStatus.textContent = complete(investigation, record) ? 'Investigation complete. Your work is saved in this browser.'
        : 'Your work is saved in this browser.';
    } catch {
      storageStatus.textContent = 'This browser could not save your work.';
    }
  }

  note.addEventListener('input', () => save({ note: note.value }));
  const links = investigation.lessons.map((id) => lessons.find((lesson) => lesson.id === id)).filter(Boolean);
  const evidence = evidenceView(investigation.evidence);
  const clues = el('details', { class: 'investigation-clues' }, el('summary', {}, 'Look back at the clues'));
  const extension = el('section', { class: 'curriculum-panel curriculum-activity investigation-extension' },
      el('h2', {}, 'Try another way'), el('p', {}, investigation.extension),
      links.length > 0 && el('ul', {}, links.map((lesson) => el('li', {},
        el('a', { href: `#/curriculum/${year}/${lesson.id}` }, lesson.title)))));
  const panels = [evidence, ...investigation.checks.map((check, index) =>
    el('section', { class: 'curriculum-panel investigation-checks' }, el('h2', {}, `Question ${index + 1} of ${investigation.checks.length}`),
      questionView(investigation, check, index, record, (i) => save({ passed: [i] })))),
    el('section', { class: 'curriculum-panel investigation-notebook' }, el('h2', {}, 'Explain why'),
      el('label', { for: 'investigation-note' }, investigation.prompt),
      el('p', { id: 'investigation-note-help' }, 'Use one clue in your answer. Your work saves here as you type.'),
      note, storageStatus,
      el('details', {}, el('summary', {}, 'See an example answer'), el('p', {}, investigation.example)))];
  const labels = ['Look', ...investigation.checks.map((_, index) => `Question ${index + 1}`), 'Explain'];
  const stage = el('div', { class: 'investigation-stage' });
  const actions = el('div', { class: 'curriculum-actions investigation-actions' });
  const steps = labels.map((label, index) => el('button', { type: 'button', class: 'btn ghost',
    onclick: () => showStep(index, true) }, label));

  function showStep(index, focusHeading) {
    const panel = panels[index];
    const isLast = index === panels.length - 1;
    steps.forEach((step, i) => {
      if (i === index) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    });
    if (index > 0) {
      clues.append(evidence);
      clues.open = false;
    }
    stage.replaceChildren(...(index > 0 ? [clues, panel] : [panel]));
    if (isLast) stage.append(extension);
    actions.replaceChildren();
    if (index > 0) actions.append(el('button', { type: 'button', class: 'btn ghost',
      onclick: () => showStep(index - 1, true) }, 'Back one step'));
    if (!isLast) actions.append(el('button', { type: 'button', class: 'btn primary',
      onclick: () => showStep(index + 1, true) }, 'Next step'));
    if (isLast && next) actions.append(el('a', { class: 'btn primary', href: investigationUrl(year, next.id) }, 'Next investigation'));
    if (focusHeading) {
      const heading = panel.querySelector('h2');
      heading.tabIndex = -1;
      heading.focus();
    }
  }

  showStep(0, false);
  return el('div', { class: 'wrap curriculum investigation' },
    el('a', { class: 'curriculum-back', href: investigationUrl(year) }, `← Back to the Year ${year} lab`),
    el('header', { class: 'curriculum-lesson-title' }, el('p', { class: 'eyebrow' }, `Year ${year} · ${investigation.topic}`),
      el('h1', {}, investigation.title), el('div', { class: 'curriculum-reading' }, readingParagraphs(investigation.scenario, year))),
    el('nav', { class: 'investigation-steps', 'aria-label': 'Investigation steps' }, steps), stage, actions);
}

export async function investigationView(year, slug, lessons) {
  const investigations = await loadInvestigations(year);
  if (!slug) return listView(year, investigations);
  const investigation = investigations.find((item) => item.id === slug);
  if (investigation) return detailView(year, investigation, investigations, lessons);
  return el('div', { class: 'wrap curriculum' }, el('h1', {}, 'Investigation unavailable'),
    el('a', { href: investigationUrl(year) }, `Back to the Year ${year} lab`));
}

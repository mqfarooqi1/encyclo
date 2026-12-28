import { el, hashString } from './dom.js';
import { yearNavigation } from './curriculum.js';
import { readAloudButton } from './game.js';

const BASE = '#/curriculum/kindergarten';
const PROGRESS_KEY = 'encarta.curriculum.completed.kindergarten';
const TOPICS = {
  numbers: { name: 'Count & compare', icon: '🔢', colour: 'peach', example: 'Count stars and share snacks.' },
  sounds: { name: 'Sounds & stories', icon: '📖', colour: 'lilac', example: 'Find rhymes and tell what happens next.' },
  shapes: { name: 'Shapes & patterns', icon: '🟠', colour: 'gold', example: 'Spot shapes and finish a pattern.' },
  puzzles: { name: 'Little puzzles', icon: '🧩', colour: 'aqua', example: 'Match clues and put pictures in order.' },
  explore: { name: 'Little scientists', icon: '🌱', colour: 'mint', example: 'Look closely and find a clue.' },
  make: { name: 'Make & move', icon: '🖍️', colour: 'blue', example: 'Draw, build and move your body.' },
  friends: { name: 'Friends & feelings', icon: '🤝', colour: 'rose', example: 'Take turns and find words for feelings.' },
};

let activities;
const url = (id) => id ? `${BASE}/${id}` : BASE;

async function loadActivities() {
  if (!activities) {
    const response = await fetch('/curriculum/kindergarten.json');
    if (!response.ok) throw new Error('Could not open Kindergarten activities. Please try again.');
    activities = await response.json();
  }
  return activities;
}

function completedActivities() {
  try {
    const saved = JSON.parse(localStorage.getItem(PROGRESS_KEY));
    return new Set(Array.isArray(saved) ? saved : []);
  } catch {
    return new Set();
  }
}

function complete(id) {
  const saved = completedActivities();
  saved.add(id);
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify([...saved]));
    return true;
  } catch {
    return false;
  }
}

function layout(...content) {
  return el('div', { class: 'wrap curriculum kindergarten' },
    yearNavigation('kindergarten'), ...content);
}

function icon(text) {
  return el('span', { class: 'k-icon', 'aria-hidden': 'true' }, text);
}

function activityCard(activity, finished) {
  return el('li', {}, el('a', { class: 'k-card', href: url(activity.id) },
    icon(activity.icon), el('strong', {}, activity.title),
    finished && el('span', { class: 'k-done' }, '✓ Played')));
}

function home(all) {
  const finished = completedActivities();
  const total = all.filter((item) => finished.has(item.id)).length;
  const next = all.find((item) => !finished.has(item.id)) ?? all[0];
  return layout(
    el('header', { class: 'k-hero' },
      el('div', {}, el('h1', {}, 'Kindergarten'),
        el('p', {}, 'Pick a picture game. Count, spot a clue or try making something.')),
      el('div', { class: 'k-launch' },
        el('a', { class: 'btn primary', href: url(next.id) }, total === 0 ? 'Start playing' : 'Play a game'),
        el('p', {}, total === 0 ? next.title : `${total} of ${all.length} activities played`))),
    el('ul', { class: 'k-grid', 'aria-label': 'Kindergarten topics' },
      Object.entries(TOPICS).map(([id, topic]) => el('li', {}, el('a', {
        class: `k-card k-${topic.colour}`, href: url(id),
      }, icon(topic.icon), el('strong', {}, topic.name), el('span', {}, topic.example))))),
    el('details', { class: 'curriculum-notes' }, el('summary', {}, 'For grown-ups'),
      el('p', {}, 'These short games practise selected Australian Curriculum Foundation skills and include play ideas. Read the question together or use the audio button if your browser has an offline English voice. Progress saves in this browser.'),
      el('a', {
        href: 'https://www.australiancurriculum.edu.au/help/parent-information/what-students-learn-during-the-first-11-years-of-school/',
        target: '_blank', rel: 'noopener noreferrer',
      }, 'Australian Curriculum Foundation guide ↗')));
}

function topicPage(topic, items) {
  const finished = completedActivities();
  return layout(
    el('a', { class: 'curriculum-back', href: BASE }, '← All Kindergarten games'),
    el('header', { class: `k-heading k-${topic.colour}` },
      icon(topic.icon), el('h1', {}, topic.name), el('p', {}, 'Pick a game.')),
    el('ul', { class: 'k-grid', 'aria-label': topic.name },
      items.map((activity) => activityCard(activity, finished.has(activity.id)))));
}

function countPicture(scene) {
  let total = 0;
  const count = el('p', { class: 'k-count', role: 'status' }, 'Tap each picture to count it.');
  const marks = el('div', { class: 'k-picture', role: 'group', 'aria-label': 'Pictures to count' });
  for (let i = 1; i <= scene.count; i += 1) {
    const button = el('button', { class: 'k-count-item', type: 'button',
      'aria-label': `${scene.item} ${i}`, 'aria-pressed': 'false', onclick: () => {
        if (button.getAttribute('aria-pressed') === 'true') return;
        button.setAttribute('aria-pressed', 'true');
        total += 1;
        count.textContent = `${total} counted`;
      },
    }, icon(scene.icon));
    marks.append(button);
  }
  return el('div', {}, marks, count);
}

function choicePicture(choice) {
  if (choice.shape) return el('span', { class: `k-shape k-shape-${choice.shape}`, 'aria-hidden': 'true' });
  return choice.icon ? icon(choice.icon) : null;
}

function hint(activity, feedback) {
  feedback.dataset.result = 'retry';
  feedback.textContent = `Try again. ${activity.hint}`;
}

function finish(activity, feedback) {
  const saved = complete(activity.id);
  feedback.dataset.result = 'correct';
  feedback.textContent = `You got it! ${activity.feedback}${saved ? '' : ' This browser could not save your progress.'}`;
  feedback.focus({ preventScroll: true });
}

function choiceGame(activity, options, feedback) {
  const answers = el('div', { class: 'k-answers', role: 'group', 'aria-label': 'Choose a picture or answer' });
  for (const choice of options) {
    const button = el('button', { class: 'k-answer', type: 'button', 'aria-label': choice.alt, onclick: () => {
      if (choice.label !== activity.answer) {
        hint(activity, feedback);
        return;
      }

      button.classList.add('k-right');
      finish(activity, feedback);
      for (const answer of answers.children) answer.disabled = true;
    } }, choicePicture(choice), el('strong', {}, choice.label));
    answers.append(button);
  }
  return answers;
}

function orderGame(activity, options, feedback) {
  let placed = 0;
  const row = el('ol', { class: 'k-order', 'aria-label': 'Your picture order' });
  const answers = el('div', { class: 'k-answers', role: 'group', 'aria-label': 'Put the pictures in order' });
  for (const choice of options) {
    const button = el('button', { class: 'k-answer', type: 'button', onclick: () => {
      if (choice !== activity.order[placed]) {
        hint(activity, feedback);
        return;
      }

      row.append(el('li', {}, choicePicture(choice), el('span', {}, choice.label)));
      placed += 1;
      button.disabled = true;
      if (placed === activity.order.length) {
        finish(activity, feedback);
      } else {
        feedback.dataset.result = 'progress';
        feedback.textContent = `${placed} of ${activity.order.length} in place. Tap what comes next.`;
        answers.querySelector('button:not(:disabled)').focus({ preventScroll: true });
      }
    } }, choicePicture(choice), el('strong', {}, choice.label));
    answers.append(button);
  }

  return el('div', {}, el('p', { class: 'k-count' }, 'Tap the first picture, then the next.'), answers, row);
}

function play(activity, next) {
  const topic = TOPICS[activity.topic];
  const feedback = el('p', { class: 'curriculum-feedback k-feedback', role: 'status', tabindex: '-1' });
  const cards = activity.order ?? activity.choices;
  const offset = activity.order ? 1 + hashString(activity.id) % (cards.length - 1)
    : hashString(activity.id) % cards.length;
  const options = [...cards.slice(offset), ...cards.slice(0, offset)];
  const answers = activity.order ? orderGame(activity, options, feedback) : choiceGame(activity, options, feedback);
  const scene = activity.scene;
  const readOptions = options.map((choice) => choice.alt ?? choice.label).join(', ');
  const readQuestion = () => [activity.prompt, scene?.words && `${scene.words}.`,
    `The choices are ${readOptions}.`].filter(Boolean).join(' ');

  return layout(
    el('div', { class: 'curriculum-actions' },
      el('a', { class: 'curriculum-back', href: BASE }, '← Kindergarten'),
      el('a', { class: 'curriculum-back', href: url(activity.topic) }, topic.name)),
    el('header', { class: `k-heading k-${topic.colour}` },
      icon(activity.icon), el('h1', {}, activity.title),
      completedActivities().has(activity.id) && el('p', { class: 'k-done' }, '✓ Played before')),
    el('section', { class: 'curriculum-panel k-play' },
      el('h2', {}, activity.prompt),
      readAloudButton(readQuestion, 'Hear the question', { localOnly: true, rate: 0.82 }),
      scene?.count ? countPicture(scene)
        : scene && el('div', { class: 'k-picture', role: 'img', 'aria-label': scene.words },
          scene.icons.map(icon)),
      answers, feedback),
    el('section', { class: 'curriculum-panel k-try' },
      el('h2', {}, 'Try it together'), el('p', {}, activity.play)),
    el('a', { class: 'btn primary curriculum-next', href: url(next?.id ?? activity.topic) },
      next ? 'Next game →' : 'Choose another game'));
}

export async function kindergartenView(id) {
  const all = await loadActivities();
  if (!id) return home(all);
  if (Object.hasOwn(TOPICS, id)) return topicPage(TOPICS[id], all.filter((item) => item.topic === id));
  const activity = all.find((item) => item.id === id);
  if (activity) {
    const group = all.filter((item) => item.topic === activity.topic);
    return play(activity, group[group.indexOf(activity) + 1]);
  }
  return layout(el('h1', {}, 'Game unavailable'), el('a', { href: BASE }, 'Back to Kindergarten'));
}

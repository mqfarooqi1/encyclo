import { el } from './dom.js';

function slider(id, label, min, max, value) {
  const input = el('input', { id, type: 'range', min, max, value });
  const field = el('div', { class: 'curriculum-field model-slider' }, el('label', { for: id }, label), input);
  return { input, field };
}

function modelPanel(title, instruction, ...children) {
  return el('section', { class: 'curriculum-panel lesson-model' },
    el('h2', {}, title), el('p', {}, instruction), children);
}

function arrayModel() {
  const rows = slider('array-rows', 'Rows', 1, 10, 3);
  const columns = slider('array-columns', 'Counters in each row', 1, 10, 4);
  const counters = el('div', { class: 'model-counters', 'aria-hidden': 'true' });
  const summary = el('output', { for: 'array-rows array-columns' });

  function update() {
    const height = rows.input.valueAsNumber;
    const width = columns.input.valueAsNumber;
    counters.style.gridTemplateColumns = `repeat(${width}, 1fr)`;
    counters.replaceChildren(...Array.from({ length: height * width }, () => el('span')));
    summary.textContent = `${height} × ${width} = ${height * width} counters`;
  }

  for (const control of [rows, columns]) control.input.addEventListener('input', update);
  update();
  return modelPanel('Build an array', 'Change the rows or the counters per row. Try swapping the two numbers and predict the total.',
    el('div', { class: 'model-controls' }, rows.field, columns.field), counters, summary);
}

function fractionBar(name, numerator, denominator, sizes) {
  const id = `fraction-${name}`;
  const parts = el('select', { id: `${id}-parts` }, sizes.map((n) =>
    el('option', { value: n, selected: n === denominator }, n)));
  const shaded = slider(`${id}-shaded`, 'Parts shaded', 0, denominator, numerator);
  const bar = el('div', { class: 'model-fraction-bar', 'aria-hidden': 'true' });
  const group = el('fieldset', {}, el('legend', {}, `Bar ${name.toUpperCase()}`),
    el('div', { class: 'model-controls' }, el('div', { class: 'curriculum-field' },
      el('label', { for: parts.id }, 'Equal parts in the whole'), parts), shaded.field), bar);

  function update() {
    const whole = Number(parts.value);
    shaded.input.max = whole;
    const count = shaded.input.valueAsNumber;
    bar.style.gridTemplateColumns = `repeat(${whole}, 1fr)`;
    bar.replaceChildren(...Array.from({ length: whole }, (_, i) => el('span', { class: i < count ? 'filled' : '' })));
    return { whole, count };
  }

  return { group, parts, shaded: shaded.input, update };
}

function fractionModel(year) {
  const younger = year === '3';
  const sizes = younger ? [2, 3, 4, 5, 10] : [2, 3, 4, 5, 6, 8, 10, 12];
  const a = younger ? fractionBar('a', 1, 2, sizes) : fractionBar('a', 2, 3, sizes);
  const b = younger ? fractionBar('b', 2, 4, sizes) : fractionBar('b', 4, 6, sizes);
  const summary = el('output', { for: 'fraction-a-parts fraction-a-shaded fraction-b-parts fraction-b-shaded' });

  function update() {
    const first = a.update();
    const second = b.update();
    const difference = first.count * second.whole - second.count * first.whole;
    const comparison = difference === 0 ? 'is equal to' : difference > 0 ? 'is greater than' : 'is less than';
    summary.textContent = `${first.count}/${first.whole} ${comparison} ${second.count}/${second.whole}.`;
  }

  for (const bar of [a, b]) {
    bar.parts.addEventListener('change', update);
    bar.shaded.addEventListener('input', update);
  }
  update();
  return modelPanel('Compare two fraction bars', 'The bars represent equal-sized wholes. Change the number of parts and the amount shaded to make a second pair of equal fractions.',
    a.group, b.group, summary);
}

function shadowModel() {
  const distance = slider('card-distance', 'Distance from torch to card', 20, 90, 40);
  const picture = el('canvas', { width: 600, height: 200, 'aria-hidden': 'true' });
  const summary = el('output', { for: distance.input.id });
  const drawing = picture.getContext('2d');

  function update() {
    const centimetres = distance.input.valueAsNumber;
    distance.input.setAttribute('aria-valuetext', `${centimetres} centimetres`);
    const size = 1000 / centimetres;
    summary.textContent = `At ${centimetres} cm from the torch, the wall shadow is about ${Math.round(size)} cm tall.`;
    if (!drawing) return;
    const start = 48;
    const end = 545;
    const centre = 91;
    const card = start + (end - start) * centimetres / 100;
    const edge = size * 1.45;

    drawing.fillStyle = '#fff8e8';
    drawing.fillRect(0, 0, 600, 200);
    drawing.beginPath();
    drawing.moveTo(start, centre);
    drawing.lineTo(end, centre - edge);
    drawing.lineTo(end, centre + edge);
    drawing.closePath();
    drawing.fillStyle = '#b7d8cb';
    drawing.fill();
    drawing.strokeStyle = '#15584b';
    drawing.lineWidth = 2;
    drawing.stroke();
    drawing.fillStyle = '#233a34';
    drawing.fillRect(card - 4, centre - 14.5, 8, 29);
    drawing.fillRect(end, 15, 4, 152);
    drawing.fillStyle = '#a85600';
    drawing.beginPath();
    drawing.arc(start, centre, 7, 0, Math.PI * 2);
    drawing.fill();
    drawing.fillStyle = '#233a34';
    drawing.font = '20px system-ui, sans-serif';
    drawing.textAlign = 'center';
    drawing.fillText('Torch', start, 188);
    drawing.fillText('Card', card, 188);
    drawing.fillText('Wall', end, 188);
  }

  distance.input.addEventListener('input', update);
  update();
  return modelPanel('Move the card and watch the shadow',
    'This model uses a small light source, a 10 cm card and a wall fixed 100 cm away. Move the card while the torch and wall stay in place.',
    distance.field, picture, summary);
}

export const lessonModels = { array: arrayModel, fractions: fractionModel, shadow: shadowModel };

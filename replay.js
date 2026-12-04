const chart = document.querySelector('.depth-chart');
const plotHost = document.getElementById('depth-plot');
const cursor = document.getElementById('depth-cursor');
const clock = document.getElementById('replay-clock');
const status = document.getElementById('replay-event');
const slider = document.getElementById('replay-time');
const play = document.getElementById('play-replay');
const chapters = [...document.querySelectorAll('[data-seek]')];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const duration = Number(slider.max);
const binWidth = 0.25;
const price = level => 100 + level * 0.05;
const margins = { marginLeft: 49, marginRight: 13, marginTop: 18, marginBottom: 43 };
const stages = [
  { time: 0, label: 'Liquidity rests on both sides of the book.' },
  { time: 4, label: 'Buy orders build up at 99.90.' },
  { time: 10, label: 'Buy orders at 99.90 are withdrawn.' },
  { time: 15, label: 'Buy orders rebuild at 99.95.' },
];

const columns = Array.from({ length: duration / binWidth }, (_, index) => {
  const start = index * binWidth;
  const unconstrainedMid = Math.round(1.1 * Math.sin(start * .55) + .88 * Math.sin(start * 1.24));
  const mid = start >= 15 ? Math.max(0, unconstrainedMid)
    : start >= 4 && start < 10 ? Math.max(-1, unconstrainedMid) : unconstrainedMid;
  return { start, end: start + binWidth, mid };
});

const depth = columns.flatMap(({ start, end, mid }) =>
  Array.from({ length: 19 }, (_, row) => {
    const level = row - 9;
    const distance = Math.abs(level - mid);
    const variation = 7 * Math.sin(start * 1.25 + row * .83) + 6 * Math.cos(start * 2.1 - row * .71);
    const regular = distance ? Math.max(8, 61 - distance * 4 + variation) : 0;
    let lots = regular;
    if (level === 6 && mid < 6) lots += 40 + 14 * Math.sin(start * .6);
    if (level === -2 && mid > -2 && start >= 4 && start < 10) lots += 78 + 12 * Math.sin(start);
    if (level === -2 && mid > -2 && start >= 10 && start < 15) lots = 8;
    if (level === -1 && mid > -1 && start >= 15) lots += Math.min(92, (start - 15) * 31);
    return { start, end, bottom: price(level - .5), top: price(level + .5), lots };
  })
);

const midPrice = columns.map(({ start, mid }) => ({ time: start + binWidth / 2, price: price(mid) }));
let position = Number(slider.value);
let showingOpeningFrame = true;
let request;
let width = 0;
let height = 0;
let reveal;

function draw() {
  const nextWidth = Math.floor(chart.clientWidth);
  if (nextWidth === width || !nextWidth) return;
  width = nextWidth;
  height = width < 450 ? 274 : Math.min(320, Math.round(width * .48));
  const plot = Plot.plot({
    ...margins, width, height,
    ariaLabel: 'Synthetic order book depth by time and price. Data appears up to the playhead. A bright band at 99.90 starts at four seconds and ends at ten seconds as orders are withdrawn. An ivory line tracks the mid-price.',
    style: { background: 'transparent', color: '#b4bfc7', fontFamily: 'Segoe UI, sans-serif', fontSize: width < 450 ? '11px' : '13px' },
    x: { domain: [0, duration], ticks: [0, 5, 10, 15, 20], tickFormat: time => time + 's', label: null },
    y: { domain: [price(-9.5), price(9.5)], ticks: [99.6, 99.8, 100, 100.2, 100.4], tickFormat: value => value.toFixed(2), label: 'Price', labelArrow: 'none' },
    color: { type: 'linear', domain: [0, 160], clamp: true, range: ['#172730', '#244659', '#287983', '#79b7a4', '#e2c879'] },
    marks: [
      Plot.ruleX(stages.slice(1), { x: 'time', stroke: '#bac8d0', strokeOpacity: .37, strokeDasharray: '2,4' }),
      Plot.rect(depth, { x1: 'start', x2: 'end', y1: 'bottom', y2: 'top', fill: 'lots' }),
      Plot.lineY(midPrice, { x: 'time', y: 'price', stroke: '#f2e8ce', strokeWidth: 1.35 }),
      Plot.frame({ stroke: '#556774' }),
    ],
  });
  const svg = d3.select(plot);
  reveal = svg.insert('defs', ':first-child')
    .append('clipPath').attr('id', 'replay-clip')
    .append('rect').attr('x', margins.marginLeft).attr('y', margins.marginTop)
    .attr('height', height - margins.marginTop - margins.marginBottom).node();
  svg.selectAll('g[aria-label="rect"], g[aria-label="line"]')
    .attr('clip-path', 'url(#replay-clip)');
  plot.setAttribute('role', 'img');
  plot.querySelectorAll('[aria-label]').forEach(mark => mark.removeAttribute('aria-label'));
  plotHost.replaceChildren(plot);
  show(position);
}

function show(time) {
  position = time;
  slider.value = time;
  const stage = stages.findLast(item => item.time <= time);
  if (status.textContent !== stage.label) {
    status.textContent = stage.label;
    chapters.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.seek) === stage.time)));
  }
  const elapsed = (Math.floor(time * 10) / 10).toFixed(1) + ' s';
  if (clock.textContent !== elapsed) {
    clock.textContent = elapsed;
    slider.setAttribute('aria-valuetext', elapsed + '. ' + stage.label);
  }
  slider.style.setProperty('--played', time / duration * 100 + '%');
  const revealed = time / duration * (width - margins.marginLeft - margins.marginRight);
  if (reveal) reveal.setAttribute('width', revealed);
  cursor.style.left = margins.marginLeft + revealed + 'px';
  cursor.style.top = margins.marginTop + 'px';
  cursor.style.height = Math.max(0, height - margins.marginTop - margins.marginBottom) + 'px';
}

function stop() {
  cancelAnimationFrame(request);
  request = undefined;
  play.textContent = reducedMotion.matches ? 'Next event' : 'Play replay';
  play.setAttribute('aria-pressed', 'false');
}

play.addEventListener('click', () => {
  if (reducedMotion.matches) {
    show((showingOpeningFrame ? stages[1] : stages.find(stage => stage.time > position) ?? stages[0]).time);
    showingOpeningFrame = false;
    return;
  }
  if (request !== undefined) {
    stop();
    return;
  }
  if (showingOpeningFrame || position >= duration) show(0);
  showingOpeningFrame = false;
  const startTime = performance.now();
  const startPosition = position;
  play.textContent = 'Pause replay';
  play.setAttribute('aria-pressed', 'true');
  function advance(now) {
    show(Math.min(duration, startPosition + Math.max(0, now - startTime) / 1000 * 3));
    if (position < duration) request = requestAnimationFrame(advance);
    else stop();
  }
  request = requestAnimationFrame(advance);
});

slider.addEventListener('input', () => {
  showingOpeningFrame = false;
  stop();
  show(Number(slider.value));
});
slider.setAttribute('aria-valuetext', clock.textContent + '. ' + status.textContent);
chapters.forEach(button => button.addEventListener('click', () => {
  showingOpeningFrame = false;
  stop();
  show(Number(button.dataset.seek));
}));
reducedMotion.addEventListener('change', stop);
new ResizeObserver(draw).observe(chart);
stop();
draw();


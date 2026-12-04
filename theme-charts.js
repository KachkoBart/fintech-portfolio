const forecast = [
  [1, 1.17, 1.21, 1.15], [2, 1.24, 1.28, 1.18], [3, 1.63, 1.46, 1.25], [4, 1.71, 1.64, 1.35],
  [5, 1.41, 1.59, 1.42], [6, 1.59, 1.51, 1.43], [7, 1.19, 1.34, 1.40], [8, 1.35, 1.27, 1.36],
];
const balances = [
  { day: 'Mon', balance: 1100 }, { day: 'Tue', balance: 750 }, { day: 'Wed', balance: 420 },
  { day: 'Thu', balance: -300 }, { day: 'Fri', balance: -120 },
];

function forecastPlot(width) {
  return Plot.plot({
    width, height: Math.min(255, Math.max(190, width * .55)), marginTop: 16, marginLeft: 38, marginRight: 14, marginBottom: 28,
    x: { domain: [1, 8], ticks: width < 360 ? [1, 3, 5, 8] : 8, label: null },
    y: { grid: true, label: null, ticks: 4 },
    ariaLabel: 'Example observed range, model estimate, and formula baseline across eight sessions.',
    marks: [
      Plot.areaY(forecast, { x: d => d[0], y1: .9, y2: d => d[1], fill: '#c5deec', fillOpacity: .12 }),
      Plot.lineY(forecast, { x: d => d[0], y: d => d[1], stroke: '#c5deec', strokeWidth: 2.5 }),
      Plot.lineY(forecast, { x: d => d[0], y: d => d[2], stroke: '#91ddcf', strokeWidth: 2 }),
      Plot.lineY(forecast, { x: d => d[0], y: d => d[3], stroke: '#e5ba8e', strokeWidth: 1.7, strokeDasharray: '3,4' }),
      Plot.dot(forecast, { x: d => d[0], y: d => d[1], r: 2.3, fill: '#e1edf4' }),
    ],
  });
}

function cashPlot(width, mode = 'late') {
  const series = balances.map((entry, i) => ({ ...entry, balance: entry.balance + (i >= 2 && mode === 'ontime' ? 600 : 0) }));
  return Plot.plot({
    width, height: 188, marginLeft: 13, marginRight: 12, marginBottom: 26,
    x: { domain: balances.map(item => item.day), label: null },
    y: { axis: null, domain: [-450, 1150] },
    ariaLabel: mode === 'late' ? 'Balance falls below zero on Thursday.' : 'The balance stays positive after a payment arrives Wednesday.',
    marks: [
      Plot.barY(series, { x: 'day', y: 'balance', fill: d => d.balance < 0 ? '#a7412a' : '#427b63', insetLeft: 8, insetRight: 8 }),
      Plot.ruleY([0], { stroke: '#56473c' }),
    ],
  });
}

function experimentPlot(width, varied) {
  const series = Array.from({ length: 21 }, (_, index) => {
    const base = Math.sin(index * .53) * 1.1 + index * .16;
    return [index, base, base + Math.sin(index * .74) * (varied ? 1.02 : .26),
      base - Math.cos(index * .85) * (varied ? .91 : .31)];
  });
  return Plot.plot({
    width, height: 95, margin: 4, x: { axis: null }, y: { axis: null, domain: [-1, 5] },
    ariaLabel: varied ? 'Overlaid paths using varied training histories.' : 'Overlaid paths using a fixed training history.',
    marks: [
      Plot.lineY(series, { x: d => d[0], y: d => d[2], stroke: '#9c5445' }),
      Plot.lineY(series, { x: d => d[0], y: d => d[3], stroke: '#51857a' }),
      Plot.lineY(series, { x: d => d[0], y: d => d[1], stroke: '#394f43' }),
    ],
  });
}

const chartRenderers = {
  forecast: forecastPlot, cash: cashPlot,
  fixed: width => experimentPlot(width, false),
  varied: width => experimentPlot(width, true),
};
function renderChart(chart, width) {
  const plot = chartRenderers[chart.dataset.chart](width, chart.dataset.mode);
  plot.setAttribute('role', 'img');
  plot.querySelectorAll('[aria-label]').forEach(mark => mark.removeAttribute('aria-label'));
  chart.replaceChildren(plot);
  if (chart.dataset.chart === 'forecast') chart.dispatchEvent(new Event('chartready'));
}
const observer = new ResizeObserver(entries => {
  for (const { target, contentRect } of entries) {
    const width = Math.floor(contentRect.width);
    if (width < 60 || Number(target.dataset.width) === width) continue;
    target.dataset.width = String(width);
    renderChart(target, width);
  }
});
document.querySelectorAll('[data-chart]').forEach(chart => observer.observe(chart));
document.addEventListener('scenariochange', event => {
  const { scenario, mode } = event.detail;
  const chart = event.target.closest('.case-art').querySelector('[data-chart="' + scenario + '"]');
  if (!chart) return;
  chart.dataset.mode = mode;
  if (Number(chart.dataset.width) > 0) renderChart(chart, Number(chart.dataset.width));
});

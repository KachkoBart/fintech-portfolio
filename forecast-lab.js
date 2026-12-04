const forecastLab = document.querySelector('.forecast-plate');
const forecastViewport = forecastLab.querySelector('.forecast-viewport');
const forecastChart = forecastLab.querySelector('[data-chart="forecast"]');
const sessionLabel = forecastLab.querySelector('[data-current-session]');
const windowLabel = forecastLab.querySelector('[data-window-label]');
const announcement = forecastLab.querySelector('.forecast-announcement');
const forecastValues = [...forecastLab.querySelectorAll('[data-forecast-value]')];
const errorValues = [...forecastLab.querySelectorAll('[data-mae]')];
const firstSession = forecast[0][0];
const lastSession = forecast.at(-1)[0];
let activeSession = 4;
let selection = [firstSession, lastSession];
let pointerAnchor;
let keyboardAnchor;

const clampSession = value => Math.max(firstSession, Math.min(lastSession, value));

function meanError(rows, column) {
  return rows.reduce((sum, row) => sum + Math.abs(row[column] - row[1]), 0) / rows.length;
}

function updateForecast(speak = false) {
  const plot = forecastChart.querySelector('svg');
  if (!plot) return;
  const x = plot.scale('x').apply;
  const [start, end] = selection;
  forecastViewport.style.setProperty('--cursor-x', x(activeSession) + 'px');
  forecastViewport.style.setProperty('--window-left', x(start) + 'px');
  forecastViewport.style.setProperty('--window-width', (x(end) - x(start)) + 'px');
  const row = forecast[activeSession - firstSession];
  const rows = forecast.slice(start - firstSession, end - firstSession + 1);
  sessionLabel.textContent = 'Session ' + activeSession;
  windowLabel.textContent = start === end ? 'Session ' + start : 'Sessions ' + start + '–' + end;
  forecastValues.forEach(cell => { cell.textContent = row[Number(cell.dataset.forecastValue)].toFixed(2); });
  errorValues.forEach(cell => { cell.textContent = meanError(rows, Number(cell.dataset.mae)).toFixed(2); });
  if (speak) {
    announcement.textContent = sessionLabel.textContent + '. Observed ' + row[1].toFixed(2)
      + ', model ' + row[2].toFixed(2) + ', ATR ' + row[3].toFixed(2)
      + '. ' + windowLabel.textContent + ': model error ' + errorValues[0].textContent
      + ', ATR error ' + errorValues[1].textContent + '.';
  }
}

function selectWindow(anchor, end) {
  selection = [Math.min(anchor, end), Math.max(anchor, end)];
}

function pointerSession(event) {
  const plot = forecastChart.querySelector('svg');
  if (!plot) return activeSession;
  const box = plot.getBoundingClientRect();
  const localX = (event.clientX - box.left) / box.width * Number(plot.getAttribute('width'));
  return clampSession(Math.round(plot.scale('x').invert(localX)));
}

forecastViewport.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  if (event.pointerType === 'mouse') {
    event.preventDefault();
    forecastViewport.focus({ preventScroll: true });
  }
  keyboardAnchor = undefined;
  activeSession = pointerSession(event);
  pointerAnchor = activeSession;
  forecastViewport.setPointerCapture(event.pointerId);
  updateForecast();
});
forecastViewport.addEventListener('dragstart', event => event.preventDefault());
forecastViewport.addEventListener('pointermove', event => {
  if (!event.isPrimary || (event.pointerType === 'touch' && pointerAnchor === undefined)) return;
  const next = pointerSession(event);
  if (next === activeSession) return;
  activeSession = next;
  if (pointerAnchor !== undefined) selectWindow(pointerAnchor, activeSession);
  updateForecast();
});
forecastViewport.addEventListener('pointerup', event => {
  if (!event.isPrimary || pointerAnchor === undefined) return;
  pointerAnchor = undefined;
  updateForecast(true);
});
forecastViewport.addEventListener('lostpointercapture', () => { pointerAnchor = undefined; });
forecastViewport.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    selection = [firstSession, lastSession];
    keyboardAnchor = undefined;
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    const from = activeSession;
    activeSession = clampSession(from + (event.key === 'ArrowLeft' ? -1 : 1));
    if (event.shiftKey) {
      keyboardAnchor ??= from;
      selectWindow(keyboardAnchor, activeSession);
    } else keyboardAnchor = undefined;
  } else return;
  event.preventDefault();
  updateForecast(true);
});
forecastChart.addEventListener('chartready', () => updateForecast());
updateForecast();

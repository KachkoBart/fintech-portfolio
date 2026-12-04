const video = document.getElementById('home-replay');
const button = document.querySelector('[data-home-play]');
const glyph = button.querySelector('span');
const label = button.querySelector('b');
const card = video.closest('figure');

function updatePlayback() {
  const playing = !video.paused && !video.ended;
  glyph.textContent = playing ? 'Ⅱ' : '▶';
  label.textContent = playing ? 'Pause replay' : 'Play replay';
}

video.controls = false;
button.hidden = false;
button.addEventListener('click', async () => {
  if (!video.paused && !video.ended) {
    video.pause();
    return;
  }
  try {
    await video.play();
  } catch {
    video.controls = true;
    button.hidden = true;
    video.focus();
  }
});
['play', 'pause', 'ended'].forEach(event => video.addEventListener(event, updatePlayback));
video.addEventListener('timeupdate', () => {
  if (video.duration) card.style.setProperty('--video-progress', String(video.currentTime / video.duration));
});

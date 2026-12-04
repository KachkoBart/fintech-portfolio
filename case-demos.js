const statusByScenario = {
  wire: {
    issuer: 'One alert · One source',
    duplicate: 'One alert · Two linked sources',
    revision: 'One alert · Two sources · Original revision retained',
  },
  broker: {
    sent: 'The request is submitted. The broker result is pending.',
    timeout: 'The first order is unresolved. Another submission is blocked.',
    update: 'The delayed broker update resolves the order state.',
  },
  retrieval: {
    hybrid: 'The relevant passage is present at rank 3.',
    rerank: 'The passage that answers the question moved from rank 3 to rank 1.',
  },
  experiment: {
    fixed: 'The control changes seeds while holding the training data fixed.',
    varied: 'The comparison changes training histories while preserving the evaluation window.',
  },
  cash: {
    late: 'With the payment delayed, Thursday is the first day below zero.',
    ontime: 'When the incoming payment clears Wednesday, the balance stays above zero.',
  },
};

const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const wireSources = {
  issuer: ['Source excerpt', '“North Harbor has released its quarterly operating results.”'],
  duplicate: ['Linked source · 08:44', '“North Harbor results are available.” The reference points to the original release.'],
  revision: ['Revision · 08:47', '“The second schedule has been revised.” The archive keeps both versions.'],
};

function rerank(art, mode) {
  const list = art.querySelector('[data-rank-list]');
  const items = [...list.children];
  const previous = new Map(items.map(item => [item, item.getBoundingClientRect().top]));
  items.sort((left, right) => {
    const rank = item => mode === 'rerank' && item.dataset.rank === '3' ? 0 : Number(item.dataset.rank);
    return rank(left) - rank(right);
  });
  list.append(...items);
  if (motion.matches) return;
  items.forEach(item => {
    item.getAnimations().forEach(animation => animation.cancel());
    const offset = previous.get(item) - item.getBoundingClientRect().top;
    if (offset) item.animate([{ transform: 'translateY(' + offset + 'px)' }, { transform: 'translateY(0)' }], {
      duration: 430, easing: 'cubic-bezier(.22, 1, .36, 1)',
    });
  });
}

const applyScenario = {
  wire(art, mode) {
    const [label, source] = wireSources[mode];
    art.querySelector('.wire-excerpt span').textContent = label;
    art.querySelector('.wire-excerpt p').textContent = source;
  },
  retrieval: rerank,
  cash(art, mode) {
    art.querySelector('.cash-chart b').textContent = mode === 'late' ? '−$300' : '+$300';
    art.querySelector('.cash-chart p span').textContent = mode === 'late' ? 'First shortfall · Thu' : 'Lowest balance · Thu';
  },
};

document.querySelectorAll('[data-scenario]').forEach(controls => {
  const scenario = controls.dataset.scenario;
  const art = controls.closest('.case-art');
  const buttons = [...controls.querySelectorAll('button[data-mode]')];
  const status = controls.querySelector('.demo-status');
  for (const button of buttons) {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      const mode = button.dataset.mode;
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      art.querySelectorAll('[data-state]').forEach(item => item.classList.toggle('is-current', item.dataset.state === mode));
      applyScenario[scenario]?.(art, mode);
      status.textContent = statusByScenario[scenario][mode];
      controls.dispatchEvent(new CustomEvent('scenariochange', { bubbles: true, detail: { scenario, mode } }));
      if (!motion.matches) {
        const highlight = art.querySelector('.is-current') ?? status;
        highlight.getAnimations().forEach(animation => animation.cancel());
        highlight.animate([{ opacity: .55, transform: 'translateY(3px)' }, { opacity: 1, transform: 'translateY(0)' }], {
          duration: 300, easing: 'cubic-bezier(.22, 1, .36, 1)',
        });
      }
    });
  }
});

const release = document.querySelector('[data-release-gate]');
if (release) {
  const signature = release.querySelector('#release-signature');
  const position = release.querySelector('#release-position');
  const steps = [...release.querySelectorAll('.release-stages li')];
  const evidence = release.querySelector('.release-evidence');
  const result = release.querySelector('[data-release-result]');
  const detail = release.querySelector('[data-release-detail]');

  function moveArtifact() {
    const requested = Number(position.value);
    const signed = signature.checked;
    const stage = signed ? requested : Math.min(requested, 2);
    position.value = stage;
    release.style.setProperty('--release-position', String(stage / 3));
    const messages = [
      ['Image built', 'The build produced a container digest.'],
      ['Signing evidence', signed ? 'A signature is attached to this digest.' : 'Attach a signature to bind it to this digest.'],
      signed ? ['Gate passed', 'Digest and signature match. Move the image to Promote.']
        : ['Gate blocked', 'The image has no signature for this digest.'],
      ['Ready for Helm', 'The verified image can be handed to the Helm release workflow.'],
    ];
    const [heading, description] = messages[stage];
    result.textContent = heading;
    detail.textContent = description;
    evidence.dataset.pass = String(signed && stage >= 2);
    evidence.dataset.blocked = String(!signed && stage === 2);
    steps.forEach((step, i) => {
      if (i === stage) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    });
    position.setAttribute('aria-valuetext', steps[stage].textContent + ' · ' + heading);
  }

  position.addEventListener('input', moveArtifact);
  signature.addEventListener('change', moveArtifact);
  moveArtifact();
}

const receiptDemo = document.querySelector('[data-receipt-demo]');
if (receiptDemo) {
  const retry = receiptDemo.querySelector('.receipt-retry');
  const log = receiptDemo.querySelector('tbody');
  const state = receiptDemo.querySelector('.receipt-count');
  const receiptId = log.rows[0].cells[2].textContent;
  let attempts = 1;
  retry.addEventListener('click', () => {
    attempts += 1;
    const row = log.insertRow(0);
    [attempts, 'Reused', receiptId].forEach(value => { row.insertCell().textContent = value; });
    if (log.rows.length > 4) log.deleteRow(-1);
    state.textContent = attempts + ' attempts · 1 receipt';
    if (!motion.matches) row.animate([{ opacity: .45 }, { opacity: 1 }], { duration: 240 });
  });
}

const batchDemo = document.querySelector('[data-batch-demo]');
if (batchDemo) {
  const size = batchDemo.querySelector('#batch-size');
  const groups = batchDemo.querySelector('.batch-groups');
  const writeCount = batchDemo.querySelector('[data-write-count]');
  const status = batchDemo.querySelector('.demo-status');
  const rows = batchDemo.querySelectorAll('.ledger-grid ul li').length;
  size.addEventListener('input', () => {
    if (!size.checkValidity() || !size.value) {
      status.textContent = 'Enter a whole number from 1 to ' + rows + '.';
      return;
    }
    const chunk = size.valueAsNumber;
    const writes = Math.ceil(rows / chunk);
    groups.replaceChildren(...Array.from({ length: writes }, (_, index) => {
      const count = Math.min(chunk, rows - index * chunk);
      const item = document.createElement('li');
      item.textContent = count + (count === 1 ? ' row' : ' rows');
      return item;
    }));
    const word = writes === 1 ? ' write' : ' writes';
    writeCount.textContent = writes + word;
    status.textContent = rows + ' input rows · ' + writes + word;
  });
}

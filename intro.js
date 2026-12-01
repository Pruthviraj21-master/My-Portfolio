import { vault } from './lib/hairline.js';

window.__vaultReady = true;

const page = document.body;
const readout = document.getElementById('readout');
const hint = document.getElementById('hint');
const skip = document.getElementById('skip');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let opened = false;
let entering = false;

function enter() {
  if (entering) return;
  entering = true;
  try {
    sessionStorage.setItem('hv', '1');
  } catch (e) {}
  page.classList.add('is-leaving');
  window.setTimeout(
    () => {
      window.location.replace('index.html' + window.location.hash);
    },
    reduce ? 140 : 560
  );
}

function stateOf(text) {
  if (text.indexOf('· open') !== -1) return 'open';
  if (text.indexOf('dial') === 0) return 'turning';
  return 'locked';
}

function onRead(text) {
  const raw = stateOf(text);
  if (!opened && raw === 'open') {
    opened = true;
    page.classList.add('is-open');
    window.setTimeout(enter, reduce ? 260 : 1500);
  }
  const state = opened ? 'open' : raw;
  if (readout.dataset.state !== state) {
    readout.dataset.state = state;
    readout.textContent = state.toUpperCase();
  }
}

try {
  vault(document.getElementById('vault'), {
    intensity: 0.65,
    theme: 'dark',
    label:
      'A vault door. Circle the pointer around its dial until the violet mark aligns; then its three bolts draw back.',
    onRead: onRead
  });
} catch (e) {
  hint.textContent = 'The vault did not respond. Use Skip intro to enter.';
  skip.focus();
}

skip.addEventListener('click', enter);

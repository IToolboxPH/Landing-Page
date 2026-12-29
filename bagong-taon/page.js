// Bagong Taon greeting: page flow. The 3D night scene lives in scene.js, and the
// page still works (without the picture) on phones that cannot run WebGL.
import { startSound, whistle, boom, honk, playTune, setMuted } from './music.js';

const PAGE = 'https://itoolbox.tech/bagong-taon/';
const $ = id => document.getElementById(id);

// Letters, digits and a little punctuation only, so a link can't carry a fake message or address.
function cleanName(raw) {
  return (raw || '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} '&-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 24).trim();
}

const store = {
  get() { try { return sessionStorage.getItem('bagong-taon-maker'); } catch { return null; } },
  set(v) { try { sessionStorage.setItem('bagong-taon-maker', v); } catch { /* private mode */ } },
};

let name = cleanName(new URLSearchParams(location.search).get('n'));
let mine = !!name && store.get() === name; // the maker sees share buttons, a receiver sees the form
let step = 'load';
let scene = null;

function show(el, on) { el.hidden = !on; }

function fitPanel() { scene?.setPanel($('panel').hidden ? 0 : $('panel').offsetHeight); }

function setStep(next) {
  step = document.body.dataset.step = next;
  show($('intro'), !!name && next === 'kwitis');
  show($('greeting'), next === 'greeting');
  show($('tap'), !!name && (next === 'kwitis' || next === 'torotot'));
  $('tap-label').textContent = next === 'torotot' ? 'Blow the party horn' : 'Light the rocket';
  show($('panel'), !name || mine || next === 'greeting');
  show($('make'), !name || (!mine && next === 'greeting'));
  show($('share'), !!name && mine);
  $('make-title').textContent = name ? 'Your turn! Make a greeting with your name' : 'Make a New Year greeting with your name';
  fitPanel();
}

function setName(value) {
  name = value;
  for (const el of document.querySelectorAll('[data-name]')) {
    el.textContent = name;
    el.classList.toggle('long', name.length > 11);
  }
  document.title = name ? `A New Year greeting from ${name}` : 'A New Year surprise for you';
  scene?.setName(name);
  const link = `${PAGE}?n=${encodeURIComponent(name)}`;
  const text = `I made you a New Year surprise 🎆 Light the rocket: ${link}`;
  $('s-messenger').href = `fb-messenger://share?link=${encodeURIComponent(link)}`;
  $('s-facebook').href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`;
  $('s-sms').href = `sms:?&body=${encodeURIComponent(text)}`;
  $('s-copy').dataset.link = link;
}

async function advance() {
  if (!name) return $('who').focus();
  if (step === 'kwitis') {
    startSound();
    whistle();
    show($('sound'), true);
    setStep('flying');
    await scene?.launch(boom);
    if (step === 'flying') setStep('torotot');
  } else if (step === 'torotot') {
    honk();
    setStep('blowing');
    await scene?.blow(boom);
    if (step !== 'blowing') return;
    playTune();
    setStep('greeting');
  }
}

// Time left until the new year where the viewer is; gone once it arrives.
const count = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'}`;
function countdown() {
  const mins = Math.ceil((new Date(2027, 0, 1) - Date.now()) / 60000);
  const [d, h, m] = [Math.floor(mins / 1440), Math.floor(mins / 60) % 24, mins % 60];
  $('countdown').textContent = mins <= 0 ? '' : d ? `${count(d, 'day')} and ${count(h, 'hour')} until 2027` : h ? `${count(h, 'hour')} and ${count(m, 'minute')} until 2027` : `${count(m, 'minute')} until 2027`;
}

async function copyLink(message) {
  const link = $('s-copy').dataset.link;
  try {
    await navigator.clipboard.writeText(link);
    $('status').textContent = message;
  } catch {
    $('status').textContent = link; // some in-app browsers block copying: show it to select by hand
  }
  fitPanel();
}

$('tap').addEventListener('click', advance);
$('scene').addEventListener('click', advance);
$('s-copy').addEventListener('click', () => copyLink('Link copied!'));
$('s-messenger').addEventListener('click', e => {
  if (/Android|iPhone|iPad/i.test(navigator.userAgent)) return;
  e.preventDefault(); // the Messenger app link only exists on phones
  copyLink('Link copied. Paste it in Messenger.');
});
$('sound').addEventListener('click', () => {
  const on = $('sound').getAttribute('aria-pressed') !== 'true';
  $('sound').setAttribute('aria-pressed', on);
  setMuted(!on);
});
$('make').addEventListener('submit', e => {
  e.preventDefault();
  const value = cleanName($('who').value);
  if (!value) { $('who').value = ''; return $('who').focus(); }
  $('who').blur();
  mine = true;
  store.set(value);
  setName(value);
  try { history.replaceState(null, '', `?n=${encodeURIComponent(value)}`); } catch { /* preview frame */ }
  $('status').textContent = '';
  scene?.reset();
  setStep('kwitis');
});
$('again').addEventListener('click', () => {
  $('who').value = name;
  mine = false;
  setName('');
  scene?.reset();
  setStep('kwitis');
  $('who').focus();
});

countdown();
setInterval(countdown, 20000);
setName(name);
setStep('kwitis');
try {
  const { createScene } = await import('./scene.js?v=2');
  scene = createScene($('scene'), $('tap'), $('intro'));
  scene.setName(name);
  if (step !== 'kwitis') scene.finish();
  setStep(step);
} catch (err) {
  console.warn('No 3D in this browser:', err);
  $('scene').hidden = true;
  Object.assign($('tap').style, { left: '50%', top: '50%', transform: 'translate(-50%, -50%)' });
}
addEventListener('resize', fitPanel);

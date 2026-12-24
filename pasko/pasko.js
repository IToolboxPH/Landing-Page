// Pamaskong sorpresa: page flow. The 3D night scene lives in scene.js, and the
// page still works (without the picture) on phones that cannot run WebGL.
import { playCarol, setMuted } from './music.js';

const PAGE = 'https://itoolbox.tech/pasko/';
const $ = id => document.getElementById(id);

// Letters, digits and a little punctuation only, so a link can't carry a fake message or address.
function cleanName(raw) {
  return (raw || '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} '&-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 24).trim();
}

const store = {
  get() { try { return sessionStorage.getItem('pasko-maker'); } catch { return null; } },
  set(v) { try { sessionStorage.setItem('pasko-maker', v); } catch { /* private mode */ } },
};

let name = cleanName(new URLSearchParams(location.search).get('n'));
let mine = !!name && store.get() === name; // the maker sees share buttons, a receiver sees the form
let step = 'load';
let scene = null;

function show(el, on) { el.hidden = !on; }

function fitPanel() { scene?.setPanel($('panel').hidden ? 0 : $('panel').offsetHeight); }

function setStep(next) {
  step = document.body.dataset.step = next;
  show($('intro'), !!name && next === 'parol');
  show($('greeting'), next === 'greeting');
  show($('tap'), !!name && (next === 'parol' || next === 'gift'));
  $('tap-label').textContent = next === 'gift' ? 'Buksan ang regalo' : 'I-tap ang parol';
  show($('panel'), !name || mine || next === 'greeting');
  show($('make'), !name || (!mine && next === 'greeting'));
  show($('share'), !!name && mine);
  $('make-title').textContent = name ? 'Ikaw naman! Gumawa ng sorpresa na may pangalan mo' : 'Gumawa ng Pamaskong sorpresa na may pangalan mo';
  fitPanel();
}

function setName(value) {
  name = value;
  for (const el of document.querySelectorAll('[data-name]')) {
    el.textContent = name;
    el.classList.toggle('long', name.length > 11);
  }
  document.title = name ? `Pamaskong sorpresa mula kay ${name}` : "May Pamaskong sorpresa para sa'yo";
  scene?.setName(name);
  const link = `${PAGE}?n=${encodeURIComponent(name)}`;
  const text = `May Pamaskong sorpresa ako para sa'yo 🎄 I-tap ang parol: ${link}`;
  $('s-messenger').href = `fb-messenger://share?link=${encodeURIComponent(link)}`;
  $('s-facebook').href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`;
  $('s-sms').href = `sms:?&body=${encodeURIComponent(text)}`;
  $('s-copy').dataset.link = link;
}

async function advance() {
  if (!name) return $('who').focus();
  if (step === 'parol') {
    playCarol();
    show($('sound'), true);
    setStep('flying');
    await scene?.lightTree();
    setStep('gift');
  } else if (step === 'gift') {
    setStep('opening');
    await scene?.openGift();
    setStep('greeting');
  }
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
$('s-copy').addEventListener('click', () => copyLink('Nakopya na ang link!'));
$('s-messenger').addEventListener('click', e => {
  if (/Android|iPhone|iPad/i.test(navigator.userAgent)) return;
  e.preventDefault(); // the Messenger app link only exists on phones
  copyLink('Nakopya na ang link. I-paste sa Messenger.');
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
  setStep('parol');
});
$('again').addEventListener('click', () => {
  $('who').value = name;
  mine = false;
  setName('');
  scene?.reset();
  setStep('parol');
  $('who').focus();
});

setName(name);
setStep('parol');
try {
  const { createScene } = await import('./scene.js');
  scene = createScene($('scene'), $('tap'), $('intro'));
  scene.setName(name);
  if (step !== 'parol') scene.finish();
  setStep(step);
} catch (err) {
  console.warn('Walang 3D sa browser na ito:', err);
  $('scene').hidden = true;
  Object.assign($('tap').style, { left: '50%', top: '50%', transform: 'translate(-50%, -50%)' });
}
addEventListener('resize', fitPanel);

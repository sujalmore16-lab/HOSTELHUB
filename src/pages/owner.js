import { login, signup } from '@netlify/identity';
import { $, esc, show, clearMsg, busy, api, authMessage, authReady, currentUser, setUser, onUserChange } from '../common.js';
import { FACILITIES } from '../listings.js';

const userName = u => u.name || u.userMetadata?.full_name || u.email;
const userPhone = u => u.userMetadata?.phone || '';
let pendingImg = '';
let shownFor; // id of the user the current view was rendered for

/* ---------- VIEW SWITCHING ---------- */
function renderView(u) {
  const id = u?.id || null;
  if (id === shownFor) return;
  shownFor = id;
  $('loading').classList.add('hidden');
  $('authView').classList.toggle('hidden', !!u);
  $('dashView').classList.toggle('hidden', !u);
  document.title = (u ? 'My Dashboard' : 'Owner Login') + ' | HOSTELHUB';
  if (u) openDash(u);
}
onUserChange(renderView);

/* ---------- AUTH ---------- */
function authTab(isLogin) {
  $('tabLogin').classList.toggle('active', isLogin);
  $('tabRegister').classList.toggle('active', !isLogin);
  $('loginForm').classList.toggle('hidden', !isLogin);
  $('registerForm').classList.toggle('hidden', isLogin);
  clearMsg($('authMsg'));
}
$('tabLogin').onclick = () => authTab(true);
$('tabRegister').onclick = () => authTab(false);
if (location.hash === '#register') authTab(false);

$('registerForm').addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target;
  busy(form, true);
  try {
    const u = await signup($('rEmail').value.trim().toLowerCase(), $('rPass').value, {
      full_name: $('rName').value.trim(), phone: $('rPhone').value.trim()
    });
    form.reset();
    if (u.confirmedAt) {
      setUser(u);
    } else {
      authTab(true);
      show($('authMsg'), 'Account created! Check your email and click the confirmation link, then log in.', 'ok');
    }
  } catch (err) {
    show($('authMsg'), authMessage(err), 'err');
  } finally { busy(form, false); }
});

$('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target;
  busy(form, true);
  try {
    const u = await login($('lEmail').value.trim().toLowerCase(), $('lPass').value);
    form.reset();
    setUser(u);
  } catch (err) {
    show($('authMsg'), authMessage(err), 'err');
  } finally { busy(form, false); }
});

/* ---------- DASHBOARD ---------- */
$('pFac').innerHTML = FACILITIES.map(f => `<label><input type="checkbox" value="${f}"> ${f}</label>`).join('');

function openDash(u) {
  $('dashTitle').textContent = 'Welcome, ' + userName(u);
  $('pPhone').value = $('pPhone').value || userPhone(u);
  clearMsg($('dashMsg'));
  renderMine();
}

async function renderMine() {
  $('myPGs').innerHTML = '<p class="sub">Loading your PGs…</p>';
  let mine;
  try { mine = await api('/api/pgs/mine'); }
  catch (e) { $('myPGs').innerHTML = `<p class="sub">${esc(e.message)}</p>`; return; }
  $('myCount').textContent = mine.length ? '(' + mine.length + ')' : '';
  $('myPGs').innerHTML = mine.length
    ? mine.map(p => `<div class="my-item"><div><strong>${esc(p.name)}</strong><small>${esc(p.area)} · ₹${Number(p.price).toLocaleString('en-IN')}/month · ${esc(p.dist)} km</small></div><button class="del-btn" data-del="${esc(p.id)}">Delete</button></div>`).join('')
    : '<p class="sub">You have not added any PGs yet.</p>';
}

$('myPGs').addEventListener('click', async e => {
  const b = e.target.closest('[data-del]');
  if (!b || !confirm('Delete this PG listing?')) return;
  b.disabled = true;
  try {
    await api('/api/pgs/' + encodeURIComponent(b.dataset.del), {method: 'DELETE'});
    renderMine();
  } catch (err) {
    b.disabled = false;
    show($('dashMsg'), err.message, 'err');
  }
});

// Photo: resize before upload to keep requests small
$('pImg').addEventListener('change', e => {
  const f = e.target.files[0];
  pendingImg = ''; $('pPreview').style.display = 'none';
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    const im = new Image();
    im.onload = () => {
      const s = Math.min(1, 800 / im.width), c = document.createElement('canvas');
      c.width = im.width * s; c.height = im.height * s;
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      pendingImg = c.toDataURL('image/jpeg', 0.7);
      $('pPreview').src = pendingImg; $('pPreview').style.display = 'block';
    };
    im.src = r.result;
  };
  r.readAsDataURL(f);
});

$('pgForm').addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target;
  const fac = [...document.querySelectorAll('#pFac input:checked')].map(c => c.value);
  if (!fac.length) return show($('dashMsg'), 'Select at least one facility.', 'err');
  busy(form, true);
  try {
    await api('/api/pgs', {method: 'POST', body: JSON.stringify({
      name: $('pName').value.trim(), area: $('pArea').value.trim(),
      price: Number($('pPrice').value), dist: Number($('pDist').value),
      phone: $('pPhone').value.trim(), pgType: $('pType').value,
      fac, img: pendingImg || null
    })});
    form.reset(); pendingImg = ''; $('pPreview').style.display = 'none';
    $('pPhone').value = userPhone(currentUser() || {});
    show($('dashMsg'), 'PG added. It is now visible on the Find PG page.', 'ok');
    renderMine();
  } catch (err) {
    show($('dashMsg'), err.message, 'err');
  } finally { busy(form, false); }
});

/* ---------- INIT ---------- */
authReady.then(cb => {
  renderView(currentUser());
  if (cb?.error) {
    authTab(true);
    show($('authMsg'), authMessage(cb.error), 'err');
  } else if (cb?.type === 'confirmation' && cb.user) {
    show($('dashMsg'), 'Email confirmed. You can now add your PG.', 'ok');
  }
  if (location.hash) history.replaceState(null, '', location.pathname);
});

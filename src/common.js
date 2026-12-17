import { getUser, logout, handleAuthCallback, onAuthChange, AuthError, MissingIdentityError } from '@netlify/identity';

/* ---------- HELPERS ---------- */
export const $ = id => document.getElementById(id);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function show(el, text, type) { el.textContent = text; el.className = 'msg ' + type; }
export function clearMsg(el) { el.className = 'msg'; el.textContent = ''; }
export function busy(form, on) { form.querySelector('button[type=submit]').disabled = on; }

export async function api(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    credentials: 'same-origin',
    headers: opts.body ? {'Content-Type': 'application/json'} : undefined
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

export function authMessage(err) {
  if (err instanceof MissingIdentityError) return 'Owner accounts are not available right now. Please try again later.';
  if (err instanceof AuthError) {
    if (err.status === 401) return 'Wrong email or password.';
    if (err.status === 403) return 'New owner signups are currently closed.';
    if (/confirm/i.test(err.message)) return 'Please confirm your email first. Check your inbox for the confirmation link.';
    if (/already/i.test(err.message)) return 'An account with this email already exists. Please log in.';
    return err.message;
  }
  return 'Something went wrong. Please try again.';
}

/* ---------- AUTH STATE (shared by every page) ---------- */
const OWNER_PATH = '/owner/';
const onOwnerPage = location.pathname.replace(/\/?$/, '/') === OWNER_PATH;
const AUTH_HASH = /(confirmation|recovery|invite|email_change|access)_token=|error=/;

let user = null;
const listeners = new Set();

export const currentUser = () => user;
export const onUserChange = fn => listeners.add(fn);
export function setUser(u) {
  user = u || null;
  updateNav();
  listeners.forEach(fn => fn(user));
}

function updateNav() {
  $('ownerLoginBtn')?.classList.toggle('hidden', !!user);
  $('dashBtn')?.classList.toggle('hidden', !user);
  $('logoutBtn')?.classList.toggle('hidden', !user);
}

$('logoutBtn')?.addEventListener('click', async () => {
  try { await logout(); } catch (e) { /* cookies are cleared regardless */ }
  setUser(null);
});

onAuthChange((event, u) => setUser(u));

// Email confirmation links land on the home page; hand them to the owner portal.
if (!onOwnerPage && AUTH_HASH.test(location.hash)) {
  location.replace(OWNER_PATH + location.hash);
}

/** Resolves to the auth callback result (owner page only) once the user state is known. */
export const authReady = (async () => {
  let callback = null;
  if (onOwnerPage) {
    try { callback = await handleAuthCallback(); }
    catch (err) { callback = { error: err }; }
  }
  let u = callback?.user || null;
  if (!u) { try { u = await getUser(); } catch (e) { u = null; } }
  setUser(u);
  return callback;
})();

/* ---------- ACTIVE NAV LINK ---------- */
const here = location.pathname.replace(/index\.html$/, '').replace(/\/?$/, '/');
document.querySelectorAll('nav [data-nav]').forEach(a => {
  if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page');
});

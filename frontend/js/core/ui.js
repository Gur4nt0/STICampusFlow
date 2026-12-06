/* ==========================================================================
   core/ui.js — toasts, modal dialogs, confirm box, busy buttons, light/dark theme
   ========================================================================== */
(function () {
  'use strict';
  const { $, esc, ico, store } = App;

  /* ---------- toasts */
  function toast(msg, kind = '') {
    let box = $('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
    const t = document.createElement('div');
    t.className = 'toast ' + kind;
    t.innerHTML = `${ico(kind === 'error' ? 'alert' : kind === 'success' ? 'check' : 'info')}<div>${esc(msg)}</div>`;
    box.appendChild(t);
    setTimeout(() => t.remove(), kind === 'error' ? 6000 : 4000);
  }

  /* ---------- modal: returns { el, close } */
  function modal(html, { wide = false, onClose = null, focus = null } = {}) {
    const back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${html}</div>`;
    document.body.appendChild(back);
    const opener = document.activeElement;
    const close = () => {
      back.remove(); document.removeEventListener('keydown', onKey);
      if (onClose) onClose();
      if (opener && opener.isConnected && opener.focus) opener.focus();
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    back.addEventListener('click', (e) => { if (e.target === back || e.target.closest('[data-close]')) close(); });
    const first = focus ? back.querySelector(focus) : back.querySelector('input, textarea, select, button:not([data-close])');
    if (first) setTimeout(() => first.focus(), 30);
    return { el: back.firstElementChild, close };
  }

  /* ---------- "Are you sure?" box. Resolves true only when the main button is pressed. */
  function confirmBox({ title, body, ok = 'Confirm', cancel = 'Go back', danger = false, icon = '' }) {
    return new Promise((resolve) => {
      let answer = false;
      const m = modal(`<div class="confirm ${danger ? 'danger' : ''}">
          ${icon ? `<span class="confirm-ic">${ico(icon)}</span>` : ''}
          <h2>${esc(title)}</h2><p class="muted" style="margin-top:.5rem">${body}</p></div>
        <div class="modal-foot"><button class="btn" data-close>${esc(cancel)}</button><button class="btn ${danger ? 'btn-danger solid' : 'btn-primary'}" data-ok>${esc(ok)}</button></div>`,
      { onClose: () => resolve(answer), focus: '[data-close]' });
      m.el.classList.add('small-modal');
      m.el.querySelector('[data-ok]').onclick = () => { answer = true; m.close(); };
    });
  }

  /* ---------- disables a button while an async job runs; shows errors as toasts */
  async function busy(btn, fn) {
    if (btn) { btn.disabled = true; btn.dataset.label = btn.innerHTML; btn.innerHTML = 'Please wait…'; }
    try { return await fn(); }
    catch (e) { toast(e.message, 'error'); if (e.status === 401) App.go('/login'); return undefined; }
    finally { if (btn && btn.isConnected) { btn.disabled = false; btn.innerHTML = btn.dataset.label; } }
  }

  /* ---------- theme (feedback: dark mode) */
  function applyTheme(pref) {
    const root = document.documentElement;
    if (pref === 'light' || pref === 'dark') root.dataset.theme = pref; else delete root.dataset.theme;
  }
  const effectiveTheme = () => document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  function renderThemeBtn() { const b = $('#themeBtn'); if (b) { b.innerHTML = ico(effectiveTheme() === 'dark' ? 'sun' : 'moon'); b.title = effectiveTheme() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'; } }
  /* Animated switch (light <-> dark, either way): a smooth cross-fade between the two themes.
     Uses the View Transitions API where available, otherwise a colour fade.
     A fade has no movement, so it plays even when the device is set to reduce motion. */
  function setTheme(pref) {
    const apply = () => { store('cf_theme', pref); applyTheme(pref); renderThemeBtn(); };
    const spin = () => { const b = $('#themeBtn'); if (!b) return; b.classList.remove('swap'); void b.offsetWidth; b.classList.add('swap'); };
    if (document.startViewTransition) {
      document.startViewTransition(apply).ready.then(spin).catch(() => {});
      return;
    }
    const root = document.documentElement;
    root.classList.add('theme-fade');
    apply(); spin();
    setTimeout(() => root.classList.remove('theme-fade'), 500);
  }
  const toggleTheme = () => setTheme(effectiveTheme() === 'dark' ? 'light' : 'dark');

  /* ---------- side drawer (slides in from the right; Esc, backdrop or X closes it) */
  function drawer(html, { title = '', icon = '' } = {}) {
    const old = $('.drawer-back'); if (old) old.remove();
    const back = document.createElement('div');
    back.className = 'drawer-back';
    back.innerHTML = `<aside class="drawer" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <header class="drawer-head">${icon ? `<span class="drawer-ic">${ico(icon)}</span>` : ''}<h2>${esc(title)}</h2><span class="spacer"></span><button class="icon-btn" type="button" data-close aria-label="Close">${ico('x')}</button></header>
      <div class="drawer-body">${html}</div></aside>`;
    document.body.appendChild(back);
    const opener = document.activeElement;
    const close = () => {
      document.removeEventListener('keydown', onKey);
      if (back.classList.contains('closing')) return;
      back.classList.add('closing');
      const done = () => { back.remove(); if (opener && opener.isConnected && opener.focus) opener.focus(); };
      back.addEventListener('animationend', (e) => { if (e.target === back.firstElementChild) done(); });
      setTimeout(done, 400);
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    back.addEventListener('click', (e) => { if (e.target === back || e.target.closest('[data-close]')) close(); });
    const first = back.querySelector('[data-close]'); if (first) setTimeout(() => first.focus(), 30);
    return { el: back.querySelector('.drawer-body'), close };
  }
  applyTheme(store('cf_theme'));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', renderThemeBtn);

  Object.assign(App, { drawer, toast, modal, confirmBox, busy, applyTheme, effectiveTheme, renderThemeBtn, toggleTheme, setTheme });
})();

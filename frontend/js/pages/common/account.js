/* ==========================================================================
   pages/common/account.js — Account page (#/account): email notices, password,
   theme, pop-ups, plus Gmail sending setup for the head registrar (merged from
   the old #/r/email page, which redirects here).
   ========================================================================== */
(function () {
  'use strict';
  const { $, $$, esc, ico, toast, confirmBox, busy, S, frame, defineRoute } = App;

  /* ---- where email notices go: school Outlook address, a personal address, or nowhere */
  function drawNotify() {
    const box = $('#notifyCard');
    if (!box) return;
    const u = S.user;
    const serverEmail = S.cfg && S.cfg.emailNotifications;
    const usingPersonal = !!u.notifyEmail;
    const off = !u.emailNotify;
    box.innerHTML = `<h3>Email notices</h3>
      <p class="small muted" style="margin:.3rem 0 .9rem">Reminders and status updates always appear in the bell. Choose where they are also emailed.</p>
      ${serverEmail ? '' : `<div class="note info" style="margin-bottom:.9rem">${ico('info')}<div class="small">Email sending is not switched on for this server yet, so notices appear in the app only. Your choice here is saved for when it is.</div></div>`}
      <div class="stack" style="--gap:.6rem">
        <label class="choice"><input type="radio" name="notifyTo" value="school" ${!off && !usingPersonal ? 'checked' : ''}>
          <span><b>My school email</b><br><span class="small muted">${esc(u.email || 'No school email on file')}</span></span></label>
        <label class="choice"><input type="radio" name="notifyTo" value="personal" ${!off && usingPersonal ? 'checked' : ''}>
          <span><b>A personal email</b><br><span class="small muted">${usingPersonal ? esc(u.notifyEmail) : 'Gmail, Yahoo, or any address you check'}</span></span></label>
        <label class="choice"><input type="radio" name="notifyTo" value="off" ${off ? 'checked' : ''}>
          <span><b>Do not email me</b><br><span class="small muted">Notices stay inside CampusFlow only</span></span></label>
      </div>
      <div id="notifyExtra" style="margin-top:.9rem"></div>`;
    $$('input[name=notifyTo]', box).forEach((r) => (r.onchange = () => pickNotify(r.value)));
    drawNotifyExtra();
  }

  function drawNotifyExtra() {
    const box = $('#notifyExtra');
    if (!box) return;
    const u = S.user;
    const chosen = ($('input[name=notifyTo]:checked') || {}).value;
    if (u.notifyPending) {
      box.innerHTML = `<div class="note info">${ico('info')}<div class="small">We sent a 6-digit code to <b>${esc(u.notifyPending)}</b>. Type it below to start sending notices there. Check the spam folder if it has not arrived.</div></div>
        <form class="row" id="codeForm" style="gap:.5rem;margin-top:.7rem">
          <input class="input" id="notifyCode" inputmode="numeric" maxlength="6" placeholder="6-digit code" style="max-width:160px;letter-spacing:.2em;text-align:center" required>
          <button class="btn btn-primary" type="submit">Confirm</button>
          <button class="btn" type="button" id="cancelPending">Cancel</button></form>`;
      $('#codeForm').onsubmit = (e) => {
        e.preventDefault();
        busy($('#codeForm button[type=submit]'), async () => {
          const r = await API.post('/api/me/notify-email/confirm', { code: $('#notifyCode').value });
          S.user = r.user; toast('Confirmed. Notices will be sent there from now on.', 'success'); drawNotify();
        });
      };
      $('#cancelPending').onclick = () => busy($('#cancelPending'), async () => {
        const r = await API.post('/api/me/notify-email/clear'); S.user = r.user; drawNotify();
      });
      return;
    }
    if (chosen === 'personal') {
      box.innerHTML = `<form class="row" id="addrForm" style="gap:.5rem">
          <input class="input grow" id="notifyAddr" type="email" placeholder="yourname@gmail.com" value="${esc(u.notifyEmail || '')}" style="flex:1 1 220px" required>
          <button class="btn btn-primary" type="submit">${u.notifyEmail ? 'Change address' : 'Send code'}</button></form>
        <p class="hint small">We email a code to that address first, so nothing is sent anywhere by mistake.</p>`;
      $('#addrForm').onsubmit = (e) => {
        e.preventDefault();
        busy($('#addrForm button[type=submit]'), async () => {
          const r = await API.post('/api/me/notify-email', { email: $('#notifyAddr').value });
          S.user = r.user;
          toast(r.confirmed ? 'Switched back to your school email.' : 'Code sent. Check that inbox.', 'success');
          drawNotify();
        });
      };
      return;
    }
    box.innerHTML = '';
  }

  async function pickNotify(choice) {
    try {
      if (choice === 'off') {
        const r = await API.post('/api/me/email-notify', { enabled: false });
        S.user = r.user; toast('Email notices turned off.', 'success'); return drawNotify();
      }
      if (choice === 'school') {
        if (!S.user.emailNotify) { const r = await API.post('/api/me/email-notify', { enabled: true }); S.user = r.user; }
        if (S.user.notifyEmail || S.user.notifyPending) { const r2 = await API.post('/api/me/notify-email/clear'); S.user = r2.user; }
        toast('Notices will go to your school email.', 'success');
        return drawNotify();
      }
      if (!S.user.emailNotify) { const r = await API.post('/api/me/email-notify', { enabled: true }); S.user = r.user; }
      drawNotifyExtra();
    } catch (e) { toast(e.message, 'error'); }
  }

  /* ---- Gmail sending setup (head registrar only) */
  function renderEmailSetup(pane, st) {
    if (!pane) return;
    const draw = () => {
      pane.innerHTML = !st
        ? `<div class="note warn">${ico('alert')}<div>This page needs the real CampusFlow server. It is not available in the preview.</div></div>`
        : `${st.connected
            ? `<div class="note success">${ico('check')}<div><b>Connected.</b> Emails are sent from <b>${esc(st.user)}</b>.${st.switchedOff ? ' Email is switched off by the server setting EMAIL_NOTIFICATIONS=off.' : ''}</div></div>`
            : `<div class="note info">${ico('info')}<div><b>Not connected yet.</b> Confirmation codes are not being emailed. Connect a Gmail account below.</div></div>`}
          <section class="card stack">
            <h3>${st.connected ? 'Change the Gmail account' : 'Connect a Gmail account'}</h3>
            <p class="small muted" style="margin-top:-.4rem">The Gmail account CampusFlow uses to send confirmation codes and notices.</p>
            <ol class="small" style="margin:0;padding-left:1.2rem;line-height:1.7">
              <li>Open the Gmail account you want to send from and turn on <b>2-Step Verification</b> (Google Account, Security).</li>
              <li>Open <a class="link-btn" href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener">Google App passwords</a>, create one named <b>CampusFlow</b>, and copy the 16-letter code.</li>
              <li>Type the Gmail address and paste the code below. CampusFlow sends a test email first and only saves it if it works.</li>
            </ol>
            <form class="stack" id="mailForm" novalidate style="--gap:.8rem">
              <div class="field"><label for="gm1">Gmail address</label><input class="input" id="gm1" type="email" autocomplete="off" placeholder="yourname@gmail.com" value="${esc(st.user)}" required></div>
              <div class="field"><label for="gm2">App Password</label><input class="input" id="gm2" type="password" autocomplete="new-password" placeholder="abcd efgh ijkl mnop" required>
                <span class="hint">This is the 16-letter App Password from Google, not your normal Gmail password. Spaces are fine.</span></div>
              <div id="mailMsg" role="status"></div>
              <div class="row"><button class="btn btn-primary" type="submit">Save and send test email</button></div>
            </form>
          </section>
          ${st.connected ? `<section class="card stack"><h3>Check it again</h3>
            <p class="small muted">Sends a test email using the saved account.</p>
            <div class="row" style="gap:.5rem"><input class="input" id="gmTo" type="email" value="${esc(st.user)}" style="flex:1 1 220px" aria-label="Send the test to">
              <button class="btn" id="mailTest">Send test email</button>
              ${st.source === 'app' ? '<button class="btn btn-danger" id="mailOff">Disconnect</button>' : ''}</div></section>` : ''}
          <p class="tiny muted">The App Password is stored encrypted on the server and is never shown again. You can revoke it any time in your Google account.</p>`;
      if (!st) return;
      const msg = (ok, text) => { $('#mailMsg', pane).innerHTML = `<div class="note ${ok ? 'success' : 'danger'}">${ico(ok ? 'check' : 'alert')}<div>${esc(text)}</div></div>`; };
      const done = (r) => {
        st = r;
        S.cfg = Object.assign({}, S.cfg, { emailNotifications: r.connected && !r.switchedOff });
        drawNotify();
        const badge = $('.tab[data-tab="email"] .tab-count');
        if (r && r.connected && badge) badge.remove();
        if (r && !r.connected && !badge) { const tab = $('.tab[data-tab="email"]'); if (tab) tab.insertAdjacentHTML('beforeend', '<span class="tab-count">!</span>'); }
      };
      $('#mailForm', pane).onsubmit = (e) => {
        e.preventDefault();
        busy(e.currentTarget.querySelector('button[type=submit]'), async () => {
          try {
            const r = await API.post('/api/admin/email', { user: $('#gm1', pane).value, appPassword: $('#gm2', pane).value });
            if (!r.ok) return msg(false, r.error);
            done(r); toast('Gmail connected. Check ' + r.sentTo + ' for the test email.', 'success'); draw();
          } catch (err) { msg(false, err.message); }
        });
      };
      const t = $('#mailTest', pane);
      if (t) t.onclick = () => busy(t, async () => {
        try {
          const r = await API.post('/api/admin/email/test', { to: $('#gmTo', pane).value });
          if (r.ok) toast('Test email sent to ' + r.sentTo + '. Check the inbox and Spam.', 'success'); else toast(r.error, 'error');
        } catch (err) { toast(err.message, 'error'); }
      });
      const off = $('#mailOff', pane);
      if (off) off.onclick = async () => {
        if (!(await confirmBox({ title: 'Disconnect Gmail?', body: 'CampusFlow will stop emailing codes and notices until you connect an account again.', ok: 'Disconnect', danger: true }))) return;
        busy(off, async () => { done(await API.del('/api/admin/email')); draw(); });
      };
    };
    draw();
  }

  /* ================================================================ account (+ email setup for head registrar) */
  defineRoute('/account', async (params, q) => {
    const head = S.user.role === 'head';
    let activeTab = head && q && q.tab === 'email' ? 'email' : 'account';
    const main = frame('Account & settings');
    const u = S.user;
    const pref = App.store('cf_theme') || 'system';
    let emailStatus = null;
    if (head) { try { emailStatus = await API.get('/api/admin/email'); } catch (e) { emailStatus = null; } }

    const accountBody = `
      <div class="card"><div class="row"><span class="avatar" style="width:56px;height:56px;font-size:1.1rem">${esc(App.initials(u.name))}</span>
        <div><h2>${esc(u.name)}</h2><p class="muted">${esc(u.loginId)}${u.program ? ' — ' + esc(u.program) : ''}${u.yearLevel ? ', year ' + u.yearLevel : ''}</p></div></div>
        ${u.email ? `<dl class="kv" style="margin-top:1rem"><dt>Email</dt><dd>${esc(u.email)}</dd></dl>` : ''}</div>
      <div class="card" id="notifyCard"></div>
      <div class="card"><h3>Password</h3>
        <p class="small muted" style="margin:.3rem 0 .8rem">Changing it signs you out on every other device.</p>
        <form class="stack" id="pwForm" novalidate style="--gap:.7rem">
          <div class="field"><label for="pw0">Current password</label><input class="input" id="pw0" name="currentPassword" type="password" autocomplete="current-password" required></div>
          <div class="field"><label for="pw1">New password</label><input class="input" id="pw1" name="newPassword" type="password" autocomplete="new-password" data-strength required></div>
          <div class="field"><label for="pw2">Repeat new password</label><input class="input" id="pw2" name="newPassword2" type="password" autocomplete="new-password" data-match="#pw1" required></div>
          <button class="btn btn-primary" type="submit">Save new password</button>
        </form></div>
      <div class="card"><h3>Appearance</h3><p class="small muted" style="margin:.3rem 0 .8rem">Dark mode is easier on the eyes at night.</p>
        <div class="grid-3" id="themeChoice">${[['light', 'Light'], ['dark', 'Dark'], ['system', 'Match my device']].map(([v, l]) => `<label class="choice"><input type="radio" name="theme" value="${v}" ${pref === v ? 'checked' : ''}><span><b>${l}</b></span></label>`).join('')}</div></div>
      <div class="card"><h3>Pop-up reminders</h3>
        <p class="small muted" style="margin:.3rem 0 .8rem">Get a pop-up a day before and on the day of your appointment, even when this tab is in the background. Reminders always appear in the bell too.</p>
        <div id="pushState"></div></div>
      ${API.demo ? `<div class="card"><h3>Live preview data</h3><p class="small muted" style="margin:.3rem 0 .8rem">This preview keeps its data in your browser. Reset it to start over with fresh demo data.</p><button class="btn btn-danger" id="resetDemo">${ico('refresh')}Reset demo data</button></div>` : ''}
      <button class="btn btn-lg" data-act="logout">${ico('logout')}Sign out</button>`;

    main.innerHTML = `<div class="page narrow stack" style="--gap:1.25rem">
      <div class="page-head" style="margin-bottom:0"><div><h1>Account and settings</h1>${head ? '<p>Manage your profile, notifications, appearance, and CampusFlow’s Gmail sender.</p>' : ''}</div></div>
      ${head ? `<div class="tabs" role="tablist" aria-label="Account and settings">
        <button class="tab ${activeTab === 'account' ? 'active' : ''}" role="tab" data-tab="account" aria-selected="${activeTab === 'account'}">${ico('user')}Account</button>
        <button class="tab ${activeTab === 'email' ? 'active' : ''}" role="tab" data-tab="email" aria-selected="${activeTab === 'email'}">${ico('mail')}Email setup${emailStatus && !emailStatus.connected ? '<span class="tab-count">!</span>' : ''}</button>
      </div>
      <div class="tab-pane stack ${activeTab === 'account' ? '' : 'hidden'}" id="pane-account" role="tabpanel" style="--gap:1.25rem">${accountBody}</div>
      <div class="tab-pane stack ${activeTab === 'email' ? '' : 'hidden'}" id="pane-email" role="tabpanel" style="--gap:1.25rem"></div>` : accountBody}
    </div>`;

    if (head) {
      renderEmailSetup($('#pane-email', main), emailStatus);
      $$('.tab', main).forEach((t) => (t.onclick = () => {
        activeTab = t.dataset.tab;
        $$('.tab', main).forEach((x) => { const on = x === t; x.classList.toggle('active', on); x.setAttribute('aria-selected', on); });
        $$('.tab-pane', main).forEach((p) => { const on = p.id === 'pane-' + activeTab; p.classList.toggle('hidden', !on); if (on) { p.classList.remove('pane-in'); void p.offsetWidth; p.classList.add('pane-in'); } });
      }));
    }

    drawNotify();
    $$('#themeChoice input').forEach((i) => (i.onchange = () => { App.setTheme(i.value); }));
    const pf = $('#pwForm');
    if (pf) pf.onsubmit = (e) => {
      e.preventDefault();
      if (pf.newPassword.value !== pf.newPassword2.value) return toast('The two new passwords do not match.', 'error');
      if (App.passwordStrength(pf.newPassword.value).level === 0) { pf.newPassword.focus(); return toast('The new password is too weak. ' + App.passwordStrength(pf.newPassword.value).tip, 'error'); }
      busy(pf.querySelector('button[type=submit]'), async () => {
        await API.post('/api/me/password', { currentPassword: pf.currentPassword.value, newPassword: pf.newPassword.value });
        pf.reset();
        toast('Password saved. Other devices were signed out.', 'success');
      });
    };
    const ps = $('#pushState');
    const drawPush = () => {
      if (!('Notification' in window)) ps.innerHTML = '<p class="small">This browser does not support pop-ups. Check the bell icon instead.</p>';
      else if (Notification.permission === 'granted') ps.innerHTML = `<div class="note success">${ico('check')}<div>Pop-up reminders are on.</div></div>`;
      else { ps.innerHTML = `<button class="btn btn-primary" id="pushBtn">${ico('bell')}Turn on pop-up reminders</button>`; $('#pushBtn').onclick = async () => { await App.askNotifyPermission(); drawPush(); }; }
    };
    drawPush();
    const rd = $('#resetDemo');
    if (rd) rd.onclick = async () => { if (await App.confirmBox({ title: 'Reset demo data?', body: 'Everything you did in this preview will be erased.', ok: 'Reset', danger: true })) API.resetDemo(); };
  });

  /* the old Email setup address now lands on the merged page */
  defineRoute('/r/email', () => App.go(S.user.role === 'head' ? '/account?tab=email' : '/account'), { role: 'staff' });
})();

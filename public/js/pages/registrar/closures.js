/* ==========================================================================
   pages/registrar/closures.js — Closures & announcements, one merged page (#/r/calendar)
   Tab 1: office closures, class suspensions and seats per window.
   Tab 2: announcements shown on the claiming board.
   (The old #/r/announcements address redirects here.)
   ========================================================================== */
(function () {
  'use strict';
  const { $, $$, esc, ico, ago, fmtDate, toast, confirmBox, busy, S, frame, defineRoute, todayStr } = App;

  let activeTab = 'closures';   // remembered while the page re-draws after a save

  /* ================================================================ closures, suspensions, capacity + announcements */
  defineRoute('/r/calendar', async (params, q) => {
    if (q && (q.tab === 'announcements' || q.tab === 'closures')) activeTab = q.tab;
    const main = frame('Closures & announcements');
    main.innerHTML = '<div class="page"><div class="skeleton"></div></div>';
    const [d, b] = await Promise.all([API.get('/api/closures'), API.get('/api/board')]);
    const today = todayStr();
    const nClosures = d.closures.filter((c) => c.date >= today).length;
    main.innerHTML = `<div class="page stack" style="--gap:1.25rem">
      <div class="page-head" style="margin-bottom:0"><div><h1>Closures and announcements</h1><p>Tell students when the office is closed or classes are suspended, and post general announcements to the claiming board.</p></div></div>
      <div class="tabs" role="tablist" aria-label="Closures and announcements">
        <button class="tab ${activeTab === 'closures' ? 'active' : ''}" role="tab" data-tab="closures" aria-selected="${activeTab === 'closures'}">${ico('calX')}Closures &amp; notices${nClosures ? `<span class="tab-count">${nClosures}</span>` : ''}</button>
        <button class="tab ${activeTab === 'announcements' ? 'active' : ''}" role="tab" data-tab="announcements" aria-selected="${activeTab === 'announcements'}">${ico('board')}Announcements${b.announcements.length ? `<span class="tab-count">${b.announcements.length}</span>` : ''}</button>
      </div>

      <div class="tab-pane stack ${activeTab === 'closures' ? '' : 'hidden'}" id="pane-closures" role="tabpanel" style="--gap:1.25rem">
        <div class="split">
          <section class="card"><h2 style="margin-bottom:1rem">Post a notice</h2>
            <form class="stack" id="clForm">
              <div class="field"><label for="cd">Date</label><input class="input" type="date" id="cd" name="date" min="${today}" value="${today}" required></div>
              <div class="stack" style="--gap:.5rem"><span class="label">What's happening?</span>
                <label class="choice"><input type="radio" name="kind" value="office_open" checked><span><b>Classes suspended, office open</b><br><span class="small muted">For typhoons and other suspensions. Students booked that day get a notice that they can still claim, and can move their time for free.</span></span></label>
                <label class="choice"><input type="radio" name="kind" value="closed"><span><b>Office closed</b><br><span class="small muted">Holidays and emergencies. Booked students are asked to pick a new time, and it won't count against their changes.</span></span></label></div>
              <div class="field"><label for="cr">Reason students will see</label><input class="input" id="cr" name="reason" maxlength="160" placeholder="e.g. Classes suspended due to Typhoon signal no. 2"></div>
              <button class="btn btn-primary" type="submit">${ico('bell')}Post and notify students</button>
            </form></section>
          <section class="card"><h2 style="margin-bottom:1rem">Seats per window</h2>
            <p class="small muted" style="margin-bottom:.9rem">Default is ${S.cfg.defaultSlotCapacity} students per ${S.cfg.slotMinutes}-minute window. Lower it on busy or short-staffed days.</p>
            <form class="row" id="capForm" style="align-items:flex-end">
              <div class="field grow"><label for="capd">Date</label><input class="input" type="date" id="capd" name="date" min="${today}" required></div>
              <div class="field" style="width:110px"><label for="capn">Seats</label><input class="input" type="number" id="capn" name="capacity" min="0" max="50" value="${S.cfg.defaultSlotCapacity}" required></div>
              <button class="btn" type="submit">Save</button></form>
            <div class="list" style="margin-top:1rem">${d.capacity.length ? d.capacity.map((c) => `<div class="row between small" style="border-top:1px solid var(--border);padding-top:.5rem"><span><b>${esc(fmtDate(c.date))}</b>: ${c.capacity} seats per window</span><button class="btn btn-sm btn-ghost" data-capclear="${c.date}">Reset</button></div>`).join('') : '<p class="small muted">No changes. Every day uses the default.</p>'}</div>
          </section>
        </div>
        <section class="card"><h2 style="margin-bottom:.9rem">Upcoming and recent notices</h2>
          ${d.closures.length ? `<div class="list">${d.closures.map((c) => `<div class="row between" style="border-top:1px solid var(--border);padding-top:.6rem">
            <div><b>${esc(fmtDate(c.date))}</b> <span class="pill ${c.kind === 'closed' ? 'rejected' : 'pending'}">${c.kind === 'closed' ? 'Office closed' : 'Suspended, office open'}</span><br><span class="small muted">${esc(c.reason)}</span></div>
            ${c.date >= today ? `<button class="btn btn-sm btn-danger" data-rm="${c.id}">${ico('trash')}Remove</button>` : ''}</div>`).join('')}</div>` : '<p class="muted">No notices.</p>'}</section>
      </div>

      <div class="tab-pane stack ${activeTab === 'announcements' ? '' : 'hidden'}" id="pane-announcements" role="tabpanel" style="--gap:1.25rem">
        <section class="card"><h2 style="margin-bottom:.35rem">Post an announcement</h2>
          <p class="small muted" style="margin-bottom:1rem">Shown on the claiming board beside every student's screen.</p>
          <form class="stack" id="anForm">
            <div class="field"><label for="at">Title</label><input class="input" id="at" name="title" maxlength="120" placeholder="e.g. Form 137 requests take longer this week"></div>
            <div class="field"><label for="ab">Details (optional)</label><textarea class="input" id="ab" name="body" maxlength="500"></textarea></div>
            <div class="field"><label for="ae">Hide after (optional)</label><input class="input" type="date" id="ae" name="expiresOn" min="${today}"></div>
            <button class="btn btn-primary" type="submit">${ico('board')}Post announcement</button></form></section>
        <section><h2 class="section-title" style="margin-top:0">Showing now</h2><div class="list">${b.announcements.length ? b.announcements.map((a) => `<div class="announce ${esc(a.kind)} row between"><div class="grow"><b>${esc(a.title)}</b>${a.body ? `<p>${esc(a.body)}</p>` : ''}<p class="tiny">${esc(ago(a.at))}</p></div><button class="btn btn-sm btn-ghost" data-del="${a.id}" aria-label="Delete">${ico('trash')}</button></div>`).join('') : '<div class="empty">No announcements.</div>'}</div></section>
      </div>
    </div>`;

    /* ---- tabs */
    $$('.tab', main).forEach((t) => (t.onclick = () => {
      activeTab = t.dataset.tab;
      $$('.tab', main).forEach((x) => { const on = x === t; x.classList.toggle('active', on); x.setAttribute('aria-selected', on); });
      $$('.tab-pane', main).forEach((p) => { const on = p.id === 'pane-' + activeTab; p.classList.toggle('hidden', !on); if (on) { p.classList.remove('pane-in'); void p.offsetWidth; p.classList.add('pane-in'); } });
    }));

    /* ---- closures */
    const f = $('#clForm');
    f.onsubmit = (e) => {
      e.preventDefault();
      const body = Object.fromEntries(new FormData(f));
      busy(f.querySelector('button[type=submit]'), async () => {
        const r = await API.post('/api/closures', body);
        toast(`Notice posted. ${r.affected} booked student${r.affected === 1 ? ' was' : 's were'} notified.`, 'success'); App.route();
      });
    };
    const cf = $('#capForm');
    cf.onsubmit = (e) => { e.preventDefault(); busy(cf.querySelector('button'), async () => { await API.post('/api/capacity', { date: cf.date.value, capacity: cf.capacity.value }); toast('Seats updated.', 'success'); App.route(); }); };
    $$('[data-capclear]').forEach((x) => (x.onclick = () => busy(x, async () => { await API.post('/api/capacity', { date: x.dataset.capclear, capacity: null }); App.route(); })));
    $$('[data-rm]').forEach((x) => (x.onclick = async () => {
      if (!(await confirmBox({ title: 'Remove this notice?', body: 'The day becomes bookable again. Students already moved will keep their new times.', ok: 'Remove' }))) return;
      busy(x, async () => { await API.del('/api/closures/' + x.dataset.rm); App.route(); });
    }));

    /* ---- announcements */
    const af = $('#anForm');
    af.onsubmit = (e) => { e.preventDefault(); busy(af.querySelector('button'), async () => { await API.post('/api/announcements', Object.fromEntries(new FormData(af))); toast('Posted.', 'success'); App.route(); }); };
    $$('[data-del]').forEach((x) => (x.onclick = () => busy(x, async () => { await API.del('/api/announcements/' + x.dataset.del); App.route(); })));
  }, { role: 'staff' });

  /* the old Announcements address now lands on the merged page */
  defineRoute('/r/announcements', () => App.go('/r/calendar?tab=announcements'), { role: 'staff' });
})();

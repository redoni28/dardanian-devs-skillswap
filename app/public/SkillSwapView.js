const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const statusNames = { PENDING: 'Pending', ACCEPTED: 'Accepted', DECLINED: 'Declined',
  CANCELLED: 'Cancelled', COMPLETED: 'Completed' };
const actionNames = { accept: 'Accept', decline: 'Decline', cancel: 'Cancel session', complete: 'Mark complete' };
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

// Presentation only: creates markup and displays the data supplied by the controller.
export class SkillSwapView {
  element(id) { return document.getElementById(id); }

  notify(message = '', kind = '') {
    const notice = this.element('notice');
    notice.textContent = message;
    notice.dataset.kind = kind;
    notice.hidden = !message;
  }

  showView(view) {
    for (const name of ['browse', 'dashboard']) {
      this.element(`${name}-view`).hidden = name !== view;
      const tab = this.element(`${name}-tab`);
      if (name === view) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    }
  }

  renderDemo({ students, categories }) {
    this.categories = categories;
    this.element('filter-category').insertAdjacentHTML('beforeend', this.categoryOptions());
    const picker = this.element('student-picker');
    picker.replaceChildren(...students.map(student => new Option(student.name, student.id)));
    picker.disabled = false;
    this.element('publish-button').disabled = false;
  }

  beginStudentChange(id) {
    this.element('student-picker').value = String(id);
    this.element('editor').close();
    this.element('inbox-badge').hidden = true;
    this.element('dashboard-heading').textContent = 'Your activity';
    this.element('profile-summary').textContent = '';
    this.element('session-summary').replaceChildren();
    this.element('my-offers').replaceChildren();
    this.element('sessions').textContent = 'Loading sessions…';
    this.element('result-count').textContent = '';
    this.element('offers').textContent = 'Loading offers…';
    this.notify();
  }

  renderOffers(offers, studentId) {
    this.element('result-count').textContent = `${offers.length} ${offers.length === 1 ? 'offer' : 'offers'}`;
    this.element('offers').innerHTML = offers.map(offer => `
      <article class="card offer-card">
        <div class="card-top"><span class="chip category" data-category="${escape(offer.category)}">${escape(offer.category)}</span><span class="muted byline">${escape(offer.ownerName)}</span></div>
        <h3>${escape(offer.title)}</h3><p class="description">${escape(offer.description)}</p>
        <div class="card-bottom">${offer.availabilityNote ? `<p class="muted availability"><strong>Availability</strong> ${escape(offer.availabilityNote)}</p>` : ''}
        ${offer.ownerId === studentId ? '<span class="own-offer">Your offer</span>' : `<button class="secondary" type="button" data-request="${offer.id}">Request a session</button>`}</div>
      </article>`).join('') || '<p class="empty">No offers match these filters. Try a different search.</p>';
  }

  renderSessionList({ sessions, student }) {
    this.element('sessions').innerHTML = sessions.map(session => {
      const teaching = session.tutorId === student.id;
      return `<article class="card session-card">
        <div class="card-top"><span class="chip ${session.status.toLowerCase()}">${statusNames[session.status]}</span><span class="muted byline">${teaching ? 'Teaching' : 'Learning'}</span></div>
        <h3>${escape(session.listingTitle)}</h3>
        <p class="muted">With ${escape(teaching ? session.learnerName : session.tutorName)}</p>
        <p>${escape(dateFormat.formatRange(session.startAt, session.endAt))}<br>${escape(session.meetingDetails)}</p>
        ${session.message ? `<p class="session-message">${escape(session.message)}</p>` : ''}
        ${session.actions.length ? `<div class="button-row">${session.actions.map(action =>
          `<button class="${action === 'accept' ? 'primary' : 'secondary'} small" type="button" data-apply="${action}" data-session="${session.id}">${actionNames[action]}</button>`).join('')}</div>` : ''}
      </article>`;
    }).join('') || '<p class="empty">No sessions yet. Explore offers to request your first session.</p>';
  }

  renderSessionSummary({ summary }) {
    const badge = this.element('inbox-badge');
    badge.textContent = String(summary.incomingPending);
    badge.hidden = summary.incomingPending === 0;
    this.element('session-summary').innerHTML = [
      [summary.pending, 'Pending'], [summary.accepted, 'Accepted'], [summary.completed, 'Completed'],
    ].map(([total, title]) => `<div><strong>${total}</strong><span>${title}</span></div>`).join('');
  }

  renderDashboard({ student, listings }) {
    this.element('dashboard-heading').textContent = `${student.name}’s dashboard`;
    this.element('profile-summary').textContent = student.learningInterests ? `Learning interests: ${student.learningInterests}` : 'Your offers and sessions in one place.';
    this.element('my-offers').innerHTML = listings.map(offer => `<article class="card">
      <div class="card-top"><span class="chip ${offer.active ? 'accepted' : 'cancelled'}">${offer.active ? 'Active' : 'Archived'}</span></div>
      <h3>${escape(offer.title)}</h3><p class="muted">${escape(offer.category)}</p>
      ${offer.active ? `<div class="button-row"><button class="secondary small" type="button" data-edit="${offer.id}">Edit</button>
      <button class="secondary small" type="button" data-archive="${offer.id}">Archive</button></div>` : ''}
    </article>`).join('') || '<p class="empty">You haven’t posted an offer yet.</p>';
  }

  openEditor(title, fields, label) {
    this.element('editor-title').textContent = title;
    this.element('editor-fields').innerHTML = fields;
    this.element('form-error').hidden = true;
    this.element('save-editor').textContent = label;
    this.element('save-editor').disabled = false;
    this.element('editor').showModal();
  }

  categoryOptions(selected = '') {
    return this.categories.map(category => `<option${category === selected ? ' selected' : ''}>${escape(category)}</option>`).join('');
  }

  openListing(offer = {}) {
    this.openEditor(offer.id ? 'Edit your offer' : 'Offer a skill', `
      <label>Skill title<input name="title" required maxlength="80" value="${escape(offer.title)}" placeholder="e.g. Spreadsheets from scratch"></label>
      <label>Category<select name="category" required><option value="">Choose a category</option>${this.categoryOptions(offer.category)}</select></label>
      <label>What can you teach?<textarea name="description" required maxlength="480" rows="4">${escape(offer.description)}</textarea></label>
      <label>Availability note <span class="muted">optional</span><input name="availabilityNote" maxlength="150" value="${escape(offer.availabilityNote)}" placeholder="e.g. After class on Tuesdays"></label>`,
    offer.id ? 'Save changes' : 'Publish offer');
  }

  openRequest(offer) {
    this.openEditor(`Request: ${offer.title}`, `
      <p class="muted">Propose a time to ${escape(offer.ownerName)}. Your request stays pending until they accept. Times are shown in ${escape(timeZone)}.</p>
      <div class="date-fields"><label>Start<input name="startAt" type="datetime-local" required></label>
      <label>End<input name="endAt" type="datetime-local" required></label></div>
      <label>Meeting place<input name="meetingDetails" required maxlength="160" placeholder="e.g. Library, second floor"></label>
      <label>Message <span class="muted">optional</span><textarea name="message" rows="3" maxlength="300"></textarea></label>`, 'Send request');
  }

  openProfile(student) {
    this.openEditor('Edit your profile', `
      <label>Name<input name="name" value="${escape(student.name)}" maxlength="70" required></label>
      <label>Bio<textarea name="bio" rows="3" maxlength="240">${escape(student.bio)}</textarea></label>
      <label>Learning interests<input name="learningInterests" value="${escape(student.learningInterests)}" maxlength="140"></label>`, 'Save profile');
  }
}

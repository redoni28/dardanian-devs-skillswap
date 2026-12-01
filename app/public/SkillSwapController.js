const serverHelp = 'Open SkillSwap at the address printed by node server.mjs (usually http://127.0.0.1:3000). Live Server can show this page but cannot load offers or bookings.';

// GRASP Controller: coordinates browser actions and server calls; it contains no HTML or booking rules.
export class SkillSwapController {
  constructor(view, sessionViews) {
    this.view = view;
    this.sessionViews = sessionViews;
    this.offers = [];
    this.revision = 0;
    this.latestSearch = 0;
    this.latestDashboard = 0;
    this.bindEvents();
  }

  async api(path, { method = 'GET', body } = {}) {
    const headers = this.studentId ? { 'X-Demo-Student': String(this.studentId) } : {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    let response;
    try {
      response = await fetch(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    } catch { throw new Error(serverHelp); }
    if (!response.headers.get('Content-Type')?.includes('application/json')) throw new Error(serverHelp);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not load SkillSwap. Please try again.');
    return data;
  }

  async start() {
    try {
      const demo = await this.api('/demo');
      this.view.renderDemo(demo);
      let remembered;
      try { remembered = Number(sessionStorage.getItem('skillswap-student')); }
      catch { /* Use the first demo student when browser storage is blocked. */ }
      await this.selectStudent(demo.students.some(student => student.id === remembered) ? remembered : demo.students[0].id);
    } catch (error) {
      this.view.element('offers').textContent = 'Offers are available when the SkillSwap server is connected.';
      this.view.notify(error.message, 'error');
    }
  }

  async refreshOffers() {
    const current = ++this.latestSearch;
    const revision = this.revision;
    const params = new URLSearchParams(new FormData(this.view.element('search-form')));
    const offers = await this.api(`/listings?${params}`);
    if (revision !== this.revision || current !== this.latestSearch) return;
    this.offers = offers;
    this.view.renderOffers(offers, this.studentId);
  }

  async refreshDashboard() {
    const current = ++this.latestDashboard;
    const revision = this.revision;
    const data = await this.api('/dashboard');
    if (revision !== this.revision || current !== this.latestDashboard) return;
    this.dashboard = data;
    this.view.renderDashboard(data);
    this.sessionViews.publish(data);
  }

  async selectStudent(id) {
    this.studentId = id;
    try { sessionStorage.setItem('skillswap-student', String(id)); }
    catch { /* The picker still works without browser storage. */ }
    const revision = ++this.revision;
    this.saveEditor = undefined;
    this.dashboard = undefined;
    this.offers = [];
    this.view.beginStudentChange(id);
    const [search, activity] = await Promise.allSettled([this.refreshOffers(), this.refreshDashboard()]);
    if (revision !== this.revision) return;
    if (search.status === 'rejected') this.view.element('offers').textContent = 'Offers could not load. Try Search again.';
    if (activity.status === 'rejected') this.view.element('sessions').textContent = 'Sessions could not load. Open My dashboard to retry.';
    const failure = [search, activity].find(result => result.status === 'rejected');
    if (failure) this.view.notify(failure.reason.message, 'error');
  }

  openListing(offer = {}) {
    if (!this.studentId) return;
    this.saveEditor = async form => {
      await this.api(offer.id ? `/listings/${offer.id}` : '/listings', { method: offer.id ? 'PUT' : 'POST', body: form });
      return offer.id ? 'Offer updated.' : 'Your offer is now visible in Explore.';
    };
    this.view.openListing(offer);
  }

  openRequest(offer) {
    const revision = this.revision;
    this.saveEditor = async form => {
      await this.api('/requests', { method: 'POST', body: { ...form, listingId: offer.id,
        startAt: new Date(form.startAt).toISOString(), endAt: new Date(form.endAt).toISOString() } });
      if (revision === this.revision) this.view.showView('dashboard');
      return `Request sent to ${offer.ownerName}.`;
    };
    this.view.openRequest(offer);
  }

  openProfile() {
    const student = this.dashboard?.student;
    if (!student) return;
    this.saveEditor = async form => {
      const updated = await this.api('/profile', { method: 'PUT', body: form });
      const option = [...this.view.element('student-picker').options].find(item => Number(item.value) === updated.id);
      option.textContent = updated.name;
      return 'Profile updated.';
    };
    this.view.openProfile(student);
  }

  async runAction(button, action) {
    const revision = this.revision;
    button.disabled = true;
    try {
      const message = await action();
      if (revision !== this.revision) return;
      this.view.notify(message);
      await Promise.all([this.refreshOffers(), this.refreshDashboard()]);
    } catch (error) {
      if (revision === this.revision) this.view.notify(error.message, 'error');
    } finally { button.disabled = false; }
  }

  async submitEditor(form) {
    const save = this.saveEditor;
    if (!save) return;
    const button = this.view.element('save-editor');
    const editor = this.view.element('editor');
    const errorBox = this.view.element('form-error');
    button.disabled = true;
    errorBox.hidden = true;
    try {
      const message = await save(form);
      if (save !== this.saveEditor) return;
      editor.close();
      this.view.notify(message);
      await Promise.all([this.refreshOffers(), this.refreshDashboard()]);
    } catch (error) {
      if (save !== this.saveEditor) return;
      if (editor.open) {
        errorBox.textContent = error.message;
        errorBox.hidden = false;
      } else this.view.notify(error.message, 'error');
    } finally { if (save === this.saveEditor) button.disabled = false; }
  }

  bindEvents() {
    const $ = id => this.view.element(id);
    const showError = error => this.view.notify(error.message, 'error');
    $('student-picker').addEventListener('change', () => void this.selectStudent(Number($('student-picker').value)));
    $('browse-tab').addEventListener('click', () => this.view.showView('browse'));
    $('dashboard-tab').addEventListener('click', () => {
      this.view.showView('dashboard');
      if (this.studentId) this.refreshDashboard().catch(showError);
    });
    $('publish-button').addEventListener('click', () => this.openListing());
    $('dashboard-publish').addEventListener('click', () => this.openListing());
    $('profile-button').addEventListener('click', () => this.openProfile());
    $('search-form').addEventListener('submit', event => {
      event.preventDefault();
      if (this.studentId) this.refreshOffers().catch(showError);
    });
    $('filter-category').addEventListener('change', () => $('search-form').requestSubmit());
    $('offers').addEventListener('click', event => {
      const id = Number(event.target.closest('[data-request]')?.dataset.request);
      const offer = this.offers.find(item => item.id === id);
      if (offer) this.openRequest(offer);
    });
    $('my-offers').addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      const offer = this.dashboard?.listings.find(item => item.id === Number(button.dataset.edit || button.dataset.archive));
      if (!offer) return;
      if (button.dataset.edit) this.openListing(offer);
      else if (confirm(`Archive “${offer.title}”? Existing requests will stay in My sessions.`)) {
        void this.runAction(button, async () => {
          await this.api(`/listings/${offer.id}/archive`, { method: 'POST' });
          return 'Offer archived.';
        });
      }
    });
    $('sessions').addEventListener('click', event => {
      const button = event.target.closest('[data-apply]');
      if (!button) return;
      const { apply, session } = button.dataset;
      if (apply === 'cancel' && !confirm('Cancel this session?')) return;
      void this.runAction(button, async () => {
        const result = await this.api(`/requests/${session}/${apply}`, { method: 'POST' });
        return `Session ${result.status.toLowerCase()}.`;
      });
    });
    $('close-editor').addEventListener('click', () => $('editor').close());
    $('cancel-editor').addEventListener('click', () => $('editor').close());
    $('editor-form').addEventListener('submit', event => {
      event.preventDefault();
      void this.submitEditor(Object.fromEntries(new FormData(event.currentTarget)));
    });
  }
}

import { AppError } from './errors.mjs';
import { SessionRequest } from './session-request.mjs';

export { AppError } from './errors.mjs';

export const categories = Object.freeze(['Academics', 'Creative', 'Languages', 'Technology', 'Other']);

function text(value, label, limit, required = false) {
  if (value == null && !required) return '';
  if (typeof value !== 'string') throw new AppError(400, `${label} must be text.`);
  value = value.trim();
  if (required && !value) throw new AppError(400, `${label} is required.`);
  if (value.length > limit) throw new AppError(400, `${label} must be ${limit} characters or fewer.`);
  return value;
}

function categoryFrom(value, required) {
  const category = text(value, 'Category', 30, required);
  if (category && !categories.includes(category)) throw new AppError(400, 'Choose a valid category.');
  return category;
}

export class ListingSearch {
  constructor(store) { this.store = store; }

  search(query, category) {
    return this.store.findActiveListings(text(query, 'Search', 120), categoryFrom(category, false));
  }
}

export class SkillSwapService {
  constructor(store, now = Date.now) {
    this.store = store;
    this.now = now;
  }

  student(id) {
    const student = this.store.studentById(id);
    if (!student) throw new AppError(400, 'Choose a demo student first.');
    return student;
  }

  updateProfile(actorId, form) {
    this.store.updateStudent(actorId, {
      name: text(form.name, 'Name', 70, true),
      bio: text(form.bio, 'Bio', 240),
      learningInterests: text(form.learningInterests, 'Learning interests', 140),
    });
    return this.student(actorId);
  }

  ownListing(actorId, listingId) {
    const listing = this.store.listingById(listingId);
    if (!listing || listing.ownerId !== actorId) throw new AppError(404, 'This offer is not in your listings.');
    return listing;
  }

  saveListing(actorId, form, listingId) {
    const fields = {
      title: text(form.title, 'Title', 80, true),
      description: text(form.description, 'Description', 480, true),
      category: categoryFrom(form.category, true),
      availabilityNote: text(form.availabilityNote, 'Availability note', 150),
    };
    return this.store.transaction(() => {
      if (listingId !== undefined && !this.ownListing(actorId, listingId).active) {
        throw new AppError(409, 'This offer has already been archived.');
      }
      return { id: this.store.saveListing(actorId, fields, listingId) };
    });
  }

  archiveListing(actorId, listingId) {
    return this.store.transaction(() => {
      if (this.ownListing(actorId, listingId).active) this.store.archiveListing(listingId);
      return { id: listingId };
    });
  }

  requestSession(actorId, form) {
    const { listingId } = form;
    if (!Number.isSafeInteger(listingId)) throw new AppError(400, 'Choose a skill offer.');
    const startAt = typeof form.startAt === 'string' ? Date.parse(form.startAt) : NaN;
    const endAt = typeof form.endAt === 'string' ? Date.parse(form.endAt) : NaN;
    if (!Number.isFinite(startAt) || !Number.isFinite(endAt) || endAt <= startAt) {
      throw new AppError(400, 'Use a valid start time and an end time after it.');
    }
    const meetingDetails = text(form.meetingDetails, 'Meeting place', 160, true);
    const message = text(form.message, 'Message', 300);
    return this.store.transaction(() => {
      const listing = this.store.listingById(listingId);
      if (!listing?.active) throw new AppError(404, 'This offer is no longer available.');
      if (listing.ownerId === actorId) throw new AppError(409, 'You cannot request your own offer.');
      if (startAt <= this.now()) throw new AppError(400, 'Choose a start time in the future.');
      const id = this.store.addRequest({ listingId, learnerId: actorId, startAt, endAt, meetingDetails, message });
      return { id, status: 'PENDING' };
    });
  }

  actOnRequest(actorId, requestId, action) {
    return this.store.transaction(() => {
      const row = this.store.requestById(requestId);
      if (!row || (row.learnerId !== actorId && row.tutorId !== actorId)) {
        throw new AppError(404, 'This request is not in your sessions.');
      }
      const request = new SessionRequest(row);
      request.changeStatus(action, actorId, this.now());
      if (action === 'accept' && this.store.hasAcceptedOverlap(request)) {
        throw new AppError(409, 'One of the students already has an accepted session at that time.');
      }
      this.store.saveRequestStatus(request);
      return { id: request.id, status: request.status };
    });
  }

  dashboard(actorId) {
    const now = this.now();
    const student = this.student(actorId);
    const sessions = this.store.requestsFor(actorId).map(row => ({
      ...row, actions: new SessionRequest(row).allowedActions(actorId, now),
    }));
    const summary = { pending: 0, accepted: 0, completed: 0, incomingPending: 0 };
    for (const session of sessions) {
      if (session.status === 'PENDING') {
        summary.pending++;
        if (session.tutorId === actorId) summary.incomingPending++;
      } else if (session.status === 'ACCEPTED') summary.accepted++;
      else if (session.status === 'COMPLETED') summary.completed++;
    }
    return {
      student,
      listings: this.store.ownedListings(actorId),
      sessions,
      summary,
    };
  }
}

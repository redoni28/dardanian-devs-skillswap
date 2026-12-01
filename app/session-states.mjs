import { AppError } from './errors.mjs';

// State: common behavior contract and the guard used by every phase.
export class SessionState {
  constructor(request) { this.request = request; }

  get status() { throw new Error('A session state must provide its status.'); }

  allowedActions(actorId, now) { return []; }

  changeStatus(action, actorId, now) {
    if (!this.allowedActions(actorId, now).includes(action)) {
      throw new AppError(409, 'You cannot take this action on the request right now.');
    }
    this.transition(action);
  }

  transition(action) { throw new Error('This state has no outgoing transition.'); }
}

// ConcreteState: a pending request can be accepted, declined, or cancelled.
export class PendingState extends SessionState {
  get status() { return 'PENDING'; }

  allowedActions(actorId, now) {
    if (actorId === this.request.tutorId) {
      return now < this.request.startAt ? ['accept', 'decline'] : ['decline'];
    }
    return actorId === this.request.learnerId ? ['cancel'] : [];
  }

  transition(action) {
    const next = { accept: AcceptedState, decline: DeclinedState, cancel: CancelledState }[action];
    this.request.setState(new next(this.request));
  }
}

// ConcreteState: the accepted phase has different time and participant rules.
export class AcceptedState extends SessionState {
  get status() { return 'ACCEPTED'; }

  allowedActions(actorId, now) {
    const tutor = actorId === this.request.tutorId;
    const learner = actorId === this.request.learnerId;
    if (now < this.request.startAt && (tutor || learner)) return ['cancel'];
    return now >= this.request.endAt && tutor ? ['complete'] : [];
  }

  transition(action) {
    const next = { cancel: CancelledState, complete: CompletedState }[action];
    this.request.setState(new next(this.request));
  }
}

// ConcreteStates: terminal phases inherit an empty action list and reject changes.
export class DeclinedState extends SessionState {
  get status() { return 'DECLINED'; }
}

export class CancelledState extends SessionState {
  get status() { return 'CANCELLED'; }
}

export class CompletedState extends SessionState {
  get status() { return 'COMPLETED'; }
}

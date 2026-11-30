import {
  PendingState, AcceptedState, DeclinedState, CancelledState, CompletedState,
} from './session-states.mjs';

// Restores a saved state label; it does not let the browser select a transition.
const savedStates = {
  PENDING: PendingState, ACCEPTED: AcceptedState, DECLINED: DeclinedState,
  CANCELLED: CancelledState, COMPLETED: CompletedState,
};

// Context: holds a State object and delegates phase-dependent behavior to it.
export class SessionRequest {
  constructor(row) {
    const { status = 'PENDING', ...data } = row;
    Object.assign(this, data);
    const State = savedStates[status];
    if (!Object.hasOwn(savedStates, status)) throw new Error('Unknown saved session status.');
    this.setState(new State(this));
  }

  setState(state) { this.state = state; }

  get status() { return this.state.status; }

  allowedActions(actorId, now) {
    return this.state.allowedActions(actorId, now);
  }

  changeStatus(action, actorId, now) {
    this.state.changeStatus(action, actorId, now);
  }
}

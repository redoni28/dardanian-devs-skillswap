// Observer: each dashboard view subscribes through the same update(snapshot) contract.
export class DashboardSessions {
  constructor() { this.observers = new Set(); }

  subscribe(observer) {
    this.observers.add(observer);
    return () => this.observers.delete(observer);
  }

  publish(snapshot) {
    for (const observer of this.observers) observer.update(snapshot);
  }
}

import { performance } from 'node:perf_hooks';

// Decorator: callers keep using search(query, category). Only this wrapper measures it.
export class TimedListingSearch {
  constructor(search, record) {
    this.wrapped = search;
    this.record = record;
  }

  search(query, category) {
    const startedAt = performance.now();
    try {
      return this.wrapped.search(query, category);
    } finally {
      this.record(performance.now() - startedAt);
    }
  }
}

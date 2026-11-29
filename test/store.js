// A storage stand-in for the save tests (it holds no tests of its own): a size limit and ways of failing.

export class Store {
  constructor({ cap = Infinity, truncate = false, blocked = false } = {}) {
    this.m = new Map();
    Object.assign(this, { cap, truncate, blocked });
  }

  size(except = null) {
    let n = 0;
    for (const [k, v] of this.m) if (k !== except) n += v.length;
    return n;
  }

  getItem(k) {
    if (this.blocked) throw new Error('blocked');
    return this.m.has(k) ? this.m.get(k) : null;
  }

  setItem(k, v) {
    if (this.blocked) throw new Error('blocked');
    if (this.size(k) + v.length > this.cap) throw new Error('QuotaExceededError');
    const cut = this.truncate && k === this.truncate;
    if (cut) this.truncate = false; // only the one write to that key is cut short
    this.m.set(k, cut ? v.slice(0, Math.floor(v.length / 2)) : v);
  }

  removeItem(k) { this.m.delete(k); }
}

/** Every key of a store with its text, for "byte for byte unchanged" checks. */
export const snapshot = (s) => Object.fromEntries([...s.m.entries()]);

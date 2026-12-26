import { clone } from "../../shared/clone.js";
export function createHistory(initialState, { limit = 100 } = {}) {
  const capacity = Math.max(2, Math.floor(limit));
  let snapshots = [clone(initialState)],
    index = 0;
  return Object.freeze({
    current: () => clone(snapshots[index]),
    push(next) {
      const value = clone(next);
      if (JSON.stringify(value) === JSON.stringify(snapshots[index]))
        return this.current();
      snapshots = snapshots.slice(0, index + 1);
      snapshots.push(value);
      if (snapshots.length > capacity) snapshots.shift();
      index = snapshots.length - 1;
      return this.current();
    },
    undo() {
      if (index > 0) index--;
      return this.current();
    },
    redo() {
      if (index < snapshots.length - 1) index++;
      return this.current();
    },
    canUndo: () => index > 0,
    canRedo: () => index < snapshots.length - 1,
    clear(state) {
      snapshots = [clone(state)];
      index = 0;
      return this.current();
    },
  });
}

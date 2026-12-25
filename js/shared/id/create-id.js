export function createId(prefix = "henkei") {
  const value =
    globalThis.crypto?.randomUUID?.() ??
    Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  return prefix + "-" + value;
}

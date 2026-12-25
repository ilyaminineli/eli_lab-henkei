export function query(selector, root = document) {
  const element = root.querySelector(selector);
  if (!element) throw new Error("Required element not found: " + selector);
  return element;
}

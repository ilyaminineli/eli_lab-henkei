export async function restoreLastProject(store) {
  const id = localStorage.getItem("henkei:last-project");
  return id ? store.load(id) : null;
}

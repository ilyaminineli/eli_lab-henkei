export function bindTheme({ preferences }) {
  function setTheme(theme) {
    const value = theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = value;
    return value;
  }

  setTheme(preferences.get().theme);
  return Object.freeze({
    setTheme,
    getTheme: () => document.documentElement.dataset.theme ?? "dark",
  });
}

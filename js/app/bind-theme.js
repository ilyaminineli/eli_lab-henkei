export function bindTheme({ preferences }) {
  const button = document.querySelector("#theme-toggle");

  function setTheme(theme) {
    const value = theme === "light" ? "light" : "dark";
    preferences.update({ theme: value });
    document.documentElement.dataset.theme = value;
    button.textContent = value === "dark" ? "LIGHT" : "DARK";
    button.setAttribute(
      "aria-label",
      "Switch to " + (value === "dark" ? "light" : "dark") + " theme",
    );
    const preferenceSelect = document.querySelector("#preference-theme");
    if (preferenceSelect) preferenceSelect.value = value;
    return value;
  }

  setTheme(preferences.get().theme);
  button.addEventListener("click", () =>
    setTheme(
      document.documentElement.dataset.theme === "dark" ? "light" : "dark",
    ),
  );
  return Object.freeze({
    setTheme,
    getTheme: () => document.documentElement.dataset.theme ?? "dark",
  });
}

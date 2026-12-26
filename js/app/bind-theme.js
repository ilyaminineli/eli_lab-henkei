const KEY = "henkei-theme";
export function bindTheme() {
  const button = document.querySelector("#theme-toggle");
  const stored = localStorage.getItem(KEY);
  const initial = stored === "light" || stored === "dark" ? stored : "dark";
  function update(theme) {
    document.documentElement.dataset.theme = theme;
    button.textContent = theme === "dark" ? "LIGHT" : "DARK";
    button.setAttribute(
      "aria-label",
      "Switch to " + (theme === "dark" ? "light" : "dark") + " theme",
    );
    localStorage.setItem(KEY, theme);
  }
  update(initial);
  button.addEventListener("click", () =>
    update(
      document.documentElement.dataset.theme === "dark" ? "light" : "dark",
    ),
  );
}

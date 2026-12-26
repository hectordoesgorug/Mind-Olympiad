(() => {
  const systemIsDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  try {
    const saved = window.localStorage.getItem("mind-olympiad-appearance");
    const preference = saved === "light" || saved === "dark" || saved === "system" ? saved : "system";
    document.documentElement.dataset.appearance = preference;
    document.documentElement.dataset.theme = preference === "system" ? (systemIsDark ? "dark" : "light") : preference;
  } catch {
    document.documentElement.dataset.appearance = "system";
    document.documentElement.dataset.theme = systemIsDark ? "dark" : "light";
  }
})();

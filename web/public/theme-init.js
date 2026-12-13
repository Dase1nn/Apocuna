(function () {
  try {
    var saved = localStorage.getItem("apocuna_theme_mode");
    var mode = saved === "dark" || saved === "light" || saved === "auto" ? saved : "auto";
    var prefersDark =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    var resolved = mode === "auto" ? (prefersDark ? "dark" : "light") : mode;
    document.documentElement.setAttribute("data-theme", mode);
    document.documentElement.setAttribute("data-resolved-theme", resolved);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", resolved === "dark" ? "#121614" : "#FAF7E9");
  } catch (e) {}
})();
